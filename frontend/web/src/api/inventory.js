import api from './client.js';

// ─────────────────────────────────────────────────────────────────────────────
// Inventory API.
//
// Stock + Warehouses + Movements + Valuation. MovementType serializes as int:
//   1 Purchase · 2 Sale · 3 Adjustment · 4 Return · 5 Transfer · 6 Damage
// ─────────────────────────────────────────────────────────────────────────────

// ── Warehouses ─────────────────────────────────────────────────────────────

// Existing dropdown helper: returns a flat array.
export async function fetchWarehouses() {
  const { data } = await api.get('/warehouses');
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

export async function fetchWarehousesPaged({ search, page, pageSize } = {}) {
  const { data } = await api.get('/warehouses', { params: { search, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}
export async function createWarehouse(dto) {
  const { data } = await api.post('/warehouses', dto);
  return data;
}
export async function updateWarehouse(id, dto) {
  const { data } = await api.put(`/warehouses/${id}`, dto);
  return data;
}
export async function deleteWarehouse(id) {
  await api.delete(`/warehouses/${id}`);
}

// ── Stock ──────────────────────────────────────────────────────────────────

// Existing dropdown helper: returns a flat array.
export async function fetchStock({ warehouseId, lowStockOnly } = {}) {
  const params = {};
  if (warehouseId) params.warehouseId = warehouseId;
  if (lowStockOnly) params.lowStockOnly = true;
  const { data } = await api.get('/stock', { params });
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

export async function fetchStockPaged({ warehouseId, lowStockOnly, search, page, pageSize } = {}) {
  const { data } = await api.get('/stock', { params: { warehouseId, lowStockOnly, search, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function fetchStockByProduct(productId) {
  const { data } = await api.get(`/stock/product/${productId}`);
  return data;
}

export async function updateStockLevels(dto) {
  const { data } = await api.put('/stock/levels', dto);
  return data;
}

// ── Movements ──────────────────────────────────────────────────────────────

// Existing dropdown helper: returns a flat array.
export async function fetchMovements({ productId, warehouseId, fromDate, toDate } = {}) {
  const params = {};
  if (productId) params.productId = productId;
  if (warehouseId) params.warehouseId = warehouseId;
  if (fromDate) params.fromDate = fromDate;
  if (toDate) params.toDate = toDate;
  const { data } = await api.get('/stock/movements', { params });
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

export async function fetchMovementsPaged({ productId, warehouseId, fromDate, toDate, page, pageSize } = {}) {
  const { data } = await api.get('/stock/movements', { params: { productId, warehouseId, fromDate, toDate, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function recordMovement(dto) {
  const { data } = await api.post('/stock/movements', dto);
  return data;
}

// ── Valuation ──────────────────────────────────────────────────────────────

export async function fetchValuation() {
  const { data } = await api.get('/stock/valuation');
  return data;
}

// ── Display helpers ────────────────────────────────────────────────────────

export const MOVEMENT_TYPE = {
  Purchase: 1, Sale: 2, Adjustment: 3, Return: 4, Transfer: 5, Damage: 6
};

export const MOVEMENT_NAME = {
  1: 'Purchase',
  2: 'Sale',
  3: 'Adjustment',
  4: 'Return',
  5: 'Transfer',
  6: 'Damage'
};

export const MOVEMENT_STYLE = {
  1: 'bg-green-100 text-green-700',  // Purchase — stock in
  2: 'bg-blue-100 text-blue-700',    // Sale — stock out
  3: 'bg-amber-100 text-amber-700',  // Adjustment — either way
  4: 'bg-emerald-100 text-emerald-700', // Return — stock in
  5: 'bg-violet-100 text-violet-700', // Transfer
  6: 'bg-red-100 text-red-700'       // Damage — stock out
};

// Whether the movement adds (+) or removes (−) stock at display time. The BE
// stores quantity as a positive number and infers direction from MovementType.
export const MOVEMENT_IS_INFLOW = { 1: true, 2: false, 3: null, 4: true, 5: null, 6: false };
