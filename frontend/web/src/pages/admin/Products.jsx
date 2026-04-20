import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, RefreshCw, Filter } from 'lucide-react';
import {
  fetchProductsPaged, fetchBrands, fetchSubcategories,
  createProduct, updateProduct, deleteProduct
} from '../../api/catalog.js';
import ProductFormModal from '../../components/admin/ProductFormModal.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Pagination, { usePagedQuery, useDebouncedValue } from '../../components/Pagination.jsx';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Products() {
  // Dropdown sources — loaded once, not paginated.
  const [brands, setBrands] = useState([]);
  const [subcategories, setSubcategories] = useState([]);

  // Filters (controlled state).
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [brandFilter, setBrandFilter] = useState('');
  const [subFilter, setSubFilter] = useState('');

  // Mutation state
  const [editing, setEditing] = useState(null); // null | 'new' | productObject
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');

  useEffect(() => {
    Promise.all([fetchBrands(), fetchSubcategories()])
      .then(([b, s]) => { setBrands(b); setSubcategories(s); })
      .catch(() => { /* dropdown failures don't block the table */ });
  }, []);

  // Server-paged products query — refetches whenever filters or page change.
  const fetcher = useCallback(
    (page, pageSize) => fetchProductsPaged({
      search: debouncedSearch || undefined,
      brandId: brandFilter ? Number(brandFilter) : undefined,
      subcategoryId: subFilter ? Number(subFilter) : undefined,
      page,
      pageSize
    }),
    [debouncedSearch, brandFilter, subFilter]
  );
  const q = usePagedQuery(fetcher, [debouncedSearch, brandFilter, subFilter]);

  const handleCreate = async (dto) => {
    setMutationError('');
    await createProduct(dto);
    q.reload();
  };

  const handleUpdate = async (dto) => {
    setMutationError('');
    await updateProduct(editing.id, dto);
    q.reload();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setMutationError('');
    try {
      await deleteProduct(deleting.id);
      setDeleting(null);
      q.reload();
    } catch (err) {
      setMutationError(
        err?.response?.data?.message ||
        `Could not delete "${deleting.name}". It may be referenced by existing orders.`
      );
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
            placeholder="Search by name or SKU…"
            className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
          />
        </div>

        <div className="flex items-center gap-2 text-slate-500">
          <Filter size={14}/>
          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="px-3 py-2 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400"
          >
            <option value="">All brands</option>
            {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select
            value={subFilter}
            onChange={(e) => setSubFilter(e.target.value)}
            className="px-3 py-2 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400"
          >
            <option value="">All subcategories</option>
            {subcategories.map(s => (
              <option key={s.id} value={s.id}>
                {s.categoryName ? `${s.categoryName} › ${s.name}` : s.name}
              </option>
            ))}
          </select>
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
            <Plus size={14}/> New product
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">Subcategory</th>
                <th className="px-4 py-3 text-right">Selling</th>
                <th className="px-4 py-3 text-right">MRP</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {q.loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 8 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-full max-w-[120px]"/></td>
                    ))}
                  </tr>
                ))
              ) : q.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                    No products match your filters.
                  </td>
                </tr>
              ) : (
                q.items.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={p.image} alt="" className="w-10 h-10 rounded-lg object-cover bg-slate-100 flex-shrink-0"/>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 truncate max-w-[260px]">{p.name}</div>
                          {p.unit && <div className="text-xs text-slate-400">per {p.unit}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.sku}</td>
                    <td className="px-4 py-3 text-slate-700">{p.brand || '—'}</td>
                    <td className="px-4 py-3 text-slate-700">{p.subcategoryName || '—'}</td>
                    <td className="px-4 py-3 text-right font-semibold text-brand-600">{eur(p.price)}</td>
                    <td className="px-4 py-3 text-right text-slate-500">{p.oldPrice ? eur(p.oldPrice) : eur(p.price)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${p.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                        {p.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setEditing(p)}
                          aria-label={`Edit ${p.name}`}
                          className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                        >
                          <Pencil size={14}/>
                        </button>
                        <button
                          onClick={() => setDeleting(p)}
                          aria-label={`Delete ${p.name}`}
                          className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={14}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination {...q} />
      </div>

      {/* Modals */}
      <ProductFormModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        product={editing && editing !== 'new' ? editing : null}
        brands={brands}
        subcategories={subcategories}
        onSubmit={editing === 'new' ? handleCreate : handleUpdate}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete this product?"
        message={
          deleting
            ? `"${deleting.name}" will be permanently removed from the catalog. If it's referenced by existing orders the API will reject the delete.`
            : ''
        }
        busy={deleteBusy}
      />
    </div>
  );
}
