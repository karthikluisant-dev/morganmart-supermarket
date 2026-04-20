import { useEffect, useState } from 'react';
import AdminModal from './AdminModal.jsx';

/**
 * Generic field-driven create/edit modal for simple admin entities.
 *
 * Used by Categories, Brands, Subcategories, Warehouses, etc. — anywhere the
 * form is just "a few text/select fields plus an optional Active toggle on
 * edit." Anything more complex (Products, Orders) gets its own bespoke modal.
 *
 * Props:
 *   - open, onClose: visibility
 *   - entity: existing object to edit (null = create mode)
 *   - title, subtitle: header text (caller picks per mode)
 *   - fields: array of { key, label, type, required, placeholder, rows, options, help, editOnly }
 *       type ∈ 'text' | 'textarea' | 'url' | 'select' | 'number' | 'email' | 'date' | 'time'
 *       options (for select) is an array of { value, label }
 *       editOnly: when true, the field is hidden in create mode and omitted
 *         from the create DTO. Useful for things like "Leaving date" that
 *         only make sense after an entity has been created.
 *   - showActiveToggle: include the isActive checkbox in edit mode (default true)
 *   - onSubmit(values): receives the BE-shaped DTO (camelCase, blanks → null)
 *   - submitLabel: optional override for the primary button label
 */
export default function SimpleFormModal({
  open,
  onClose,
  entity,
  title,
  subtitle,
  fields,
  showActiveToggle = true,
  onSubmit,
  submitLabel
}) {
  const isEdit = !!entity;
  const [values, setValues] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // Re-seed when the modal opens — defaults from the field schema for create,
  // values from the entity for edit. Strings stay strings (selects bind by
  // string value); we coerce back at submit time.
  useEffect(() => {
    if (!open) return;
    setErr('');
    setBusy(false);

    const seed = {};
    for (const f of fields) {
      if (entity && entity[f.key] != null) {
        // Date inputs need YYYY-MM-DD, but the BE returns full ISO datetimes —
        // slice to keep <input type="date"> happy.
        if (f.type === 'date') {
          const s = String(entity[f.key]);
          seed[f.key] = s.length >= 10 ? s.slice(0, 10) : s;
        } else if (f.type === 'time') {
          // BE TimeSpan serializes as "HH:mm:ss". HTML time input accepts both
          // "HH:mm" and "HH:mm:ss" — pass through unchanged.
          seed[f.key] = String(entity[f.key]);
        } else {
          seed[f.key] = String(entity[f.key]);
        }
      } else {
        seed[f.key] = '';
      }
    }
    seed.isActive = entity?.isActive ?? true;
    setValues(seed);
  }, [open, entity, fields]);

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues(prev => ({ ...prev, [k]: v }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');

    // Required-field check (skip editOnly fields when creating)
    for (const f of fields) {
      if (f.editOnly && !isEdit) continue;
      if (f.required && !String(values[f.key] ?? '').trim()) {
        return setErr(`${f.label} is required.`);
      }
    }

    // Build BE-shaped DTO. Empty strings become null for optional fields,
    // numeric fields are coerced, others passed through trimmed.
    const dto = {};
    for (const f of fields) {
      if (f.editOnly && !isEdit) continue;
      const raw = values[f.key];
      if (f.type === 'number') {
        dto[f.key] = raw === '' || raw == null ? null : Number(raw);
      } else if (f.type === 'select') {
        // Selects almost always bind to FK ids, so coerce numerics where possible
        if (raw === '' || raw == null) {
          dto[f.key] = null;
        } else {
          const n = Number(raw);
          dto[f.key] = Number.isNaN(n) ? raw : n;
        }
      } else {
        const trimmed = typeof raw === 'string' ? raw.trim() : raw;
        dto[f.key] = trimmed === '' ? null : trimmed;
      }
    }
    if (isEdit && showActiveToggle) {
      dto.isActive = !!values.isActive;
    }

    setBusy(true);
    try {
      await onSubmit(dto);
      onClose();
    } catch (ex) {
      setErr(
        ex?.response?.data?.message ||
        ex?.response?.data?.[0]?.description ||
        (typeof ex?.response?.data === 'string' ? ex.response.data : '') ||
        'Could not save. Check the fields and try again.'
      );
      setBusy(false);
    }
  };

  return (
    <AdminModal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      subtitle={subtitle}
      size="md"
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
            form="simple-form"
            disabled={busy}
            className="px-5 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-50"
          >
            {busy ? 'Saving…' : (submitLabel || (isEdit ? 'Save changes' : 'Create'))}
          </button>
        </>
      }
    >
      <form id="simple-form" onSubmit={submit} className="space-y-4">
        {err && (
          <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{err}</div>
        )}

        {fields.filter(f => !(f.editOnly && !isEdit)).map(f => (
          <label key={f.key} className="block">
            <span className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
              {f.label} {f.required && <span className="text-red-500">*</span>}
            </span>

            {f.type === 'textarea' ? (
              <textarea
                value={values[f.key] ?? ''}
                onChange={set(f.key)}
                rows={f.rows ?? 3}
                placeholder={f.placeholder}
                className={inputCls}
              />
            ) : f.type === 'select' ? (
              <select
                value={values[f.key] ?? ''}
                onChange={set(f.key)}
                className={inputCls}
                required={f.required}
              >
                <option value="">— Select —</option>
                {(f.options ?? []).map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : (
              <input
                type={
                  f.type === 'url' ? 'url' :
                  f.type === 'number' ? 'number' :
                  f.type === 'email' ? 'email' :
                  f.type === 'password' ? 'password' :
                  f.type === 'date' ? 'date' :
                  f.type === 'time' ? 'time' :
                  'text'
                }
                value={values[f.key] ?? ''}
                onChange={set(f.key)}
                placeholder={f.placeholder}
                required={f.required}
                step={f.type === 'number' ? (f.step ?? 'any') : undefined}
                min={f.type === 'number' ? f.min : undefined}
                className={inputCls}
              />
            )}

            {f.help && <p className="text-xs text-slate-500 mt-1">{f.help}</p>}
          </label>
        ))}

        {isEdit && showActiveToggle && (
          <label className="flex items-center gap-2 pt-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={!!values.isActive}
              onChange={set('isActive')}
              className="accent-brand-500 w-4 h-4"
            />
            Active (visible across the system)
          </label>
        )}
      </form>
    </AdminModal>
  );
}

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-400 text-sm';
