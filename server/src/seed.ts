export interface SeedMenuItem {
  id: string;
  name: string;
  category: 'quemidas' | 'bubidas';
  price: number;
  cost: number;
  sortOrder: number;
}

export const INITIAL_MENU: SeedMenuItem[] = [
  // Quemidas (7)
  { id: 'soupa-cenoura', name: 'Soupa / creme de cenoura', category: 'quemidas', price: 2.0, cost: 0, sortOrder: 1 },
  { id: 'feijoada', name: 'Feijoada strasmuntana', category: 'quemidas', price: 4.0, cost: 0, sortOrder: 2 },
  { id: 'tostas-tabafeia', name: 'Tostas de tabafeia i queiso', category: 'quemidas', price: 4.5, cost: 0, sortOrder: 3 },
  { id: 'waffles-simples', name: 'Waffles simples', category: 'quemidas', price: 3.5, cost: 0, sortOrder: 4 },
  { id: 'waffles-nutela', name: 'Waffles cun nutela', category: 'quemidas', price: 4.0, cost: 0, sortOrder: 5 },
  { id: 'arroc-doce', name: 'Arroç doce', category: 'quemidas', price: 2.0, cost: 0, sortOrder: 6 },
  { id: 'bolho-fatie', name: 'Bolho a la fatie', category: 'quemidas', price: 2.0, cost: 0, sortOrder: 7 },

  // Bubidas (14)
  { id: 'fino', name: 'Fino', category: 'bubidas', price: 1.5, cost: 0, sortOrder: 10 },
  { id: 'sidra', name: 'Sidra', category: 'bubidas', price: 2.0, cost: 0, sortOrder: 11 },
  { id: 'bino-caliente', name: 'Bino caliente', category: 'bubidas', price: 2.0, cost: 0, sortOrder: 12 },
  { id: 'bino-normal', name: 'Bino normal', category: 'bubidas', price: 1.0, cost: 0, sortOrder: 13 },
  { id: 'cafe', name: 'Café', category: 'bubidas', price: 1.0, cost: 0, sortOrder: 14 },
  { id: 'bino-porto', name: 'Copico de bino de l Porto', category: 'bubidas', price: 1.5, cost: 0, sortOrder: 15 },
  { id: 'copo-beiron', name: 'Copo de Beiron', category: 'bubidas', price: 3.0, cost: 0, sortOrder: 16 },
  { id: 'ginginha-choclate', name: 'Ginginha an copo de choclate', category: 'bubidas', price: 2.5, cost: 0, sortOrder: 17 },
  { id: 'iced-tea', name: 'Iced Tea lhimon/pêssego de lhata', category: 'bubidas', price: 2.0, cost: 0, sortOrder: 18 },
  { id: 'sumo-lhata', name: 'Sumo lharanja/ananás de lhata', category: 'bubidas', price: 2.0, cost: 0, sortOrder: 19 },
  { id: 'coca-cola', name: 'Coca cola de lhata', category: 'bubidas', price: 2.0, cost: 0, sortOrder: 20 },
  { id: 'auga-piedras', name: 'Auga de las piedras', category: 'bubidas', price: 1.2, cost: 0, sortOrder: 21 },
  { id: 'auga-piedras-lhimon', name: 'Auga de las piedras lhimon', category: 'bubidas', price: 1.5, cost: 0, sortOrder: 22 },
  { id: 'auga', name: 'Auga', category: 'bubidas', price: 1.0, cost: 0, sortOrder: 23 },
];
