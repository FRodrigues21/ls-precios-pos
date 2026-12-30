import { useMemo, useState } from 'react';
import { Ban, ChevronDown, ChevronRight, Cloud, CloudOff, Pencil, RotateCcw } from 'lucide-react';
import type { Order } from '../types';
import { formatEuro, formatTime, isToday } from '../lib/format';

interface StatsScreenProps {
  orders: Order[];
  onEditOrder: (order: Order) => void;
  onVoidOrder: (orderId: string) => void;
  onRestoreOrder: (orderId: string) => void;
}

export function StatsScreen({
  orders,
  onEditOrder,
  onVoidOrder,
  onRestoreOrder,
}: StatsScreenProps) {
  const [range, setRange] = useState<'today' | 'all'>('today');
  const [tab, setTab] = useState<'items' | 'history'>('items');
  const [showVoided, setShowVoided] = useState(false);

  const filtered = useMemo(() => {
    return orders.filter((o) => (range === 'today' ? isToday(o.createdAt) : true));
  }, [orders, range]);

  const activeOrders = useMemo(() => filtered.filter((o) => !o.voided), [filtered]);
  const voidedOrders = useMemo(() => filtered.filter((o) => o.voided), [filtered]);

  const totalRevenue = useMemo(
    () => activeOrders.reduce((s, o) => s + o.total, 0),
    [activeOrders]
  );
  const totalCost = useMemo(
    () => activeOrders.reduce((s, o) => s + (o.totalCost || 0), 0),
    [activeOrders]
  );
  const totalProfit = totalRevenue - totalCost;

  const salesByItem = useMemo(() => {
    const map = new Map<
      string,
      { name: string; qty: number; revenue: number; profit: number }
    >();
    for (const order of activeOrders) {
      for (const item of order.items) {
        const prev = map.get(item.menuItemId) || {
          name: item.itemName,
          qty: 0,
          revenue: 0,
          profit: 0,
        };
        prev.qty += item.quantity;
        prev.revenue += item.unitPrice * item.quantity;
        prev.profit += (item.unitPrice - (item.unitCost || 0)) * item.quantity;
        map.set(item.menuItemId, prev);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [activeOrders]);

  return (
    <div className="h-full overflow-y-auto px-3.5 py-3 space-y-4">
      {/* Range filter */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setRange('today')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            range === 'today'
              ? 'bg-zinc-100 text-zinc-950'
              : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
          }`}
        >
          Hoje
        </button>
        <button
          type="button"
          onClick={() => setRange('all')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            range === 'all'
              ? 'bg-zinc-100 text-zinc-950'
              : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
          }`}
        >
          Todo o Histórico
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5">
          <div className="text-xs font-semibold text-zinc-400">Faturação</div>
          <div className="text-2xl font-black text-white mt-1">{formatEuro(totalRevenue)}</div>
          <div className="text-[11px] text-zinc-500 mt-1">
            {activeOrders.length} {activeOrders.length === 1 ? 'pedido' : 'pedidos'}
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5">
          <div className="text-xs font-semibold text-zinc-400">Lucro Estimado</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            {formatEuro(totalProfit)}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            Custos: {formatEuro(totalCost)}
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex border-b border-zinc-800">
        <button
          type="button"
          onClick={() => setTab('items')}
          className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider border-b-2 cursor-pointer ${
            tab === 'items'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-500'
          }`}
        >
          Vendas por Item ({salesByItem.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider border-b-2 cursor-pointer ${
            tab === 'history'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-500'
          }`}
        >
          Pedidos ({activeOrders.length})
        </button>
      </div>

      {tab === 'items' ? (
        salesByItem.length === 0 ? (
          <div className="text-center py-10 text-sm text-zinc-500">
            Ainda não há vendas registadas neste período.
          </div>
        ) : (
          <div className="space-y-2 pb-4">
            {salesByItem.map((row) => (
              <div
                key={row.name}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl px-3.5 py-3 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-bold text-zinc-100">{row.name}</div>
                  <div className="text-xs text-zinc-400">{row.qty} un. vendidas</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-white">{formatEuro(row.revenue)}</div>
                  <div className="text-xs font-bold text-emerald-400">
                    +{formatEuro(row.profit)} lucro
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeOrders.length === 0 && voidedOrders.length === 0 ? (
        <div className="text-center py-10 text-sm text-zinc-500">Sem pedidos registados.</div>
      ) : (
        <div className="space-y-3 pb-4">
          {activeOrders.length === 0 ? (
            <div className="text-center py-6 text-sm text-zinc-500">Sem pedidos ativos.</div>
          ) : (
            <div className="space-y-2.5">
              {activeOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span className="font-bold text-zinc-200">{formatTime(order.createdAt)}</span>
                      {order.synced ? (
                        <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <CloudOff className="w-3.5 h-3.5 text-amber-400" />
                      )}
                    </div>
                    <span className="text-base font-black text-white">
                      {formatEuro(order.total)}
                    </span>
                  </div>

                  <div className="text-xs text-zinc-400 space-y-0.5">
                    {order.items.map((it, idx) => (
                      <div key={idx}>
                        {it.quantity}× {it.itemName}
                      </div>
                    ))}
                  </div>

                  {order.amountReceived !== null && (
                    <div className="text-[11px] text-zinc-500">
                      Recebido: {formatEuro(order.amountReceived)} · Troco:{' '}
                      {formatEuro(order.changeGiven || 0)}
                    </div>
                  )}

                  <div className="flex items-center gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditOrder(order)}
                      className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Anular este pedido?')) {
                          onVoidOrder(order.id);
                        }
                      }}
                      className="text-xs font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      Anular pedido
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {voidedOrders.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowVoided((v) => !v)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-zinc-900/70 border border-zinc-800 text-xs font-bold text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {showVoided ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                  Pedidos anulados ({voidedOrders.length})
                </span>
                <span className="text-[11px] text-zinc-500">
                  {showVoided ? 'Esconder' : 'Mostrar'}
                </span>
              </button>

              {showVoided && (
                <div className="space-y-2 mt-2">
                  {voidedOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-zinc-900/60 border border-rose-500/25 rounded-2xl p-3.5 space-y-2 opacity-80"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-zinc-400">
                          <span className="font-bold text-zinc-300">
                            {formatTime(order.createdAt)}
                          </span>
                          <span className="text-rose-400 font-bold uppercase text-[10px]">
                            Anulado
                          </span>
                        </div>
                        <span className="text-sm font-black text-zinc-400 line-through">
                          {formatEuro(order.total)}
                        </span>
                      </div>

                      <div className="text-xs text-zinc-500 space-y-0.5">
                        {order.items.map((it, idx) => (
                          <div key={idx}>
                            {it.quantity}× {it.itemName}
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => onRestoreOrder(order.id)}
                        className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 pt-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Recuperar pedido
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
