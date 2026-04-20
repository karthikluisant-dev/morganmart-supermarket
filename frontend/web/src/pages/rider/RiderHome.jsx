import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, MapPin, Phone, Clock, AlertCircle, ChevronRight, Package } from 'lucide-react';
import { fetchMyRiderDeliveries, DELIVERY_STATUS, DELIVERY_STATUS_STYLE, ACCEPT_WINDOW_MINUTES } from '../../api/delivery.js';

const POLL_MS = 15_000;

function acceptCountdown(waitingSince) {
  if (!waitingSince) return null;
  const deadline = new Date(waitingSince).getTime() + ACCEPT_WINDOW_MINUTES * 60_000;
  const msLeft = deadline - Date.now();
  if (msLeft <= 0) return { expired: true, label: 'Expired' };
  const min = Math.floor(msLeft / 60000);
  const sec = Math.floor((msLeft % 60000) / 1000);
  return { expired: false, label: `${min}:${String(sec).padStart(2, '0')}` };
}

export default function RiderHome() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    try {
      const list = await fetchMyRiderDeliveries({ activeOnly: true });
      setItems(list);
      setErr('');
    } catch (ex) {
      setErr(ex?.response?.data?.message || 'Could not load your deliveries.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const poll = setInterval(load, POLL_MS);
    const sec = setInterval(() => setTick(t => t + 1), 1000);
    return () => { clearInterval(poll); clearInterval(sec); };
  }, [load]);
  void tick;

  const pending = items.filter(d => d.status === 4 && !d.acceptedAt);
  const active = items.filter(d => (d.status === 4 && d.acceptedAt) || d.status === 6);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-xl text-slate-900">My deliveries</h1>
          <p className="text-xs text-slate-500">{items.length} active</p>
        </div>
        <button onClick={load} className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white border border-slate-200 text-sm font-semibold text-slate-700">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''}/>
        </button>
      </div>

      {err && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm flex items-start gap-2">
          <AlertCircle size={16} className="mt-0.5"/> {err}
        </div>
      )}

      {/* Incoming offers */}
      {pending.length > 0 && (
        <section>
          <h2 className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-2">New offers — respond quickly</h2>
          <div className="space-y-3">
            {pending.map(d => {
              const c = acceptCountdown(d.waitingSince);
              return (
                <Card key={d.id} delivery={d} highlight>
                  {c && (
                    <div className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                      c.expired ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                    }`}>
                      <Clock size={12}/> {c.label} {c.expired ? '' : 'left to accept'}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Current trip(s) */}
      {active.length > 0 && (
        <section>
          <h2 className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-2">On the road</h2>
          <div className="space-y-3">
            {active.map(d => <Card key={d.id} delivery={d}/>)}
          </div>
        </section>
      )}

      {!loading && items.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center text-slate-500">
          <Package size={24} className="mx-auto text-slate-300 mb-3"/>
          <div className="font-semibold text-slate-700">No deliveries right now</div>
          <div className="text-xs text-slate-500 mt-1">New jobs will show up here automatically.</div>
        </div>
      )}

      <div className="text-[11px] text-slate-400 text-center pt-4">
        Live updates · refreshes every {POLL_MS / 1000}s
      </div>
    </div>
  );
}

function Card({ delivery, highlight, children }) {
  const d = delivery;
  return (
    <Link
      to={`/rider/deliveries/${d.id}`}
      className={`block rounded-2xl border p-4 transition shadow-sm ${
        highlight ? 'border-brand-500 bg-brand-50' : 'bg-white border-slate-100 hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-mono text-[11px] font-bold text-slate-500">{d.orderNumber}</div>
          <div className="font-semibold text-slate-900 mt-0.5">{d.recipientName}</div>
          <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Phone size={10}/> {d.phone}</div>
          <div className="flex items-start gap-1 mt-2 text-xs text-slate-600">
            <MapPin size={10} className="mt-0.5 text-slate-400 flex-shrink-0"/>
            <span>{d.addressLine}{d.city ? `, ${d.city}` : ''}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${DELIVERY_STATUS_STYLE[d.status]}`}>
            {DELIVERY_STATUS[d.status]}
          </span>
          <ChevronRight size={16} className="text-slate-400"/>
        </div>
      </div>
      {children}
    </Link>
  );
}
