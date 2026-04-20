import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import {
  User as UserIcon, Receipt, Award, LogOut, MapPin, Phone, Mail,
  ArrowLeft, Package, ChevronRight, AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  fetchCustomer, updateCustomer, fetchLoyalty, createCustomer,
  TIER_NAME, TIER_STYLE, TXN_TYPE_NAME, TXN_IS_POSITIVE
} from '../api/customers.js';
import { fetchOrdersPaged, fetchOrder, STATUS_NAME, STATUS_STYLE, PAYMENT_NAME } from '../api/orders.js';
import Pagination, { usePagedQuery } from '../components/Pagination.jsx';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (s) => s ? new Date(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtDateTime = (s) => s ? new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

// Customers and Identity users are separate tables on the BE. We cache the
// customerId in localStorage after the first checkout / profile completion.
const CUSTOMER_ID_KEY = 'msm_customer_id';
const getCachedCustomerId = () => {
  const v = localStorage.getItem(CUSTOMER_ID_KEY);
  return v ? Number(v) : null;
};
const setCachedCustomerId = (id) => localStorage.setItem(CUSTOMER_ID_KEY, String(id));

// ─────────────────────────────────────────────────────────────────────────────
// Account shell — sidebar navigation + nested routes via <Outlet>.
// All four sub-routes share the same shell, so the sidebar stays mounted as
// the user navigates between profile / orders / loyalty.
// ─────────────────────────────────────────────────────────────────────────────

const NAV_ITEMS = [
  { to: '/account', label: 'Profile', icon: UserIcon, end: true },
  { to: '/account/orders', label: 'My Orders', icon: Receipt },
  { to: '/account/loyalty', label: 'Loyalty', icon: Award }
];

export default function Account() {
  return (
    <Routes>
      <Route element={<AccountShell />}>
        <Route index element={<Profile />} />
        <Route path="orders" element={<OrdersList />} />
        <Route path="orders/:id" element={<OrderDetailView />} />
        <Route path="loyalty" element={<Loyalty />} />
      </Route>
    </Routes>
  );
}

function AccountShell() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const signOut = () => {
    logout();
    nav('/');
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="container-x py-10">
        <div className="mb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">My Account</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your profile, orders and loyalty.</p>
        </div>

        <div className="grid lg:grid-cols-[260px_1fr] gap-6 items-start">
          {/* Sidebar */}
          <aside className="card p-4">
            <div className="px-2 py-3 border-b border-slate-100 mb-2">
              <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-700 grid place-items-center font-bold mb-2">
                {user?.email?.charAt(0)?.toUpperCase() || '?'}
              </div>
              <div className="text-sm font-semibold text-slate-900 truncate">{user?.email}</div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500 mt-0.5">
                {user?.roles?.includes('Customer') ? 'Customer' : (user?.roles?.[0] || '—')}
              </div>
            </div>

            <nav className="space-y-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'
                    }`
                  }
                >
                  <Icon size={16}/> {label}
                </NavLink>
              ))}
              <button
                onClick={signOut}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 mt-2"
              >
                <LogOut size={16}/> Sign out
              </button>
            </nav>
          </aside>

          {/* Content */}
          <div>
            <Outlet/>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Profile ────────────────────────────────────────────────────────────────

function Profile() {
  const { user } = useAuth();
  const toast = useToast();
  const [customerId, setCustomerId] = useState(getCachedCustomerId);
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', address: '', city: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Load the customer record if we have a cached id.
  useEffect(() => {
    if (!customerId) {
      setLoading(false);
      return;
    }
    fetchCustomer(customerId)
      .then(c => {
        setCustomer(c);
        setForm({
          fullName: c.fullName || '',
          phone: c.phone || '',
          address: c.address || '',
          city: c.city || ''
        });
      })
      .catch(() => setError('Could not load your profile.'))
      .finally(() => setLoading(false));
  }, [customerId]);

  // First-time user with no cached customerId — show a "complete profile" form.
  if (!customerId && !loading) {
    return <CompleteProfilePrompt onCreated={(id) => { setCustomerId(id); setLoading(true); }} />;
  }

  if (loading) {
    return (
      <div className="card p-8 animate-pulse">
        <div className="h-4 bg-slate-100 rounded w-1/3"/>
        <div className="h-4 bg-slate-100 rounded w-2/3 mt-3"/>
        <div className="h-4 bg-slate-100 rounded w-1/2 mt-3"/>
      </div>
    );
  }

  if (error || !customer) {
    return <div className="card p-8 text-red-600 text-sm">{error || 'Profile unavailable.'}</div>;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const updated = await updateCustomer(customer.id, {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: customer.email,
        address: form.address.trim() || null,
        city: form.city.trim() || null
      });
      setCustomer(updated);
      setEditing(false);
      toast.success('Profile updated');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Could not update profile.';
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="card p-6 space-y-4">
        <h2 className="font-display font-bold text-xl text-slate-900">Edit profile</h2>
        {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Full name *">
            <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required className={inputCls}/>
          </Field>
          <Field label="Phone *">
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required className={inputCls}/>
          </Field>
        </div>
        <Field label="Address">
          <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls}/>
        </Field>
        <Field label="City">
          <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls}/>
        </Field>
        <div className="flex items-center gap-2">
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? 'Saving…' : 'Save changes'}
          </button>
          <button type="button" onClick={() => setEditing(false)} className="text-sm text-slate-500 hover:text-brand-600 px-4">
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-xl text-slate-900">{customer.fullName}</h2>
            <div className="text-xs text-slate-500 font-mono mt-1">{customer.code}</div>
            <div className="text-xs text-slate-500 mt-0.5">Member since {fmtDate(customer.joinedDate)}</div>
          </div>
          <button
            onClick={() => setEditing(true)}
            className="btn-outline text-sm px-4 py-2"
          >
            Edit
          </button>
        </div>

        <dl className="mt-6 grid sm:grid-cols-2 gap-4 text-sm">
          <Detail icon={Phone} label="Phone" value={customer.phone}/>
          <Detail icon={Mail} label="Email" value={customer.email || user?.email}/>
          <Detail icon={MapPin} label="City" value={customer.city}/>
          <Detail icon={Award} label="Tier">
            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${TIER_STYLE[customer.loyaltyTier] || ''}`}>
              {TIER_NAME[customer.loyaltyTier] || '—'}
            </span>
          </Detail>
        </dl>

        {customer.address && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold mb-1">Address</div>
            <div className="text-sm text-slate-700 whitespace-pre-line">{customer.address}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function CompleteProfilePrompt({ onCreated }) {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ fullName: '', phone: '', address: '', city: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Pre-fill name from email
  useEffect(() => {
    if (user?.email && !form.fullName) {
      const guess = user.email.split('@')[0].replace(/[._-]/g, ' ');
      setForm(f => ({ ...f, fullName: guess.charAt(0).toUpperCase() + guess.slice(1) }));
    }
    // eslint-disable-next-line
  }, [user]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) {
      return setError('Name and phone are required.');
    }
    setBusy(true);
    setError('');
    try {
      const created = await createCustomer({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: user?.email || null,
        address: form.address.trim() || null,
        city: form.city.trim() || null
      });
      setCachedCustomerId(created.id);
      toast.success('Profile created');
      onCreated(created.id);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Could not create profile.';
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card p-6 space-y-4 max-w-xl">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 grid place-items-center flex-shrink-0">
          <AlertCircle size={18}/>
        </div>
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900">Complete your profile</h2>
          <p className="text-sm text-slate-500 mt-1">
            Tell us a few details so we can save your delivery info and link your orders.
          </p>
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Full name *">
          <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required className={inputCls}/>
        </Field>
        <Field label="Phone *">
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+30 …" required className={inputCls}/>
        </Field>
      </div>
      <Field label="Address">
        <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls}/>
      </Field>
      <Field label="City">
        <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Athens" className={inputCls}/>
      </Field>
      <button type="submit" disabled={busy} className="btn-primary">
        {busy ? 'Saving…' : 'Save profile'}
      </button>
    </form>
  );
}

// ── Orders list ────────────────────────────────────────────────────────────

function OrdersList() {
  const customerId = getCachedCustomerId();

  const fetcher = useCallback(
    (page, pageSize) => fetchOrdersPaged({ customerId, page, pageSize }),
    [customerId]
  );
  // Skip the actual fetch when there's no customerId (don't even call BE).
  // We pass deps so the hook is consistent, but customerId being null short-
  // circuits in the early return below before render.
  const q = usePagedQuery(fetcher, [customerId], 10);

  if (!customerId) {
    return (
      <div className="card p-8 text-center text-slate-500 text-sm">
        Complete your <Link to="/account" className="text-brand-600 font-semibold hover:underline">profile</Link> to see your order history.
      </div>
    );
  }

  if (q.loading) {
    return (
      <div className="card p-8 animate-pulse">
        <div className="h-4 bg-slate-100 rounded w-1/3"/>
        <div className="h-4 bg-slate-100 rounded w-2/3 mt-3"/>
      </div>
    );
  }

  if (q.error) return <div className="card p-8 text-red-600 text-sm">{q.error}</div>;

  if (q.items.length === 0 && q.total === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-brand-50 text-brand-500 grid place-items-center mb-4">
          <Package size={28}/>
        </div>
        <h2 className="font-display text-xl font-bold text-slate-900">No orders yet</h2>
        <p className="text-sm text-slate-500 mt-2">When you place your first order, it'll appear here.</p>
        <Link to="/shop" className="btn-primary mt-6 inline-flex">Start shopping</Link>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="p-6 border-b border-slate-100">
        <h2 className="font-display font-bold text-xl text-slate-900">My Orders</h2>
        <p className="text-xs text-slate-500 mt-1">{q.total} order{q.total === 1 ? '' : 's'}</p>
      </div>
      <ul className="divide-y divide-slate-100">
        {q.items.map(o => (
          <li key={o.id}>
            <Link
              to={`/account/orders/${o.id}`}
              className="flex items-center gap-4 p-5 hover:bg-slate-50 transition"
            >
              <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-500 grid place-items-center flex-shrink-0">
                <Receipt size={20}/>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-slate-900">{o.orderNumber}</span>
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${STATUS_STYLE[o.status] || 'bg-slate-100 text-slate-500'}`}>
                    {STATUS_NAME[o.status] || '—'}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1">{fmtDateTime(o.orderDate)}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-slate-900">{eur(o.totalAmount)}</div>
                <div className="text-xs text-slate-500">{PAYMENT_NAME[o.paymentMethod] || '—'}</div>
              </div>
              <ChevronRight size={16} className="text-slate-300"/>
            </Link>
          </li>
        ))}
      </ul>
      <Pagination {...q} />
    </div>
  );
}

// ── Order detail (customer-side, simpler than admin OrderDetail) ──────────

function OrderDetailView() {
  const { id } = useParams();
  const orderId = Number(id);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchOrder(orderId)
      .then(o => { if (!cancelled) setOrder(o); })
      .catch(err => { if (!cancelled) setError(err?.response?.data?.message || 'Could not load this order.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [orderId]);

  if (loading) {
    return (
      <div className="card p-8 animate-pulse">
        <div className="h-4 bg-slate-100 rounded w-1/3"/>
        <div className="h-4 bg-slate-100 rounded w-2/3 mt-3"/>
      </div>
    );
  }

  if (error || !order) return <div className="card p-8 text-red-600 text-sm">{error || 'Order unavailable.'}</div>;

  return (
    <div className="space-y-4">
      <Link to="/account/orders" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600">
        <ArrowLeft size={14}/> Back to orders
      </Link>

      <div className="card p-6">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h2 className="font-display font-bold text-2xl text-slate-900 font-mono">{order.orderNumber}</h2>
            <div className="text-xs text-slate-500 mt-1">{fmtDateTime(order.orderDate)}</div>
          </div>
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase ${STATUS_STYLE[order.status] || 'bg-slate-100 text-slate-500'}`}>
            {STATUS_NAME[order.status] || '—'}
          </span>
        </div>

        <div className="mt-6 divide-y divide-slate-100">
          {(order.items || []).map(it => (
            <div key={it.id} className="py-3 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-slate-800 text-sm">{it.productName}</div>
                <div className="text-xs text-slate-400 font-mono">{it.sku}</div>
                <div className="text-xs text-slate-500 mt-1">Qty {Number(it.quantity)} × {eur(it.unitPrice)}</div>
              </div>
              <div className="text-sm font-bold text-slate-900">{eur(it.lineTotal)}</div>
            </div>
          ))}
        </div>

        <dl className="mt-6 pt-4 border-t border-slate-100 space-y-1.5 text-sm">
          <Row label="Subtotal" value={eur(order.subTotal)}/>
          {order.discountAmount > 0 && <Row label="Discount" value={`-${eur(order.discountAmount)}`} negative/>}
          {order.taxAmount > 0 && <Row label="Tax" value={eur(order.taxAmount)}/>}
          <div className="border-t border-slate-100 pt-2 mt-2">
            <Row label="Total" value={eur(order.totalAmount)} bold/>
          </div>
          <div className="text-xs text-slate-500 mt-3">Paid via {PAYMENT_NAME[order.paymentMethod] || '—'}</div>
          {order.loyaltyPointsEarned > 0 && (
            <div className="mt-2 text-xs text-green-700">+{order.loyaltyPointsEarned} loyalty points earned</div>
          )}
        </dl>
      </div>
    </div>
  );
}

// ── Loyalty ────────────────────────────────────────────────────────────────

const TIER_THRESHOLDS = [
  { tier: 1, name: 'Bronze', min: 0 },
  { tier: 2, name: 'Silver', min: 200 },
  { tier: 3, name: 'Gold', min: 500 },
  { tier: 4, name: 'Platinum', min: 1000 }
];

function Loyalty() {
  const customerId = getCachedCustomerId();
  const [loyalty, setLoyalty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!customerId) {
      setLoading(false);
      return;
    }
    fetchLoyalty(customerId)
      .then(setLoyalty)
      .catch(err => setError(err?.response?.data?.message || 'Could not load loyalty.'))
      .finally(() => setLoading(false));
  }, [customerId]);

  if (!customerId) {
    return (
      <div className="card p-8 text-center text-slate-500 text-sm">
        Complete your <Link to="/account" className="text-brand-600 font-semibold hover:underline">profile</Link> to see your loyalty balance.
      </div>
    );
  }

  if (loading) return <div className="card p-8 animate-pulse"><div className="h-4 bg-slate-100 rounded w-1/2"/></div>;
  if (error || !loyalty) return <div className="card p-8 text-red-600 text-sm">{error || 'Loyalty unavailable.'}</div>;

  // Tier progress: distance to next tier
  const currentTier = loyalty.tier || 1;
  const currentPoints = loyalty.points || 0;
  const nextTier = TIER_THRESHOLDS.find(t => t.tier > currentTier);
  const progressPct = nextTier
    ? Math.min(100, (currentPoints / nextTier.min) * 100)
    : 100;

  return (
    <div className="space-y-6">
      {/* Hero card */}
      <div className={`card p-6 border-2 ${TIER_STYLE[currentTier] || ''}`}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="text-xs uppercase tracking-wider font-bold opacity-80">Current tier</div>
            <div className="font-display font-bold text-3xl flex items-center gap-2 mt-1">
              <Award size={26}/> {TIER_NAME[currentTier] || '—'}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wider font-bold opacity-80">Points</div>
            <div className="font-display font-bold text-3xl">{currentPoints.toLocaleString()}</div>
          </div>
        </div>

        {nextTier && (
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-semibold mb-2">
              <span>Progress to {nextTier.name}</span>
              <span>{currentPoints} / {nextTier.min}</span>
            </div>
            <div className="h-2 bg-white/50 rounded-full overflow-hidden">
              <div className="h-full bg-brand-500 rounded-full transition-all" style={{ width: `${progressPct}%` }}/>
            </div>
            <p className="text-xs mt-2 opacity-80">
              Earn {Math.max(0, nextTier.min - currentPoints)} more points to reach {nextTier.name} tier.
            </p>
          </div>
        )}
        {!nextTier && (
          <p className="text-xs mt-4 opacity-80">You've reached our highest tier — thank you for your loyalty!</p>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="card p-5">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Total spent</div>
          <div className="font-display font-bold text-2xl text-slate-900 mt-1">{eur(loyalty.totalSpent)}</div>
        </div>
        <div className="card p-5">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Lifetime transactions</div>
          <div className="font-display font-bold text-2xl text-slate-900 mt-1">{loyalty.history?.length || 0}</div>
        </div>
      </div>

      {/* History */}
      <div className="card overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-display font-bold text-slate-900">Recent activity</h3>
        </div>
        {(loyalty.history?.length || 0) === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">No loyalty activity yet.</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {loyalty.history.map(t => {
              const positive = TXN_IS_POSITIVE[t.transactionType];
              return (
                <li key={t.id} className="p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-800">{TXN_TYPE_NAME[t.transactionType] || '—'}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{fmtDateTime(t.transactionDate)}</div>
                    {t.notes && <div className="text-xs text-slate-400 mt-0.5 italic">{t.notes}</div>}
                  </div>
                  <div className={`font-bold text-lg ${positive ? 'text-green-600' : 'text-amber-600'}`}>
                    {positive ? '+' : '−'}{Math.abs(t.points).toLocaleString()}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

// ── Tiny helpers ────────────────────────────────────────────────────────────

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-400 text-sm';

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">{label}</span>
      {children}
    </label>
  );
}

function Detail({ icon: Icon, label, value, children }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-full bg-slate-50 text-slate-500 grid place-items-center flex-shrink-0">
        <Icon size={14}/>
      </div>
      <div className="min-w-0 flex-1">
        <dt className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</dt>
        <dd className="text-sm text-slate-800">{children || value || <span className="text-slate-300 italic">Not set</span>}</dd>
      </div>
    </div>
  );
}

function Row({ label, value, bold, negative }) {
  return (
    <div className="flex items-center justify-between">
      <dt className={bold ? 'font-display font-bold text-slate-900' : 'text-slate-500'}>{label}</dt>
      <dd className={bold ? 'font-display font-bold text-xl text-brand-600' : negative ? 'text-amber-600' : 'text-slate-900'}>{value}</dd>
    </div>
  );
}
