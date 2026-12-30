export type Category = 'quemidas' | 'bubidas';

export interface MenuItem {
  id: string;
  name: string;
  category: Category;
  price: number;
  cost: number;
  active: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface OrderItem {
  menuItemId: string;
  itemName: string;
  unitPrice: number;
  unitCost: number;
  quantity: number;
}

export interface Order {
  id: string;
  total: number;
  totalCost: number;
  amountReceived: number | null;
  changeGiven: number | null;
  createdAt: string;
  voided: boolean;
  synced?: boolean;
  items: OrderItem[];
}
