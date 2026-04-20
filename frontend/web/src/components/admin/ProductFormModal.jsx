import { useEffect, useState } from 'react';
import AdminModal from './AdminModal.jsx';

const EMPTY = {
  sku: '',
  name: '',
  description: '',
  barcode: '',
  imageUrl: '',
  unit: 'PCS',
  mrp: '',
  sellingPrice: '',
  costPrice: '',
  taxPercent: '',
  brandId: '',
  subcategoryId: '',
  isActive: true
};

/**
 * Create / edit form for a Product. Driven by controlled state because
 * react-hook-form + zod aren't installed yet — straightforward enough that
 * the verbosity is acceptable. Validation is minimal but BE-aligned: required
 * text fields, non-negative numerics, MRP ≥ selling price warning.
 *
 * Caller passes:
 *   - product: existing product to edit, or null for create
 *   - brands, subcategories: arrays of { id, name } for the dropdowns
 *   - onSubmit(dto): receives a BE-shaped DTO ready to POST/PUT
 */
export default function ProductFormModal({
  open,
  onClose,
  product,
  brands,
  subcategories,
  onSubmit
}) {
  const isEdit = !!product;
  const [form, setForm] = useState(EMPTY);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // Re-seed the form whenever the modal is (re)opened so previous edits don't
  // bleed across product rows. Clearing on close instead would leave stale
  // data flashing during the close animation if we ever add one.
  useEffect(() => {
    if (!open) return;
    setErr('');
    setBusy(false);
    if (product) {
      setForm({
        sku: product.sku ?? '',
        name: product.name ?? '',
        description: product.description ?? '',
        barcode: product.barcode ?? '',
        imageUrl: product.image && !product.image.includes('photo-1542838132') ? product.image : '',
        unit: product.unit ?? 'PCS',
        mrp: product.oldPrice != null ? String(product.oldPrice) : String(product.price ?? ''),
        sellingPrice: String(product.price ?? ''),
        costPrice: '', // not exposed on the FE-mapped product object; admin will re-enter on edit
        taxPercent: '',
        brandId: product.brandId != null ? String(product.brandId) : '',
        subcategoryId: product.subcategoryId != null ? String(product.subcategoryId) : '',
        isActive: product.isActive ?? true
      });
    } else {
      setForm(EMPTY);
    }
  }, [open, product]);

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm(prev => ({ ...prev, [k]: v }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');

    // Minimal validation — server-side FluentValidation is the source of truth.
    if (!form.sku.trim()) return setErr('SKU is required.');
    if (!form.name.trim()) return setErr('Product name is required.');
    if (!form.brandId) return setErr('Please pick a brand.');
    if (!form.subcategoryId) return setErr('Please pick a subcategory.');
    const sp = Number(form.sellingPrice);
    const mrp = Number(form.mrp);
    const cp = Number(form.costPrice);
    const tax = Number(form.taxPercent);
    if (Number.isNaN(sp) || sp < 0) return setErr('Selling price must be a non-negative number.');
    if (Number.isNaN(mrp) || mrp < 0) return setErr('MRP must be a non-negative number.');
    if (Number.isNaN(cp) || cp < 0) return setErr('Cost price must be a non-negative number.');
    if (Number.isNaN(tax) || tax < 0 || tax > 100) return setErr('Tax % must be between 0 and 100.');
    if (mrp < sp) return setErr('MRP cannot be less than selling price.');

    const dto = {
      sku: form.sku.trim(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      barcode: form.barcode.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
      unit: form.unit.trim() || 'PCS',
      mrp,
      sellingPrice: sp,
      costPrice: cp,
      taxPercent: tax,
      brandId: Number(form.brandId),
      subcategoryId: Number(form.subcategoryId),
      ...(isEdit ? { isActive: form.isActive } : {})
    };

    setBusy(true);
    try {
      await onSubmit(dto);
      onClose();
    } catch (ex) {
      setErr(
        ex?.response?.data?.message ||
        ex?.response?.data?.[0]?.description ||
        'Could not save the product. Check the fields and try again.'
      );
      setBusy(false);
    }
  };

  return (
    <AdminModal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={isEdit ? 'Edit product' : 'New product'}
      subtitle={isEdit ? `Editing ${product?.name}` : 'Add a new SKU to the catalog'}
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
            form="product-form"
            disabled={busy}
            className="px-5 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-50"
          >
            {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create product'}
          </button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit} className="space-y-4">
        {err && (
          <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{err}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="SKU *">
            <input value={form.sku} onChange={set('sku')} className={inputCls} required />
          </Field>
          <Field label="Barcode">
            <input value={form.barcode} onChange={set('barcode')} className={inputCls} />
          </Field>
        </div>

        <Field label="Product name *">
          <input value={form.name} onChange={set('name')} className={inputCls} required />
        </Field>

        <Field label="Description">
          <textarea value={form.description} onChange={set('description')} rows={3} className={inputCls} />
        </Field>

        <Field label="Image URL">
          <input value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://…" className={inputCls} />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Brand *">
            <select value={form.brandId} onChange={set('brandId')} className={inputCls} required>
              <option value="">— Select brand —</option>
              {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
          <Field label="Subcategory *">
            <select value={form.subcategoryId} onChange={set('subcategoryId')} className={inputCls} required>
              <option value="">— Select subcategory —</option>
              {subcategories.map(s => (
                <option key={s.id} value={s.id}>
                  {s.categoryName ? `${s.categoryName} › ${s.name}` : s.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Field label="Unit">
            <input value={form.unit} onChange={set('unit')} placeholder="PCS / KG / L" className={inputCls} />
          </Field>
          <Field label="MRP (€) *">
            <input type="number" min="0" step="0.01" value={form.mrp} onChange={set('mrp')} className={inputCls} required />
          </Field>
          <Field label="Selling (€) *">
            <input type="number" min="0" step="0.01" value={form.sellingPrice} onChange={set('sellingPrice')} className={inputCls} required />
          </Field>
          <Field label="Cost (€) *">
            <input type="number" min="0" step="0.01" value={form.costPrice} onChange={set('costPrice')} className={inputCls} required />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Tax %">
            <input type="number" min="0" max="100" step="0.01" value={form.taxPercent} onChange={set('taxPercent')} className={inputCls} />
          </Field>
          {isEdit && (
            <Field label="Status">
              <label className="flex items-center gap-2 mt-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.isActive} onChange={set('isActive')} className="accent-brand-500 w-4 h-4" />
                Active (visible on customer site)
              </label>
            </Field>
          )}
        </div>
      </form>
    </AdminModal>
  );
}

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-400 text-sm';

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
        {label}
      </span>
      {children}
    </label>
  );
}
