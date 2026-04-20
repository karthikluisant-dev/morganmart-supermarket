import { Link } from 'react-router-dom';
import { Star, ShoppingCart, Heart } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function ProductCard({ product }) {
  const { add } = useCart();
  const toast = useToast();

  // The card is wrapped in a Link to /shop/:id. The Heart and Add-to-cart
  // buttons call e.preventDefault() so clicking them doesn't navigate to the
  // detail page — only clicking the image / title / price area does.
  const stop = (e, fn) => {
    e.preventDefault();
    e.stopPropagation();
    fn?.();
  };

  return (
    <Link
      to={`/shop/${product.id}`}
      className="card group overflow-hidden block focus:outline-none focus:ring-2 focus:ring-brand-400"
    >
      <div className="relative aspect-square bg-slate-50 overflow-hidden">
        <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500"/>
        {product.tag && <span className="absolute top-3 left-3 bg-accent text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase">{product.tag}</span>}
        <button
          type="button"
          aria-label="Add to wishlist"
          onClick={(e) => stop(e)}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white grid place-items-center shadow hover:text-brand-600"
        >
          <Heart size={16}/>
        </button>
      </div>
      <div className="p-4">
        {product.rating != null ? (
          <div className="flex items-center gap-1 text-amber-500 text-xs mb-1">
            <Star size={12} fill="currentColor"/> <span className="text-slate-500">{product.rating}</span>
          </div>
        ) : product.brand ? (
          <div className="text-xs text-slate-500 mb-1 uppercase tracking-wide">{product.brand}</div>
        ) : null}
        <h3 className="font-semibold text-slate-800 line-clamp-1">{product.name}</h3>
        <div className="flex items-center justify-between mt-3">
          <div>
            <span className="text-brand-600 font-bold text-lg">€{product.price.toFixed(2)}</span>
            {product.oldPrice && <span className="text-slate-400 text-sm line-through ml-2">€{product.oldPrice.toFixed(2)}</span>}
          </div>
          <button
            type="button"
            aria-label={`Add ${product.name} to cart`}
            onClick={(e) => stop(e, () => { add(product); toast.success(`${product.name} added to cart`); })}
            className="w-10 h-10 grid place-items-center rounded-full bg-brand-50 text-brand-600 hover:bg-brand-500 hover:text-white transition"
          >
            <ShoppingCart size={16}/>
          </button>
        </div>
      </div>
    </Link>
  );
}
