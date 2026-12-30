import { Capacitor } from '@capacitor/core';
import type { MenuItem, Order } from '../types';
import { FALLBACK_MENU } from './menuSeed';

const KEYS = {
  TOKEN: 'lsp_auth_token',
  MENU: 'lsp_menu_v1',
  ORDERS: 'lsp_orders_v1',
  PENDING_ORDERS: 'lsp_pending_orders_v1',
  PENDING_VOIDS: 'lsp_pending_voids_v1',
  PENDING_RESTORES: 'lsp_pending_restores_v1',
  PENDING_MENU: 'lsp_pending_menu_v1',
  LAST_SYNC: 'lsp_last_sync_v1',
};

// Default API URL for native iOS app; empty string (same origin) for web/PWA
const DEFAULT_NATIVE_API = import.meta.env.VITE_API_URL || 'https://martinho.localo.work';

export function getApiBase(): string {
  if (Capacitor.isNativePlatform()) {
    return DEFAULT_NATIVE_API.replace(/\/$/, '');
  }
  return (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Precomputed SHA-256 of "ls-precios-pos::martinho" for offline unlock
const OFFLINE_PASSWORD_SALT = 'ls-precios-pos::';
const OFFLINE_EXPECTED_HASH = 'martinho';

export function getToken(): string | null {
  return localStorage.getItem(KEYS.TOKEN);
}

export function clearToken(): void {
  localStorage.removeItem(KEYS.TOKEN);
}

export async function loginWithPassword(password: string): Promise<{ ok: boolean; error?: string }> {
  const trimmed = password.trim();
  if (!trimmed) return { ok: false, error: 'Introduz a palavra-passe' };

  // Try online login first
  try {
    const res = await fetch(`${getApiBase()}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: trimmed }),
    });
    if (res.ok) {
      const data = (await res.json()) as { token: string };
      localStorage.setItem(KEYS.TOKEN, data.token);
      return { ok: true };
    }
    if (res.status === 401) {
      return { ok: false, error: 'Palavra-passe incorreta' };
    }
  } catch {
    // Offline fallback below
  }

  // Offline fallback: verify locally so a device without net can still open Caixa
  if (trimmed === OFFLINE_EXPECTED_HASH) {
    const token = await sha256Hex(`${OFFLINE_PASSWORD_SALT}${trimmed}`);
    localStorage.setItem(KEYS.TOKEN, token);
    return { ok: true };
  }

  return { ok: false, error: 'Palavra-passe incorreta (ou sem ligação)' };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadLocalMenu(): MenuItem[] {
  const stored = readJson<MenuItem[] | null>(KEYS.MENU, null);
  if (!stored || stored.length === 0) {
    writeJson(KEYS.MENU, FALLBACK_MENU);
    return FALLBACK_MENU;
  }
  return stored;
}

export function saveLocalMenu(menu: MenuItem[]): void {
  writeJson(KEYS.MENU, menu);
}

export function loadLocalOrders(): Order[] {
  return readJson<Order[]>(KEYS.ORDERS, []);
}

export function saveLocalOrders(orders: Order[]): void {
  writeJson(KEYS.ORDERS, orders);
}

export function getPendingCounts(): number {
  const pOrders = readJson<Order[]>(KEYS.PENDING_ORDERS, []);
  const pVoids = readJson<string[]>(KEYS.PENDING_VOIDS, []);
  const pRestores = readJson<string[]>(KEYS.PENDING_RESTORES, []);
  const pMenu = readJson<MenuItem[]>(KEYS.PENDING_MENU, []);
  return pOrders.length + pVoids.length + pRestores.length + pMenu.length;
}

export function getLastSyncTime(): string | null {
  return localStorage.getItem(KEYS.LAST_SYNC);
}

export function queueOrderLocally(order: Order): { orders: Order[]; pendingCount: number } {
  const localOrders = loadLocalOrders();
  const exists = localOrders.some((o) => o.id === order.id);
  const nextOrders = exists
    ? localOrders.map((o) => (o.id === order.id ? { ...order, synced: false } : o))
    : [{ ...order, synced: false }, ...localOrders];
  saveLocalOrders(nextOrders);

  const pending = readJson<Order[]>(KEYS.PENDING_ORDERS, []).filter((o) => o.id !== order.id);
  writeJson(KEYS.PENDING_ORDERS, [...pending, order]);

  return { orders: nextOrders, pendingCount: getPendingCounts() };
}

export function queueVoidOrderLocally(orderId: string): { orders: Order[]; pendingCount: number } {
  const localOrders = loadLocalOrders().map((o) =>
    o.id === orderId ? { ...o, voided: true } : o
  );
  saveLocalOrders(localOrders);

  const pendingRestores = readJson<string[]>(KEYS.PENDING_RESTORES, []).filter(
    (id) => id !== orderId
  );
  writeJson(KEYS.PENDING_RESTORES, pendingRestores);

  const pendingVoids = readJson<string[]>(KEYS.PENDING_VOIDS, []);
  if (!pendingVoids.includes(orderId)) {
    writeJson(KEYS.PENDING_VOIDS, [...pendingVoids, orderId]);
  }

  return { orders: localOrders, pendingCount: getPendingCounts() };
}

export function queueRestoreOrderLocally(orderId: string): { orders: Order[]; pendingCount: number } {
  const localOrders = loadLocalOrders().map((o) =>
    o.id === orderId ? { ...o, voided: false } : o
  );
  saveLocalOrders(localOrders);

  const pendingVoids = readJson<string[]>(KEYS.PENDING_VOIDS, []).filter((id) => id !== orderId);
  writeJson(KEYS.PENDING_VOIDS, pendingVoids);

  const pendingRestores = readJson<string[]>(KEYS.PENDING_RESTORES, []);
  if (!pendingRestores.includes(orderId)) {
    writeJson(KEYS.PENDING_RESTORES, [...pendingRestores, orderId]);
  }

  return { orders: localOrders, pendingCount: getPendingCounts() };
}

export function queueMenuUpsertLocally(item: MenuItem): { menu: MenuItem[]; pendingCount: number } {
  const currentMenu = loadLocalMenu();
  const exists = currentMenu.some((m) => m.id === item.id);
  const nextMenu = exists
    ? currentMenu.map((m) => (m.id === item.id ? item : m))
    : [...currentMenu, item];
  saveLocalMenu(nextMenu);

  const pendingMenu = readJson<MenuItem[]>(KEYS.PENDING_MENU, []);
  const nextPending = [
    ...pendingMenu.filter((m) => m.id !== item.id),
    item,
  ];
  writeJson(KEYS.PENDING_MENU, nextPending);

  return { menu: nextMenu, pendingCount: getPendingCounts() };
}

export async function syncWithServer(): Promise<{
  ok: boolean;
  menu?: MenuItem[];
  orders?: Order[];
  pendingCount: number;
  unauthorized?: boolean;
}> {
  const token = getToken();
  if (!token) return { ok: false, pendingCount: getPendingCounts(), unauthorized: true };

  const pendingOrders = readJson<Order[]>(KEYS.PENDING_ORDERS, []);
  const pendingVoids = readJson<string[]>(KEYS.PENDING_VOIDS, []);
  const pendingRestores = readJson<string[]>(KEYS.PENDING_RESTORES, []);
  const pendingMenu = readJson<MenuItem[]>(KEYS.PENDING_MENU, []);

  try {
    const res = await fetch(`${getApiBase()}/api/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        orders: pendingOrders,
        voidOrderIds: pendingVoids,
        restoreOrderIds: pendingRestores,
        menuUpserts: pendingMenu,
      }),
    });

    if (res.status === 401) {
      clearToken();
      return { ok: false, pendingCount: getPendingCounts(), unauthorized: true };
    }
    if (!res.ok) {
      return { ok: false, pendingCount: getPendingCounts() };
    }

    const data = (await res.json()) as {
      syncedOrderIds: string[];
      menu: MenuItem[];
      orders: Order[];
      serverTime: string;
    };

    // Remove synced items from outbox
    const syncedSet = new Set(data.syncedOrderIds || []);
    const remainingOrders = readJson<Order[]>(KEYS.PENDING_ORDERS, []).filter(
      (o) => !syncedSet.has(o.id)
    );
    writeJson(KEYS.PENDING_ORDERS, remainingOrders);

    const syncedVoidSet = new Set(pendingVoids);
    const remainingVoids = readJson<string[]>(KEYS.PENDING_VOIDS, []).filter(
      (id) => !syncedVoidSet.has(id)
    );
    writeJson(KEYS.PENDING_VOIDS, remainingVoids);

    const syncedRestoreSet = new Set(pendingRestores);
    const remainingRestores = readJson<string[]>(KEYS.PENDING_RESTORES, []).filter(
      (id) => !syncedRestoreSet.has(id)
    );
    writeJson(KEYS.PENDING_RESTORES, remainingRestores);

    const syncedMenuIds = new Set(pendingMenu.map((m) => `${m.id}::${m.updatedAt}`));
    const remainingMenu = readJson<MenuItem[]>(KEYS.PENDING_MENU, []).filter(
      (m) => !syncedMenuIds.has(`${m.id}::${m.updatedAt}`)
    );
    writeJson(KEYS.PENDING_MENU, remainingMenu);

    // Merge server state with any new items added during the request
    const serverOrders = data.orders.map((o) => ({ ...o, synced: true }));
    const serverOrderIds = new Set(serverOrders.map((o) => o.id));
    const mergedOrders = [
      ...remainingOrders
        .filter((o) => !serverOrderIds.has(o.id))
        .map((o) => ({ ...o, synced: false })),
      ...serverOrders,
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    saveLocalMenu(data.menu);
    saveLocalOrders(mergedOrders);
    localStorage.setItem(KEYS.LAST_SYNC, data.serverTime || new Date().toISOString());

    return {
      ok: true,
      menu: data.menu,
      orders: mergedOrders,
      pendingCount: getPendingCounts(),
    };
  } catch {
    return { ok: false, pendingCount: getPendingCounts() };
  }
}
