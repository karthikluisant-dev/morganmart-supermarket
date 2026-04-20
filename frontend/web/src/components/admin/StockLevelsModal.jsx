import { useEffect, useState } from 'react';
import AdminModal from './AdminModal.jsx';
import { updateStockLevels } from '../../api/inventory.js';

/**
 * Edit the reorder + max levels for a single (product, warehouse) stock row.
 * The actual on-hand quantity is read-only here — it changes via movements.
 *
 * Props:
 *   - open, onClose
 *   - stock: existing StockItemDto
 *   - onSuccess(updatedRow): caller updates the table in place
 */
export default function StockLevelsModal({ open, onClose, stock, onSuccess }) {
  const [reorder, setReorder] = useState('');
  const [max, setMax] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !stock) return;
    setReorder(String(stock.reorderLevel ?? ''));
    setMax(String(stock.maxLevel ?? ''));
    setErr('');
    setBusy(false);
  }, [open, stock]);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    const r = Number(reorder);
    const m = Number(max);
    if (Number.isNaN(r) || r < 0) return setErr('Reorder level must be a non-negative number.');
    if (Number.isNaN(m) || m < 0) return setErr('Max level must be a non-negative number.');
    if (m > 0 && m < r) return setErr('Max level cannot be lower than the reorder level.');

    setBusy(true);
    try {
      const updated = await updateStockLevels({
        productId: stock.productId,
        warehouseId: stock.warehouseId,
        reorderLevel: r,
        maxLevel: m
      });
      onSuccess?.(updated);
      onClose();
    } catch (ex) {
      setErr(ex?.response?.data?.message || 'Could not update stock levels.');
      setBusy(false);
    }
  };

  return (
    <AdminModal
      open={open}
      onClose={busy ? () => {} : onClose}
      title="Edit stock levels"
      subtitle={stock ? `${stock.productName} @ ${stock.warehouseName}` : ''}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2 rounded-full text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="stock-levels-form"
            disabled={busy}
            className="px-5 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id="stock-levels-form" onSubmit={submit} className="space-y-4">
        {err && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{err}</div>}

        <div className="bg-slate-50 rounded-xl p-4">
          <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold mb-1">Current on-hand</div>
          <div className="font-display font-bold text-2xl text-slate-900">{Number(stock?.quantity ?? 0).toLocaleString()}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            On-hand changes via stock movements only — record a Purchase, Sale, Adjustment, or Damage to update it.
          </div>
        </div>

        <Field label="Reorder level *" help="When stock falls to or below this number, the item is flagged as low-stock.">
          <input
            type="number"
            min="0"
            step="any"
            value={reorder}
            onChange={(e) => setReorder(e.target.value)}
            className={inputCls}
            required
          />
        </Field>

        <Field label="Max level *" help="Target maximum stock level. Used for receiving and reorder suggestions.">
          <input
            type="number"
            min="0"
            step="any"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            className={inputCls}
            required
          />
        </Field>
      </form>
    </AdminModal>
  );
}

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-400 text-sm';

function Field({ label, help, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">{label}</span>
      {children}
      {help && <p className="text-xs text-slate-500 mt-1">{help}</p>}
    </label>
  );
}
