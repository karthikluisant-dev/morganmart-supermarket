import { useEffect, useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import AdminModal from './AdminModal.jsx';
import { earnLoyalty, redeemLoyalty } from '../../api/customers.js';

/**
 * Earn or redeem loyalty points for a customer.
 *
 * Props:
 *   - open, onClose
 *   - mode: 'earn' | 'redeem'
 *   - customer: { id, fullName, loyaltyPoints }
 *   - onSuccess(): called after the BE confirms — caller refetches loyalty.
 */
export default function LoyaltyActionModal({ open, onClose, mode, customer, onSuccess }) {
  const [points, setPoints] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPoints('');
    setReferenceNo('');
    setNotes('');
    setErr('');
    setBusy(false);
  }, [open]);

  const isEarn = mode === 'earn';

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    const n = Number(points);
    if (!Number.isFinite(n) || n <= 0) return setErr('Points must be a positive number.');
    if (!Number.isInteger(n)) return setErr('Points must be a whole number.');
    if (!isEarn && customer && n > customer.loyaltyPoints) {
      return setErr(`Customer only has ${customer.loyaltyPoints} points to redeem.`);
    }

    setBusy(true);
    try {
      const dto = {
        points: n,
        referenceNo: referenceNo.trim() || null,
        notes: notes.trim() || null
      };
      if (isEarn) {
        await earnLoyalty(customer.id, dto);
      } else {
        await redeemLoyalty(customer.id, dto);
      }
      onSuccess?.();
      onClose();
    } catch (ex) {
      setErr(
        ex?.response?.data?.message ||
        `Could not ${isEarn ? 'earn' : 'redeem'} points. Please try again.`
      );
      setBusy(false);
    }
  };

  return (
    <AdminModal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={isEarn ? 'Award loyalty points' : 'Redeem loyalty points'}
      subtitle={customer ? `For ${customer.fullName}` : ''}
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
            form="loyalty-form"
            disabled={busy}
            className={`inline-flex items-center gap-1 px-5 py-2 rounded-full text-sm font-semibold text-white disabled:opacity-50 ${isEarn ? 'bg-brand-500 hover:bg-brand-600' : 'bg-amber-500 hover:bg-amber-600'}`}
          >
            {isEarn ? <Plus size={14}/> : <Minus size={14}/>}
            {busy ? 'Working…' : isEarn ? 'Award points' : 'Redeem points'}
          </button>
        </>
      }
    >
      <form id="loyalty-form" onSubmit={submit} className="space-y-4">
        {err && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{err}</div>}

        <div className="bg-slate-50 rounded-xl p-4">
          <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold mb-1">Current balance</div>
          <div className="font-display font-bold text-2xl text-slate-900">{customer?.loyaltyPoints ?? 0} pts</div>
        </div>

        <Field label="Points *">
          <input
            type="number"
            min="1"
            step="1"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            placeholder="e.g. 50"
            className={inputCls}
            required
            autoFocus
          />
        </Field>

        <Field label="Reference No.">
          <input
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder="Order ID, voucher code, …"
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

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">{label}</span>
      {children}
    </label>
  );
}
