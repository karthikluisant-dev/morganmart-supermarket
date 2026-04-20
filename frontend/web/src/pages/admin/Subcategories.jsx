import { useCallback, useEffect, useMemo, useState } from 'react';
import { FolderTree } from 'lucide-react';
import {
  fetchSubcategoriesPaged, fetchCategories,
  createSubcategory, updateSubcategory, deleteSubcategory
} from '../../api/catalog.js';
import SimpleFormModal from '../../components/admin/SimpleFormModal.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Pagination, { usePagedQuery, useDebouncedValue } from '../../components/Pagination.jsx';
import { Toolbar, StatusPill, RowActions } from './Categories.jsx';

export default function Subcategories() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [parentFilter, setParentFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');

  // Categories dropdown — load once.
  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
  }, []);

  const fetcher = useCallback(
    (page, pageSize) => fetchSubcategoriesPaged({
      categoryId: parentFilter ? Number(parentFilter) : undefined,
      search: debouncedSearch || undefined,
      page,
      pageSize
    }),
    [parentFilter, debouncedSearch]
  );
  const q = usePagedQuery(fetcher, [parentFilter, debouncedSearch]);

  // Field schema is built per-render so the parent-category options stay in
  // sync if categories load after the modal mounts.
  const fields = useMemo(() => [
    { key: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g. Yogurt' },
    {
      key: 'categoryId',
      label: 'Parent category',
      type: 'select',
      required: true,
      options: categories.map(c => ({ value: c.id, label: c.name }))
    },
    { key: 'description', label: 'Description', type: 'textarea' }
  ], [categories]);

  const handleCreate = async (dto) => { setMutationError(''); await createSubcategory(dto); q.reload(); };
  const handleUpdate = async (dto) => { setMutationError(''); await updateSubcategory(editing.id, dto); q.reload(); };
  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setMutationError('');
    try {
      await deleteSubcategory(deleting.id);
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
        newLabel="New subcategory"
      >
        <select
          value={parentFilter}
          onChange={(e) => setParentFilter(e.target.value)}
          className="px-3 py-2 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400"
        >
          <option value="">All parents</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Toolbar>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Subcategory</th>
                <th className="px-4 py-3">Parent</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {q.loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 5 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : q.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                    {search || parentFilter ? 'No subcategories match your filters.' : 'No subcategories yet — create one to get started.'}
                  </td>
                </tr>
              ) : q.items.map(s => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-50 text-slate-500 grid place-items-center flex-shrink-0">
                        <FolderTree size={16}/>
                      </div>
                      <div className="font-semibold text-slate-800">{s.name}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{s.categoryName || '—'}</td>
                  <td className="px-4 py-3 text-slate-500 max-w-md truncate">
                    {s.description || <span className="text-slate-300 italic">No description</span>}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill active={s.isActive}/>
                  </td>
                  <td className="px-4 py-3">
                    <RowActions
                      onEdit={() => setEditing(s)}
                      onDelete={() => setDeleting(s)}
                      name={s.name}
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
        title={editing === 'new' ? 'New subcategory' : 'Edit subcategory'}
        subtitle={editing === 'new' ? 'Group products beneath a parent category.' : `Editing ${editing?.name}`}
        fields={fields}
        onSubmit={editing === 'new' ? handleCreate : handleUpdate}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete this subcategory?"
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
