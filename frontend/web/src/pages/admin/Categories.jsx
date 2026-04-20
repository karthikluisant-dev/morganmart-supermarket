import { useCallback, useState } from 'react';
import { Plus, Search, Pencil, Trash2, RefreshCw, Tag } from 'lucide-react';
import { fetchCategoriesPaged, createCategory, updateCategory, deleteCategory } from '../../api/catalog.js';
import SimpleFormModal from '../../components/admin/SimpleFormModal.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Pagination, { usePagedQuery, useDebouncedValue } from '../../components/Pagination.jsx';

const FIELDS = [
  { key: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g. Dairy & Eggs' },
  { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Optional shelf-front blurb…' },
  { key: 'imageUrl', label: 'Image URL', type: 'url', placeholder: 'https://…' }
];

export default function Categories() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [editing, setEditing] = useState(null); // null | 'new' | category
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');

  const fetcher = useCallback(
    (page, pageSize) => fetchCategoriesPaged({ search: debouncedSearch || undefined, page, pageSize }),
    [debouncedSearch]
  );
  const q = usePagedQuery(fetcher, [debouncedSearch]);

  const handleCreate = async (dto) => { setMutationError(''); await createCategory(dto); q.reload(); };
  const handleUpdate = async (dto) => { setMutationError(''); await updateCategory(editing.id, dto); q.reload(); };
  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setMutationError('');
    try {
      await deleteCategory(deleting.id);
      setDeleting(null);
      q.reload();
    } catch (err) {
      setMutationError(err?.response?.data?.message || `Could not delete "${deleting.name}". It may still contain subcategories.`);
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
        newLabel="New category"
      />

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Category</th>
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
                    {search ? 'No categories match your search.' : 'No categories yet — create one to get started.'}
                  </td>
                </tr>
              ) : q.items.map(c => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {c.imageUrl ? (
                        <img src={c.imageUrl} alt="" className="w-10 h-10 rounded-lg object-cover bg-slate-100 flex-shrink-0"/>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 grid place-items-center flex-shrink-0">
                          <Tag size={16}/>
                        </div>
                      )}
                      <div className="font-semibold text-slate-800">{c.name}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-500 max-w-md truncate">
                    {c.description || <span className="text-slate-300 italic">No description</span>}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill active={c.isActive}/>
                  </td>
                  <td className="px-4 py-3">
                    <RowActions
                      onEdit={() => setEditing(c)}
                      onDelete={() => setDeleting(c)}
                      name={c.name}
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
        title={editing === 'new' ? 'New category' : 'Edit category'}
        subtitle={editing === 'new' ? 'Add a top-level grouping for products.' : `Editing ${editing?.name}`}
        fields={FIELDS}
        onSubmit={editing === 'new' ? handleCreate : handleUpdate}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete this category?"
        message={
          deleting
            ? `"${deleting.name}" will be removed permanently. The API will reject the delete if it still has subcategories or products attached.`
            : ''
        }
        busy={deleteBusy}
      />
    </div>
  );
}

// ── Shared sub-components used by Categories / Brands / Subcategories ──────
// Kept inline here because the three pages live in the same domain.

export function Toolbar({ search, onSearch, loading, onRefresh, onNew, newLabel, children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
      <div className="relative flex-1 min-w-[200px]">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search…"
          className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
        />
      </div>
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
          onClick={onNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white"
        >
          <Plus size={14}/> {newLabel}
        </button>
      </div>
    </div>
  );
}

export function StatusPill({ active }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
      {active ? 'Active' : 'Hidden'}
    </span>
  );
}

export function RowActions({ onEdit, onDelete, name }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        onClick={onEdit}
        aria-label={`Edit ${name}`}
        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand-600"
      >
        <Pencil size={14}/>
      </button>
      <button
        onClick={onDelete}
        aria-label={`Delete ${name}`}
        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 size={14}/>
      </button>
    </div>
  );
}
