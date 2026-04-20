import { apiFetch } from './api';

export type PaymentMethod = 'Cash' | 'Card' | 'UPI' | 'LoyaltyPoints';

const PAYMENT_METHOD_CODE: Record<PaymentMethod, number> = {
  Cash: 1,
  Card: 2,
  UPI: 3,
  LoyaltyPoints: 4,
};

export type DeliveryRequest = {
  recipientName: string;
  phone: string;
  addressLine: string;
  city?: string | null;
  deliveryNotes?: string | null;
};

export type CreateOrderRequest = {
  customerId?: number | null;
  warehouseId: number;
  paymentMethod: PaymentMethod;
  paidAmount: number;
  orderDiscount?: number;
  loyaltyPointsRedeemed?: number;
  notes?: string;
  requiresDelivery?: boolean;
  delivery?: DeliveryRequest;
  items: {
    productId: number;
    quantity: number;
    unitPriceOverride?: number | null;
    discountAmount?: number;
  }[];
};

export type CreateOrderResponse = {
  id: number;
  orderNumber: string;
  orderDate: string;
  totalAmount: number;
  paidAmount: number;
  changeAmount: number;
  status: string;
};

export type OrderStatusCode = 1 | 2 | 3 | 4 | 5;

export type OrderItem = {
  id: number;
  productId: number;
  productName: string;
  sku?: string | null;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  lineTotal: number;
};

export type Order = {
  id: number;
  orderNumber: string;
  orderDate: string;
  customerId?: number | null;
  customerName?: string | null;
  warehouseId: number;
  warehouseName?: string | null;
  subTotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  changeAmount: number;
  paymentMethod: number;
  status: OrderStatusCode;
  notes?: string | null;
  loyaltyPointsEarned: number;
  loyaltyPointsRedeemed: number;
  items: OrderItem[];
};

type PagedResult<T> = { items: T[]; total: number; page: number; pageSize: number };

export const ORDER_STATUS_LABEL: Record<OrderStatusCode, string> = {
  1: 'Pending',
  2: 'Completed',
  3: 'Cancelled',
  4: 'Refunded',
  5: 'Held',
};

export const ORDER_STATUS_COLOR: Record<OrderStatusCode, { bg: string; fg: string }> = {
  1: { bg: '#fef3c7', fg: '#92400e' },
  2: { bg: '#d1fae5', fg: '#065f46' },
  3: { bg: '#e2e8f0', fg: '#334155' },
  4: { bg: '#fee2e2', fg: '#991b1b' },
  5: { bg: '#dbeafe', fg: '#1e40af' },
};

export const PAYMENT_METHOD_LABEL: Record<number, string> = {
  1: 'Cash',
  2: 'Card',
  3: 'UPI',
  4: 'Loyalty points',
  5: 'Mixed',
};

export function fetchMyOrders(customerId: number, page = 1, pageSize = 20) {
  const qs = `?customerId=${customerId}&page=${page}&pageSize=${pageSize}`;
  return apiFetch<PagedResult<Order>>(`/orders${qs}`);
}

export function fetchOrder(id: number) {
  return apiFetch<Order>(`/orders/${id}`);
}

export type Warehouse = {
  id: number;
  name: string;
  location?: string | null;
  contactNumber?: string | null;
  isActive: boolean;
};

export function getDefaultWarehouse() {
  return apiFetch<Warehouse>('/warehouses/default', { auth: false });
}

export function placeOrder(req: CreateOrderRequest) {
  return apiFetch<CreateOrderResponse>('/orders', {
    method: 'POST',
    body: { ...req, paymentMethod: PAYMENT_METHOD_CODE[req.paymentMethod] },
  });
}
