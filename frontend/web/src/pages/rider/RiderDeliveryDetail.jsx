import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Phone, MapPin, CheckCircle2, XCircle, Clock, RefreshCw, AlertCircle
} from 'lucide-react';
import {
  fetchDelivery, acceptDelivery, rejectDelivery, startDelivery, markDelivered,
  DELIVERY_STATUS, DELIVERY_STATUS_STYLE, ACCEPT_WINDOW_MINUTES, DELIVERY_ETA_MINUTES
} from '../../api/delivery.js';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function fmtCountdown(ms) {
  if (ms <= 0) return '00:00';
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function RiderDeliveryDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [actionErr, setActionErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    try {
      const d = await fetchDelivery(id);
      setDelivery(d);
      setErr('');
    } catch (ex) {
      setErr(ex?.response?.data?.message || 'Could not load delivery.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const t = setInterval(() => setTick(v => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  void tick;

  const runAction = async (fn) => {
    setActionErr('');
    setBusy(true);
    try {
      const updated = await fn();
      setDelivery(updated);
    } catch (ex) {
      setActionErr(ex?.response?.data?.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="p-12 text-center text-slate-400">Loading…</div>;
  if (err) return (
    <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm flex items-start gap-2">
      <AlertCircle size={16} className="mt-0.5"/> {err}
    </div>
  );
  if (!delivery) return null;

  const d = delivery;
  const isAssigned = d.status === 4;
  const isAccepted = d.status === 4 && !!d.acceptedAt;
  const isOnTrip = d.status === 6;
  const isDelivered = d.status === 7 || d.status === 8;
  const isCancelled = d.status === 9;

  const acceptWinMs = d.waitingSince
    ? new Date(d.waitingSince).getTime() + ACCEPT_WINDOW_MINUTES * 60_000 - Date.now()
    : 0;
  const etaMs = d.estimatedDeliveryAt ? new Date(d.estimatedDeliveryAt).getTime() - Date.now() : 0;

  return (
    <div className="space-y-4">
      <button onClick={() => nav('/rider')} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-600">
        <ArrowLeft size={14}/> Back
      </button>

      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Order</div>
            <div className="font-mono font-bold text-slate-900">{d.orderNumber}</div>
          </div>
          <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${DELIVERY_STATUS_STYLE[d.status]}`}>
            {DELIVERY_STATUS[d.status]}
          </span>
        </div>

        {/* Countdown banners */}
        {isAssigned && !isAccepted && d.waitingSince && (
          <div className={`mt-4 rounded-xl p-4 flex items-center gap-3 ${
            acceptWinMs <= 0 ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-amber-50 text-amber-900 border border-amber-200'
          }`}>
            <Clock size={20}/>
            <div className="flex-1">
              <div className="text-xs uppercase tracking-wider font-bold">Accept window</div>
              <div className="font-display font-bold text-2xl tabular-nums">{fmtCountdown(acceptWinMs)}</div>
            </div>
          </div>
        )}
        {isOnTrip && etaMs > 0 && (
          <div className="mt-4 rounded-xl p-4 bg-gradient-to-br from-brand-500 to-brand-600 text-white flex items-center gap-3">
            <Clock size={20}/>
            <div className="flex-1">
              <div className="text-[10px] uppercase tracking-wider text-white/80 font-bold">Customer ETA</div>
              <div className="font-display font-bold text-2xl tabular-nums">{fmtCountdown(etaMs)}</div>
            </div>
          </div>
        )}

        {actionErr && (
          <div className="mt-3 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">{actionErr}</div>
        )}

        {/* Action buttons, shaped by current state */}
        <div className="mt-5 space-y-2">
          {isAssigned && !isAccepted && !isCancelled && (
            <>
              <button
                disabled={busy}
                onClick={() => runAction(() => acceptDelivery(d.id))}
                className="w-full inline-flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600 text-white font-bold py-3 rounded-xl disabled:opacity-50"
              >
                <CheckCircle2 size={18}/> Accept delivery
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  const reason = prompt('Reason for rejection (optional):') || '';
                  runAction(() => rejectDelivery(d.id, reason));
                }}
                className="w-full inline-flex items-center justify-center gap-2 bg-white border border-red-200 hover:bg-red-50 text-red-600 font-bold py-3 rounded-xl disabled:opacity-50"
              >
                <XCircle size={18}/> Reject
              </button>
            </>
          )}

          {isAccepted && !isOnTrip && (
            <button
              disabled={busy}
              onClick={() => runAction(() => startDelivery(d.id))}
              className="w-full inline-flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600 text-white font-bold py-3 rounded-xl disabled:opacity-50"
            >
              Start trip · {DELIVERY_ETA_MINUTES}-min ETA begins
            </button>
          )}

          {isOnTrip && (
            <button
              disabled={busy}
              onClick={() => runAction(() => markDelivered(d.id))}
              className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl disabled:opacity-50"
            >
              <CheckCircle2 size={18}/> Mark delivered
            </button>
          )}

          {(isDelivered || isCancelled) && (
            <div className={`rounded-xl p-3 text-sm text-center ${
              isCancelled ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
            }`}>
              {isCancelled ? 'This delivery has been cancelled.' : 'All done — thanks for the delivery!'}
            </div>
          )}
        </div>
      </div>

      {/* Recipient */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <h3 className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-2">Drop off to</h3>
        <div className="font-semibold text-slate-900">{d.recipientName}</div>
        <div className="flex items-center gap-2 mt-1 text-sm text-slate-600"><Phone size={12} className="text-slate-400"/> {d.phone}</div>
        <div className="flex items-start gap-2 mt-2 text-sm text-slate-700">
          <MapPin size={14} className="text-slate-400 mt-0.5"/>
          <span>{d.addressLine}{d.city ? `, ${d.city}` : ''}</span>
        </div>
        {d.deliveryNotes && (
          <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-100 text-xs text-amber-800">
            <span className="font-semibold">Note:</span> {d.deliveryNotes}
          </div>
        )}
        <div className="mt-4 flex gap-2">
          <a href={`tel:${d.phone}`} className="flex-1 inline-flex items-center justify-center gap-2 bg-white border border-brand-200 text-brand-700 text-sm font-semibold py-2 rounded-full hover:bg-brand-50">
            <Phone size={14}/> Call customer
          </a>
        </div>
      </div>

      {/* Order items checklist */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <h3 className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-3">Items ({d.items?.length || 0})</h3>
        <ul className="space-y-2">
          {d.items?.map(it => (
            <li key={it.id} className="flex items-start justify-between gap-2 text-sm">
              <div className="min-w-0">
                <div className="font-semibold text-slate-800 truncate">{it.productName}</div>
                <div className="text-xs text-slate-400 font-mono">{it.sku}</div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="font-bold text-slate-900">×{Number(it.quantity)}</div>
                <div className="text-xs text-slate-500">{eur(it.lineTotal)}</div>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-sm">
          <span className="text-slate-500">Total</span>
          <span className="font-display font-bold text-brand-600">{eur(d.orderTotal)}</span>
        </div>
      </div>

      <button onClick={load} disabled={busy} className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-full text-sm text-slate-600 hover:bg-slate-50">
        <RefreshCw size={14} className={busy ? 'animate-spin' : ''}/> Refresh
      </button>
    </div>
  );
}
