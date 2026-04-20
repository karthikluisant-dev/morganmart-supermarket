import { useEffect, useState } from 'react';
import AdminModal from './AdminModal.jsx';
import ProductCombobox from './ProductCombobox.jsx';
import { recordMovement, MOVEMENT_TYPE } from '../../api/inventory.js';

// Movement types we expose in the form. Transfer is excluded because the
// BE's CreateStockMovementDto only has a single WarehouseId field — a real
// transfer would need a "from" + "to" pair, which the current contract
// doesn't support cleanly. If you need cross-warehouse moves, do them as a
// pair: Damage out of A, Purchase into B (or wait for a transfer endpoint).
const TYPE_OPTIONS = [
  { value: MOVEMENT_TYPE.Purchase, label: 'Purchase (stock in)', allowsNegative: false },
  { value: MOVEMENT_TYPE.Sale, label: 'Sale (stock out)', allowsNegative: false },
  { value: MOVEMENT_TYPE.Return, label: 'Return (stock in)', allowsNegative: false },
  { value: MOVEMENT_TYPE.Damage, label: 'Damage (stock out)', allowsNegative: false },
  { value: MOVEMENT_TYPE.Adjustment, label: 'Adjustment (signed)', allowsNegative: true }
];

/**
 * Record a stock movement. The BE infers stock-in vs stock-out from the
 * MovementType — quantity is always submitted as a positive number EXCEPT
 * for Adjustment, which accepts a signed value (positive adds, negative
 * removes — assumed; check service behaviour if it misbehaves).
 */
export default function RecordMovementModal({ open, onClose, products, warehouses, onSuccess }) {
  const [productId, setProductId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [movementType, setMovementType] = useState(String(MOVEMENT_TYPE.Purchase));
  const [quantity, setQuantity] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setProductId('');
    setWarehouseId(warehouses?.length === 1 ? String(warehouses[0].id) : '');
    setMovementType(String(MOVEMENT_TYPE.Purchase));
    setQuantity('');
    setUnitCost('');
    setReferenceNo('');
    setNotes('');
    setErr('');
    setBusy(false);
  }, [open, warehouses]);

  const selectedType = TYPE_OPTIONS.find(t => t.value === Number(movementType));
  const allowsNegative = selectedType?.allowsNegative ?? false;
  const isPurchase = Number(movementType) === MOVEMENT_TYPE.Purchase;

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!productId) return setErr('Please pick a product.');
    if (!warehouseId) return setErr('Please pick a warehouse.');
    const q = Number(quantity);
    if (Number.isNaN(q) || q === 0) return setErr('Quantity must be a non-zero number.');
    if (!allowsNegative && q < 0) return setErr('Quantity must be positive for this movement type.');
    const cost = unitCost === '' ? 0 : Number(unitCost);
    if (Number.isNaN(cost) || cost < 0) return setErr('Unit cost must be a non-negative number.');

    setBusy(true);
    try {
      await recordMovement({
        productId: Number(productId),
        warehouseId: Number(warehouseId),
        movementType: Number(movementType),
        quantity: q,
        unitCost: cost,
        referenceNo: referenceNo.trim() || null,
        notes: notes.trim() || null
      });
      onSuccess?.();
      onClose();
    } catch (ex) {
      setErr(ex?.response?.data?.message || 'Could not record the movement.');
      setBusy(false);
    }
  };

  return (
    <AdminModal
      open={open}
      onClose={busy ? () => {} : onClose}
      title="Record stock movement"
      subtitle="Adjust on-hand quantity for a product in a warehouse."
      size="lg"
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
            form="record-movement-form"
            disabled={busy}
            className="px-5 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-50"
          >
            {busy ? 'Recording…' : 'Record movement'}
          </button>
        </>
      }
    >
      <form id="record-movement-form" onSubmit={submit} className="space-y-4">
        {err && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{err}</div>}

        <Field label="Product *">
          <ProductCombobox
            value={productId}
            onChange={(v) => setProductId(v ? String(v) : '')}
            products={products ?? []}
            placeholder="Search by name, SKU or brand…"
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Warehouse *">
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className={inputCls}
              required
            >
              <option value="">— Select warehouse —</option>
              {(warehouses ?? []).map(w => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Movement type *">
            <select
              value={movementType}
              onChange={(e) => setMovementType(e.target.value)}
              className={inputCls}
              required
            >
              {TYPE_OPTIONS.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="Quantity *"
            help={allowsNegative ? 'Use a negative number to reduce stock.' : 'Enter a positive quantity.'}
          >
            <input
              type="number"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder={allowsNegative ? 'e.g. -5 or 10' : 'e.g. 24'}
              className={inputCls}
              required
            />
          </Field>
          <Field
            label="Unit cost (€)"
            help={isPurchase ? 'Required for purchases — used to update average cost.' : 'Optional. Most useful for purchases.'}
          >
            <input
              type="number"
              min="0"
              step="0.01"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>

        <Field label="Reference No." help="Invoice number, PO number, or any external reference.">
          <input
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            className={inputCls}
          />
        </Field>

        <Field label="Notes">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Optional context for staff records"
            className={inputCls}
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
