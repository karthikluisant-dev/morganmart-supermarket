import api from './client.js';

// ─────────────────────────────────────────────────────────────────────────────
// Customer + loyalty endpoints. All admin-side. DTOs are passed through raw —
// the form components build the right shape.
//
// LoyaltyTier and LoyaltyTransactionType serialize as integers because the BE
// doesn't register a JsonStringEnumConverter:
//   Tier:        1 Bronze · 2 Silver · 3 Gold · 4 Platinum
//   TxnType:     1 Earned · 2 Redeemed · 3 Expired · 4 Adjusted
// The display helpers below convert them to readable labels and tone classes.
// ─────────────────────────────────────────────────────────────────────────────

// Existing dropdown-style helper: returns a flat array even though the BE
// now returns a PagedResult wrapper. Unwrap `items` for backward compatibility.
export async function fetchCustomers(search) {
  const { data } = await api.get('/customers', { params: search ? { search } : {} });
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

// Paged variant for the admin list page.
export async function fetchCustomersPaged({ search, page, pageSize } = {}) {
  const { data } = await api.get('/customers', { params: { search, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function fetchCustomer(id) {
  const { data } = await api.get(`/customers/${id}`);
  return data;
}

// Phone lookup — used by the POS to attach a customer to an order. Returns
// null if no customer matches (404 from the BE), letting the caller fall
// back to a walk-in sale instead of throwing.
export async function fetchCustomerByPhone(phone) {
  try {
    const { data } = await api.get(`/customers/by-phone/${encodeURIComponent(phone)}`);
    return data;
  } catch (err) {
    if (err?.response?.status === 404) return null;
    throw err;
  }
}

export async function createCustomer(dto) {
  const { data } = await api.post('/customers', dto);
  return data;
}

export async function updateCustomer(id, dto) {
  const { data } = await api.put(`/customers/${id}`, dto);
  return data;
}

export async function deleteCustomer(id) {
  await api.delete(`/customers/${id}`);
}

export async function fetchLoyalty(customerId) {
  const { data } = await api.get(`/customers/${customerId}/loyalty`);
  return data;
}

export async function earnLoyalty(customerId, dto) {
  const { data } = await api.post(`/customers/${customerId}/loyalty/earn`, dto);
  return data;
}

export async function redeemLoyalty(customerId, dto) {
  const { data } = await api.post(`/customers/${customerId}/loyalty/redeem`, dto);
  return data;
}

// ── Display helpers for the loyalty enums ──────────────────────────────────

export const TIER_NAME = { 1: 'Bronze', 2: 'Silver', 3: 'Gold', 4: 'Platinum' };

export const TIER_STYLE = {
  1: 'bg-amber-100 text-amber-800 border-amber-200',
  2: 'bg-slate-200 text-slate-700 border-slate-300',
  3: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  4: 'bg-gradient-to-r from-violet-100 to-cyan-100 text-violet-800 border-violet-200'
};

export const TXN_TYPE_NAME = { 1: 'Earned', 2: 'Redeemed', 3: 'Expired', 4: 'Adjusted' };

// Earned and Adjusted are positive in customer's favor; Redeemed and Expired
// are negative. The pill colors and the +/- sign on the points value should
// reflect that.
export const TXN_IS_POSITIVE = { 1: true, 2: false, 3: false, 4: true };
