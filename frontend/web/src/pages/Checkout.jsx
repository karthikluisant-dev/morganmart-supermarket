import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin, Clock, CreditCard, Banknote, Coins, ShieldCheck,
  ChevronRight, Lock, AlertCircle, ArrowLeft, ShoppingBag
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { fetchWarehouses } from '../api/inventory.js';
import { fetchCustomerByPhone, createCustomer } from '../api/customers.js';
import { createOrder } from '../api/orders.js';

const FREE_DELIVERY_THRESHOLD = 40;
const DELIVERY_FEE = 4.99;

const PAYMENT_METHODS = [
  { value: 1, label: 'Cash on delivery', hint: 'Pay the courier in cash when your order arrives.', icon: Banknote },
  { value: 2, label: 'Card on delivery', hint: 'Pay with card when your order arrives.', icon: CreditCard },
  { value: 4, label: 'Loyalty points', hint: 'Redeem your points to cover the order.', icon: Coins }
];

// Build delivery slots for "today" + "tomorrow" in 2-hour windows from 10:00 → 20:00.
function buildDeliverySlots() {
  const slots = [];
  const windows = [
    ['10:00', '12:00'],
    ['12:00', '14:00'],
    ['14:00', '16:00'],
    ['16:00', '18:00'],
    ['18:00', '20:00']
  ];
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const fmt = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const isoDate = (d) => d.toISOString().slice(0, 10);
  const currentHour = today.getHours();
  for (const [start, end] of windows) {
    // Skip past slots for today
    if (Number(start.slice(0, 2)) > currentHour + 1) {
      slots.push({ id: `${isoDate(today)}_${start}`, label: `Today, ${fmt(today)} · ${start}–${end}`, day: 'Today' });
    }
  }
  for (const [start, end] of windows) {
    slots.push({ id: `${isoDate(tomorrow)}_${start}`, label: `Tomorrow, ${fmt(tomorrow)} · ${start}–${end}`, day: 'Tomorrow' });
  }
  return slots;
}

export default function Checkout() {
  const { user } = useAuth();
  const { items, total, clear } = useCart();
  const toast = useToast();
  const nav = useNavigate();

  const [warehouses, setWarehouses] = useState([]);
  const [warehouseError, setWarehouseError] = useState('');

  // Step 1: address fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');

  // Step 2: delivery slot
  const slots = useMemo(buildDeliverySlots, []);
  const [slotId, setSlotId] = useState(slots[0]?.id || '');

  // Step 3: payment
  const [paymentMethod, setPaymentMethod] = useState(1);
  const [loyaltyToRedeem, setLoyaltyToRedeem] = useState(0);

  // Optional notes
  const [notes, setNotes] = useState('');

  // Submit
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // ── Boot ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    fetchWarehouses()
      .then(ws => {
        const active = ws.filter(w => w.isActive);
        setWarehouses(active.length ? active : ws);
      })
      .catch(() => setWarehouseError('Could not load delivery warehouses. Try refreshing.'));
  }, []);

  // Pre-fill name from auth user (just the email-derived bit — they can edit).
  useEffect(() => {
    if (user?.email && !fullName) {
      const guess = user.email.split('@')[0].replace(/[._-]/g, ' ');
      setFullName(guess.charAt(0).toUpperCase() + guess.slice(1));
    }
    // eslint-disable-next-line
  }, [user]);

  // ── Totals ───────────────────────────────────────────────────────────────

  const subtotal = total;
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const grandTotal = Math.max(0, subtotal + deliveryFee);

  // Empty cart guard — bounce back to shop instead of allowing an empty checkout.
  if (items.length === 0) {
    return (
      <div className="container-x py-16">
        <div className="card p-12 max-w-md mx-auto text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-brand-50 text-brand-500 grid place-items-center mb-4">
            <ShoppingBag size={28}/>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Your cart is empty</h2>
          <p className="text-sm text-slate-500 mt-2">Add a few products to get started.</p>
          <Link to="/shop" className="btn-primary mt-6 inline-flex">Browse Shop</Link>
        </div>
      </div>
    );
  }

  // ── Submit ───────────────────────────────────────────────────────────────

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Local validation
    if (!fullName.trim()) return setError('Please enter your full name.');
    if (!phone.trim()) return setError('Please enter a phone number for delivery.');
    if (!address.trim()) return setError('Please enter a delivery address.');
    if (!city.trim()) return setError('Please enter a city.');
    if (!slotId) return setError('Please pick a delivery slot.');
    if (warehouses.length === 0) return setError('No warehouse available to fulfil the order.');

    setSubmitting(true);
    try {
      // 1. Resolve / create the customer record so the order is linked to the
      //    right customer (the auth user is an Identity user, not a Customer
      //    entity — these are separate tables on the BE).
      let customerId = Number(localStorage.getItem('msm_customer_id')) || null;
      if (!customerId) {
        const existing = await fetchCustomerByPhone(phone.trim());
        if (existing) {
          customerId = existing.id;
        } else {
          const created = await createCustomer({
            fullName: fullName.trim(),
            phone: phone.trim(),
            email: user?.email || null,
            address: address.trim(),
            city: city.trim()
          });
          customerId = created.id;
        }
        localStorage.setItem('msm_customer_id', String(customerId));
      }

      // 2. Build the delivery note (slot + address get bundled into Notes since
      //    the BE's CreateOrderDto has no dedicated address/slot fields).
      const slot = slots.find(s => s.id === slotId);
      const deliveryNote = [
        `DELIVERY: ${fullName.trim()} · ${phone.trim()}`,
        `${address.trim()}, ${city.trim()}${postalCode ? ' ' + postalCode.trim() : ''}`,
        `Slot: ${slot?.label || slotId}`,
        notes.trim() ? `Notes: ${notes.trim()}` : null
      ].filter(Boolean).join('\n');

      // 3. Build the order DTO. Customer checkout always opts into the delivery
      //    lifecycle (requiresDelivery=true + shipping snapshot), which creates
      //    a parallel Delivery row the admin dashboard can assign to a rider.
      //    POS walk-ins use the same endpoint but leave requiresDelivery false.
      const dto = {
        customerId,
        warehouseId: warehouses[0].id,
        paymentMethod,
        paidAmount: grandTotal,
        orderDiscount: 0,
        loyaltyPointsRedeemed: paymentMethod === 4 ? Math.max(0, Number(loyaltyToRedeem) || 0) : 0,
        notes: deliveryNote,
        requiresDelivery: true,
        delivery: {
          recipientName: fullName.trim(),
          phone: phone.trim(),
          addressLine: `${address.trim()}${postalCode ? ', ' + postalCode.trim() : ''}`,
          city: city.trim(),
          deliveryNotes: [
            slot?.label ? `Slot: ${slot.label}` : null,
            notes.trim() || null
          ].filter(Boolean).join(' · ') || null
        },
        items: items.map(i => ({
          productId: i.id,
          quantity: i.qty,
          unitPriceOverride: null,
          discountAmount: 0
        }))
      };

      const created = await createOrder(dto);

      // Cache the customerId for next time + clear cart + navigate to receipt.
      toast.success(`Order ${created.orderNumber} placed successfully!`);
      clear();
      nav(`/order-success/${created.orderNumber}`, { state: { orderId: created.id } });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Could not place your order. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="container-x py-10">
        <Link to="/shop" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600 mb-4">
          <ArrowLeft size={14}/> Continue shopping
        </Link>

        <div className="flex items-center justify-between flex-wrap gap-3 mb-8">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">Checkout</h1>
            <p className="text-slate-500 text-sm mt-1">Review your details and place your order.</p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200 px-3 py-1.5 rounded-full">
            <Lock size={12}/> Secure checkout
          </div>
        </div>

        {warehouseError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm mb-6">{warehouseError}</div>
        )}

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-[1fr_380px] gap-8 items-start">
          {/* Left column: 3 steps */}
          <div className="space-y-6">
            {/* Step 1 — address */}
            <Section step={1} title="Delivery address" icon={MapPin}>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Full name *">
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className={inputCls}/>
                </Field>
                <Field label="Phone *">
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+30 …" required className={inputCls}/>
                </Field>
              </div>
              <Field label="Street address *">
                <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="e.g. 12 Ermou Street, Apt 3B" required className={inputCls}/>
              </Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="City *">
                  <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Athens" required className={inputCls}/>
                </Field>
                <Field label="Postal code">
                  <input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="10563" className={inputCls}/>
                </Field>
              </div>
            </Section>

            {/* Step 2 — delivery slot */}
            <Section step={2} title="Delivery slot" icon={Clock}>
              <p className="text-xs text-slate-500 mb-3">Choose a 2-hour window for delivery.</p>
              <div className="grid sm:grid-cols-2 gap-2">
                {slots.length === 0 && (
                  <div className="col-span-full text-sm text-slate-500">No slots available right now.</div>
                )}
                {slots.map(s => (
                  <label
                    key={s.id}
                    className={`cursor-pointer rounded-xl border p-3 flex items-center gap-3 transition ${
                      slotId === s.id
                        ? 'border-brand-500 bg-brand-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="slot"
                      value={s.id}
                      checked={slotId === s.id}
                      onChange={() => setSlotId(s.id)}
                      className="accent-brand-500"
                    />
                    <div>
                      <div className="text-[10px] uppercase tracking-wide text-slate-500 font-bold">{s.day}</div>
                      <div className="text-sm font-semibold text-slate-800">{s.label.split('· ')[1]}</div>
                    </div>
                  </label>
                ))}
              </div>
            </Section>

            {/* Step 3 — payment */}
            <Section step={3} title="Payment method" icon={CreditCard}>
              <div className="space-y-2">
                {PAYMENT_METHODS.map(m => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.value;
                  return (
                    <label
                      key={m.value}
                      className={`flex items-start gap-3 cursor-pointer rounded-xl border p-4 transition ${
                        active ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value={m.value}
                        checked={active}
                        onChange={() => setPaymentMethod(m.value)}
                        className="accent-brand-500 mt-1"
                      />
                      <div className={`w-10 h-10 rounded-full grid place-items-center flex-shrink-0 ${active ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500'}`}>
                        <Icon size={18}/>
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-slate-800">{m.label}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{m.hint}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
              {paymentMethod === 4 && (
                <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <Field label="Loyalty points to redeem">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={loyaltyToRedeem}
                      onChange={(e) => setLoyaltyToRedeem(e.target.value)}
                      className={inputCls}
                    />
                  </Field>
                  <p className="text-[11px] text-amber-700 mt-1">
                    The system will calculate the discount based on your tier when the order is placed.
                  </p>
                </div>
              )}

              <Field label="Notes (optional)">
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Anything we should know about your order?"
                  className={inputCls}
                />
              </Field>
            </Section>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0"/>
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Right column: sticky order summary */}
          <aside className="lg:sticky lg:top-24">
            <div className="card p-6">
              <h3 className="font-display font-bold text-slate-900 mb-4">Order summary</h3>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {items.map(i => (
                  <div key={i.id} className="flex items-start gap-3">
                    <img src={i.image} alt="" className="w-12 h-12 rounded-lg object-cover bg-slate-100 flex-shrink-0"/>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-800 line-clamp-1">{i.name}</div>
                      <div className="text-xs text-slate-500">Qty {i.qty} × €{i.price.toFixed(2)}</div>
                    </div>
                    <div className="text-sm font-bold text-slate-900">€{(i.price * i.qty).toFixed(2)}</div>
                  </div>
                ))}
              </div>

              <dl className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Subtotal</dt>
                  <dd className="text-slate-900 font-semibold">€{subtotal.toFixed(2)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Delivery</dt>
                  <dd className={deliveryFee === 0 ? 'text-brand-600 font-semibold' : 'text-slate-900 font-semibold'}>
                    {deliveryFee === 0 ? 'FREE' : `€${deliveryFee.toFixed(2)}`}
                  </dd>
                </div>
                <div className="border-t border-slate-100 pt-2 mt-2 flex items-center justify-between">
                  <dt className="font-display font-bold text-slate-900">Total</dt>
                  <dd className="font-display font-bold text-2xl text-brand-600">€{grandTotal.toFixed(2)}</dd>
                </div>
              </dl>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600 text-white font-bold py-3 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Placing order…' : <>Place order <ChevronRight size={16}/></>}
              </button>

              <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-500 justify-center">
                <ShieldCheck size={12} className="text-brand-500"/> Your information is encrypted and secure
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}

// ── Tiny helpers ────────────────────────────────────────────────────────────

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

function Section({ step, title, icon: Icon, children }) {
  return (
    <section className="card p-6">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-9 h-9 rounded-full bg-brand-500 text-white grid place-items-center font-bold text-sm">
          {step}
        </div>
        <div className="flex items-center gap-2">
          <Icon size={18} className="text-slate-500"/>
          <h2 className="font-display font-bold text-lg text-slate-900">{title}</h2>
        </div>
      </div>
      <div className="space-y-4">
        {children}
      </div>
    </section>
  );
}
