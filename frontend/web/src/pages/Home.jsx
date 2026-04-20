import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Truck, ShieldCheck, Headphones, Leaf, Percent } from 'lucide-react';
import ProductCard from '../components/ProductCard.jsx';
import { fetchProducts, fetchCategories } from '../api/catalog.js';

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchProducts(), fetchCategories()])
      .then(([p, c]) => {
        if (cancelled) return;
        setProducts(p);
        setCategories(c);
      })
      .catch(() => { /* hero + static sections still render fine on failure */ })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-brand-50 via-white to-amber-50 overflow-hidden">
        <div className="container-x grid lg:grid-cols-2 gap-10 items-center py-16 lg:py-24">
          <div>
            <span className="chip">Welcome to Morgan Smart Mart</span>
            <h1 className="mt-4 font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-tight text-slate-900">
              Fresh Groceries<br/>
              <span className="text-brand-600">Delivered Daily</span>
            </h1>
            <p className="mt-5 text-slate-600 max-w-lg text-lg">From farm‑fresh Mediterranean produce to everyday essentials — discover hand‑picked quality at honest prices across Greece.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-primary">Shop Now <ArrowRight size={18}/></Link>
              <Link to="/services" className="btn-outline">Our Services</Link>
            </div>
            <div className="mt-10 flex items-center gap-8 text-sm text-slate-600">
              <div><div className="text-2xl font-bold text-slate-900">1,000+</div>Products</div>
              <div><div className="text-2xl font-bold text-slate-900">25k+</div>Happy Customers</div>
              <div><div className="text-2xl font-bold text-slate-900">4.9★</div>Rating</div>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -top-6 -right-6 w-40 h-40 bg-accent text-white rounded-full grid place-items-center font-display font-extrabold text-2xl shadow-xl rotate-[-8deg]">
              100%<br/>Organic
            </div>
            <img src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80" alt="Fresh groceries" className="rounded-3xl shadow-2xl w-full object-cover aspect-[4/3]"/>
          </div>
        </div>
      </section>

      {/* Feature strip */}
      <section className="container-x -mt-10 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 bg-white rounded-2xl shadow-lg border border-slate-100 divide-x divide-slate-100">
          {[
            { I: Truck, t: 'Free Delivery', s: 'On orders over €40' },
            { I: ShieldCheck, t: 'Quality Assured', s: 'Hand‑picked daily' },
            { I: Percent, t: 'Best Prices', s: 'Weekly promotions' },
            { I: Headphones, t: '24/7 Support', s: 'Dedicated care team' }
          ].map(({ I, t, s }, i) => (
            <div key={i} className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-600 grid place-items-center"><I size={22}/></div>
              <div>
                <div className="font-semibold text-slate-900">{t}</div>
                <div className="text-sm text-slate-500">{s}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="container-x py-20">
        <div className="text-center mb-12">
          <span className="chip">Shop by Category</span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900">Everything You Need, All In One Place</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
          {(loading ? Array.from({ length: 8 }) : categories).map((c, i) => (
            c ? (
              <Link to="/shop" key={c.id} className="card p-5 text-center hover:border-brand-300">
                <div className="w-14 h-14 mx-auto rounded-full bg-brand-50 text-brand-600 grid place-items-center mb-3"><Leaf size={22}/></div>
                <div className="font-semibold text-sm text-slate-800">{c.name}</div>
              </Link>
            ) : (
              <div key={i} className="card p-5 text-center animate-pulse">
                <div className="w-14 h-14 mx-auto rounded-full bg-slate-100 mb-3"/>
                <div className="h-3 bg-slate-100 rounded w-2/3 mx-auto"/>
              </div>
            )
          ))}
        </div>
      </section>

      {/* Why choose us */}
      <section className="bg-slate-50 py-20">
        <div className="container-x grid lg:grid-cols-2 gap-12 items-center">
          <img src="https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=900&q=80" alt="Farmer" className="rounded-3xl shadow-xl w-full aspect-[4/3] object-cover"/>
          <div>
            <span className="chip">Why Choose Us</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900">Special Care For Every Food & Vegetable Lover</h2>
            <p className="mt-4 text-slate-600">We partner directly with local Greek farmers and trusted suppliers to bring you the freshest, highest‑quality ingredients. Every item is carefully inspected before reaching your basket.</p>
            <div className="mt-8 grid sm:grid-cols-3 gap-4">
              {[
                { n: '01', t: 'Discount Options', s: 'Weekly deals for every aisle.' },
                { n: '02', t: 'Best Return Policy', s: 'Hassle‑free 7‑day returns.' },
                { n: '03', t: 'Online Support', s: 'Real humans, every day.' }
              ].map(x => (
                <div key={x.n} className="card p-5">
                  <div className="text-brand-500 text-3xl font-extrabold opacity-30">{x.n}</div>
                  <div className="font-semibold text-slate-900 mt-1">{x.t}</div>
                  <div className="text-sm text-slate-500 mt-1">{x.s}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section className="container-x py-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <span className="chip">Trending Now</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-slate-900">Featured Products</h2>
          </div>
          <Link to="/shop" className="hidden sm:inline-flex items-center gap-2 text-brand-600 font-semibold hover:gap-3 transition-all">View all <ArrowRight size={16}/></Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="card overflow-hidden animate-pulse">
                  <div className="aspect-square bg-slate-100"/>
                  <div className="p-4 space-y-3">
                    <div className="h-3 bg-slate-100 rounded w-2/3"/>
                    <div className="h-4 bg-slate-100 rounded w-5/6"/>
                    <div className="h-5 bg-slate-100 rounded w-1/3"/>
                  </div>
                </div>
              ))
            : products.slice(0, 8).map(p => <ProductCard key={p.id} product={p}/>)}
        </div>
      </section>

      {/* CTA */}
      <section className="container-x pb-20">
        <div className="rounded-3xl bg-gradient-to-r from-brand-600 to-brand-500 text-white p-10 lg:p-16 grid lg:grid-cols-2 gap-8 items-center overflow-hidden relative">
          <div>
            <span className="inline-block bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wide">Limited Time</span>
            <h3 className="mt-4 font-display font-extrabold text-3xl sm:text-4xl">Save up to 30% on your first order</h3>
            <p className="mt-3 text-white/90 max-w-md">Join our loyalty programme and start earning points on every purchase — redeem them for cash back or exclusive products.</p>
            <Link to="/shop" className="inline-flex mt-6 items-center gap-2 bg-white text-brand-600 font-bold px-6 py-3 rounded-full hover:bg-slate-100 transition">Start Shopping <ArrowRight size={18}/></Link>
          </div>
          <img src="https://images.unsplash.com/photo-1506617564039-2f3b650b7010?auto=format&fit=crop&w=800&q=80" alt="" className="rounded-2xl shadow-2xl aspect-[4/3] object-cover"/>
        </div>
      </section>
    </div>
  );
}
