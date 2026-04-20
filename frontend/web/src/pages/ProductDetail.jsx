import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Minus, Plus, ShoppingCart, ShieldCheck, Truck, RotateCcw, Check, AlertTriangle, XCircle } from 'lucide-react';
import { fetchProduct, fetchProducts } from '../api/catalog.js';
import { fetchStockByProduct } from '../api/inventory.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const productId = Number(id);
  const { add, open: openCart } = useCart();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [stockTotal, setStockTotal] = useState(null); // null = unknown, number = sum across warehouses
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setLoadError('');
    setProduct(null);
    setRelated([]);
    setStockTotal(null);
    setQty(1);

    fetchProduct(productId)
      .then(async p => {
        if (cancelled) return;
        setProduct(p);
        // Related: same subcategory, exclude current. Fire-and-forget — failure
        // here just means an empty related strip, not a broken page.
        try {
          const siblings = await fetchProducts({ subcategoryId: p.subcategoryId });
          if (!cancelled) setRelated(siblings.filter(s => s.id !== p.id).slice(0, 4));
        } catch { /* ignore */ }
        // Stock — sum across all warehouses. Fire-and-forget; if it fails the
        // badge just doesn't render.
        try {
          const rows = await fetchStockByProduct(p.id);
          if (cancelled) return;
          const totalQty = (rows || []).reduce((s, r) => s + Number(r.quantity || 0), 0);
          setStockTotal(totalQty);
        } catch { /* ignore */ }
      })
      .catch(err => {
        if (cancelled) return;
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(
            err?.response?.data?.message ||
            'Could not load this product. Try again in a moment.'
          );
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [productId]);

  const addToCart = () => {
    if (!product) return;
    add(product, qty);
    toast.success(`${qty} × ${product.name} added to cart`);
    openCart();
  };

  // ── States ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="container-x py-12">
        <div className="grid lg:grid-cols-2 gap-10 animate-pulse">
          <div className="aspect-square bg-slate-100 rounded-2xl"/>
          <div className="space-y-4">
            <div className="h-4 bg-slate-100 rounded w-1/3"/>
            <div className="h-8 bg-slate-100 rounded w-3/4"/>
            <div className="h-6 bg-slate-100 rounded w-1/4"/>
            <div className="h-20 bg-slate-100 rounded"/>
            <div className="h-12 bg-slate-100 rounded w-1/2"/>
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="container-x py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-slate-900 mb-2">Product not found</h1>
        <p className="text-slate-500 mb-6">We couldn't find the item you were looking for.</p>
        <Link to="/shop" className="btn-primary">Back to Shop</Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="container-x py-20">
        <div className="card p-10 text-center text-red-600">{loadError}</div>
      </div>
    );
  }

  // ── Detail view ───────────────────────────────────────────────────────────
  return (
    <div>
      {/* Breadcrumb strip */}
      <div className="bg-slate-50 border-b border-slate-100">
        <div className="container-x py-4 flex items-center text-sm text-slate-500 gap-1">
          <Link to="/" className="hover:text-brand-600">Home</Link>
          <ChevronRight size={14}/>
          <Link to="/shop" className="hover:text-brand-600">Shop</Link>
          <ChevronRight size={14}/>
          <span className="text-slate-800 font-medium truncate">{product.name}</span>
        </div>
      </div>

      <div className="container-x py-12 grid lg:grid-cols-2 gap-12">
        {/* Image */}
        <div className="card p-6 grid place-items-center bg-white">
          <img
            src={product.image}
            alt={product.name}
            className="w-full max-w-md aspect-square object-cover rounded-xl"
          />
        </div>

        {/* Info */}
        <div>
          {product.brand && (
            <div className="text-xs uppercase tracking-wider text-slate-400 mb-2">{product.brand}</div>
          )}
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">{product.name}</h1>

          <div className="flex items-baseline gap-3 mt-4">
            <span className="text-brand-600 font-bold text-3xl">€{product.price.toFixed(2)}</span>
            {product.oldPrice && (
              <span className="text-slate-400 text-lg line-through">€{product.oldPrice.toFixed(2)}</span>
            )}
            {product.unit && (
              <span className="text-sm text-slate-500">/ {product.unit}</span>
            )}
          </div>

          {product.description ? (
            <p className="mt-5 text-slate-600 leading-relaxed">{product.description}</p>
          ) : (
            <p className="mt-5 text-slate-400 italic text-sm">No description available for this product yet.</p>
          )}

          {product.sku && (
            <div className="mt-4 text-xs text-slate-400">SKU: <span className="font-mono">{product.sku}</span></div>
          )}

          {/* Stock availability badge */}
          {stockTotal !== null && (
            <div className="mt-4">
              {stockTotal <= 0 ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold">
                  <XCircle size={12}/> Out of stock
                </span>
              ) : stockTotal < 10 ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold">
                  <AlertTriangle size={12}/> Only {Math.floor(stockTotal)} left in stock
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 text-green-700 text-xs font-semibold">
                  <Check size={12}/> In stock
                </span>
              )}
            </div>
          )}

          {/* Qty + add to cart */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center border border-slate-200 rounded-full">
              <button
                onClick={() => setQty(q => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 h-10 grid place-items-center text-slate-600 hover:text-brand-600"
              >
                <Minus size={14}/>
              </button>
              <span className="w-10 text-center font-semibold">{qty}</span>
              <button
                onClick={() => setQty(q => q + 1)}
                aria-label="Increase quantity"
                className="w-10 h-10 grid place-items-center text-slate-600 hover:text-brand-600"
              >
                <Plus size={14}/>
              </button>
            </div>
            <button
              onClick={addToCart}
              disabled={stockTotal !== null && stockTotal <= 0}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingCart size={16}/> {stockTotal !== null && stockTotal <= 0 ? 'Out of stock' : 'Add to Cart'}
            </button>
          </div>

          {/* Trust strip */}
          <div className="mt-10 grid sm:grid-cols-3 gap-3 text-sm">
            {[
              { I: Truck, t: 'Free delivery', s: 'Orders over €40' },
              { I: ShieldCheck, t: 'Quality assured', s: 'Hand-picked daily' },
              { I: RotateCcw, t: 'Easy returns', s: '7-day policy' }
            ].map(({ I, t, s }, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                <div className="w-9 h-9 rounded-full bg-white text-brand-600 grid place-items-center"><I size={16}/></div>
                <div>
                  <div className="font-semibold text-slate-800">{t}</div>
                  <div className="text-xs text-slate-500">{s}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <section className="container-x pb-20">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="chip">More like this</span>
              <h2 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-slate-900">Related Products</h2>
            </div>
            <Link to="/shop" className="hidden sm:inline-flex text-brand-600 font-semibold hover:underline">View all →</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {related.map(p => <ProductCard key={p.id} product={p}/>)}
          </div>
        </section>
      )}
    </div>
  );
}
