import { useEffect, useMemo, useState } from 'react';
import { Minus, Trash2, X, Check } from 'lucide-react';
import type { Category, MenuItem, Order, OrderItem } from '../types';
import { formatEuro, formatTime } from '../lib/format';

interface PosScreenProps {
  menu: MenuItem[];
  editingOrder: Order | null;
  onCancelEdit: () => void;
  onCompleteOrder: (order: Order) => void;
}

export function PosScreen({
  menu,
  editingOrder,
  onCancelEdit,
  onCompleteOrder,
}: PosScreenProps) {
  const [category, setCategory] = useState<Category>('quemidas');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receivedRaw, setReceivedRaw] = useState('');

  useEffect(() => {
    if (!editingOrder) return;
    const nextCart: Record<string, number> = {};
    for (const item of editingOrder.items) {
      nextCart[item.menuItemId] = (nextCart[item.menuItemId] || 0) + item.quantity;
    }
    setCart(nextCart);
    setReceivedRaw(editingOrder.amountReceived !== null ? String(editingOrder.amountReceived) : '');
    setCheckoutOpen(false);
  }, [editingOrder]);

  const activeMenu = useMemo(() => menu.filter((m) => m.active), [menu]);
  const quemidasCount = useMemo(
    () => activeMenu.filter((m) => m.category === 'quemidas').length,
    [activeMenu]
  );
  const bubidasCount = useMemo(
    () => activeMenu.filter((m) => m.category === 'bubidas').length,
    [activeMenu]
  );
  const visibleItems = useMemo(
    () => activeMenu.filter((m) => m.category === category),
    [activeMenu, category]
  );

  const cartLines = useMemo(() => {
    const lines: Array<{ item: MenuItem; qty: number }> = [];
    for (const [id, qty] of Object.entries(cart)) {
      if (qty <= 0) continue;
      const item = menu.find((m) => m.id === id);
      if (item) lines.push({ item, qty });
    }
    return lines;
  }, [cart, menu]);

  const totalCount = useMemo(
    () => cartLines.reduce((acc, l) => acc + l.qty, 0),
    [cartLines]
  );
  const totalAmount = useMemo(
    () => cartLines.reduce((acc, l) => acc + l.item.price * l.qty, 0),
    [cartLines]
  );
  const totalCost = useMemo(
    () => cartLines.reduce((acc, l) => acc + l.item.cost * l.qty, 0),
    [cartLines]
  );

  function addItem(id: string) {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  }

  function removeOne(id: string) {
    setCart((prev) => {
      const nextQty = (prev[id] || 0) - 1;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: nextQty };
    });
  }

  function clearCart() {
    setCart({});
  }

  const parsedReceived = receivedRaw.trim() === '' ? null : Number(receivedRaw.replace(',', '.'));
  const validReceived =
    parsedReceived !== null && !Number.isNaN(parsedReceived) && parsedReceived >= 0
      ? parsedReceived
      : null;
  const changeDiff = validReceived !== null ? validReceived - totalAmount : null;

  function confirmOrder() {
    if (cartLines.length === 0) return;

    const items: OrderItem[] = cartLines.map(({ item, qty }) => ({
      menuItemId: item.id,
      itemName: item.name,
      unitPrice: item.price,
      unitCost: item.cost,
      quantity: qty,
    }));

    const order: Order = {
      id:
        editingOrder?.id ||
        (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
      total: Number(totalAmount.toFixed(2)),
      totalCost: Number(totalCost.toFixed(2)),
      amountReceived: validReceived !== null ? Number(validReceived.toFixed(2)) : null,
      changeGiven:
        changeDiff !== null && changeDiff >= -0.001
          ? Number(Math.max(0, changeDiff).toFixed(2))
          : null,
      createdAt: editingOrder?.createdAt || new Date().toISOString(),
      voided: false,
      synced: false,
      items,
    };

    onCompleteOrder(order);
    setCart({});
    setReceivedRaw('');
    setCheckoutOpen(false);
  }

  return (
    <div className="flex flex-col h-full">
      {editingOrder && (
        <div className="shrink-0 bg-amber-500/15 border-b border-amber-500/30 px-3.5 py-2 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-amber-300">
            A editar pedido das {formatTime(editingOrder.createdAt)}
          </span>
          <button
            type="button"
            onClick={() => {
              setCart({});
              setReceivedRaw('');
              onCancelEdit();
            }}
            className="text-xs font-bold text-zinc-300 hover:text-white bg-zinc-900/80 border border-zinc-700 px-2.5 py-1 rounded-lg cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Category Selector */}
      <div className="px-3.5 pt-3 pb-2 flex gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setCategory('quemidas')}
          className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-sm transition cursor-pointer ${
            category === 'quemidas'
              ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20'
              : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:bg-zinc-800'
          }`}
        >
          Quemidas ({quemidasCount})
        </button>
        <button
          type="button"
          onClick={() => setCategory('bubidas')}
          className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-sm transition cursor-pointer ${
            category === 'bubidas'
              ? 'bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20'
              : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:bg-zinc-800'
          }`}
        >
          Bubidas ({bubidasCount})
        </button>
      </div>

      {/* Menu Grid */}
      <div className="flex-1 overflow-y-auto px-3.5 py-2">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pb-4">
          {visibleItems.map((item) => {
            const qty = cart[item.id] || 0;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => addItem(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    addItem(item.id);
                  }
                }}
                className={`relative rounded-2xl p-3.5 flex flex-col justify-between min-h-[96px] select-none transition active:scale-[0.97] cursor-pointer border ${
                  qty > 0
                    ? 'bg-amber-500/15 border-amber-500 shadow-sm shadow-amber-500/10'
                    : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {qty > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[26px] h-[26px] px-1.5 rounded-full bg-amber-500 text-zinc-950 font-black text-xs flex items-center justify-center shadow-md">
                    {qty}
                  </span>
                )}

                <span className="text-[13px] font-bold leading-snug text-zinc-100 pr-4">
                  {item.name}
                </span>

                <div className="flex items-center justify-between mt-3">
                  <span className="text-sm font-black text-amber-400">
                    {formatEuro(item.price)}
                  </span>

                  {qty > 0 && (
                    <button
                      type="button"
                      aria-label={`Remover 1 ${item.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        removeOne(item.id);
                      }}
                      className="w-8 h-8 rounded-xl bg-zinc-950/90 border border-zinc-700 text-zinc-200 flex items-center justify-center active:scale-90 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Cart Bar */}
      <div className="shrink-0 border-t border-zinc-800 bg-zinc-900/95 backdrop-blur px-3.5 py-3">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold text-zinc-400">
            {totalCount === 0
              ? 'Toque nos itens para começar'
              : totalCount === 1
                ? '1 item selecionado'
                : `${totalCount} itens selecionados`}
          </span>
          <span className="text-2xl font-black tracking-tight text-white">
            {formatEuro(totalAmount)}
          </span>
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={clearCart}
            disabled={totalCount === 0}
            className="px-4 py-3.5 rounded-xl bg-zinc-800 text-zinc-300 disabled:opacity-40 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Limpar
          </button>
          <button
            type="button"
            onClick={() => {
              if (!editingOrder) setReceivedRaw('');
              setCheckoutOpen(true);
            }}
            disabled={totalCount === 0}
            className="flex-1 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] disabled:opacity-40 text-zinc-950 font-black text-base transition cursor-pointer"
          >
            {editingOrder
              ? `Guardar Alterações · ${formatEuro(totalAmount)}`
              : `Cobrar ${totalCount > 0 ? `· ${formatEuro(totalAmount)}` : ''}`}
          </button>
        </div>
      </div>

      {/* Checkout & Change (Troco) Modal */}
      {checkoutOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setCheckoutOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-zinc-900 border-t sm:border border-zinc-800 rounded-t-3xl sm:rounded-3xl p-5 safe-bottom max-h-[90dvh] flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-white">
                {editingOrder ? 'Guardar Pedido Editado' : 'Finalizar Pedido'}
              </h2>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Order Summary */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 max-h-40 overflow-y-auto space-y-1.5">
              {cartLines.map(({ item, qty }) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="text-zinc-300">
                    <strong className="text-amber-400">{qty}×</strong> {item.name}
                  </span>
                  <span className="font-bold text-white shrink-0 ml-2">
                    {formatEuro(item.price * qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-baseline justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Total a Pagar
              </span>
              <span className="text-3xl font-black text-white">{formatEuro(totalAmount)}</span>
            </div>

            {/* Optional Change Calculator */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-zinc-400">
                Valor recebido (opcional — calcula o troco)
              </label>

              <div className="grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onClick={() => setReceivedRaw(totalAmount.toFixed(2))}
                  className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-100 cursor-pointer"
                >
                  Exato
                </button>
                {[5, 10, 20, 50].map((bill) => (
                  <button
                    key={bill}
                    type="button"
                    onClick={() => setReceivedRaw(String(bill))}
                    className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      receivedRaw === String(bill)
                        ? 'bg-amber-500 text-zinc-950'
                        : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100'
                    }`}
                  >
                    {bill} €
                  </button>
                ))}
              </div>

              <input
                type="number"
                inputMode="decimal"
                step="0.10"
                min="0"
                value={receivedRaw}
                onChange={(e) => setReceivedRaw(e.target.value)}
                placeholder="Outro valor recebido (€)..."
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-3 text-base font-bold text-white placeholder:text-zinc-500"
              />

              <div
                className={`flex items-center justify-between px-4 py-3 rounded-2xl border ${
                  changeDiff !== null && changeDiff >= -0.001
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : changeDiff !== null && changeDiff < -0.001
                      ? 'bg-rose-500/10 border-rose-500/40'
                      : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Troco a dar
                </span>
                {changeDiff === null ? (
                  <span className="text-lg font-black text-zinc-500">—</span>
                ) : changeDiff >= -0.001 ? (
                  <span className="text-2xl font-black text-emerald-400">
                    {formatEuro(Math.max(0, changeDiff))}
                  </span>
                ) : (
                  <span className="text-sm font-bold text-rose-400">
                    Faltam {formatEuro(Math.abs(changeDiff))}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={confirmOrder}
              className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-zinc-950 font-black text-base flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Check className="w-5 h-5 stroke-[3]" />
              {editingOrder ? 'Guardar Alterações' : 'Confirmar Venda'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
