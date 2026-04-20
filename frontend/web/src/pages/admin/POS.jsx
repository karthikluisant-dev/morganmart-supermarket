import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Plus, Minus, Trash2, User, X, Phone, Award,
  ShoppingCart, CheckCircle, RefreshCw, Receipt, Calculator, Printer, UserPlus
} from 'lucide-react';
import { fetchProducts } from '../../api/catalog.js';
import { fetchWarehouses } from '../../api/inventory.js';
import { createCustomer, TIER_NAME, TIER_STYLE } from '../../api/customers.js';
import { createOrder, PAYMENT_NAME } from '../../api/orders.js';
import AdminModal from '../../components/admin/AdminModal.jsx';
import CustomerCombobox from '../../components/admin/CustomerCombobox.jsx';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const PAYMENT_METHODS = [
  { value: 1, label: 'Cash', hint: 'Customer pays in cash, change calculated.' },
  { value: 2, label: 'Card', hint: 'Card terminal — enter amount charged.' },
  { value: 3, label: 'UPI', hint: 'UPI / mobile payment.' },
  { value: 4, label: 'Loyalty Points', hint: 'Pay entire order with loyalty points.' },
  { value: 5, label: 'Mixed', hint: 'Combine cash + card / points.' }
];

// ─────────────────────────────────────────────────────────────────────────────
// Keyboard-driven POS.
//
// Focus chain:
//   Product search → (Tab) → Phone → (Enter) → Payment → (Enter) → Paid → (Enter) → Submit
//
// On submit success the SaleCompleteModal opens and Enter triggers print +
// resets for the next sale. The receipt itself is a print-only div (hidden
// in normal view via Tailwind `print:` utilities).
// ─────────────────────────────────────────────────────────────────────────────

export default function POS() {
  const nav = useNavigate();

  // Boot resources
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState('');

  // Cart state
  const [warehouseId, setWarehouseId] = useState('');
  const [items, setItems] = useState([]);
  const [orderDiscount, setOrderDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState(1);
  const [paidAmount, setPaidAmount] = useState('0');
  const [paidTouched, setPaidTouched] = useState(false);
  const [loyaltyRedeemed, setLoyaltyRedeemed] = useState('0');
  const [notes, setNotes] = useState('');

  // Customer state
  const [phoneInput, setPhoneInput] = useState('');
  const [customer, setCustomer] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [creatingNew, setCreatingNew] = useState(false); // inline new-customer form
  const [newCustomerName, setNewCustomerName] = useState('');
  const [createBusy, setCreateBusy] = useState(false);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [completedOrder, setCompletedOrder] = useState(null);

  // ── Refs (focus chain) ───────────────────────────────────────────────────
  const productSearchRef = useRef(null);
  const phoneInputRef = useRef(null);
  const newCustomerNameRef = useRef(null);
  const paymentRefs = useRef([]);
  const paidAmountRef = useRef(null);

  // ── Boot ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;
    setBootLoading(true);
    setBootError('');
    Promise.all([fetchProducts(), fetchWarehouses()])
      .then(([p, w]) => {
        if (cancelled) return;
        setProducts(p);
        setWarehouses(w);
        if (w.length > 0) setWarehouseId(String(w[0].id));
      })
      .catch(err => {
        if (cancelled) return;
        setBootError(err?.response?.data?.message || 'Could not load POS data.');
      })
      .finally(() => { if (!cancelled) setBootLoading(false); });
    return () => { cancelled = true; };
  }, []);

  // ── Computed totals ──────────────────────────────────────────────────────

  const subTotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  const itemDiscounts = items.reduce((s, i) => s + (Number(i.discount) || 0), 0);
  const orderDiscountNum = Math.max(0, Number(orderDiscount) || 0);
  const totalEstimate = Math.max(0, subTotal - itemDiscounts - orderDiscountNum);
  const paidNum = Math.max(0, Number(paidAmount) || 0);
  const change = paymentMethod === 1 ? Math.max(0, paidNum - totalEstimate) : 0;
  const shortfall = Math.max(0, totalEstimate - paidNum);

  useEffect(() => {
    if (paidTouched) return;
    setPaidAmount(totalEstimate.toFixed(2));
  }, [totalEstimate, paidTouched]);

  // Focus the inline name input as soon as the create form appears.
  useEffect(() => {
    if (creatingNew) {
      // Defer to next tick so the input is mounted.
      setTimeout(() => newCustomerNameRef.current?.focus(), 0);
    }
  }, [creatingNew]);

  // ── Cart actions ─────────────────────────────────────────────────────────

  const addProduct = (product) => {
    setItems(prev => {
      const idx = prev.findIndex(p => p.productId === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          unitPrice: product.price,
          qty: 1,
          discount: 0
        }
      ];
    });
  };

  const setQty = (productId, qty) => {
    setItems(prev => {
      if (qty <= 0) return prev.filter(i => i.productId !== productId);
      return prev.map(i => i.productId === productId ? { ...i, qty } : i);
    });
  };

  const setItemDiscount = (productId, discount) => {
    setItems(prev => prev.map(i => i.productId === productId ? { ...i, discount: Number(discount) || 0 } : i));
  };

  const removeItem = (productId) => {
    setItems(prev => prev.filter(i => i.productId !== productId));
  };

  const clearCart = () => {
    setItems([]);
    setOrderDiscount('0');
    setPaidAmount('0');
    setPaidTouched(false);
    setLoyaltyRedeemed('0');
    setNotes('');
    setSubmitError('');
  };

  // ── Customer inline create ───────────────────────────────────────────────
  // (Lookup is handled by the CustomerCombobox; this only fires when the
  //  user explicitly chooses "Add as new customer" from the combobox dropdown.)

  const handleCreateNewCustomer = async () => {
    const name = newCustomerName.trim();
    if (!name) return;
    if (!phoneInput.trim()) return;
    setCreateBusy(true);
    setLookupError('');
    try {
      const created = await createCustomer({
        fullName: name,
        phone: phoneInput.trim(),
        email: null,
        address: null,
        city: null
      });
      setCustomer(created);
      setCreatingNew(false);
      setNewCustomerName('');
      setLookupError('');
      // Advance to payment
      setTimeout(() => focusSelectedPaymentBtn(), 0);
    } catch (err) {
      setLookupError(err?.response?.data?.message || 'Could not create customer.');
    } finally {
      setCreateBusy(false);
    }
  };

  const clearCustomer = () => {
    setCustomer(null);
    setPhoneInput('');
    setLookupError('');
    setLoyaltyRedeemed('0');
    setCreatingNew(false);
    setNewCustomerName('');
  };

  // ── Focus helpers ────────────────────────────────────────────────────────

  const focusPhone = () => phoneInputRef.current?.focus();

  const focusSelectedPaymentBtn = () => {
    const idx = PAYMENT_METHODS.findIndex(p => p.value === paymentMethod);
    paymentRefs.current[idx >= 0 ? idx : 0]?.focus();
  };

  const focusPaid = () => {
    paidAmountRef.current?.focus();
    paidAmountRef.current?.select?.();
  };

  // Skip the customer step entirely (walk-in).
  const skipCustomerToPayment = () => {
    if (!customer) clearCustomer();
    setTimeout(() => focusSelectedPaymentBtn(), 0);
  };

  // ── Payment keyboard nav ─────────────────────────────────────────────────

  const handlePaymentKey = (e, idx) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIdx = (idx + 1) % PAYMENT_METHODS.length;
      setPaymentMethod(PAYMENT_METHODS[nextIdx].value);
      setTimeout(() => paymentRefs.current[nextIdx]?.focus(), 0);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIdx = (idx - 1 + PAYMENT_METHODS.length) % PAYMENT_METHODS.length;
      setPaymentMethod(PAYMENT_METHODS[prevIdx].value);
      setTimeout(() => paymentRefs.current[prevIdx]?.focus(), 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      focusPaid();
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      focusPaid();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      focusPhone();
    }
  };

  // ── Submit ───────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    setSubmitError('');
    if (items.length === 0) return setSubmitError('Add at least one product to the cart.');
    if (!warehouseId) return setSubmitError('Pick a warehouse.');
    // For Cash payment: paid must be at least total.
    if (paymentMethod === 1 && paidNum < totalEstimate) {
      return setSubmitError(`Paid amount is short by ${eur(shortfall)}.`);
    }
    const loyalty = Math.max(0, Math.floor(Number(loyaltyRedeemed) || 0));
    if (customer && loyalty > customer.loyaltyPoints) {
      return setSubmitError(`Customer only has ${customer.loyaltyPoints} loyalty points to redeem.`);
    }
    if (!customer && loyalty > 0) {
      return setSubmitError('Loyalty points can only be redeemed for a known customer.');
    }

    const dto = {
      customerId: customer?.id ?? null,
      warehouseId: Number(warehouseId),
      paymentMethod: Number(paymentMethod),
      paidAmount: Number(paidAmount) || 0,
      orderDiscount: orderDiscountNum,
      loyaltyPointsRedeemed: loyalty,
      notes: notes.trim() || null,
      items: items.map(i => ({
        productId: i.productId,
        quantity: i.qty,
        unitPriceOverride: null,
        discountAmount: Number(i.discount) || 0
      }))
    };

    setSubmitting(true);
    try {
      const created = await createOrder(dto);
      setCompletedOrder(created);
    } catch (err) {
      setSubmitError(
        err?.response?.data?.message ||
        'Could not create the order. Check the cart and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // After "New sale" — clear everything and refocus product search.
  const startNewSale = () => {
    setCompletedOrder(null);
    clearCart();
    clearCustomer();
    setTimeout(() => productSearchRef.current?.focus(), 0);
  };

  const printAndStartNewSale = () => {
    window.print();
    // Browsers run print() synchronously and then return, but the dialog
    // is async — we kick off the new sale right after the call returns so
    // the cashier is ready as soon as they dismiss the print dialog.
    startNewSale();
  };

  // ── Render ───────────────────────────────────────────────────────────────

  if (bootLoading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-slate-500">
        Loading POS…
      </div>
    );
  }

  if (bootError) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-6">{bootError}</div>
    );
  }

  return (
    <>
      {/* Main UI — hidden during print */}
      <div className="space-y-4 print:hidden">
        {/* Top bar */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-slate-700 font-semibold">
            <Calculator size={18} className="text-brand-500"/> Point of Sale
          </div>
          <div className="ml-2 text-[11px] text-slate-400 hidden md:block">
            Tab → Customer · Enter → Next · Esc → Back · Arrows → Payment
          </div>
          <div className="ml-auto flex items-center gap-2">
            <label className="text-xs uppercase tracking-wide text-slate-500 font-semibold">Warehouse</label>
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="px-3 py-2 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400"
            >
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw size={14}/> Clear cart
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Left column: product picker + cart */}
          <div className="lg:col-span-3 space-y-4">
            <ProductSearchPanel
              ref={productSearchRef}
              products={products}
              onAdd={addProduct}
              onTabOut={focusPhone}
            />

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-display font-bold text-slate-900 flex items-center gap-2">
                  <ShoppingCart size={16}/> Cart
                </h3>
                <span className="text-xs text-slate-500">{items.length} {items.length === 1 ? 'line' : 'lines'}</span>
              </div>
              {items.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-sm">
                  Type or scan a product above. Press <kbd className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-mono">Enter</kbd> to add.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3 text-right">Unit</th>
                        <th className="px-4 py-3 text-center">Qty</th>
                        <th className="px-4 py-3 text-right">Discount</th>
                        <th className="px-4 py-3 text-right">Line total</th>
                        <th className="px-4 py-3"/>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map(i => {
                        const lineTotal = Math.max(0, i.unitPrice * i.qty - (Number(i.discount) || 0));
                        return (
                          <tr key={i.productId}>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-800">{i.name}</div>
                              <div className="text-xs text-slate-400 font-mono">{i.sku}</div>
                            </td>
                            <td className="px-4 py-3 text-right text-slate-700">{eur(i.unitPrice)}</td>
                            <td className="px-4 py-3">
                              <div className="inline-flex items-center border border-slate-200 rounded-full">
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  onClick={() => setQty(i.productId, i.qty - 1)}
                                  aria-label="Decrease quantity"
                                  className="w-7 h-7 grid place-items-center text-slate-600 hover:text-brand-600"
                                >
                                  <Minus size={12}/>
                                </button>
                                <input
                                  type="number"
                                  min="1"
                                  step="1"
                                  tabIndex={-1}
                                  value={i.qty}
                                  onChange={(e) => setQty(i.productId, Math.max(1, Number(e.target.value) || 1))}
                                  className="w-12 text-center text-sm font-semibold bg-transparent outline-none"
                                />
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  onClick={() => setQty(i.productId, i.qty + 1)}
                                  aria-label="Increase quantity"
                                  className="w-7 h-7 grid place-items-center text-slate-600 hover:text-brand-600"
                                >
                                  <Plus size={12}/>
                                </button>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                tabIndex={-1}
                                value={i.discount}
                                onChange={(e) => setItemDiscount(i.productId, e.target.value)}
                                className="w-20 px-2 py-1 rounded-lg border border-slate-200 text-right text-sm focus:outline-none focus:border-brand-400"
                              />
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-slate-900">{eur(lineTotal)}</td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => removeItem(i.productId)}
                                aria-label={`Remove ${i.name}`}
                                className="w-8 h-8 grid place-items-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 size={14}/>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right column: customer + totals + payment */}
          <div className="lg:col-span-2 space-y-4">
            {/* Customer card */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 focus-within:ring-2 focus-within:ring-brand-300 transition">
              <h3 className="font-display font-bold text-slate-900 mb-3 flex items-center gap-2">
                <User size={16}/> Customer
              </h3>
              {customer ? (
                <div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 grid place-items-center font-bold flex-shrink-0">
                      {customer.fullName?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-800">{customer.fullName}</div>
                      <div className="text-xs text-slate-500 font-mono">{customer.code}</div>
                    </div>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={clearCustomer}
                      aria-label="Clear customer"
                      className="w-7 h-7 grid place-items-center rounded-full text-slate-400 hover:bg-slate-100"
                    >
                      <X size={14}/>
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-3 gap-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${TIER_STYLE[customer.loyaltyTier] || ''}`}>
                      <Award size={10}/> {TIER_NAME[customer.loyaltyTier] || '—'}
                    </span>
                    <div className="text-xs text-slate-500">{customer.loyaltyPoints?.toLocaleString() || 0} pts available</div>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-2 italic">
                    Press <kbd className="px-1 py-0.5 bg-slate-100 rounded font-mono">Enter</kbd> to continue to Payment
                  </div>
                </div>
              ) : (
                <>
                  <CustomerCombobox
                    ref={phoneInputRef}
                    value={phoneInput}
                    onChange={(v) => { setPhoneInput(v); setLookupError(''); setCreatingNew(false); }}
                    onSelect={(c) => {
                      setCustomer(c);
                      setLookupError('');
                      setCreatingNew(false);
                      setTimeout(() => focusSelectedPaymentBtn(), 0);
                    }}
                    onSubmitEmpty={() => skipCustomerToPayment()}
                    onSubmitNoMatch={() => setCreatingNew(true)}
                  />
                  {lookupError && !creatingNew && (
                    <div className="mt-2 text-xs text-amber-700 bg-amber-50 rounded-lg p-2">{lookupError}</div>
                  )}

                  {creatingNew && (
                    <div className="mt-3 p-3 rounded-lg bg-brand-50/50 border border-brand-200 space-y-2">
                      <div className="text-[11px] uppercase tracking-wide text-brand-700 font-bold flex items-center gap-1">
                        <UserPlus size={12}/> Add new customer
                      </div>
                      <input
                        ref={newCustomerNameRef}
                        value={newCustomerName}
                        onChange={(e) => setNewCustomerName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCreateNewCustomer();
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            setCreatingNew(false);
                            setNewCustomerName('');
                            phoneInputRef.current?.focus();
                          }
                        }}
                        placeholder="Customer full name"
                        disabled={createBusy}
                        className="w-full px-3 py-2 rounded-lg border border-brand-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white disabled:opacity-50"
                      />
                      <div className="text-[10px] text-brand-700">
                        Press <kbd className="px-1 py-0.5 bg-white rounded font-mono">Enter</kbd> to save · <kbd className="px-1 py-0.5 bg-white rounded font-mono">Esc</kbd> to cancel
                      </div>
                    </div>
                  )}

                  {!creatingNew && !lookupError && (
                    <div className="mt-2 text-[11px] text-slate-400">
                      <kbd className="px-1 py-0.5 bg-slate-100 rounded font-mono">Enter</kbd> empty for walk-in sale
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Totals */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
              <h3 className="font-display font-bold text-slate-900 mb-3">Totals</h3>
              <dl className="space-y-1.5 text-sm">
                <Row label="Subtotal" value={eur(subTotal)} />
                {itemDiscounts > 0 && <Row label="Item discounts" value={`-${eur(itemDiscounts)}`} negative />}
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Order discount</dt>
                  <dd>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      tabIndex={-1}
                      value={orderDiscount}
                      onChange={(e) => setOrderDiscount(e.target.value)}
                      className="w-24 px-2 py-1 rounded-lg border border-slate-200 text-right text-sm focus:outline-none focus:border-brand-400"
                    />
                  </dd>
                </div>
                {customer && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Loyalty pts redeem</dt>
                    <dd>
                      <input
                        type="number"
                        min="0"
                        max={customer.loyaltyPoints || 0}
                        step="1"
                        tabIndex={-1}
                        value={loyaltyRedeemed}
                        onChange={(e) => setLoyaltyRedeemed(e.target.value)}
                        className="w-24 px-2 py-1 rounded-lg border border-slate-200 text-right text-sm focus:outline-none focus:border-brand-400"
                      />
                    </dd>
                  </div>
                )}
                <div className="border-t border-slate-100 pt-2 mt-2 flex items-center justify-between">
                  <dt className="font-display font-bold text-slate-900">Total</dt>
                  <dd className="font-display font-bold text-2xl text-brand-600">{eur(totalEstimate)}</dd>
                </div>
                <div className="text-[10px] text-slate-400 italic">Tax confirmed at checkout by the system.</div>
              </dl>
            </div>

            {/* Payment */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 focus-within:ring-2 focus-within:ring-brand-300 transition">
              <h3 className="font-display font-bold text-slate-900 mb-3">Payment</h3>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment method">
                {PAYMENT_METHODS.map((m, idx) => {
                  const selected = paymentMethod === m.value;
                  return (
                    <button
                      key={m.value}
                      ref={el => (paymentRefs.current[idx] = el)}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => { setPaymentMethod(m.value); paymentRefs.current[idx]?.focus(); }}
                      onKeyDown={(e) => handlePaymentKey(e, idx)}
                      className={`px-3 py-2 rounded-lg text-sm font-semibold border transition focus:outline-none focus:ring-2 focus:ring-brand-400 ${
                        selected
                          ? 'border-brand-500 bg-brand-50 text-brand-700'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 text-[10px] text-slate-400 italic">
                <kbd className="px-1 py-0.5 bg-slate-100 rounded font-mono">←</kbd> <kbd className="px-1 py-0.5 bg-slate-100 rounded font-mono">→</kbd> to change · <kbd className="px-1 py-0.5 bg-slate-100 rounded font-mono">Enter</kbd> for next
              </div>

              <div className="mt-4 space-y-2">
                <label className="block">
                  <span className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Customer given amount</span>
                  <input
                    ref={paidAmountRef}
                    type="number"
                    min="0"
                    step="0.01"
                    value={paidAmount}
                    onChange={(e) => { setPaidAmount(e.target.value); setPaidTouched(true); }}
                    onFocus={(e) => e.target.select()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSubmit();
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        focusSelectedPaymentBtn();
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-right text-base font-bold focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-brand-400"
                  />
                </label>
                {paymentMethod === 1 && change > 0 && (
                  <div className="flex items-center justify-between text-sm bg-green-50 text-green-700 rounded-lg px-3 py-2">
                    <span className="font-semibold">Balance to return</span>
                    <span className="font-display font-bold text-lg">{eur(change)}</span>
                  </div>
                )}
                {paymentMethod === 1 && shortfall > 0 && (
                  <div className="flex items-center justify-between text-sm bg-red-50 text-red-700 rounded-lg px-3 py-2">
                    <span className="font-semibold">Short by</span>
                    <span className="font-display font-bold text-lg">{eur(shortfall)}</span>
                  </div>
                )}
              </div>

              {submitError && (
                <div className="mt-3 p-2 rounded-lg bg-red-50 text-red-700 text-sm">{submitError}</div>
              )}

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || items.length === 0}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-bold bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Processing…' : <><CheckCircle size={16}/> Complete sale · {eur(totalEstimate)}</>}
              </button>
              <div className="mt-2 text-[10px] text-slate-400 italic text-center">
                Press <kbd className="px-1 py-0.5 bg-slate-100 rounded font-mono">Enter</kbd> in the amount field to complete
              </div>
            </div>
          </div>
        </div>

        <SaleCompleteModal
          order={completedOrder}
          onPrint={printAndStartNewSale}
          onClose={startNewSale}
          onViewReceipt={() => {
            if (completedOrder) nav(`/admin/orders/${completedOrder.id}`);
          }}
        />
      </div>

      {/* Print-only receipt — hidden in normal view, revealed by window.print() */}
      <PrintReceipt order={completedOrder} />
    </>
  );
}

// ── Product search panel ────────────────────────────────────────────────────
// Forwards a ref to the input so the parent can focus it after a sale resets.

const ProductSearchPanel = forwardRef(function ProductSearchPanel({ products, onAdd, onTabOut }, ref) {
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef(null);

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus()
  }));

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(p => `${p.sku} ${p.name} ${p.brand ?? ''}`.toLowerCase().includes(q))
      .slice(0, 10);
  }, [products, query]);

  useEffect(() => { setHighlight(0); }, [query]);

  const pick = (product) => {
    onAdd(product);
    setQuery('');
    inputRef.current?.focus();
  };

  const onKeyDown = (e) => {
    // Tab → jump to phone (cashier finished adding products)
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      onTabOut?.();
      return;
    }
    if (matches.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight(h => Math.min(h + 1, matches.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight(h => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(matches[highlight]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setQuery('');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 focus-within:ring-2 focus-within:ring-brand-300 transition">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Scan barcode, type SKU, or search by name… (Tab → Customer)"
          className="w-full pl-9 pr-3 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400"
          autoFocus
        />
      </div>
      {matches.length > 0 && (
        <ul className="mt-3 max-h-80 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-100">
          {matches.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => pick(p)}
                onMouseEnter={() => setHighlight(i)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-left ${
                  i === highlight ? 'bg-brand-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img src={p.image} alt="" className="w-10 h-10 rounded-lg object-cover bg-slate-100 flex-shrink-0"/>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 truncate">{p.name}</div>
                    <div className="text-xs text-slate-400 font-mono">{p.sku}</div>
                  </div>
                </div>
                <div className="font-bold text-brand-600">{eur(p.price)}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
      {query && matches.length === 0 && (
        <div className="mt-3 text-sm text-slate-400 text-center py-6">No products match "{query}".</div>
      )}
    </div>
  );
});

// ── Sale complete modal ─────────────────────────────────────────────────────

function SaleCompleteModal({ order, onPrint, onClose, onViewReceipt }) {
  const printBtnRef = useRef(null);

  // Auto-focus the Print button so Enter triggers it without needing a click.
  useEffect(() => {
    if (order) {
      setTimeout(() => printBtnRef.current?.focus(), 50);
    }
  }, [order]);

  // Global Enter handler while open — fires print, since the button is the
  // primary action and most thermal POS workflows want zero clicks here.
  useEffect(() => {
    if (!order) return;
    const onKey = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onPrint();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [order, onPrint]);

  return (
    <AdminModal
      open={!!order}
      onClose={onClose}
      title="Sale complete"
      subtitle={order ? `Order ${order.orderNumber}` : ''}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onViewReceipt}
            className="px-4 py-2 rounded-full text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Receipt size={14} className="inline mr-1"/> View
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            New sale
          </button>
          <button
            ref={printBtnRef}
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white focus:outline-none focus:ring-2 focus:ring-brand-300"
          >
            <Printer size={14}/> Print &amp; new
          </button>
        </>
      }
    >
      {order && (
        <div className="text-center py-2">
          <div className="w-16 h-16 mx-auto rounded-full bg-green-100 text-green-600 grid place-items-center mb-4">
            <CheckCircle size={32}/>
          </div>
          <div className="font-display text-3xl font-bold text-slate-900">{eur(order.totalAmount)}</div>
          <div className="text-sm text-slate-500 mt-1">{order.items?.length || 0} items · paid by {PAYMENT_NAME[order.paymentMethod] || '—'}</div>
          {order.changeAmount > 0 && (
            <div className="mt-4 inline-block bg-green-50 text-green-700 rounded-full px-4 py-2 text-sm font-semibold">
              Balance: {eur(order.changeAmount)}
            </div>
          )}
          {order.loyaltyPointsEarned > 0 && (
            <div className="mt-3 text-xs text-slate-500">+{order.loyaltyPointsEarned} loyalty points earned</div>
          )}
          <div className="mt-4 text-[11px] text-slate-400 italic">
            Press <kbd className="px-1 py-0.5 bg-slate-100 rounded font-mono">Enter</kbd> to print &amp; start new sale
          </div>
        </div>
      )}
    </AdminModal>
  );
}

// ── Print-only receipt ──────────────────────────────────────────────────────
// Hidden in normal view via Tailwind. window.print() prints just this block
// because the main UI uses `print:hidden`. The cashier doesn't see it on screen.

function PrintReceipt({ order }) {
  if (!order) return null;
  return (
    <div className="hidden print:block p-6 font-mono text-sm text-black">
      <div className="text-center border-b border-black pb-2 mb-3">
        <div className="font-bold text-lg">MORGAN SMART MART</div>
        <div className="text-xs">Athens · +30 210 123 4567</div>
      </div>
      <div className="text-xs mb-3">
        <div>Order: <span className="font-bold">{order.orderNumber}</span></div>
        <div>Date: {new Date(order.orderDate).toLocaleString('en-GB')}</div>
        {order.customerName && <div>Customer: {order.customerName}</div>}
      </div>
      <table className="w-full text-xs mb-3">
        <thead>
          <tr className="border-b border-black">
            <th className="text-left py-1">Item</th>
            <th className="text-right py-1">Qty</th>
            <th className="text-right py-1">Price</th>
            <th className="text-right py-1">Total</th>
          </tr>
        </thead>
        <tbody>
          {(order.items || []).map(it => (
            <tr key={it.id}>
              <td className="py-0.5">{it.productName}</td>
              <td className="text-right py-0.5">{Number(it.quantity)}</td>
              <td className="text-right py-0.5">{Number(it.unitPrice).toFixed(2)}</td>
              <td className="text-right py-0.5">{Number(it.lineTotal).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-black pt-2 text-xs space-y-0.5">
        <div className="flex justify-between"><span>Subtotal</span><span>{Number(order.subTotal).toFixed(2)}</span></div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between"><span>Discount</span><span>-{Number(order.discountAmount).toFixed(2)}</span></div>
        )}
        {order.taxAmount > 0 && (
          <div className="flex justify-between"><span>Tax</span><span>{Number(order.taxAmount).toFixed(2)}</span></div>
        )}
        <div className="flex justify-between font-bold text-base mt-1 pt-1 border-t border-black">
          <span>TOTAL €</span><span>{Number(order.totalAmount).toFixed(2)}</span>
        </div>
        <div className="flex justify-between mt-2"><span>Paid ({PAYMENT_NAME[order.paymentMethod]})</span><span>{Number(order.paidAmount).toFixed(2)}</span></div>
        {order.changeAmount > 0 && (
          <div className="flex justify-between"><span>Balance</span><span>{Number(order.changeAmount).toFixed(2)}</span></div>
        )}
      </div>
      {order.loyaltyPointsEarned > 0 && (
        <div className="text-center text-xs mt-3">+{order.loyaltyPointsEarned} loyalty points earned</div>
      )}
      <div className="text-center text-xs mt-4 pt-2 border-t border-black">
        Thank you for shopping with us!
      </div>
    </div>
  );
}

// ── Tiny helper ─────────────────────────────────────────────────────────────

function Row({ label, value, negative }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-slate-500">{label}</dt>
      <dd className={negative ? 'text-amber-600' : 'text-slate-900'}>{value}</dd>
    </div>
  );
}
