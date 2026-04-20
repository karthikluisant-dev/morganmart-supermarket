import { useEffect, useState, useCallback } from 'react';
import {
  TrendingUp, DollarSign, Package, Users, CreditCard,
  Calendar, RefreshCw, Download, Trophy
} from 'lucide-react';
import {
  fetchSalesReport, fetchProfitReport, fetchTopProducts,
  fetchTopCustomers, fetchPaymentBreakdown
} from '../../api/analytics.js';
import { PAYMENT_NAME } from '../../api/orders.js';

// ─────────────────────────────────────────────────────────────────────────────
// Reports — sales / profit / top products / top customers / payment breakdown
//
// All five reports share the same skeleton: date-range filter + refresh +
// CSV export + a table or summary card. The shape differs enough that they
// each get their own subcomponent rather than a generic data-table abstraction.
// ─────────────────────────────────────────────────────────────────────────────

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const intl = (n) => Number(n ?? 0).toLocaleString('en-US');
const fmtDate = (s) => s ? new Date(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const todayISO = () => new Date().toISOString().slice(0, 10);
const monthStartISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

// Tiny inline CSV helper. Quote everything, escape embedded quotes by doubling.
// Triggers a download via a temporary blob URL — no extra deps.
function downloadCSV(filename, headers, rows) {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map(r => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const TABS = [
  { id: 'sales', label: 'Sales', icon: TrendingUp },
  { id: 'profit', label: 'Profit', icon: DollarSign },
  { id: 'top-products', label: 'Top Products', icon: Package },
  { id: 'top-customers', label: 'Top Customers', icon: Users },
  { id: 'payments', label: 'Payment Breakdown', icon: CreditCard }
];

export default function Reports() {
  const [tab, setTab] = useState('sales');

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-1 inline-flex flex-wrap">
        {TABS.map(t => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                active ? 'bg-brand-500 text-white shadow' : 'text-slate-600 hover:text-brand-600'
              }`}
            >
              <Icon size={14}/> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'sales' && <SalesReport />}
      {tab === 'profit' && <ProfitReport />}
      {tab === 'top-products' && <TopProductsReport />}
      {tab === 'top-customers' && <TopCustomersReport />}
      {tab === 'payments' && <PaymentBreakdownReport />}
    </div>
  );
}

// ── Shared filter row ──────────────────────────────────────────────────────

function FilterBar({ from, to, onFrom, onTo, loading, onRefresh, onExport, exportDisabled, children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
      <Calendar size={14} className="text-slate-400"/>
      <input
        type="date"
        value={from}
        onChange={(e) => onFrom(e.target.value)}
        className="px-3 py-1.5 rounded-full border border-slate-200 text-sm focus:outline-none focus:border-brand-400"
      />
      <span className="text-slate-400">→</span>
      <input
        type="date"
        value={to}
        onChange={(e) => onTo(e.target.value)}
        className="px-3 py-1.5 rounded-full border border-slate-200 text-sm focus:outline-none focus:border-brand-400"
      />
      {children}
      <div className="flex items-center gap-2 ml-auto">
        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''}/> Refresh
        </button>
        <button
          onClick={onExport}
          disabled={exportDisabled}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-50"
        >
          <Download size={14}/> Export CSV
        </button>
      </div>
    </div>
  );
}

function ErrorBanner({ children }) {
  if (!children) return null;
  return (
    <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{children}</div>
  );
}

// Reusable hook for the date-range fetch pattern.
// Returns: [data, loading, error, reload, from, setFrom, to, setTo]
function useDateRangeReport(fetcher) {
  const [from, setFrom] = useState(monthStartISO);
  const [to, setTo] = useState(todayISO);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    return fetcher(from, to)
      .then(setData)
      .catch(err => setError(err?.response?.data?.message || 'Could not load report.'))
      .finally(() => setLoading(false));
  }, [fetcher, from, to]);

  useEffect(() => { reload(); }, [reload]);

  return { from, setFrom, to, setTo, data, loading, error, reload };
}

// ── Sales Report ───────────────────────────────────────────────────────────

function SalesReport() {
  const { from, setFrom, to, setTo, data, loading, error, reload } = useDateRangeReport(fetchSalesReport);
  const rows = data || [];

  const totals = rows.reduce(
    (a, r) => ({
      orders: a.orders + (r.orderCount || 0),
      gross: a.gross + (r.grossSales || 0),
      disc: a.disc + (r.discounts || 0),
      tax: a.tax + (r.tax || 0),
      net: a.net + (r.netSales || 0)
    }),
    { orders: 0, gross: 0, disc: 0, tax: 0, net: 0 }
  );

  const exportCSV = () => {
    downloadCSV(
      `sales-report_${from}_to_${to}.csv`,
      ['Date', 'Orders', 'Gross Sales', 'Discounts', 'Tax', 'Net Sales'],
      rows.map(r => [
        new Date(r.date).toISOString().slice(0, 10),
        r.orderCount,
        Number(r.grossSales || 0).toFixed(2),
        Number(r.discounts || 0).toFixed(2),
        Number(r.tax || 0).toFixed(2),
        Number(r.netSales || 0).toFixed(2)
      ])
    );
  };

  return (
    <div className="space-y-4">
      <FilterBar
        from={from} to={to} onFrom={setFrom} onTo={setTo}
        loading={loading} onRefresh={reload}
        onExport={exportCSV} exportDisabled={loading || rows.length === 0}
      />
      <ErrorBanner>{error}</ErrorBanner>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Gross sales</th>
                <th className="px-4 py-3 text-right">Discounts</th>
                <th className="px-4 py-3 text-right">Tax</th>
                <th className="px-4 py-3 text-right">Net sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">No sales in the selected range.</td>
                </tr>
              ) : rows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{fmtDate(r.date)}</td>
                  <td className="px-4 py-3 text-right text-slate-700">{intl(r.orderCount)}</td>
                  <td className="px-4 py-3 text-right text-slate-700">{eur(r.grossSales)}</td>
                  <td className="px-4 py-3 text-right text-amber-600">{r.discounts > 0 ? `-${eur(r.discounts)}` : '—'}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{eur(r.tax)}</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{eur(r.netSales)}</td>
                </tr>
              ))}
            </tbody>
            {!loading && rows.length > 0 && (
              <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                <tr>
                  <td className="px-4 py-3 font-bold text-slate-900">Totals</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{intl(totals.orders)}</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{eur(totals.gross)}</td>
                  <td className="px-4 py-3 text-right font-bold text-amber-600">{totals.disc > 0 ? `-${eur(totals.disc)}` : '—'}</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{eur(totals.tax)}</td>
                  <td className="px-4 py-3 text-right font-bold text-brand-600">{eur(totals.net)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Profit Report ──────────────────────────────────────────────────────────

function ProfitReport() {
  const { from, setFrom, to, setTo, data, loading, error, reload } = useDateRangeReport(fetchProfitReport);

  const exportCSV = () => {
    if (!data) return;
    downloadCSV(
      `profit-report_${from}_to_${to}.csv`,
      ['From', 'To', 'Revenue', 'Cost', 'Gross Profit', 'Margin %'],
      [[
        from, to,
        Number(data.revenue || 0).toFixed(2),
        Number(data.cost || 0).toFixed(2),
        Number(data.grossProfit || 0).toFixed(2),
        Number(data.margin || 0).toFixed(2)
      ]]
    );
  };

  const cards = [
    { label: 'Revenue', value: eur(data?.revenue), accent: 'bg-brand-50 text-brand-600' },
    { label: 'Cost of goods', value: eur(data?.cost), accent: 'bg-slate-100 text-slate-600' },
    { label: 'Gross profit', value: eur(data?.grossProfit), accent: 'bg-green-50 text-green-700' },
    { label: 'Margin', value: data ? `${Number(data.margin || 0).toFixed(1)}%` : '—', accent: 'bg-amber-50 text-amber-700' }
  ];

  return (
    <div className="space-y-4">
      <FilterBar
        from={from} to={to} onFrom={setFrom} onTo={setTo}
        loading={loading} onRefresh={reload}
        onExport={exportCSV} exportDisabled={loading || !data}
      />
      <ErrorBanner>{error}</ErrorBanner>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map(c => (
          <div key={c.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold">{c.label}</div>
            {loading ? (
              <div className="h-8 mt-3 bg-slate-100 rounded w-2/3 animate-pulse"/>
            ) : (
              <div className={`font-display text-2xl xl:text-3xl font-bold mt-2 px-2 py-1 rounded-lg inline-block ${c.accent}`}>
                {c.value}
              </div>
            )}
          </div>
        ))}
      </div>

      {data && !loading && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-display font-bold text-slate-900 mb-3">Period</h3>
          <div className="text-sm text-slate-600">
            {fmtDate(data.fromDate)} → {fmtDate(data.toDate)}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Top Products ───────────────────────────────────────────────────────────

function TopProductsReport() {
  const [top, setTop] = useState(10);
  const fetcher = useCallback((from, to) => fetchTopProducts(from, to, top), [top]);
  const { from, setFrom, to, setTo, data, loading, error, reload } = useDateRangeReport(fetcher);
  const rows = data || [];

  const totalRevenue = rows.reduce((s, r) => s + (r.revenue || 0), 0);

  const exportCSV = () => {
    downloadCSV(
      `top-products_${from}_to_${to}.csv`,
      ['Rank', 'Product', 'SKU', 'Quantity Sold', 'Revenue'],
      rows.map((r, i) => [
        i + 1, r.productName, r.sku,
        Number(r.quantitySold || 0).toString(),
        Number(r.revenue || 0).toFixed(2)
      ])
    );
  };

  return (
    <div className="space-y-4">
      <FilterBar
        from={from} to={to} onFrom={setFrom} onTo={setTo}
        loading={loading} onRefresh={reload}
        onExport={exportCSV} exportDisabled={loading || rows.length === 0}
      >
        <select
          value={top}
          onChange={(e) => setTop(Number(e.target.value))}
          className="px-3 py-1.5 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400"
        >
          {[10, 25, 50, 100].map(n => <option key={n} value={n}>Top {n}</option>)}
        </select>
      </FilterBar>
      <ErrorBanner>{error}</ErrorBanner>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 w-12">#</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3 text-right">Qty sold</th>
                <th className="px-4 py-3 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 5 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-500">No sales data for the selected range.</td>
                </tr>
              ) : rows.map((r, i) => (
                <tr key={r.productId} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <RankBadge rank={i + 1}/>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{r.productName}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{r.sku}</td>
                  <td className="px-4 py-3 text-right text-slate-700">{intl(r.quantitySold)}</td>
                  <td className="px-4 py-3 text-right font-bold text-brand-600">{eur(r.revenue)}</td>
                </tr>
              ))}
            </tbody>
            {!loading && rows.length > 0 && (
              <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                <tr>
                  <td colSpan={4} className="px-4 py-3 font-bold text-slate-900">Total revenue (top {rows.length})</td>
                  <td className="px-4 py-3 text-right font-bold text-brand-600">{eur(totalRevenue)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Top Customers ──────────────────────────────────────────────────────────

function TopCustomersReport() {
  const [top, setTop] = useState(10);
  const fetcher = useCallback((from, to) => fetchTopCustomers(from, to, top), [top]);
  const { from, setFrom, to, setTo, data, loading, error, reload } = useDateRangeReport(fetcher);
  const rows = data || [];

  const totalSpent = rows.reduce((s, r) => s + (r.totalSpent || 0), 0);

  const exportCSV = () => {
    downloadCSV(
      `top-customers_${from}_to_${to}.csv`,
      ['Rank', 'Customer', 'Phone', 'Order Count', 'Total Spent'],
      rows.map((r, i) => [
        i + 1, r.fullName, r.phone, r.orderCount,
        Number(r.totalSpent || 0).toFixed(2)
      ])
    );
  };

  return (
    <div className="space-y-4">
      <FilterBar
        from={from} to={to} onFrom={setFrom} onTo={setTo}
        loading={loading} onRefresh={reload}
        onExport={exportCSV} exportDisabled={loading || rows.length === 0}
      >
        <select
          value={top}
          onChange={(e) => setTop(Number(e.target.value))}
          className="px-3 py-1.5 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400"
        >
          {[10, 25, 50, 100].map(n => <option key={n} value={n}>Top {n}</option>)}
        </select>
      </FilterBar>
      <ErrorBanner>{error}</ErrorBanner>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 w-12">#</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Total spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 5 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-500">No customer activity for the selected range.</td>
                </tr>
              ) : rows.map((r, i) => (
                <tr key={r.customerId} className="hover:bg-slate-50">
                  <td className="px-4 py-3"><RankBadge rank={i + 1}/></td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{r.fullName}</td>
                  <td className="px-4 py-3 text-slate-600">{r.phone}</td>
                  <td className="px-4 py-3 text-right text-slate-700">{intl(r.orderCount)}</td>
                  <td className="px-4 py-3 text-right font-bold text-brand-600">{eur(r.totalSpent)}</td>
                </tr>
              ))}
            </tbody>
            {!loading && rows.length > 0 && (
              <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                <tr>
                  <td colSpan={4} className="px-4 py-3 font-bold text-slate-900">Total (top {rows.length})</td>
                  <td className="px-4 py-3 text-right font-bold text-brand-600">{eur(totalSpent)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Payment Breakdown ──────────────────────────────────────────────────────

function PaymentBreakdownReport() {
  const { from, setFrom, to, setTo, data, loading, error, reload } = useDateRangeReport(fetchPaymentBreakdown);
  const rows = data || [];

  const grandTotal = rows.reduce((s, r) => s + (r.total || 0), 0);
  const grandOrders = rows.reduce((s, r) => s + (r.orderCount || 0), 0);

  const exportCSV = () => {
    downloadCSV(
      `payment-breakdown_${from}_to_${to}.csv`,
      ['Payment Method', 'Order Count', 'Total', 'Share %'],
      rows.map(r => [
        // BE returns paymentMethod as a string already (from the dto), but it
        // might also come as an integer. Handle both.
        typeof r.paymentMethod === 'number' ? (PAYMENT_NAME[r.paymentMethod] || `#${r.paymentMethod}`) : (r.paymentMethod || '—'),
        r.orderCount,
        Number(r.total || 0).toFixed(2),
        grandTotal > 0 ? ((r.total / grandTotal) * 100).toFixed(1) : '0.0'
      ])
    );
  };

  const labelOf = (m) => typeof m === 'number' ? (PAYMENT_NAME[m] || `#${m}`) : (m || '—');

  return (
    <div className="space-y-4">
      <FilterBar
        from={from} to={to} onFrom={setFrom} onTo={setTo}
        loading={loading} onRefresh={reload}
        onExport={exportCSV} exportDisabled={loading || rows.length === 0}
      />
      <ErrorBanner>{error}</ErrorBanner>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Payment method</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 4 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-slate-500">No payments in the selected range.</td>
                </tr>
              ) : rows.map((r, i) => {
                const pct = grandTotal > 0 ? (r.total / grandTotal) * 100 : 0;
                return (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-800">
                        <CreditCard size={14} className="text-slate-400"/>
                        {labelOf(r.paymentMethod)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">{intl(r.orderCount)}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">{eur(r.total)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-brand-500 rounded-full"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500 w-12 text-right">{pct.toFixed(1)}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {!loading && rows.length > 0 && (
              <tfoot className="bg-slate-50 border-t-2 border-slate-200">
                <tr>
                  <td className="px-4 py-3 font-bold text-slate-900">All methods</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{intl(grandOrders)}</td>
                  <td className="px-4 py-3 text-right font-bold text-brand-600">{eur(grandTotal)}</td>
                  <td className="px-4 py-3"/>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Tiny shared bits ───────────────────────────────────────────────────────

function RankBadge({ rank }) {
  const tone = rank === 1
    ? 'bg-yellow-100 text-yellow-700'
    : rank === 2
    ? 'bg-slate-200 text-slate-700'
    : rank === 3
    ? 'bg-amber-100 text-amber-700'
    : 'bg-slate-50 text-slate-500';
  return (
    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${tone}`}>
      {rank <= 3 ? <Trophy size={12}/> : rank}
    </span>
  );
}
