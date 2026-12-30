import { useState, type FormEvent } from 'react';
import { Plus, Pencil, X, Eye, EyeOff } from 'lucide-react';
import type { Category, MenuItem } from '../types';
import { formatEuro } from '../lib/format';

interface MenuScreenProps {
  menu: MenuItem[];
  onSaveItem: (item: MenuItem) => void;
}

export function MenuScreen({ menu, onSaveItem }: MenuScreenProps) {
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [isNew, setIsNew] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('quemidas');
  const [price, setPrice] = useState('');
  const [cost, setCost] = useState('');

  function openNew() {
    setIsNew(true);
    setEditing(null);
    setName('');
    setCategory('bubidas');
    setPrice('');
    setCost('0');
  }

  function openEdit(item: MenuItem) {
    setIsNew(false);
    setEditing(item);
    setName(item.name);
    setCategory(item.category);
    setPrice(String(item.price));
    setCost(String(item.cost));
  }

  function closeModal() {
    setIsNew(false);
    setEditing(null);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    const parsedPrice = Number(price.replace(',', '.'));
    const parsedCost = Number((cost || '0').replace(',', '.'));
    if (!trimmed || Number.isNaN(parsedPrice) || parsedPrice < 0) return;

    const now = new Date().toISOString();
    const slug = `${trimmed
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${Math.random().toString(36).slice(2, 6)}`;

    const nextItem: MenuItem = editing
      ? {
          ...editing,
          name: trimmed,
          category,
          price: Number(parsedPrice.toFixed(2)),
          cost: Number((Number.isNaN(parsedCost) ? 0 : parsedCost).toFixed(2)),
          updatedAt: now,
        }
      : {
          id: slug,
          name: trimmed,
          category,
          price: Number(parsedPrice.toFixed(2)),
          cost: Number((Number.isNaN(parsedCost) ? 0 : parsedCost).toFixed(2)),
          active: true,
          sortOrder: menu.length + 100,
          updatedAt: now,
        };

    onSaveItem(nextItem);
    closeModal();
  }

  function toggleActive(item: MenuItem) {
    onSaveItem({
      ...item,
      active: !item.active,
      updatedAt: new Date().toISOString(),
    });
  }

  const quemidas = menu.filter((m) => m.category === 'quemidas');
  const bubidas = menu.filter((m) => m.category === 'bubidas');

  return (
    <div className="h-full overflow-y-auto px-3.5 py-3 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-black text-white">Menu & Custos</h2>
          <p className="text-xs text-zinc-400">
            Define o custo unitário (quanto te custa) para calcular o lucro.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="shrink-0 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Novo Item
        </button>
      </div>

      {[
        { title: 'Quemidas', list: quemidas },
        { title: 'Bubidas', list: bubidas },
      ].map((section) => (
        <div key={section.title} className="space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 px-1">
            {section.title} ({section.list.length})
          </h3>
          {section.list.map((item) => (
            <div
              key={item.id}
              className={`bg-zinc-900 border border-zinc-800 rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2 ${
                !item.active ? 'opacity-50' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-zinc-100 truncate">{item.name}</div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  Venda: <strong className="text-amber-400">{formatEuro(item.price)}</strong> ·
                  Custo: <strong className="text-zinc-200">{formatEuro(item.cost)}</strong> · Lucro:{' '}
                  <strong className="text-emerald-400">{formatEuro(item.price - item.cost)}</strong>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleActive(item)}
                  title={item.active ? 'Ocultar da caixa' : 'Mostrar na caixa'}
                  className="w-8 h-8 rounded-xl bg-zinc-800 text-zinc-300 flex items-center justify-center cursor-pointer"
                >
                  {item.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  title="Editar"
                  className="w-8 h-8 rounded-xl bg-zinc-800 text-zinc-200 flex items-center justify-center cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ))}

      {(isNew || editing) && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={closeModal}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-zinc-900 border-t sm:border border-zinc-800 rounded-t-3xl sm:rounded-3xl p-5 safe-bottom space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">
                {isNew ? 'Adicionar Item' : 'Editar Item'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Nome</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Bifana, Sumo..."
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-3 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Categoria</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['quemidas', 'bubidas'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`py-2.5 rounded-xl text-sm font-bold capitalize cursor-pointer ${
                        category === cat
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-zinc-950 border border-zinc-700 text-zinc-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Preço de Venda (€)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.05"
                    min="0"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="2.00"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-3 text-sm font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Custo Unitário (€)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.05"
                    min="0"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-3 text-sm font-bold text-white"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-base cursor-pointer"
            >
              Guardar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
