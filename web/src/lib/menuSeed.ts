import type { MenuItem } from '../types';

const SEED_TIME = '2026-01-01T00:00:00.000Z';

export const FALLBACK_MENU: MenuItem[] = [
  // Quemidas (7)
  { id: 'soupa-cenoura', name: 'Soupa / creme de cenoura', category: 'quemidas', price: 2.0, cost: 0, active: true, sortOrder: 1, updatedAt: SEED_TIME },
  { id: 'feijoada', name: 'Feijoada strasmuntana', category: 'quemidas', price: 4.0, cost: 0, active: true, sortOrder: 2, updatedAt: SEED_TIME },
  { id: 'tostas-tabafeia', name: 'Tostas de tabafeia i queiso', category: 'quemidas', price: 4.5, cost: 0, active: true, sortOrder: 3, updatedAt: SEED_TIME },
  { id: 'waffles-simples', name: 'Waffles simples', category: 'quemidas', price: 3.5, cost: 0, active: true, sortOrder: 4, updatedAt: SEED_TIME },
  { id: 'waffles-nutela', name: 'Waffles cun nutela', category: 'quemidas', price: 4.0, cost: 0, active: true, sortOrder: 5, updatedAt: SEED_TIME },
  { id: 'arroc-doce', name: 'Arroç doce', category: 'quemidas', price: 2.0, cost: 0, active: true, sortOrder: 6, updatedAt: SEED_TIME },
  { id: 'bolho-fatie', name: 'Bolho a la fatie', category: 'quemidas', price: 2.0, cost: 0, active: true, sortOrder: 7, updatedAt: SEED_TIME },

  // Bubidas (14)
  { id: 'fino', name: 'Fino', category: 'bubidas', price: 1.5, cost: 0, active: true, sortOrder: 10, updatedAt: SEED_TIME },
  { id: 'sidra', name: 'Sidra', category: 'bubidas', price: 2.0, cost: 0, active: true, sortOrder: 11, updatedAt: SEED_TIME },
  { id: 'bino-caliente', name: 'Bino caliente', category: 'bubidas', price: 2.0, cost: 0, active: true, sortOrder: 12, updatedAt: SEED_TIME },
  { id: 'bino-normal', name: 'Bino normal', category: 'bubidas', price: 1.0, cost: 0, active: true, sortOrder: 13, updatedAt: SEED_TIME },
  { id: 'cafe', name: 'Café', category: 'bubidas', price: 1.0, cost: 0, active: true, sortOrder: 14, updatedAt: SEED_TIME },
  { id: 'bino-porto', name: 'Copico de bino de l Porto', category: 'bubidas', price: 1.5, cost: 0, active: true, sortOrder: 15, updatedAt: SEED_TIME },
  { id: 'copo-beiron', name: 'Copo de Beiron', category: 'bubidas', price: 3.0, cost: 0, active: true, sortOrder: 16, updatedAt: SEED_TIME },
  { id: 'ginginha-choclate', name: 'Ginginha an copo de choclate', category: 'bubidas', price: 2.5, cost: 0, active: true, sortOrder: 17, updatedAt: SEED_TIME },
  { id: 'iced-tea', name: 'Iced Tea lhimon/pêssego de lhata', category: 'bubidas', price: 2.0, cost: 0, active: true, sortOrder: 18, updatedAt: SEED_TIME },
  { id: 'sumo-lhata', name: 'Sumo lharanja/ananás de lhata', category: 'bubidas', price: 2.0, cost: 0, active: true, sortOrder: 19, updatedAt: SEED_TIME },
  { id: 'coca-cola', name: 'Coca cola de lhata', category: 'bubidas', price: 2.0, cost: 0, active: true, sortOrder: 20, updatedAt: SEED_TIME },
  { id: 'auga-piedras', name: 'Auga de las piedras', category: 'bubidas', price: 1.2, cost: 0, active: true, sortOrder: 21, updatedAt: SEED_TIME },
  { id: 'auga-piedras-lhimon', name: 'Auga de las piedras lhimon', category: 'bubidas', price: 1.5, cost: 0, active: true, sortOrder: 22, updatedAt: SEED_TIME },
  { id: 'auga', name: 'Auga', category: 'bubidas', price: 1.0, cost: 0, active: true, sortOrder: 23, updatedAt: SEED_TIME },
];
