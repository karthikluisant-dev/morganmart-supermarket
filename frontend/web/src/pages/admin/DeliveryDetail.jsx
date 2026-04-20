import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, RefreshCw, Phone, MapPin, Truck, Clock, CheckCircle2, XCircle,
  UserCheck, PackageCheck, ClipboardCheck, AlertCircle
} from 'lucide-react';
import {
  fetchDelivery, markDeliveryReceived, markDeliveryConfirmed,
  assignDeliveryRider, completeDelivery, cancelDelivery,
  fetchRiders, DELIVERY_STATUS, DELIVERY_STATUS_STYLE, VEHICLE_TYPE,
  ACCEPT_WINDOW_MINUTES
} from '../../api/delivery.js';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtTime = (iso) =>
  iso ? new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

// Live countdown helper for the 10-min rider-accept window. Pure function of
// a "since" timestamp; returns { expired, label } so the UI can render a chip.
function acceptWindow(waitingSince) {
  if (!waitingSince) return null;
  const since = new Date(waitingSince).getTime();
  const deadline = since + ACCEPT_WINDOW_MINUTES * 60_000;
  const msLeft = deadline - Date.now();
  if (msLeft <= 0) return { expired: true, label: 'Accept window expired' };
  const min = Math.floor(msLeft / 60000);
  const sec = Math.floor((msLeft % 60000) / 1000);
  return { expired: false, label: `${min}:${String(sec).padStart(2, '0')} left to accept` };
}

export default function DeliveryDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [actionErr, setActionErr] = useState('');
  const [busy, setBusy] = useState(false);

  const [riders, setRiders] = useState([]);
  const [ridersLoaded, setRidersLoaded] = useState(false);
  const [pickingRider, setPickingRider] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelBusy, setCancelBusy] = useState(false);

  const [tick, setTick] = useState(0); // drives the countdown re-render

  const load = useCallback(async () => {
    setErr('');
    try {
      const data = await fetchDelivery(id);
      setDelivery(data);
    } catch (ex) {
      setErr(ex?.response?.data?.message || 'Could not load delivery.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // 1-sec tick for the countdown. Only runs while a countdown is visible —
  // otherwise we'd burn cycles on completed deliveries.
  useEffect(() => {
    if (!delivery?.waitingSince) return;
    const i = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(i);
  }, [delivery?.waitingSince]);

  const runAction = async (fn, msg) => {
    setActionErr('');
    setBusy(true);
    try {
      const updated = await fn();
      setDelivery(updated);
    } catch (ex) {
      setActionErr(ex?.response?.data?.message || msg || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const loadRidersOnce = async () => {
    if (ridersLoaded) return;
    try {
      const list = await fetchRiders();
      setRiders((list || []).filter(r => r.isActive));
      setRidersLoaded(true);
    } catch {
      setActionErr('Could not load riders.');
    }
  };

  const handleAssign = async (riderId) => {
    setPickingRider(false);
    await runAction(() => assignDeliveryRider(delivery.id, riderId), 'Could not assign rider.');
  };

  const handleCancelConfirm = async () => {
    setCancelBusy(true);
    try {
      const updated = await cancelDelivery(delivery.id, cancelReason || 'Cancelled by admin');
      setDelivery(updated);
      setCancelOpen(false);
      setCancelReason('');
    } catch (ex) {
      setActionErr(ex?.response?.data?.message || 'Could not cancel.');
    } finally {
      setCancelBusy(false);
    }
  };

  if (loading) {
    return <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center text-slate-400">Loading delivery…</div>;
  }
  if (err) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm flex items-center gap-3">
        <AlertCircle size={18}/> {err}
      </div>
    );
  }
  if (!delivery) return null;

  const d = delivery;
  const statusStyle = DELIVERY_STATUS_STYLE[d.status];
  const statusLabel = DELIVERY_STATUS[d.status];
  const accept = d.status === 4 && d.waitingSince && !d.acceptedAt ? acceptWindow(d.waitingSince) : null;
  void tick; // referenced so lint doesn't strip the interval state

  // Allowed actions derive from current status — mirrors the BE state machine.
  const canReceive = d.status === 1;
  const canConfirm = d.status === 1 || d.status === 2;
  const canAssign = d.status === 2 || d.status === 3 || d.status === 4;
  const canComplete = d.status === 7;
  const canCancel = d.status !== 8 && d.status !== 9;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <button onClick={() => nav('/admin/deliveries')} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-brand-600">
          <ArrowLeft size={16}/> Back to deliveries
        </button>
        <button onClick={load} className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          <RefreshCw size={14}/> Refresh
        </button>
      </div>

      {/* Top summary */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="font-display text-2xl font-bold text-slate-900">{d.orderNumber}</h2>
              <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${statusStyle}`}>
                {statusLabel}
              </span>
              {accept && (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${
                  accept.expired ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  <Clock size={11}/> {accept.label}
                </span>
              )}
            </div>
            <div className="text-sm text-slate-500 mt-1">Placed {fmtTime(d.createdAt)}</div>
            {d.customerName && (
              <div className="text-sm text-slate-700 mt-1">
                Customer: <Link to={`/admin/customers/${d.customerId}`} className="font-semibold text-brand-600 hover:underline">{d.customerName}</Link>
              </div>
            )}
          </div>

          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Order total</div>
            <div className="font-display font-bold text-2xl text-slate-900">{eur(d.orderTotal)}</div>
            <Link to={`/admin/orders/${d.orderId}`} className="text-xs text-brand-600 hover:underline">View order</Link>
          </div>
        </div>

        {actionErr && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">{actionErr}</div>
        )}

        {/* Action bar — buttons light up based on the BE state machine */}
        <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap gap-2">
          <ActionButton
            icon={PackageCheck}
            label="Mark received"
            disabled={!canReceive || busy}
            onClick={() => runAction(() => markDeliveryReceived(d.id))}
          />
          <ActionButton
            icon={ClipboardCheck}
            label="Confirm ready"
            disabled={!canConfirm || busy}
            onClick={() => runAction(() => markDeliveryConfirmed(d.id))}
          />
          <ActionButton
            icon={Truck}
            label={d.riderId ? 'Reassign rider' : 'Assign rider'}
            variant="primary"
            disabled={!canAssign || busy}
            onClick={async () => { await loadRidersOnce(); setPickingRider(true); }}
          />
          <ActionButton
            icon={CheckCircle2}
            label="Mark completed"
            variant="success"
            disabled={!canComplete || busy}
            onClick={() => runAction(() => completeDelivery(d.id))}
          />
          <ActionButton
            icon={XCircle}
            label="Cancel delivery"
            variant="danger"
            disabled={!canCancel || busy}
            onClick={() => setCancelOpen(true)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Shipping + rider */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-display font-bold text-slate-900 mb-3">Shipping to</h3>
            <div className="text-sm text-slate-800 font-semibold">{d.recipientName}</div>
            <div className="flex items-center gap-1.5 text-sm text-slate-600 mt-1"><Phone size={12} className="text-slate-400"/> {d.phone}</div>
            <div className="flex items-start gap-1.5 text-sm text-slate-600 mt-2">
              <MapPin size={12} className="text-slate-400 mt-0.5"/>
              <span>{d.addressLine}{d.city ? `, ${d.city}` : ''}</span>
            </div>
            {d.deliveryNotes && (
              <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-100 text-xs text-amber-800">
                <span className="font-semibold">Note from customer:</span> {d.deliveryNotes}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-display font-bold text-slate-900 mb-3">Rider</h3>
            {d.riderName ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 grid place-items-center font-bold flex-shrink-0">
                    {d.riderName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800">{d.riderName}</div>
                    {d.riderPhone && <div className="text-xs text-slate-500 flex items-center gap-1"><Phone size={10}/> {d.riderPhone}</div>}
                  </div>
                </div>
                <dl className="mt-4 space-y-1 text-xs">
                  <Row dt="Assigned" dd={fmtTime(d.assignedAt)}/>
                  <Row dt="Accepted" dd={fmtTime(d.acceptedAt)} tone={d.acceptedAt ? 'ok' : 'warn'}/>
                  <Row dt="Out for delivery" dd={fmtTime(d.outForDeliveryAt)}/>
                  <Row dt="Delivered" dd={fmtTime(d.deliveredAt)}/>
                  {d.estimatedDeliveryAt && <Row dt="ETA (20 min)" dd={fmtTime(d.estimatedDeliveryAt)}/>}
                </dl>
              </>
            ) : (
              <div className="text-sm text-slate-500 italic">Not yet assigned.</div>
            )}
          </div>
        </div>

        {/* Items + history */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-display font-bold text-slate-900 mb-3">Order items</h3>
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="py-2">Product</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Price</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {d.items?.map(it => (
                  <tr key={it.id}>
                    <td className="py-2">
                      <div className="font-semibold text-slate-800">{it.productName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{it.sku}</div>
                    </td>
                    <td className="py-2 text-right">{Number(it.quantity)}</td>
                    <td className="py-2 text-right">{eur(it.unitPrice)}</td>
                    <td className="py-2 text-right font-semibold">{eur(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-display font-bold text-slate-900 mb-3">Lifecycle history</h3>
            {d.history?.length ? (
              <ol className="space-y-3">
                {d.history.map(h => (
                  <li key={h.id} className="flex items-start gap-3 text-sm">
                    <div className={`w-8 h-8 rounded-full grid place-items-center flex-shrink-0 border ${DELIVERY_STATUS_STYLE[h.toStatus]}`}>
                      <span className="text-[10px] font-bold">{DELIVERY_STATUS[h.toStatus]?.charAt(0)}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-800">
                        {h.fromStatus ? `${DELIVERY_STATUS[h.fromStatus]} → ${DELIVERY_STATUS[h.toStatus]}` : DELIVERY_STATUS[h.toStatus]}
                      </div>
                      <div className="text-xs text-slate-500">{fmtTime(h.changedAt)}</div>
                      {h.reason && <div className="text-xs text-slate-600 mt-0.5 italic">{h.reason}</div>}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="text-sm text-slate-500 italic">No history yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* Rider picker */}
      {pickingRider && (
        <div className="fixed inset-0 z-40 bg-slate-900/60 grid place-items-center p-4" onClick={() => setPickingRider(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-lg text-slate-900">Assign a rider</h3>
              <button onClick={() => setPickingRider(false)} className="text-slate-400 hover:text-slate-700"><XCircle size={18}/></button>
            </div>
            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {riders.length === 0 ? (
                <div className="text-sm text-slate-500 text-center py-6">
                  No riders available. <Link to="/admin/riders" className="text-brand-600 hover:underline">Add one</Link>.
                </div>
              ) : riders.map(r => (
                <button
                  key={r.id}
                  onClick={() => handleAssign(r.id)}
                  disabled={!r.isAvailable || r.id === d.riderId}
                  className={`w-full text-left p-3 rounded-xl border transition flex items-center gap-3 ${
                    r.isAvailable && r.id !== d.riderId
                      ? 'hover:bg-brand-50 border-slate-200'
                      : 'bg-slate-50 border-slate-100 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div className="w-9 h-9 rounded-full bg-brand-50 text-brand-600 grid place-items-center font-bold flex-shrink-0">
                    {r.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-800 text-sm">{r.fullName}</div>
                    <div className="text-xs text-slate-500">{VEHICLE_TYPE[r.vehicleType]} · {r.phone}</div>
                  </div>
                  {r.id === d.riderId ? (
                    <span className="text-[10px] font-bold uppercase text-slate-500">Current</span>
                  ) : r.isAvailable ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 text-[10px] font-bold uppercase"><UserCheck size={10}/> Available</span>
                  ) : (
                    <span className="text-[10px] font-bold uppercase text-slate-400">Off duty</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cancel confirm with reason */}
      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancelConfirm}
        title="Cancel this delivery?"
        message={
          <>
            This will stop the delivery lifecycle. The underlying order is not refunded here — handle that in the Orders page.
            <label className="block mt-3 text-left">
              <span className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Reason (optional)</span>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Out of stock"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
              />
            </label>
          </>
        }
        confirmLabel="Cancel delivery"
        busy={cancelBusy}
      />
    </div>
  );
}

function ActionButton({ icon: Icon, label, variant = 'default', disabled, onClick }) {
  const cls = {
    default: 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50',
    primary: 'bg-brand-500 border-brand-500 text-white hover:bg-brand-600',
    success: 'bg-emerald-500 border-emerald-500 text-white hover:bg-emerald-600',
    danger: 'bg-white border-red-200 text-red-600 hover:bg-red-50'
  }[variant];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-2 px-3 py-2 rounded-full border text-sm font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${cls}`}
    >
      <Icon size={14}/> {label}
    </button>
  );
}

function Row({ dt, dd, tone }) {
  const ddCls = tone === 'ok' ? 'text-emerald-700' : tone === 'warn' ? 'text-amber-700' : 'text-slate-700';
  return (
    <div className="flex items-center justify-between">
      <dt className="text-slate-500">{dt}</dt>
      <dd className={`font-medium ${ddCls}`}>{dd}</dd>
    </div>
  );
}
