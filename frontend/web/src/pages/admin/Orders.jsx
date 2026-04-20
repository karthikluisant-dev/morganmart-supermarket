import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, RefreshCw, Eye, X, Filter, Calendar, User } from 'lucide-react';
import { fetchOrdersPaged, STATUS_NAME, STATUS_STYLE, PAYMENT_NAME } from '../../api/orders.js';
import { fetchCustomer } from '../../api/customers.js';
import Pagination, { usePagedQuery, useDebouncedValue } from '../../components/Pagination.jsx';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDateTime = (s) =>
  s ? new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export default function Orders() {
  const [searchParams, setSearchParams] = useSearchParams();
  const customerIdParam = searchParams.get('customerId');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // The customer pill (when arriving from CustomerDetail) needs the customer's
  // name. We resolve it once on mount when the URL has a customerId.
  const [customer, setCustomer] = useState(null);

  useEffect(() => {
    if (!customerIdParam) {
      setCustomer(null);
      return;
    }
    fetchCustomer(Number(customerIdParam)).then(setCustomer).catch(() => setCustomer(null));
  }, [customerIdParam]);

  const fetcher = useCallback(
    (page, pageSize) => fetchOrdersPaged({
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      customerId: customerIdParam ? Number(customerIdParam) : undefined,
      status: statusFilter ? Number(statusFilter) : undefined,
      search: debouncedSearch || undefined,
      page,
      pageSize
    }),
    [fromDate, toDate, customerIdParam, statusFilter, debouncedSearch]
  );
  const q = usePagedQuery(fetcher, [fromDate, toDate, customerIdParam, statusFilter, debouncedSearch]);

  const clearCustomerFilter = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('customerId');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order # or customer name…"
              className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
            />
          </div>

          <div className="flex items-center gap-2 text-slate-500">
            <Filter size={14}/>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400"
            >
              <option value="">All statuses</option>
              {Object.entries(STATUS_NAME).map(([v, n]) => (
                <option key={v} value={v}>{n}</option>
              ))}
            </select>
          </div>

          <button
            onClick={q.reload}
            disabled={q.loading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ml-auto"
          >
            <RefreshCw size={14} className={q.loading ? 'animate-spin' : ''}/> Refresh
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-slate-400"/>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-3 py-1.5 rounded-full border border-slate-200 text-sm focus:outline-none focus:border-brand-400"
            />
            <span className="text-slate-400">→</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-3 py-1.5 rounded-full border border-slate-200 text-sm focus:outline-none focus:border-brand-400"
            />
            {(fromDate || toDate) && (
              <button
                onClick={() => { setFromDate(''); setToDate(''); }}
                className="text-xs text-slate-500 hover:text-brand-600"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {customerIdParam && (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold">
              <User size={12}/>
              Filtering by customer: {customer?.fullName || `#${customerIdParam}`}
              <button
                onClick={clearCustomerFilter}
                aria-label="Clear customer filter"
                className="hover:text-brand-900"
              >
                <X size={12}/>
              </button>
            </span>
          </div>
        )}
      </div>

      {q.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{q.error}</div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {q.loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : q.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No orders match your filters.
                  </td>
                </tr>
              ) : q.items.map(o => (
                <tr key={o.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link to={`/admin/orders/${o.id}`} className="font-mono text-xs font-semibold text-brand-600 hover:underline">
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{fmtDateTime(o.orderDate)}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {o.customerName || <span className="text-slate-400 italic">Walk-in</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{PAYMENT_NAME[o.paymentMethod] || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${STATUS_STYLE[o.status] || 'bg-slate-100 text-slate-500'}`}>
                      {STATUS_NAME[o.status] || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{eur(o.totalAmount)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end">
                      <Link
                        to={`/admin/orders/${o.id}`}
                        aria-label={`View order ${o.orderNumber}`}
                        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                      >
                        <Eye size={14}/>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination {...q} />
      </div>
    </div>
  );
}
