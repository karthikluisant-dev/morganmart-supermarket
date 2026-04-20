import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Pencil, Trash2, RefreshCw, Phone, Mail } from 'lucide-react';
import {
  fetchCustomersPaged, createCustomer, updateCustomer, deleteCustomer,
  TIER_NAME, TIER_STYLE
} from '../../api/customers.js';
import SimpleFormModal from '../../components/admin/SimpleFormModal.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Pagination, { usePagedQuery, useDebouncedValue } from '../../components/Pagination.jsx';

const FIELDS = [
  { key: 'fullName', label: 'Full name', type: 'text', required: true },
  { key: 'phone', label: 'Phone', type: 'text', required: true, placeholder: '+30 …' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'dateOfBirth', label: 'Date of birth', type: 'date' },
  {
    key: 'gender',
    label: 'Gender',
    type: 'select',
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

export default function Customers() {
  const nav = useNavigate();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');

  // Note: tier filter was previously client-side. With server pagination it
  // would only filter the current page, which is misleading. If you want
  // tier filtering that respects pagination, add a `tier` query param to the
  // BE CustomerService.GetAllAsync — it's a one-line where clause.
  const fetcher = useCallback(
    (page, pageSize) => fetchCustomersPaged({ search: debouncedSearch || undefined, page, pageSize }),
    [debouncedSearch]
  );
  const q = usePagedQuery(fetcher, [debouncedSearch]);

  const handleCreate = async (dto) => { setMutationError(''); await createCustomer(dto); q.reload(); };
  const handleUpdate = async (dto) => { setMutationError(''); await updateCustomer(editing.id, dto); q.reload(); };
  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setMutationError('');
    try {
      await deleteCustomer(deleting.id);
      setDeleting(null);
      q.reload();
    } catch (err) {
      setMutationError(err?.response?.data?.message || `Could not delete "${deleting.fullName}". They may be referenced by existing orders.`);
    } finally {
      setDeleteBusy(false);
    }
  };

  const error = mutationError || q.error;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email or code…"
            className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
          />
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={q.reload}
            disabled={q.loading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={14} className={q.loading ? 'animate-spin' : ''}/> Refresh
          </button>
          <button
            onClick={() => setEditing('new')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white"
          >
            <Plus size={14}/> New customer
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Tier</th>
                <th className="px-4 py-3 text-right">Points</th>
                <th className="px-4 py-3 text-right">Total Spent</th>
                <th className="px-4 py-3">Status</th>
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
                    No customers match your filters.
                  </td>
                </tr>
              ) : q.items.map(c => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 grid place-items-center font-bold flex-shrink-0">
                        {c.fullName?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800">{c.fullName}</div>
                        <div className="text-xs text-slate-400 font-mono">{c.code}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-slate-700"><Phone size={12} className="text-slate-400"/> {c.phone}</div>
                    {c.email && <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5"><Mail size={10} className="text-slate-400"/> {c.email}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${TIER_STYLE[c.loyaltyTier] || 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                      {TIER_NAME[c.loyaltyTier] || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">{c.loyaltyPoints?.toLocaleString() || 0}</td>
                  <td className="px-4 py-3 text-right text-slate-700">{eur(c.totalSpent)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => nav(`/admin/customers/${c.id}`)}
                        aria-label={`View ${c.fullName}`}
                        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                      >
                        <Eye size={14}/>
                      </button>
                      <button
                        onClick={() => setEditing(c)}
                        aria-label={`Edit ${c.fullName}`}
                        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                      >
                        <Pencil size={14}/>
                      </button>
                      <button
                        onClick={() => setDeleting(c)}
                        aria-label={`Delete ${c.fullName}`}
                        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={14}/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination {...q} />
      </div>

      <SimpleFormModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        entity={editing && editing !== 'new' ? editing : null}
        title={editing === 'new' ? 'New customer' : 'Edit customer'}
        subtitle={editing === 'new' ? 'Add a new loyalty customer.' : `Editing ${editing?.fullName}`}
        fields={FIELDS}
        onSubmit={editing === 'new' ? handleCreate : handleUpdate}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete this customer?"
        message={
          deleting
            ? `"${deleting.fullName}" will be removed permanently along with their loyalty history. The API will reject the delete if they're referenced by existing orders.`
            : ''
        }
        busy={deleteBusy}
      />
    </div>
  );
}
