import { apiFetch, ApiError } from './api';
import type { OrderItem } from './orders';

export type DeliveryStatusCode = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type Delivery = {
  id: number;
  orderId: number;
  orderNumber: string;
  orderDate: string;
  orderTotal: number;
  riderId?: number | null;
  riderName?: string | null;
  riderPhone?: string | null;
  customerId?: number | null;
  customerName?: string | null;
  status: DeliveryStatusCode;
  recipientName: string;
  phone: string;
  addressLine: string;
  city?: string | null;
  deliveryNotes?: string | null;
  waitingSince?: string | null;
  assignedAt?: string | null;
  acceptedAt?: string | null;
  outForDeliveryAt?: string | null;
  estimatedDeliveryAt?: string | null;
  deliveredAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  createdAt: string;
  items?: OrderItem[];
};

export const DELIVERY_STATUS_LABEL: Record<DeliveryStatusCode, string> = {
  1: 'Placed',
  2: 'Received',
  3: 'Confirmed',
  4: 'Assigned',
  5: 'Waiting',
  6: 'Out for delivery',
  7: 'Delivered',
  8: 'Completed',
  9: 'Cancelled',
};

export const DELIVERY_STATUS_COLOR: Record<DeliveryStatusCode, { bg: string; fg: string }> = {
  1: { bg: '#f1f5f9', fg: '#334155' },
  2: { bg: '#e0f2fe', fg: '#075985' },
  3: { bg: '#e0e7ff', fg: '#3730a3' },
  4: { bg: '#fef3c7', fg: '#92400e' },
  5: { bg: '#fef3c7', fg: '#92400e' },
  6: { bg: '#dbeafe', fg: '#1e40af' },
  7: { bg: '#d1fae5', fg: '#065f46' },
  8: { bg: '#ecfdf5', fg: '#047857' },
  9: { bg: '#ffe4e6', fg: '#9f1239' },
};

export async function fetchDeliveryByOrder(orderId: number): Promise<Delivery | null> {
  try {
    return await apiFetch<Delivery>(`/deliveries/by-order/${orderId}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

type PagedResult<T> = { items: T[]; total: number; page: number; pageSize: number };

export function fetchDeliveries(params: {
  status?: DeliveryStatusCode;
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const qs = new URLSearchParams();
  if (params.status) qs.set('status', String(params.status));
  if (params.search) qs.set('search', params.search);
  qs.set('page', String(params.page ?? 1));
  qs.set('pageSize', String(params.pageSize ?? 30));
  return apiFetch<PagedResult<Delivery>>(`/deliveries?${qs.toString()}`);
}

export function fetchDelivery(id: number) {
  return apiFetch<Delivery>(`/deliveries/${id}`);
}

export function assignRider(deliveryId: number, riderId: number) {
  return apiFetch<Delivery>(`/deliveries/${deliveryId}/assign`, {
    method: 'POST',
    body: { riderId },
  });
}

export function markDeliveryReceived(id: number) {
  return apiFetch<Delivery>(`/deliveries/${id}/received`, { method: 'POST' });
}

export function markDeliveryConfirmed(id: number) {
  return apiFetch<Delivery>(`/deliveries/${id}/confirmed`, { method: 'POST' });
}

export function completeDelivery(id: number) {
  return apiFetch<Delivery>(`/deliveries/${id}/complete`, { method: 'POST' });
}

export function cancelDelivery(id: number, reason: string) {
  return apiFetch<Delivery>(`/deliveries/${id}/cancel`, {
    method: 'POST',
    body: { reason },
  });
}

export function fetchMyDeliveries(activeOnly = true): Promise<Delivery[]> {
  return apiFetch<Delivery[]>(`/deliveries/mine?activeOnly=${activeOnly}`);
}

export function acceptDelivery(id: number) {
  return apiFetch<Delivery>(`/deliveries/${id}/accept`, { method: 'POST' });
}

export function rejectDelivery(id: number, reason: string) {
  return apiFetch<Delivery>(`/deliveries/${id}/reject`, {
    method: 'POST',
    body: { reason },
  });
}

export function startDelivery(id: number) {
  return apiFetch<Delivery>(`/deliveries/${id}/out-for-delivery`, { method: 'POST' });
}

export function markDelivered(id: number) {
  return apiFetch<Delivery>(`/deliveries/${id}/delivered`, { method: 'POST' });
}
