import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Euro, ShoppingBag, Calendar, TrendingUp, Package, AlertTriangle,
  Users, Warehouse, ArrowRight, RefreshCw
} from 'lucide-react';
import { fetchDashboard } from '../../api/analytics.js';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const intl = (n) => Number(n ?? 0).toLocaleString('en-US');

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    return fetchDashboard()
      .then(setData)
      .catch(err => {
        setError(
          err?.response?.data?.message ||
          'Could not load dashboard data. Make sure the API is running.'
        );
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const cards = [
    { label: "Today's Sales", value: eur(data?.todaySales), icon: Euro, accent: 'bg-brand-50 text-brand-600' },
    { label: "Today's Orders", value: intl(data?.todayOrders), icon: ShoppingBag, accent: 'bg-amber-50 text-amber-600' },
    { label: 'Month Sales', value: eur(data?.monthSales), icon: Calendar, accent: 'bg-blue-50 text-blue-600' },
    { label: 'Month Orders', value: intl(data?.monthOrders), icon: TrendingUp, accent: 'bg-purple-50 text-purple-600' }
  ];

  const secondary = [
    { label: 'Total Products', value: intl(data?.totalProducts), icon: Package, link: '/admin/products' },
    { label: 'Low Stock Alerts', value: intl(data?.lowStockCount), icon: AlertTriangle, link: '/admin/inventory', warn: data?.lowStockCount > 0 },
    { label: 'Total Customers', value: intl(data?.totalCustomers), icon: Users, link: '/admin/customers' },
    { label: 'Inventory Value', value: eur(data?.inventoryValue), icon: Warehouse, link: '/admin/inventory' }
  ];

  return (
    <div className="space-y-8">
      {/* Heading + refresh */}
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Welcome back</h2>
          <p className="text-slate-500 text-sm mt-1">Here's what's happening at Morgan Smart Mart today.</p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-6">
          {error}
        </div>
      ) : (
        <>
          {/* Top KPI cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {cards.map(({ label, value, icon: Icon, accent }) => (
              <div key={label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
                    {loading ? (
                      <div className="h-8 mt-3 bg-slate-100 rounded w-3/4 animate-pulse"/>
                    ) : (
                      <div className="font-display text-2xl xl:text-3xl font-bold text-slate-900 mt-2 truncate">{value}</div>
                    )}
                  </div>
                  <div className={`w-12 h-12 rounded-full grid place-items-center flex-shrink-0 ${accent}`}>
                    <Icon size={20} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Secondary stats — clickable shortcuts to the relevant module */}
          <div>
            <h3 className="font-display font-bold text-slate-900 mb-4">Catalog & customers</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {secondary.map(({ label, value, icon: Icon, link, warn }) => (
                <Link
                  key={label}
                  to={link}
                  className={`group bg-white rounded-2xl border shadow-sm p-6 hover:border-brand-300 transition ${warn ? 'border-amber-300' : 'border-slate-100'}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
                      {loading ? (
                        <div className="h-7 mt-3 bg-slate-100 rounded w-1/2 animate-pulse"/>
                      ) : (
                        <div className={`font-display text-2xl font-bold mt-2 ${warn ? 'text-amber-600' : 'text-slate-900'}`}>
                          {value}
                        </div>
                      )}
                    </div>
                    <div className={`w-10 h-10 rounded-full grid place-items-center flex-shrink-0 ${warn ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-600'}`}>
                      <Icon size={18} />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-4 text-xs text-slate-400 group-hover:text-brand-600">
                    Manage <ArrowRight size={12}/>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Quick actions strip */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-display font-bold text-slate-900 mb-1">Quick actions</h3>
            <p className="text-xs text-slate-500 mb-4">Jump straight into the most common staff workflows.</p>
            <div className="flex flex-wrap gap-2">
              <Link to="/admin/products" className="btn-outline text-sm">Manage products</Link>
              <Link to="/admin/orders" className="btn-outline text-sm">View orders</Link>
              <Link to="/admin/pos" className="btn-outline text-sm">Open POS</Link>
              <Link to="/admin/reports" className="btn-outline text-sm">Run a report</Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
