import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_MENU } from './seed.js';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'pos.sqlite');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS menu_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('quemidas', 'bubidas')),
    price REAL NOT NULL,
    cost REAL NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 100,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    total REAL NOT NULL,
    total_cost REAL NOT NULL DEFAULT 0,
    amount_received REAL,
    change_given REAL,
    created_at TEXT NOT NULL,
    voided INTEGER NOT NULL DEFAULT 0,
    synced_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id TEXT NOT NULL,
    item_name TEXT NOT NULL,
    unit_price REAL NOT NULL,
    unit_cost REAL NOT NULL DEFAULT 0,
    quantity INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
  CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
`);

// Seed initial menu only if table is empty
const countRow = db.prepare('SELECT COUNT(*) as cnt FROM menu_items').get() as { cnt: number };
if (countRow.cnt === 0) {
  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT INTO menu_items (id, name, category, price, cost, active, sort_order, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
  );
  for (const item of INITIAL_MENU) {
    insert.run(item.id, item.name, item.category, item.price, item.cost, item.sortOrder, now);
  }
}

export interface MenuItemRow {
  id: string;
  name: string;
  category: 'quemidas' | 'bubidas';
  price: number;
  cost: number;
  active: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface OrderItemPayload {
  menuItemId: string;
  itemName: string;
  unitPrice: number;
  unitCost: number;
  quantity: number;
}

export interface OrderPayload {
  id: string;
  total: number;
  totalCost: number;
  amountReceived: number | null;
  changeGiven: number | null;
  createdAt: string;
  voided: boolean;
  items: OrderItemPayload[];
}

export function listMenu(): MenuItemRow[] {
  const rows = db
    .prepare(
      `SELECT id, name, category, price, cost, active, sort_order, updated_at
       FROM menu_items
       ORDER BY sort_order ASC, name ASC`
    )
    .all() as Array<{
    id: string;
    name: string;
    category: 'quemidas' | 'bubidas';
    price: number;
    cost: number;
    active: number;
    sort_order: number;
    updated_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category,
    price: r.price,
    cost: r.cost,
    active: Boolean(r.active),
    sortOrder: r.sort_order,
    updatedAt: r.updated_at,
  }));
}

export function listOrders(limit = 500): OrderPayload[] {
  const orders = db
    .prepare(
      `SELECT id, total, total_cost, amount_received, change_given, created_at, voided
       FROM orders
       ORDER BY created_at DESC
       LIMIT ?`
    )
    .all(limit) as Array<{
    id: string;
    total: number;
    total_cost: number;
    amount_received: number | null;
    change_given: number | null;
    created_at: string;
    voided: number;
  }>;

  const itemsStmt = db.prepare(
    `SELECT menu_item_id, item_name, unit_price, unit_cost, quantity
     FROM order_items
     WHERE order_id = ?`
  );

  return orders.map((o) => {
    const items = itemsStmt.all(o.id) as Array<{
      menu_item_id: string;
      item_name: string;
      unit_price: number;
      unit_cost: number;
      quantity: number;
    }>;
    return {
      id: o.id,
      total: o.total,
      totalCost: o.total_cost,
      amountReceived: o.amount_received,
      changeGiven: o.change_given,
      createdAt: o.created_at,
      voided: Boolean(o.voided),
      items: items.map((i) => ({
        menuItemId: i.menu_item_id,
        itemName: i.item_name,
        unitPrice: i.unit_price,
        unitCost: i.unit_cost,
        quantity: i.quantity,
      })),
    };
  });
}
