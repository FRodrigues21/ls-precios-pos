import { useCallback, useEffect, useState } from 'react';
import { BarChart3, LogOut, RefreshCw, Settings, ShoppingBag } from 'lucide-react';
import type { MenuItem, Order } from './types';
import {
  clearToken,
  getPendingCounts,
  getToken,
  loadLocalMenu,
  loadLocalOrders,
  queueMenuUpsertLocally,
  queueOrderLocally,
  queueRestoreOrderLocally,
  queueVoidOrderLocally,
  syncWithServer,
} from './lib/store';
import { LoginScreen } from './components/LoginScreen';
import { PosScreen } from './components/PosScreen';
import { StatsScreen } from './components/StatsScreen';
import { MenuScreen } from './components/MenuScreen';

type Tab = 'pos' | 'stats' | 'menu';

export function App() {
  const [authed, setAuthed] = useState<boolean>(() => Boolean(getToken()));
  const [tab, setTab] = useState<Tab>('pos');
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>(() => loadLocalMenu());
  const [orders, setOrders] = useState<Order[]>(() => loadLocalOrders());
  const [pendingCount, setPendingCount] = useState<number>(() => getPendingCounts());
  const [online, setOnline] = useState<boolean>(() => navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  const runSync = useCallback(
    async (silent = true) => {
      if (!getToken()) return;
      setSyncing(true);
      const res = await syncWithServer();
      setSyncing(false);

      if (res.unauthorized) {
        setAuthed(false);
        return;
      }

      setPendingCount(res.pendingCount);
      if (res.ok) {
        if (res.menu) setMenu(res.menu);
        if (res.orders) setOrders(res.orders);
        if (!silent) showToast('Sincronizado com sucesso!');
      } else if (!silent) {
        showToast('Sem ligação — os dados ficam guardados no telemóvel.');
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!authed) return;
    runSync(true);

    const handleOnline = () => {
      setOnline(true);
      runSync(true);
    };
    const handleOffline = () => setOnline(false);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        runSync(true);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);
    const timer = window.setInterval(() => {
      if (navigator.onLine) runSync(true);
    }, 30000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(timer);
    };
  }, [authed, runSync]);

  function handleCompleteOrder(order: Order) {
    const wasEditing = Boolean(editingOrder);
    const { orders: nextOrders, pendingCount: nextPending } = queueOrderLocally(order);
    setOrders(nextOrders);
    setPendingCount(nextPending);
    setEditingOrder(null);

    if (navigator.onLine) {
      showToast(wasEditing ? 'Pedido atualizado!' : 'Venda registada!');
      runSync(true);
    } else {
      showToast(
        wasEditing
          ? 'Alteração guardada offline (sincroniza quando houver net)'
          : 'Guardado offline (sincroniza quando houver net)'
      );
    }
    if (wasEditing) {
      setTab('stats');
    }
  }

  function handleStartEditOrder(order: Order) {
    setEditingOrder(order);
    setTab('pos');
  }

  function handleVoidOrder(orderId: string) {
    const { orders: nextOrders, pendingCount: nextPending } = queueVoidOrderLocally(orderId);
    setOrders(nextOrders);
    setPendingCount(nextPending);
    showToast('Pedido anulado');
    if (navigator.onLine) runSync(true);
  }

  function handleRestoreOrder(orderId: string) {
    const { orders: nextOrders, pendingCount: nextPending } = queueRestoreOrderLocally(orderId);
    setOrders(nextOrders);
    setPendingCount(nextPending);
    showToast('Pedido recuperado!');
    if (navigator.onLine) runSync(true);
  }

  function handleSaveMenuItem(item: MenuItem) {
    const { menu: nextMenu, pendingCount: nextPending } = queueMenuUpsertLocally(item);
    setMenu(nextMenu);
    setPendingCount(nextPending);
    showToast('Menu atualizado!');
    if (navigator.onLine) runSync(true);
  }

  function handleLogout() {
    clearToken();
    setAuthed(false);
  }

  if (!authed) {
    return (
      <LoginScreen
        onSuccess={() => {
          setAuthed(true);
        }}
      />
    );
  }

  return (
    <div className="h-dvh flex flex-col bg-zinc-950 text-zinc-100 max-w-4xl mx-auto">
      {/* Top Bar */}
      <header className="shrink-0 safe-top bg-zinc-900/90 border-b border-zinc-800 px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500 text-zinc-950 font-black text-sm flex items-center justify-center">
            LP
          </div>
          <div>
            <div className="text-sm font-black leading-tight text-white">Ls Précios</div>
            <div className="text-[11px] text-zinc-400 leading-tight">
              {tab === 'pos' ? 'Caixa' : tab === 'stats' ? 'Vendas & Lucro' : 'Menu & Custos'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => runSync(false)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
              !online || pendingCount > 0
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing
              ? 'A sync...'
              : !online
                ? pendingCount > 0
                  ? `Offline (${pendingCount})`
                  : 'Offline'
                : pendingCount > 0
                  ? `Sync (${pendingCount})`
                  : 'Sincronizado'}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title="Sair"
            className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 flex items-center justify-center cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-zinc-100 text-zinc-950 font-bold text-xs px-4 py-2 rounded-full shadow-xl whitespace-nowrap">
          {toast}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-h-0">
        {tab === 'pos' && (
          <PosScreen
            menu={menu}
            editingOrder={editingOrder}
            onCancelEdit={() => {
              setEditingOrder(null);
              setTab('stats');
            }}
            onCompleteOrder={handleCompleteOrder}
          />
        )}
        {tab === 'stats' && (
          <StatsScreen
            orders={orders}
            onEditOrder={handleStartEditOrder}
            onVoidOrder={handleVoidOrder}
            onRestoreOrder={handleRestoreOrder}
          />
        )}
        {tab === 'menu' && <MenuScreen menu={menu} onSaveItem={handleSaveMenuItem} />}
      </main>

      {/* Bottom Tab Bar */}
      <nav className="shrink-0 safe-bottom bg-zinc-900 border-t border-zinc-800 grid grid-cols-3">
        {[
          { id: 'pos' as const, label: 'Caixa', Icon: ShoppingBag },
          { id: 'stats' as const, label: 'Vendas', Icon: BarChart3 },
          { id: 'menu' as const, label: 'Menu', Icon: Settings },
        ].map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`py-2.5 flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition cursor-pointer ${
                active ? 'text-amber-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Icon className="w-5 h-5" />
              {label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
