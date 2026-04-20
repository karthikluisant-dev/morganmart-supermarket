import { useCallback, useEffect, useState } from 'react';
import {
  Boxes, ArrowDownUp, Warehouse as WarehouseIcon,
  Plus, Search, RefreshCw, Pencil, Trash2, AlertTriangle, Filter, Calendar
} from 'lucide-react';
import {
  fetchStockPaged, fetchMovementsPaged, fetchValuation,
  fetchWarehouses, fetchWarehousesPaged,
  createWarehouse, updateWarehouse, deleteWarehouse,
  MOVEMENT_NAME, MOVEMENT_STYLE, MOVEMENT_IS_INFLOW
} from '../../api/inventory.js';
import { fetchProducts } from '../../api/catalog.js';
import StockLevelsModal from '../../components/admin/StockLevelsModal.jsx';
import RecordMovementModal from '../../components/admin/RecordMovementModal.jsx';
import SimpleFormModal from '../../components/admin/SimpleFormModal.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import ProductCombobox from '../../components/admin/ProductCombobox.jsx';
import Pagination, { usePagedQuery, useDebouncedValue } from '../../components/Pagination.jsx';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDateTime = (s) =>
  s ? new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

const TABS = [
  { id: 'stock', label: 'Stock Levels', icon: Boxes },
  { id: 'movements', label: 'Movements', icon: ArrowDownUp },
  { id: 'warehouses', label: 'Warehouses', icon: WarehouseIcon }
];

export default function Inventory() {
  const [tab, setTab] = useState('stock');

  // Shared dropdown sources used across tabs (RecordMovement modal needs them).
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [valuation, setValuation] = useState([]);
  const [bootError, setBootError] = useState('');
  const [bootLoading, setBootLoading] = useState(true);

  const reloadShared = useCallback(() => {
    setBootLoading(true);
    setBootError('');
    return Promise.all([
      fetchProducts(),
      fetchWarehouses(),
      fetchValuation().catch(() => [])
    ])
      .then(([p, w, v]) => {
        setProducts(p);
        setWarehouses(w);
        setValuation(v);
      })
      .catch(err => setBootError(err?.response?.data?.message || 'Could not load inventory data.'))
      .finally(() => setBootLoading(false));
  }, []);

  useEffect(() => { reloadShared(); }, [reloadShared]);

  const refreshValuation = useCallback(() => {
    fetchValuation().then(setValuation).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      {bootError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{bootError}</div>
      )}

      <ValuationStrip valuation={valuation} loading={bootLoading} />

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-1 inline-flex">
        {TABS.map(t => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                active ? 'bg-brand-500 text-white shadow' : 'text-slate-600 hover:text-brand-600'
              }`}
            >
              <Icon size={14}/> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'stock' && (
        <StockLevelsTab
          warehouses={warehouses}
          onValuationChange={refreshValuation}
        />
      )}
      {tab === 'movements' && (
        <MovementsTab
          products={products}
          warehouses={warehouses}
          onMovementRecorded={refreshValuation}
        />
      )}
      {tab === 'warehouses' && (
        <WarehousesTab onChanged={reloadShared} />
      )}
    </div>
  );
}

// ── Valuation strip ────────────────────────────────────────────────────────

function ValuationStrip({ valuation, loading }) {
  const totalValue = valuation.reduce((s, v) => s + (v.totalValue || 0), 0);
  const totalItems = valuation.reduce((s, v) => s + (v.totalItems || 0), 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold">Total inventory value</div>
        {loading ? (
          <div className="h-7 mt-2 bg-slate-100 rounded w-3/4 animate-pulse"/>
        ) : (
          <div className="font-display text-2xl font-bold text-slate-900 mt-1">{eur(totalValue)}</div>
        )}
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold">Items on hand</div>
        {loading ? (
          <div className="h-7 mt-2 bg-slate-100 rounded w-1/2 animate-pulse"/>
        ) : (
          <div className="font-display text-2xl font-bold text-slate-900 mt-1">{Number(totalItems).toLocaleString()}</div>
        )}
      </div>
      {valuation.slice(0, 2).map(v => (
        <div key={v.warehouseId} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold truncate">{v.warehouseName || `WH #${v.warehouseId}`}</div>
          <div className="font-display text-xl font-bold text-slate-900 mt-1">{eur(v.totalValue)}</div>
          <div className="text-xs text-slate-500 mt-0.5">{Number(v.totalItems).toLocaleString()} items</div>
        </div>
      ))}
    </div>
  );
}

// ── Stock Levels tab ───────────────────────────────────────────────────────

function StockLevelsTab({ warehouses, onValuationChange }) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetcher = useCallback(
    (page, pageSize) => fetchStockPaged({
      warehouseId: warehouseFilter ? Number(warehouseFilter) : undefined,
      lowStockOnly: lowStockOnly || undefined,
      search: debouncedSearch || undefined,
      page,
      pageSize
    }),
    [warehouseFilter, lowStockOnly, debouncedSearch]
  );
  const q = usePagedQuery(fetcher, [warehouseFilter, lowStockOnly, debouncedSearch]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or SKU…"
            className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-slate-400"/>
          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className="px-3 py-2 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400"
          >
            <option value="">All warehouses</option>
            {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
              className="accent-brand-500"
            />
            Low stock only
          </label>
        </div>
        <button
          onClick={q.reload}
          disabled={q.loading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ml-auto"
        >
          <RefreshCw size={14} className={q.loading ? 'animate-spin' : ''}/> Refresh
        </button>
      </div>

      {q.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{q.error}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3 text-right">On hand</th>
                <th className="px-4 py-3 text-right">Reorder</th>
                <th className="px-4 py-3 text-right">Max</th>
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
                    No stock items match your filters. Products with no recorded movements won't appear here — record an initial Purchase to add them.
                  </td>
                </tr>
              ) : q.items.map(s => (
                <tr key={s.id} className={`hover:bg-slate-50 ${s.isLowStock ? 'bg-amber-50/40' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-800">{s.productName}</div>
                    <div className="text-xs text-slate-400 font-mono">{s.sku}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{s.warehouseName || `#${s.warehouseId}`}</td>
                  <td className={`px-4 py-3 text-right font-bold ${s.isLowStock ? 'text-amber-700' : 'text-slate-900'}`}>
                    {Number(s.quantity).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">{Number(s.reorderLevel).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{Number(s.maxLevel).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    {s.isLowStock ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-700">
                        <AlertTriangle size={10}/> Low
                      </span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-green-100 text-green-700">OK</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end">
                      <button
                        onClick={() => setEditing(s)}
                        aria-label={`Edit levels for ${s.productName}`}
                        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                      >
                        <Pencil size={14}/>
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

      <StockLevelsModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        stock={editing}
        onSuccess={() => {
          q.reload();
          onValuationChange?.();
        }}
      />
    </div>
  );
}

// ── Movements tab ──────────────────────────────────────────────────────────

function MovementsTab({ products, warehouses, onMovementRecorded }) {
  const [productFilter, setProductFilter] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [recording, setRecording] = useState(false);

  const fetcher = useCallback(
    (page, pageSize) => fetchMovementsPaged({
      productId: productFilter ? Number(productFilter) : undefined,
      warehouseId: warehouseFilter ? Number(warehouseFilter) : undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      page,
      pageSize
    }),
    [productFilter, warehouseFilter, fromDate, toDate]
  );
  const q = usePagedQuery(fetcher, [productFilter, warehouseFilter, fromDate, toDate]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[260px]">
            <ProductCombobox
              value={productFilter}
              onChange={(v) => setProductFilter(v ? String(v) : '')}
              products={products}
              placeholder="Filter by product…"
              allOptionLabel="All products"
            />
          </div>
          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className="px-3 py-2 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400"
          >
            <option value="">All warehouses</option>
            {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <button
            onClick={q.reload}
            disabled={q.loading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ml-auto"
          >
            <RefreshCw size={14} className={q.loading ? 'animate-spin' : ''}/> Refresh
          </button>
          <button
            onClick={() => setRecording(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white"
          >
            <Plus size={14}/> Record movement
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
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
            <button onClick={() => { setFromDate(''); setToDate(''); }} className="text-xs text-slate-500 hover:text-brand-600">Clear</button>
          )}
        </div>
      </div>

      {q.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{q.error}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Quantity</th>
                <th className="px-4 py-3 text-right">Unit cost</th>
                <th className="px-4 py-3">Reference</th>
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
                    No movements match your filters.
                  </td>
                </tr>
              ) : q.items.map(m => {
                const inflow = MOVEMENT_IS_INFLOW[m.movementType];
                return (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{fmtDateTime(m.movementDate)}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{m.productName}</div>
                      <div className="text-xs text-slate-400 font-mono">{m.sku}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{m.warehouseName || `#${m.warehouseId}`}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${MOVEMENT_STYLE[m.movementType] || 'bg-slate-100 text-slate-500'}`}>
                        {MOVEMENT_NAME[m.movementType] || '—'}
                      </span>
                    </td>
                    <td className={`px-4 py-3 text-right font-bold ${inflow === true ? 'text-green-700' : inflow === false ? 'text-red-600' : 'text-slate-700'}`}>
                      {inflow === true ? '+' : inflow === false ? '−' : ''}{Math.abs(Number(m.quantity)).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">{m.unitCost > 0 ? eur(m.unitCost) : '—'}</td>
                    <td className="px-4 py-3 text-slate-600 font-mono text-xs">{m.referenceNo || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination {...q} />
      </div>

      <RecordMovementModal
        open={recording}
        onClose={() => setRecording(false)}
        products={products}
        warehouses={warehouses}
        onSuccess={() => {
          q.reload();
          onMovementRecorded?.();
        }}
      />
    </div>
  );
}

// ── Warehouses tab ─────────────────────────────────────────────────────────

const WAREHOUSE_FIELDS = [
  { key: 'name', label: 'Name', type: 'text', required: true },
  { key: 'location', label: 'Location', type: 'text' },
  { key: 'contactNumber', label: 'Contact number', type: 'text' }
];

function WarehousesTab({ onChanged }) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');

  const fetcher = useCallback(
    (page, pageSize) => fetchWarehousesPaged({ search: debouncedSearch || undefined, page, pageSize }),
    [debouncedSearch]
  );
  const q = usePagedQuery(fetcher, [debouncedSearch]);

  const handleCreate = async (dto) => {
    setMutationError('');
    await createWarehouse(dto);
    q.reload();
    onChanged?.();
  };
  const handleUpdate = async (dto) => {
    setMutationError('');
    await updateWarehouse(editing.id, dto);
    q.reload();
    onChanged?.();
  };
  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setMutationError('');
    try {
      await deleteWarehouse(deleting.id);
      setDeleting(null);
      q.reload();
      onChanged?.();
    } catch (err) {
      setMutationError(err?.response?.data?.message || `Could not delete "${deleting.name}". It may still hold stock.`);
    } finally {
      setDeleteBusy(false);
    }
  };

  const error = mutationError || q.error;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search warehouses…"
            className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
          />
        </div>
        <button
          onClick={() => setEditing('new')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white"
        >
          <Plus size={14}/> New warehouse
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {q.loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 5 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : q.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                    {search ? 'No warehouses match your search.' : 'No warehouses yet — create one to get started.'}
                  </td>
                </tr>
              ) : q.items.map(w => (
                <tr key={w.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-50 text-slate-500 grid place-items-center flex-shrink-0">
                        <WarehouseIcon size={16}/>
                      </div>
                      <div className="font-semibold text-slate-800">{w.name}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{w.location || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{w.contactNumber || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${w.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {w.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditing(w)}
                        aria-label={`Edit ${w.name}`}
                        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                      >
                        <Pencil size={14}/>
                      </button>
                      <button
                        onClick={() => setDeleting(w)}
                        aria-label={`Delete ${w.name}`}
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
        title={editing === 'new' ? 'New warehouse' : 'Edit warehouse'}
        subtitle={editing === 'new' ? 'Add a stocking location.' : `Editing ${editing?.name}`}
        fields={WAREHOUSE_FIELDS}
        onSubmit={editing === 'new' ? handleCreate : handleUpdate}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete this warehouse?"
        message={
          deleting
            ? `"${deleting.name}" will be removed permanently. The API will reject the delete if it still holds stock.`
            : ''
        }
        busy={deleteBusy}
      />
    </div>
  );
}
