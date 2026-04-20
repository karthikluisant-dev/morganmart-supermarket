import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Phone, MapPin, Truck, Clock, CheckCircle2, XCircle, Package,
  PackageCheck, ClipboardCheck, Bike, AlertCircle
} from 'lucide-react';
import { fetchDeliveryByOrder, DELIVERY_STATUS, DELIVERY_ETA_MINUTES } from '../api/delivery.js';

// Polling interval while the delivery is in-flight. When it's completed or
// cancelled we stop polling (the server state won't change after that).
const POLL_MS = 10_000;

// Customer-facing step ribbon. We collapse the server's 9 statuses into
// 5 bands so the UI stays clean — Placed/Received/Confirmed all map to
// "Preparing" for the customer.
const STEPS = [
  { key: 'placed', label: 'Placed', icon: Package, matches: [1] },
  { key: 'preparing', label: 'Preparing', icon: PackageCheck, matches: [2, 3] },
  { key: 'rider', label: 'Rider assigned', icon: ClipboardCheck, matches: [4, 5] },
  { key: 'out', label: 'Out for delivery', icon: Bike, matches: [6] },
  { key: 'delivered', label: 'Delivered', icon: CheckCircle2, matches: [7, 8] }
];

function stepIndex(status) {
  for (let i = STEPS.length - 1; i >= 0; i--) {
    if (STEPS[i].matches.includes(status)) return i;
  }
  return 0;
}

function formatCountdown(ms) {
  if (ms <= 0) return '00:00';
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function TrackOrder() {
  const { orderId } = useParams();
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    try {
      const data = await fetchDeliveryByOrder(orderId);
      setDelivery(data);
      setErr('');
    } catch (ex) {
      setErr(ex?.response?.data?.message || 'Could not load tracking info.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => { load(); }, [load]);

  // Poll while in-flight, 1-sec tick while ETA is counting down.
  useEffect(() => {
    if (!delivery) return;
    if (delivery.status === 8 || delivery.status === 9) return; // terminal
    const poll = setInterval(load, POLL_MS);
    return () => clearInterval(poll);
  }, [delivery, load]);

  useEffect(() => {
    if (!delivery?.estimatedDeliveryAt || delivery.status >= 7) return;
    const t = setInterval(() => setTick(v => v + 1), 1000);
    return () => clearInterval(t);
  }, [delivery?.estimatedDeliveryAt, delivery?.status]);
  void tick;

  if (loading) {
    return (
      <div className="container-x py-12">
        <div className="card p-12 text-center text-slate-400">Loading tracking info…</div>
      </div>
    );
  }
  if (err) {
    return (
      <div className="container-x py-12">
        <div className="card p-8 text-center flex items-center justify-center gap-3 text-red-600">
          <AlertCircle size={18}/> {err}
        </div>
      </div>
    );
  }
  if (!delivery) {
    return (
      <div className="container-x py-12">
        <div className="card p-8 text-center text-slate-500">
          No delivery found for this order. It may be an in-store purchase.
        </div>
      </div>
    );
  }

  const d = delivery;
  const activeIdx = d.status === 9 ? -1 : stepIndex(d.status);
  const msLeft = d.estimatedDeliveryAt ? new Date(d.estimatedDeliveryAt).getTime() - Date.now() : 0;
  const showCountdown = d.status === 6 && msLeft > 0;
  const etaPassed = d.status === 6 && msLeft <= 0;

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="container-x py-10 max-w-3xl">
        <Link to="/account/orders" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600 mb-4">
          <ArrowLeft size={14}/> Back to my orders
        </Link>

        <div className="card p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Order</div>
              <div className="font-mono font-bold text-slate-900">{d.orderNumber}</div>
            </div>
            <StatusChip status={d.status}/>
          </div>

          {/* Cancelled banner trumps everything else */}
          {d.status === 9 ? (
            <div className="mt-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
              <XCircle size={20} className="mt-0.5"/>
              <div>
                <div className="font-semibold">This delivery was cancelled.</div>
                {d.cancelReason && <div className="text-sm mt-1">Reason: {d.cancelReason}</div>}
              </div>
            </div>
          ) : (
            <>
              {/* Step ribbon */}
              <ol className="mt-8 flex items-start justify-between relative">
                <div className="absolute left-4 right-4 top-5 h-1 bg-slate-200 rounded-full -z-0"/>
                <div
                  className="absolute left-4 top-5 h-1 bg-brand-500 rounded-full transition-all"
                  style={{ width: activeIdx < 0 ? 0 : `calc((100% - 2rem) * ${activeIdx / (STEPS.length - 1)})` }}
                />
                {STEPS.map((s, i) => {
                  const done = i < activeIdx;
                  const active = i === activeIdx;
                  const Icon = s.icon;
                  return (
                    <li key={s.key} className="relative z-10 flex flex-col items-center gap-2 w-20 text-center">
                      <div className={`w-10 h-10 rounded-full grid place-items-center border-2 transition ${
                        done ? 'bg-brand-500 border-brand-500 text-white' :
                        active ? 'bg-white border-brand-500 text-brand-600 shadow-md' :
                        'bg-white border-slate-200 text-slate-400'
                      }`}>
                        <Icon size={16}/>
                      </div>
                      <div className={`text-[11px] font-semibold ${active || done ? 'text-slate-900' : 'text-slate-400'}`}>
                        {s.label}
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* 20-min countdown card (only while OutForDelivery and ETA hasn't passed) */}
              {showCountdown && (
                <div className="mt-8 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 text-white p-6 text-center">
                  <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-bold bg-white/10 px-3 py-1 rounded-full">
                    <Clock size={12}/> Your rider is on the way
                  </div>
                  <div className="font-display font-bold text-6xl mt-3 tabular-nums">{formatCountdown(msLeft)}</div>
                  <div className="text-sm mt-1 text-white/80">Estimated arrival</div>
                </div>
              )}

              {etaPassed && (
                <div className="mt-8 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-amber-800">
                  <Clock size={18} className="mt-0.5"/>
                  <div className="text-sm">
                    Your rider is running a bit late. Hang tight — they should arrive any minute.
                  </div>
                </div>
              )}

              {d.status === 7 && (
                <div className="mt-8 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-emerald-800">
                  <CheckCircle2 size={18} className="mt-0.5"/>
                  <div className="text-sm">
                    Delivered! Enjoy your groceries. If anything looks off, get in touch within 24 hours.
                  </div>
                </div>
              )}
            </>
          )}

          {/* Rider block */}
          {d.riderName && d.status !== 9 && (
            <div className="mt-6 p-4 rounded-2xl border border-slate-200 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-600 grid place-items-center font-bold flex-shrink-0">
                {d.riderName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Your rider</div>
                <div className="font-semibold text-slate-800">{d.riderName}</div>
              </div>
              {d.riderPhone && (
                <a
                  href={`tel:${d.riderPhone}`}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold"
                >
                  <Phone size={12}/> Call
                </a>
              )}
            </div>
          )}

          {/* Shipping snapshot */}
          <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-2 flex items-center gap-1">
              <MapPin size={10}/> Delivering to
            </div>
            <div className="text-sm text-slate-800 font-semibold">{d.recipientName}</div>
            <div className="text-sm text-slate-600 mt-1">{d.addressLine}{d.city ? `, ${d.city}` : ''}</div>
            <div className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Phone size={10}/> {d.phone}</div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
            <span>Live updates · refreshes every {POLL_MS / 1000}s</span>
            <span className="inline-flex items-center gap-1"><Truck size={10}/> ETA window: {DELIVERY_ETA_MINUTES} min once on the way</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusChip({ status }) {
  const tone = status === 9 ? 'bg-red-100 text-red-700 border-red-200' :
               status === 8 || status === 7 ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
               status === 6 ? 'bg-blue-100 text-blue-700 border-blue-200' :
               'bg-amber-100 text-amber-700 border-amber-200';
  return (
    <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase border ${tone}`}>
      {DELIVERY_STATUS[status]}
    </span>
  );
}
