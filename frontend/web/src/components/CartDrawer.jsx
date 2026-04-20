import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';

const FREE_DELIVERY_THRESHOLD = 40;
const DELIVERY_FEE = 4.99;

export default function CartDrawer() {
  const { items, isOpen, close, setQty, remove, total, count } = useCart();
  const nav = useNavigate();

  const subtotal = total;
  const deliveryFee = subtotal === 0 ? 0 : (subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE);
  const grandTotal = subtotal + deliveryFee;
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  const goToCheckout = () => {
    close();
    nav('/checkout');
  };

  // Close on Escape — only when actually open, otherwise we're hogging keyup events.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, close]);

  return (
    <>
      {/* Backdrop — fades in/out, click closes */}
      <div
        onClick={close}
        aria-hidden="true"
        className={`fixed inset-0 bg-slate-900/50 z-50 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Drawer panel — always mounted so the slide transition works both ways */}
      <aside
        role="dialog"
        aria-label="Shopping cart"
        aria-hidden={!isOpen}
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="font-display font-bold text-xl text-slate-900">Your Cart</h2>
            <div className="text-xs text-slate-500">{count} {count === 1 ? 'item' : 'items'}</div>
          </div>
          <button
            onClick={close}
            aria-label="Close cart"
            className="w-10 h-10 grid place-items-center rounded-full hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-20 h-20 rounded-full bg-brand-50 text-brand-500 grid place-items-center mb-4">
              <ShoppingBag size={32} />
            </div>
            <h3 className="font-semibold text-slate-900 text-lg">Your cart is empty</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-xs">
              Looks like you haven't added anything yet. Browse the shop to find something delicious.
            </p>
            <Link
              to="/shop"
              onClick={close}
              className="btn-primary mt-6"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {items.map(item => (
              <div key={item.id} className="flex gap-4 pb-4 border-b border-slate-100 last:border-0">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-20 h-20 rounded-xl object-cover bg-slate-50 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {item.brand && (
                        <div className="text-[10px] uppercase tracking-wide text-slate-400">{item.brand}</div>
                      )}
                      <div className="font-semibold text-slate-800 text-sm line-clamp-2">{item.name}</div>
                    </div>
                    <button
                      onClick={() => remove(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center border border-slate-200 rounded-full">
                      <button
                        onClick={() => setQty(item.id, item.qty - 1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 grid place-items-center text-slate-600 hover:text-brand-600"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold">{item.qty}</span>
                      <button
                        onClick={() => setQty(item.id, item.qty + 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 grid place-items-center text-slate-600 hover:text-brand-600"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <div className="text-brand-600 font-bold">
                      €{(item.price * item.qty).toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-slate-100 p-5 space-y-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Subtotal</dt>
                <dd className="text-slate-900 font-semibold">€{subtotal.toFixed(2)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Delivery</dt>
                <dd className={deliveryFee === 0 ? 'text-brand-600 font-semibold' : 'text-slate-900 font-semibold'}>
                  {deliveryFee === 0 ? 'FREE' : `€${deliveryFee.toFixed(2)}`}
                </dd>
              </div>
              {remainingForFreeDelivery > 0 && (
                <p className="text-[11px] text-slate-500 italic">
                  Add €{remainingForFreeDelivery.toFixed(2)} more for free delivery.
                </p>
              )}
              <div className="border-t border-slate-100 pt-2 mt-2 flex items-center justify-between">
                <dt className="font-display font-bold text-slate-900">Total</dt>
                <dd className="font-display font-bold text-2xl text-brand-600">€{grandTotal.toFixed(2)}</dd>
              </div>
            </dl>
            <p className="text-[11px] text-slate-400 italic">
              Taxes calculated at checkout.
            </p>
            <button
              type="button"
              onClick={goToCheckout}
              className="w-full inline-flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold py-3 rounded-full transition"
            >
              Proceed to checkout <ArrowRight size={16} />
            </button>
            <button
              onClick={close}
              className="w-full text-sm text-slate-500 hover:text-brand-600"
            >
              Continue shopping
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
