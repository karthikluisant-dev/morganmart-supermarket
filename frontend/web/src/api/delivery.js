import api from './client.js';

// ─────────────────────────────────────────────────────────────────────────────
// Rider + Delivery endpoints.
//
// Enums serialize as integers (no JsonStringEnumConverter on the BE):
//   DeliveryStatus:
//     1 Placed · 2 Received · 3 Confirmed · 4 Assigned · 5 Waiting
//     6 OutForDelivery · 7 Delivered · 8 Completed · 9 Cancelled
//   RiderVehicleType:
//     1 Bike · 2 Scooter · 3 Car · 4 Bicycle · 5 OnFoot
//
// Display helpers at the bottom convert both to readable labels + tone.
// ─────────────────────────────────────────────────────────────────────────────

// ── Riders ─────────────────────────────────────────────────────────────────

export async function fetchRiders(search) {
  const { data } = await api.get('/riders', { params: search ? { search } : {} });
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

export async function fetchRidersPaged({ search, availableOnly, page, pageSize } = {}) {
  const { data } = await api.get('/riders', { params: { search, availableOnly, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function fetchRider(id) {
  const { data } = await api.get(`/riders/${id}`);
  return data;
}

export async function createRider(dto) {
  const { data } = await api.post('/riders', dto);
  return data;
}

export async function updateRider(id, dto) {
  const { data } = await api.put(`/riders/${id}`, dto);
  return data;
}

export async function deleteRider(id) {
  await api.delete(`/riders/${id}`);
}

export async function setRiderAvailability(id, available) {
  const { data } = await api.post(`/riders/${id}/availability`, null, { params: { available } });
  return data;
}

// ── Deliveries ─────────────────────────────────────────────────────────────

export async function fetchDeliveriesPaged({ status, riderId, search, page, pageSize } = {}) {
  const { data } = await api.get('/deliveries', { params: { status, riderId, search, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function fetchDelivery(id) {
  const { data } = await api.get(`/deliveries/${id}`);
  return data;
}

export async function fetchDeliveryByOrder(orderId) {
  try {
    const { data } = await api.get(`/deliveries/by-order/${orderId}`);
    return data;
  } catch (err) {
    if (err?.response?.status === 404) return null;
    throw err;
  }
}

export async function fetchDeliveriesForRider(riderId, { activeOnly = true } = {}) {
  const { data } = await api.get(`/deliveries/for-rider/${riderId}`, { params: { activeOnly } });
  return Array.isArray(data) ? data : [];
}

export async function fetchMyRiderDeliveries({ activeOnly = true } = {}) {
  const { data } = await api.get('/deliveries/mine', { params: { activeOnly } });
  return Array.isArray(data) ? data : [];
}

export async function fetchDeliveriesForCustomer(customerId, { activeOnly = false } = {}) {
  const { data } = await api.get(`/deliveries/for-customer/${customerId}`, { params: { activeOnly } });
  return Array.isArray(data) ? data : [];
}

// ── Transitions ────────────────────────────────────────────────────────────

export const markDeliveryReceived = (id) => api.post(`/deliveries/${id}/received`).then(r => r.data);
export const markDeliveryConfirmed = (id) => api.post(`/deliveries/${id}/confirmed`).then(r => r.data);
export const assignDeliveryRider = (id, riderId) => api.post(`/deliveries/${id}/assign`, { riderId }).then(r => r.data);
export const completeDelivery = (id) => api.post(`/deliveries/${id}/complete`).then(r => r.data);
export const cancelDelivery = (id, reason) => api.post(`/deliveries/${id}/cancel`, { reason }).then(r => r.data);

// Rider-only
export const acceptDelivery = (id) => api.post(`/deliveries/${id}/accept`).then(r => r.data);
export const rejectDelivery = (id, reason) => api.post(`/deliveries/${id}/reject`, { reason }).then(r => r.data);
export const startDelivery = (id) => api.post(`/deliveries/${id}/out-for-delivery`).then(r => r.data);
export const markDelivered = (id) => api.post(`/deliveries/${id}/delivered`).then(r => r.data);

// ── Display helpers ────────────────────────────────────────────────────────

export const DELIVERY_STATUS = {
  1: 'Placed', 2: 'Received', 3: 'Confirmed', 4: 'Assigned', 5: 'Waiting',
  6: 'Out for delivery', 7: 'Delivered', 8: 'Completed', 9: 'Cancelled'
};

// Tailwind classes per status — used by status chips everywhere. Keep the
// Cancelled + terminal states muted so the in-flight statuses pop.
export const DELIVERY_STATUS_STYLE = {
  1: 'bg-slate-100 text-slate-700 border-slate-200',
  2: 'bg-sky-100 text-sky-800 border-sky-200',
  3: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  4: 'bg-amber-100 text-amber-800 border-amber-200',
  5: 'bg-amber-100 text-amber-800 border-amber-200',
  6: 'bg-blue-100 text-blue-800 border-blue-200',
  7: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  8: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  9: 'bg-rose-100 text-rose-800 border-rose-200'
};

export const VEHICLE_TYPE = { 1: 'Bike', 2: 'Scooter', 3: 'Car', 4: 'Bicycle', 5: 'On foot' };

// ── Constants ──────────────────────────────────────────────────────────────

// Must match DeliveryService.DeliveryEta on the BE (20 min).
export const DELIVERY_ETA_MINUTES = 20;

// Must match the implicit 10-min rider-accept window on the BE (AssignRider
// sets WaitingSince; if Accepted never fires before 10min, admin can reassign).
export const ACCEPT_WINDOW_MINUTES = 10;
