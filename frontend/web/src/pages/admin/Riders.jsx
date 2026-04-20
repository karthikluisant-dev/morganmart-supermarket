import { useCallback, useState } from 'react';
import { Plus, Search, Pencil, Trash2, RefreshCw, Phone, Mail, Bike, CircleDot } from 'lucide-react';
import {
  fetchRidersPaged, createRider, updateRider, deleteRider, setRiderAvailability,
  VEHICLE_TYPE
} from '../../api/delivery.js';
import SimpleFormModal from '../../components/admin/SimpleFormModal.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Pagination, { usePagedQuery, useDebouncedValue } from '../../components/Pagination.jsx';

// Two field shapes — create includes the optional email/password pair that
// provisions a login account; edit omits them because the BE doesn't let you
// change credentials here (use the Auth area for password resets).
const VEHICLE_OPTIONS = Object.entries(VEHICLE_TYPE).map(([value, label]) => ({ value: Number(value), label }));

const CREATE_FIELDS = [
  { key: 'fullName', label: 'Full name', type: 'text', required: true },
  { key: 'phone', label: 'Phone', type: 'text', required: true, placeholder: '+30 …' },
  { key: 'email', label: 'Email (for login)', type: 'email', help: 'Optional. If set along with a password, the rider gets a login account and can sign in at /rider/login.' },
  { key: 'password', label: 'Password', type: 'password', help: 'Required only if you supplied an email above.' },
  { key: 'vehicleType', label: 'Vehicle', type: 'select', required: true, options: VEHICLE_OPTIONS },
  { key: 'vehicleNumber', label: 'Vehicle number', type: 'text', placeholder: 'ABC-1234' }
];

const EDIT_FIELDS = [
  { key: 'fullName', label: 'Full name', type: 'text', required: true },
  { key: 'phone', label: 'Phone', type: 'text', required: true },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'vehicleType', label: 'Vehicle', type: 'select', required: true, options: VEHICLE_OPTIONS },
  { key: 'vehicleNumber', label: 'Vehicle number', type: 'text' }
];

export default function Riders() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const fetcher = useCallback(
    (page, pageSize) => fetchRidersPaged({
      search: debouncedSearch || undefined,
      availableOnly: availableOnly || undefined,
      page,
      pageSize
    }),
    [debouncedSearch, availableOnly]
  );
  const q = usePagedQuery(fetcher, [debouncedSearch, availableOnly]);

  const handleCreate = async (dto) => {
    setMutationError('');
    // Password is only valid alongside email — strip both if not a full pair.
    if (!dto.email) { dto.email = null; dto.password = null; }
    await createRider(dto);
    q.reload();
  };

  const handleUpdate = async (dto) => {
    setMutationError('');
    // Edit DTO ships isAvailable from the row's current state; SimpleFormModal
    // adds isActive from its built-in toggle. Pair these so the BE doesn't
    // accidentally flip availability when only name/phone changed.
    await updateRider(editing.id, { ...dto, isAvailable: editing.isAvailable });
    q.reload();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setMutationError('');
    try {
      await deleteRider(deleting.id);
      setDeleting(null);
      q.reload();
    } catch (err) {
      setMutationError(err?.response?.data?.message || `Could not delete "${deleting.fullName}".`);
    } finally {
      setDeleteBusy(false);
    }
  };

  const toggleAvailability = async (rider) => {
    setTogglingId(rider.id);
    try {
      await setRiderAvailability(rider.id, !rider.isAvailable);
      q.reload();
    } catch (err) {
      setMutationError(err?.response?.data?.message || 'Could not update availability.');
    } finally {
      setTogglingId(null);
    }
  };

  const error = mutationError || q.error;
  const isEdit = editing && editing !== 'new';

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or phone…"
            className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700 px-3">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
            className="accent-brand-500 w-4 h-4"
          />
          Available only
        </label>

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
            <Plus size={14}/> New rider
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
                <th className="px-4 py-3">Rider</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Login</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {q.loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : q.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                    No riders yet. Create one to enable deliveries.
                  </td>
                </tr>
              ) : q.items.map(r => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 grid place-items-center font-bold flex-shrink-0">
                        {r.fullName?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800">{r.fullName}</div>
                        {!r.isActive && <div className="text-[10px] uppercase tracking-wider text-red-600 font-bold">Inactive</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-slate-700"><Phone size={12} className="text-slate-400"/> {r.phone}</div>
                    {r.email && <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5"><Mail size={10} className="text-slate-400"/> {r.email}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-slate-700"><Bike size={12} className="text-slate-400"/> {VEHICLE_TYPE[r.vehicleType] || '—'}</div>
                    {r.vehicleNumber && <div className="text-xs text-slate-500 font-mono mt-0.5">{r.vehicleNumber}</div>}
                  </td>
                  <td className="px-4 py-3">
                    {r.userId ? (
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border bg-sky-50 text-sky-700 border-sky-200">
                        Has login
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border bg-slate-50 text-slate-500 border-slate-200">
                        Directory
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      disabled={!r.isActive || togglingId === r.id}
                      onClick={() => toggleAvailability(r)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border transition ${
                        r.isAvailable
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                      } ${!r.isActive ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <CircleDot size={10} className={r.isAvailable ? 'text-emerald-500' : 'text-slate-400'}/>
                      {r.isAvailable ? 'On duty' : 'Off duty'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditing(r)}
                        aria-label={`Edit ${r.fullName}`}
                        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                      >
                        <Pencil size={14}/>
                      </button>
                      <button
                        onClick={() => setDeleting(r)}
                        aria-label={`Delete ${r.fullName}`}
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
        entity={isEdit ? editing : null}
        title={editing === 'new' ? 'New rider' : 'Edit rider'}
        subtitle={editing === 'new' ? 'Optionally provision a login account so they can sign in to the rider app.' : `Editing ${editing?.fullName}`}
        fields={isEdit ? EDIT_FIELDS : CREATE_FIELDS}
        onSubmit={isEdit ? handleUpdate : handleCreate}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete this rider?"
        message={
          deleting
            ? `"${deleting.fullName}" will be removed. The API rejects the delete if they're referenced by existing deliveries — deactivate them instead.`
            : ''
        }
        busy={deleteBusy}
      />
    </div>
  );
}
