import { useCallback, useState } from 'react';
import { Award } from 'lucide-react';
import { fetchBrandsPaged, createBrand, updateBrand, deleteBrand } from '../../api/catalog.js';
import SimpleFormModal from '../../components/admin/SimpleFormModal.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Pagination, { usePagedQuery, useDebouncedValue } from '../../components/Pagination.jsx';
import { Toolbar, StatusPill, RowActions } from './Categories.jsx';

const FIELDS = [
  { key: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g. Mevgal' },
  { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Brand story / tagline…' },
  { key: 'logoUrl', label: 'Logo URL', type: 'url', placeholder: 'https://…' }
];

export default function Brands() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');

  const fetcher = useCallback(
    (page, pageSize) => fetchBrandsPaged({ search: debouncedSearch || undefined, page, pageSize }),
    [debouncedSearch]
  );
  const q = usePagedQuery(fetcher, [debouncedSearch]);

  const handleCreate = async (dto) => { setMutationError(''); await createBrand(dto); q.reload(); };
  const handleUpdate = async (dto) => { setMutationError(''); await updateBrand(editing.id, dto); q.reload(); };
  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setMutationError('');
    try {
      await deleteBrand(deleting.id);
      setDeleting(null);
      q.reload();
    } catch (err) {
      setMutationError(err?.response?.data?.message || `Could not delete "${deleting.name}". It may still have products attached.`);
    } finally {
      setDeleteBusy(false);
    }
  };

  const error = mutationError || q.error;

  return (
    <div className="space-y-6">
      <Toolbar
        search={search}
        onSearch={setSearch}
        loading={q.loading}
        onRefresh={q.reload}
        onNew={() => setEditing('new')}
        newLabel="New brand"
      />

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {q.loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 4 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : q.items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-slate-500">
                    {search ? 'No brands match your search.' : 'No brands yet — create one to get started.'}
                  </td>
                </tr>
              ) : q.items.map(b => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {b.logoUrl ? (
                        <img src={b.logoUrl} alt="" className="w-10 h-10 rounded-lg object-contain bg-slate-100 flex-shrink-0 p-1"/>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 grid place-items-center flex-shrink-0">
                          <Award size={16}/>
                        </div>
                      )}
                      <div className="font-semibold text-slate-800">{b.name}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-500 max-w-md truncate">
                    {b.description || <span className="text-slate-300 italic">No description</span>}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill active={b.isActive}/>
                  </td>
                  <td className="px-4 py-3">
                    <RowActions
                      onEdit={() => setEditing(b)}
                      onDelete={() => setDeleting(b)}
                      name={b.name}
                    />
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
        title={editing === 'new' ? 'New brand' : 'Edit brand'}
        subtitle={editing === 'new' ? 'Add a manufacturer or label.' : `Editing ${editing?.name}`}
        fields={FIELDS}
        onSubmit={editing === 'new' ? handleCreate : handleUpdate}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete this brand?"
        message={
          deleting
            ? `"${deleting.name}" will be removed permanently. The API will reject the delete if it still has products attached.`
            : ''
        }
        busy={deleteBusy}
      />
    </div>
  );
}
