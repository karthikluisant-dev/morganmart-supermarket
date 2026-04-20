import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Pencil, Trash2, Phone, Mail, MapPin, Calendar, User as UserIcon,
  Award, Plus, Minus, Hash, RefreshCw, Receipt
} from 'lucide-react';
import {
  fetchCustomer, updateCustomer, deleteCustomer, fetchLoyalty,
  TIER_NAME, TIER_STYLE, TXN_TYPE_NAME, TXN_IS_POSITIVE
} from '../../api/customers.js';
import SimpleFormModal from '../../components/admin/SimpleFormModal.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import LoyaltyActionModal from '../../components/admin/LoyaltyActionModal.jsx';

const FIELDS = [
  { key: 'fullName', label: 'Full name', type: 'text', required: true },
  { key: 'phone', label: 'Phone', type: 'text', required: true },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'dateOfBirth', label: 'Date of birth', type: 'date' },
  {
    key: 'gender', label: 'Gender', type: 'select',
    options: [
      { value: 'Male', label: 'Male' },
      { value: 'Female', label: 'Female' },
      { value: 'Other', label: 'Other' }
    ]
  },
  { key: 'address', label: 'Address', type: 'textarea', rows: 2 },
  { key: 'city', label: 'City', type: 'text' }
];

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDate = (s) => s ? new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const fmtDateTime = (s) => s ? new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export default function CustomerDetail() {
  const { id } = useParams();
  const customerId = Number(id);
  const nav = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [loyalty, setLoyalty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [loyaltyMode, setLoyaltyMode] = useState(null); // null | 'earn' | 'redeem'

  const load = () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    return Promise.all([
      fetchCustomer(customerId),
      fetchLoyalty(customerId).catch(() => null) // detail page should still render even if loyalty fails
    ])
      .then(([c, l]) => {
        setCustomer(c);
        setLoyalty(l);
      })
      .catch(err => {
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          setError(err?.response?.data?.message || 'Could not load customer.');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [customerId]);

  const refreshLoyalty = () => {
    fetchLoyalty(customerId).then(setLoyalty).catch(() => {});
    fetchCustomer(customerId).then(setCustomer).catch(() => {});
  };

  const handleUpdate = async (dto) => {
    const updated = await updateCustomer(customerId, dto);
    setCustomer(updated);
  };

  const handleDelete = async () => {
    setDeleteBusy(true);
    try {
      await deleteCustomer(customerId);
      nav('/admin/customers');
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        'Could not delete this customer. They may be referenced by existing orders.'
      );
      setDeleteBusy(false);
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-slate-100 rounded w-1/3"/>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 p-6 space-y-3">
            <div className="h-4 bg-slate-100 rounded w-1/2"/>
            <div className="h-4 bg-slate-100 rounded w-2/3"/>
            <div className="h-4 bg-slate-100 rounded w-1/3"/>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-3">
            <div className="h-4 bg-slate-100 rounded w-1/2"/>
            <div className="h-10 bg-slate-100 rounded"/>
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
        <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">Customer not found</h2>
        <p className="text-slate-500 mb-6">This customer record may have been deleted.</p>
        <Link to="/admin/customers" className="btn-primary">← Back to customers</Link>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-6">{error || 'Customer unavailable.'}</div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header strip */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/admin/customers" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600 mb-2">
            <ArrowLeft size={14}/> Back to customers
          </Link>
          <h2 className="font-display text-2xl font-bold text-slate-900">{customer.fullName}</h2>
          <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
            <span className="font-mono">{customer.code}</span>
            <span>·</span>
            <span>Member since {fmtDate(customer.joinedDate)}</span>
            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${customer.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
              {customer.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/admin/orders?customerId=${customer.id}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <Receipt size={14}/> View orders
          </Link>
          <button
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <Pencil size={14}/> Edit
          </button>
          <button
            onClick={() => setDeleting(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border border-red-200 text-red-600 hover:bg-red-50"
          >
            <Trash2 size={14}/> Delete
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Profile */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-display font-bold text-slate-900 mb-4">Profile</h3>
          <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
            <Detail icon={Phone} label="Phone" value={customer.phone} />
            <Detail icon={Mail} label="Email" value={customer.email} />
            <Detail icon={Calendar} label="Date of birth" value={fmtDate(customer.dateOfBirth)} />
            <Detail icon={UserIcon} label="Gender" value={customer.gender} />
            <Detail icon={MapPin} label="City" value={customer.city} />
            <Detail icon={Hash} label="Code" value={customer.code} />
          </dl>
          {customer.address && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold mb-1">Address</div>
              <div className="text-sm text-slate-700 whitespace-pre-line">{customer.address}</div>
            </div>
          )}
        </div>

        {/* Loyalty card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-slate-900">Loyalty</h3>
            <button
              onClick={refreshLoyalty}
              aria-label="Refresh loyalty"
              className="w-7 h-7 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <RefreshCw size={12}/>
            </button>
          </div>

          <div className={`rounded-xl border p-4 ${TIER_STYLE[customer.loyaltyTier] || 'bg-slate-50 border-slate-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider font-bold opacity-80">Current tier</div>
                <div className="font-display font-bold text-2xl flex items-center gap-2 mt-0.5">
                  <Award size={20}/>
                  {TIER_NAME[customer.loyaltyTier] || '—'}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-center">
            <div className="bg-slate-50 rounded-xl p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Points</div>
              <div className="font-display font-bold text-xl text-slate-900">{customer.loyaltyPoints?.toLocaleString() || 0}</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Total spent</div>
              <div className="font-display font-bold text-xl text-slate-900">{eur(customer.totalSpent)}</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              onClick={() => setLoyaltyMode('earn')}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white"
            >
              <Plus size={14}/> Award
            </button>
            <button
              onClick={() => setLoyaltyMode('redeem')}
              disabled={!customer.loyaltyPoints}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-full text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Minus size={14}/> Redeem
            </button>
          </div>
        </div>
      </div>

      {/* Loyalty history */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-display font-bold text-slate-900">Loyalty history</h3>
          <p className="text-xs text-slate-500 mt-1">All earn, redeem, expire and adjustment events for this customer.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Reference</th>
                <th className="px-6 py-3">Notes</th>
                <th className="px-6 py-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!loyalty?.history?.length ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    No loyalty activity yet.
                  </td>
                </tr>
              ) : (
                loyalty.history.map(t => {
                  const positive = TXN_IS_POSITIVE[t.transactionType];
                  return (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3 text-slate-600">{fmtDateTime(t.transactionDate)}</td>
                      <td className="px-6 py-3">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${positive ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {TXN_TYPE_NAME[t.transactionType] || '—'}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-slate-600 font-mono text-xs">{t.referenceNo || '—'}</td>
                      <td className="px-6 py-3 text-slate-500 max-w-md truncate">{t.notes || '—'}</td>
                      <td className={`px-6 py-3 text-right font-bold ${positive ? 'text-green-700' : 'text-amber-700'}`}>
                        {positive ? '+' : '−'}{Math.abs(t.points).toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <SimpleFormModal
        open={editing}
        onClose={() => setEditing(false)}
        entity={customer}
        title="Edit customer"
        subtitle={`Editing ${customer.fullName}`}
        fields={FIELDS}
        onSubmit={handleUpdate}
      />

      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        onConfirm={handleDelete}
        title="Delete this customer?"
        message={`"${customer.fullName}" will be removed permanently along with their loyalty history. The API will reject if there are existing orders.`}
        busy={deleteBusy}
      />

      <LoyaltyActionModal
        open={loyaltyMode !== null}
        onClose={() => setLoyaltyMode(null)}
        mode={loyaltyMode}
        customer={customer}
        onSuccess={refreshLoyalty}
      />
    </div>
  );
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-full bg-slate-50 text-slate-500 grid place-items-center flex-shrink-0">
        <Icon size={14}/>
      </div>
      <div className="min-w-0 flex-1">
        <dt className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</dt>
        <dd className="text-sm text-slate-800 truncate">{value || <span className="text-slate-300 italic">Not set</span>}</dd>
      </div>
    </div>
  );
}
