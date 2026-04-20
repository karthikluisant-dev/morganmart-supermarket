import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle, Package, ArrowRight, Home, Receipt } from 'lucide-react';
import { fetchOrder, PAYMENT_NAME } from '../api/orders.js';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDateTime = (s) =>
  s ? new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export default function OrderSuccess() {
  const { orderNumber } = useParams();
  const location = useLocation();
  // Checkout passes the numeric orderId in state because the BE has no
  // GET /api/orders/by-number endpoint — we need the int id to fetch.
  const orderId = location.state?.orderId;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) {
      // Reached the page directly without state — show a friendly fallback.
      setLoading(false);
      return;
    }
    let cancelled = false;
    fetchOrder(orderId)
      .then(o => { if (!cancelled) setOrder(o); })
      .catch(err => {
        if (!cancelled) setError(err?.response?.data?.message || 'Could not load your order.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [orderId]);

  // Parse the structured delivery note we wrote in Checkout.jsx so we can show
  // it back to the customer in a friendly way. Fall back gracefully.
  const deliveryInfo = parseDeliveryNote(order?.notes);

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="container-x py-12">
        {/* Hero confirmation card */}
        <div className="card p-8 sm:p-12 max-w-3xl mx-auto text-center">
          <div className="w-20 h-20 mx-auto rounded-full bg-green-100 text-green-600 grid place-items-center mb-5">
            <CheckCircle size={40}/>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            Thank you for your order!
          </h1>
          <p className="text-slate-600 mt-3 max-w-md mx-auto">
            We've received your order and our team is getting it ready.
            You'll receive a confirmation by email shortly.
          </p>

          <div className="mt-6 inline-flex items-center gap-3 bg-slate-50 rounded-2xl px-5 py-3">
            <Receipt size={18} className="text-brand-500"/>
            <div className="text-left">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Order number</div>
              <div className="font-mono font-bold text-slate-900">{orderNumber}</div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {orderId && (
              <Link to={`/track-order/${orderId}`} className="btn-primary inline-flex">
                Track delivery <ArrowRight size={16}/>
              </Link>
            )}
            <Link to="/shop" className="btn-outline inline-flex">
              Continue shopping
            </Link>
            <Link to="/account/orders" className="btn-outline inline-flex">
              View my orders
            </Link>
          </div>
        </div>

        {/* Order detail card */}
        {loading ? (
          <div className="card p-8 max-w-3xl mx-auto mt-6 animate-pulse">
            <div className="h-4 bg-slate-100 rounded w-1/3"/>
            <div className="h-4 bg-slate-100 rounded w-2/3 mt-3"/>
            <div className="h-4 bg-slate-100 rounded w-1/2 mt-3"/>
          </div>
        ) : error ? (
          <div className="card p-8 max-w-3xl mx-auto mt-6 text-center text-red-600">{error}</div>
        ) : !order ? (
          <div className="card p-8 max-w-3xl mx-auto mt-6 text-center text-slate-500 text-sm">
            Order details unavailable. You can view this order anytime from{' '}
            <Link to="/account/orders" className="text-brand-600 font-semibold hover:underline">My Orders</Link>.
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6 max-w-5xl mx-auto mt-6">
            {/* Items */}
            <div className="lg:col-span-2 card p-6">
              <h2 className="font-display font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Package size={18} className="text-slate-500"/> Items
              </h2>
              <div className="divide-y divide-slate-100">
                {(order.items || []).map(it => (
                  <div key={it.id} className="py-3 flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-800 text-sm">{it.productName}</div>
                      <div className="text-xs text-slate-400 font-mono">{it.sku}</div>
                      <div className="text-xs text-slate-500 mt-1">
                        Qty {Number(it.quantity)} × {eur(it.unitPrice)}
                      </div>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{eur(it.lineTotal)}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary + delivery */}
            <div className="space-y-6">
              <div className="card p-6">
                <h3 className="font-display font-bold text-slate-900 mb-3">Summary</h3>
                <dl className="space-y-2 text-sm">
                  <Row label="Subtotal" value={eur(order.subTotal)}/>
                  {order.discountAmount > 0 && <Row label="Discount" value={`-${eur(order.discountAmount)}`} negative/>}
                  {order.taxAmount > 0 && <Row label="Tax" value={eur(order.taxAmount)}/>}
                  <div className="border-t border-slate-100 pt-2 mt-2">
                    <Row label="Total" value={eur(order.totalAmount)} bold/>
                  </div>
                </dl>
                <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500">
                  Paid via <span className="font-semibold text-slate-700">{PAYMENT_NAME[order.paymentMethod] || '—'}</span>
                </div>
              </div>

              {deliveryInfo && (
                <div className="card p-6">
                  <h3 className="font-display font-bold text-slate-900 mb-3">Delivery</h3>
                  <div className="text-sm text-slate-600 space-y-1">
                    {deliveryInfo.recipient && <div className="font-semibold text-slate-800">{deliveryInfo.recipient}</div>}
                    {deliveryInfo.address && <div>{deliveryInfo.address}</div>}
                    {deliveryInfo.slot && (
                      <div className="mt-2 inline-block bg-brand-50 text-brand-700 text-xs font-semibold px-3 py-1 rounded-full">
                        {deliveryInfo.slot}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 text-xs text-slate-400">
                    Order placed {fmtDateTime(order.orderDate)}
                  </div>
                </div>
              )}

              {order.loyaltyPointsEarned > 0 && (
                <div className="card p-6 text-center bg-gradient-to-br from-brand-50 to-amber-50">
                  <div className="text-xs uppercase tracking-wider text-slate-500 font-bold">You earned</div>
                  <div className="font-display font-bold text-3xl text-brand-600 mt-1">+{order.loyaltyPointsEarned}</div>
                  <div className="text-xs text-slate-500 mt-1">loyalty points</div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="text-center mt-8">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600">
            <Home size={14}/> Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, bold, negative }) {
  return (
    <div className="flex items-center justify-between">
      <dt className={bold ? 'font-display font-bold text-slate-900' : 'text-slate-500'}>{label}</dt>
      <dd className={bold ? 'font-display font-bold text-xl text-brand-600' : negative ? 'text-amber-600' : 'text-slate-900'}>{value}</dd>
    </div>
  );
}

// Reverse the structured Notes string we built in Checkout.jsx. Each section
// starts with a known prefix on its own line — we look those up.
function parseDeliveryNote(notes) {
  if (!notes) return null;
  const lines = notes.split('\n').map(l => l.trim());
  const recipientLine = lines.find(l => l.startsWith('DELIVERY:'));
  const slotLine = lines.find(l => l.startsWith('Slot:'));
  // The address is the line right after DELIVERY:.
  let addressLine = null;
  if (recipientLine) {
    const idx = lines.indexOf(recipientLine);
    if (idx >= 0 && lines[idx + 1] && !lines[idx + 1].startsWith('Slot:') && !lines[idx + 1].startsWith('Notes:')) {
      addressLine = lines[idx + 1];
    }
  }
  if (!recipientLine && !slotLine) return null;
  return {
    recipient: recipientLine?.replace(/^DELIVERY:\s*/, '') || null,
    address: addressLine || null,
    slot: slotLine?.replace(/^Slot:\s*/, '') || null
  };
}
