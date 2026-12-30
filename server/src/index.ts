import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, listMenu, listOrders, type OrderPayload } from './db.js';

const PORT = Number(process.env.PORT || 3000);
const APP_PASSWORD = process.env.APP_PASSWORD || 'martinho';
const AUTH_TOKEN = crypto
  .createHash('sha256')
  .update(`ls-precios-pos::${APP_PASSWORD}`)
  .digest('hex');

const app = new Hono();

app.use('/api/*', cors());

// Public health check
app.get('/api/health', (c) => c.json({ ok: true, time: new Date().toISOString() }));

// Password-only login
app.post('/api/auth/login', async (c) => {
  const body = await c.req.json<{ password?: string }>().catch(() => ({ password: '' }));
  const input = (body.password || '').trim();
  if (input !== APP_PASSWORD) {
    return c.json({ error: 'Palavra-passe incorreta' }, 401);
  }
  return c.json({ token: AUTH_TOKEN });
});

// Auth middleware for all other /api/* routes
app.use('/api/*', async (c, next) => {
  if (c.req.path === '/api/health' || c.req.path === '/api/auth/login') {
    return next();
  }
  const header = c.req.header('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (token !== AUTH_TOKEN) {
    return c.json({ error: 'Não autorizado' }, 401);
  }
  return next();
});

// Menu endpoints
app.get('/api/menu', (c) => {
  return c.json({ menu: listMenu() });
});

app.post('/api/menu', async (c) => {
  const body = await c.req.json<{
    id?: string;
    name: string;
    category: 'quemidas' | 'bubidas';
    price: number;
    cost?: number;
  }>();

  const name = (body.name || '').trim();
  const category = body.category === 'quemidas' ? 'quemidas' : 'bubidas';
  const price = Number(body.price);
  const cost = Number(body.cost || 0);

  if (!name || Number.isNaN(price) || price < 0) {
    return c.json({ error: 'Nome e preço válidos são obrigatórios' }, 400);
  }

  const id =
    (body.id && body.id.trim()) ||
    `${name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${crypto.randomBytes(2).toString('hex')}`;

  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM menu_items').get() as {
    m: number;
  };
  const now = new Date().toISOString();

  db.prepare(
    `INSERT OR REPLACE INTO menu_items (id, name, category, price, cost, active, sort_order, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(id, name, category, price, Number.isNaN(cost) ? 0 : cost, maxOrder.m + 1, now);

  return c.json({ menu: listMenu(), createdId: id }, 201);
});

app.patch('/api/menu/:id', async (c) => {
  const id = c.req.param('id');
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) as
    | {
        id: string;
        name: string;
        category: 'quemidas' | 'bubidas';
        price: number;
        cost: number;
        active: number;
      }
    | undefined;

  if (!existing) {
    return c.json({ error: 'Item não encontrado' }, 404);
  }

  const body = await c.req.json<{
    name?: string;
    category?: 'quemidas' | 'bubidas';
    price?: number;
    cost?: number;
    active?: boolean;
  }>();

  const name = body.name !== undefined ? body.name.trim() : existing.name;
  const category =
    body.category === 'quemidas' || body.category === 'bubidas' ? body.category : existing.category;
  const price = body.price !== undefined ? Number(body.price) : existing.price;
  const cost = body.cost !== undefined ? Number(body.cost) : existing.cost;
  const active = body.active !== undefined ? (body.active ? 1 : 0) : existing.active;
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE menu_items
     SET name = ?, category = ?, price = ?, cost = ?, active = ?, updated_at = ?
     WHERE id = ?`
  ).run(name, category, price, cost, active, now, id);

  return c.json({ menu: listMenu() });
});

// Orders & batch offline sync
app.get('/api/orders', (c) => {
  return c.json({ orders: listOrders() });
});

app.patch('/api/orders/:id/void', (c) => {
  const id = c.req.param('id');
  db.prepare('UPDATE orders SET voided = 1 WHERE id = ?').run(id);
  return c.json({ ok: true, orders: listOrders() });
});

app.patch('/api/orders/:id/restore', (c) => {
  const id = c.req.param('id');
  db.prepare('UPDATE orders SET voided = 0 WHERE id = ?').run(id);
  return c.json({ ok: true, orders: listOrders() });
});

app.post('/api/sync', async (c) => {
  type SyncBody = {
    orders?: OrderPayload[];
    voidOrderIds?: string[];
    restoreOrderIds?: string[];
    menuUpserts?: Array<{
      id: string;
      name: string;
      category: 'quemidas' | 'bubidas';
      price: number;
      cost: number;
      active: boolean;
      updatedAt?: string;
    }>;
  };
  const body: SyncBody = await c.req.json<SyncBody>().catch(() => ({} as SyncBody));

  const now = new Date().toISOString();
  const syncedOrderIds: string[] = [];

  // 1. Upsert any offline menu edits/additions (last-write-wins by updatedAt)
  if (Array.isArray(body.menuUpserts) && body.menuUpserts.length > 0) {
    const getExisting = db.prepare('SELECT updated_at, sort_order FROM menu_items WHERE id = ?');
    const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM menu_items').get() as {
      m: number;
    };
    let nextSort = maxOrder.m + 1;

    const upsertStmt = db.prepare(
      `INSERT INTO menu_items (id, name, category, price, cost, active, sort_order, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         category = excluded.category,
         price = excluded.price,
         cost = excluded.cost,
         active = excluded.active,
         updated_at = excluded.updated_at`
    );

    for (const item of body.menuUpserts) {
      if (!item.id || !item.name) continue;
      const existing = getExisting.get(item.id) as
        | { updated_at: string; sort_order: number }
        | undefined;
      const incomingTime = item.updatedAt || now;
      if (existing && existing.updated_at > incomingTime) {
        continue; // Server has newer edit
      }
      upsertStmt.run(
        item.id,
        item.name.trim(),
        item.category === 'quemidas' ? 'quemidas' : 'bubidas',
        Number(item.price) || 0,
        Number(item.cost) || 0,
        item.active === false ? 0 : 1,
        existing ? existing.sort_order : nextSort++,
        incomingTime
      );
    }
  }

  // 2. Upsert offline orders idempotently (supports both new orders and edits)
  if (Array.isArray(body.orders) && body.orders.length > 0) {
    const checkOrder = db.prepare('SELECT id FROM orders WHERE id = ?');
    const insertOrder = db.prepare(
      `INSERT INTO orders (id, total, total_cost, amount_received, change_given, created_at, voided, synced_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const updateOrder = db.prepare(
      `UPDATE orders
       SET total = ?, total_cost = ?, amount_received = ?, change_given = ?, voided = ?, synced_at = ?
       WHERE id = ?`
    );
    const deleteItems = db.prepare('DELETE FROM order_items WHERE order_id = ?');
    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, menu_item_id, item_name, unit_price, unit_cost, quantity)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    for (const order of body.orders) {
      if (!order.id || !Array.isArray(order.items)) continue;
      const exists = checkOrder.get(order.id);
      if (!exists) {
        insertOrder.run(
          order.id,
          Number(order.total) || 0,
          Number(order.totalCost) || 0,
          order.amountReceived ?? null,
          order.changeGiven ?? null,
          order.createdAt || now,
          order.voided ? 1 : 0,
          now
        );
      } else {
        updateOrder.run(
          Number(order.total) || 0,
          Number(order.totalCost) || 0,
          order.amountReceived ?? null,
          order.changeGiven ?? null,
          order.voided ? 1 : 0,
          now,
          order.id
        );
        deleteItems.run(order.id);
      }
      for (const item of order.items) {
        insertItem.run(
          order.id,
          item.menuItemId,
          item.itemName,
          Number(item.unitPrice) || 0,
          Number(item.unitCost) || 0,
          Number(item.quantity) || 1
        );
      }
      syncedOrderIds.push(order.id);
    }
  }

  // 3. Apply any offline voids & restores
  if (Array.isArray(body.voidOrderIds)) {
    const voidStmt = db.prepare('UPDATE orders SET voided = 1 WHERE id = ?');
    for (const id of body.voidOrderIds) {
      voidStmt.run(id);
    }
  }
  if (Array.isArray(body.restoreOrderIds)) {
    const restoreStmt = db.prepare('UPDATE orders SET voided = 0 WHERE id = ?');
    for (const id of body.restoreOrderIds) {
      restoreStmt.run(id);
    }
  }

  return c.json({
    syncedOrderIds,
    menu: listMenu(),
    orders: listOrders(),
    serverTime: now,
  });
});

// Serve built PWA static assets if present
const publicDir = path.resolve(process.cwd(), 'public');
if (fs.existsSync(publicDir)) {
  app.use('/*', serveStatic({ root: './public' }));
  // SPA fallback
  app.get('*', (c) => {
    const indexPath = path.join(publicDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      return c.html(fs.readFileSync(indexPath, 'utf-8'));
    }
    return c.text('Not Found', 404);
  });
}

console.log(`Ls Précios POS server listening on http://0.0.0.0:${PORT}`);
serve({ fetch: app.fetch, port: PORT });
