export type OrderStatus = 'to-pack' | 'packed' | 'dispatched' | 'delivered';

export interface OrderItem {
  productId: string;
  quantity: number;
}

export interface Order {
  id: number;
  customerId: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  status: OrderStatus;
  items: OrderItem[];
}
