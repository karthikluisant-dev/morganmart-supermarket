import api from './client.js';

/**
 * GET /api/analytics/dashboard
 *
 * Returns the DashboardDto KPI bundle. The endpoint is gated to Admin/Manager
 * server-side, so callers must be authenticated as staff. The shared axios
 * client handles the bearer header and refresh-on-401, so callers don't need
 * to do anything special.
 *
 * Shape:
 *   { todaySales, todayOrders, monthSales, monthOrders,
 *     totalProducts, lowStockCount, totalCustomers, inventoryValue }
 */
export async function fetchDashboard() {
  const { data } = await api.get('/analytics/dashboard');
  return data;
}

// ── Report endpoints ────────────────────────────────────────────────────────
// All admin/manager only on the BE. Date params are passed as YYYY-MM-DD
// strings; .NET DateTime parses them as midnight UTC.

export async function fetchSalesReport(fromDate, toDate) {
  const { data } = await api.get('/analytics/sales-report', { params: { fromDate, toDate } });
  return data;
}

export async function fetchTopProducts(fromDate, toDate, top = 10) {
  const { data } = await api.get('/analytics/top-products', { params: { fromDate, toDate, top } });
  return data;
}

export async function fetchTopCustomers(fromDate, toDate, top = 10) {
  const { data } = await api.get('/analytics/top-customers', { params: { fromDate, toDate, top } });
  return data;
}

export async function fetchProfitReport(fromDate, toDate) {
  const { data } = await api.get('/analytics/profit-report', { params: { fromDate, toDate } });
  return data;
}

export async function fetchPaymentBreakdown(fromDate, toDate) {
  const { data } = await api.get('/analytics/payment-breakdown', { params: { fromDate, toDate } });
  return data;
}
