import { Link } from 'react-router-dom';
import { Home, ShoppingBag, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="bg-slate-50 min-h-[70vh] flex items-center">
      <div className="container-x py-16 text-center">
        <div className="font-display text-[120px] sm:text-[160px] leading-none font-extrabold bg-gradient-to-br from-brand-500 to-brand-700 bg-clip-text text-transparent">
          404
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
          Page not found
        </h1>
        <p className="text-slate-500 mt-3 max-w-md mx-auto">
          The page you're looking for doesn't exist or may have been moved.
          Let's get you back to fresh groceries.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="btn-primary inline-flex">
            <Home size={16}/> Back to Home
          </Link>
          <Link to="/shop" className="btn-outline inline-flex">
            <ShoppingBag size={16}/> Browse Shop
          </Link>
        </div>
        <button
          onClick={() => window.history.back()}
          className="mt-6 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600"
        >
          <ArrowLeft size={14}/> Go back
        </button>
      </div>
    </div>
  );
}
