import api from './client.js';

// ─────────────────────────────────────────────────────────────────────────────
// Orders API + display helpers.
//
// OrderStatus and PaymentMethod serialize as integers (no JsonStringEnumConverter
// on the BE):
//   Status:   1 Pending · 2 Completed · 3 Cancelled · 4 Refunded · 5 Held
//   Payment:  1 Cash · 2 Card · 3 UPI · 4 LoyaltyPoints · 5 Mixed
// ─────────────────────────────────────────────────────────────────────────────

// Existing dropdown-style helper: returns a flat array.
// The BE now wraps results in PagedResult — unwrap `items` for backward compat.
export async function fetchOrders({ fromDate, toDate, customerId, status } = {}) {
  const params = {};
  if (fromDate) params.fromDate = fromDate;
  if (toDate) params.toDate = toDate;
  if (customerId) params.customerId = customerId;
  if (status) params.status = status;
  const { data } = await api.get('/orders', { params });
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

// Paged variant for the admin Orders list page and Account/Orders.
export async function fetchOrdersPaged({ fromDate, toDate, customerId, status, search, page, pageSize } = {}) {
  const { data } = await api.get('/orders', { params: { fromDate, toDate, customerId, status, search, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function fetchOrder(id) {
  const { data } = await api.get(`/orders/${id}`);
  return data;
}

export async function createOrder(dto) {
  const { data } = await api.post('/orders', dto);
  return data;
}

export async function cancelOrder(id) {
  const { data } = await api.post(`/orders/${id}/cancel`);
  return data;
}

export async function refundOrder(id) {
  const { data } = await api.post(`/orders/${id}/refund`);
  return data;
}

export async function fetchDailySummary(date) {
  const params = date ? { date } : {};
  const { data } = await api.get('/orders/daily-summary', { params });
  return data;
}

// ── Display helpers ────────────────────────────────────────────────────────

export const ORDER_STATUS = { Pending: 1, Completed: 2, Cancelled: 3, Refunded: 4, Held: 5 };

export const STATUS_NAME = {
  1: 'Pending',
  2: 'Completed',
  3: 'Cancelled',
  4: 'Refunded',
  5: 'Held'
};

export const STATUS_STYLE = {
  1: 'bg-amber-100 text-amber-700',
  2: 'bg-green-100 text-green-700',
  3: 'bg-slate-100 text-slate-500',
  4: 'bg-red-100 text-red-700',
  5: 'bg-blue-100 text-blue-700'
};

export const PAYMENT_NAME = {
  1: 'Cash',
  2: 'Card',
  3: 'UPI',
  4: 'Loyalty Points',
  5: 'Mixed'
};

// What state transitions are valid for which buttons. The BE is the source of
// truth — these are FE guards so we don't even show buttons that obviously
// can't succeed. The BE will still reject anything else with a 400.
export const CAN_CANCEL = (status) => status === 1 || status === 5;       // Pending, Held
export const CAN_REFUND = (status) => status === 2;                       // Completed only
