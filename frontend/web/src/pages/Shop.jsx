import { useCallback, useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import ProductCard from '../components/ProductCard.jsx';
import Pagination, { usePagedQuery, useDebouncedValue } from '../components/Pagination.jsx';
import SmartSearchBar from '../components/SmartSearchBar.jsx';
import { fetchCategories, fetchBrands, fetchProducts, fetchProductsPaged } from '../api/catalog.js';

const MAX_PRICE = 10000;
const PAGE_SIZE = 50;

export default function Shop() {
  // Sidebar metadata — loaded once on mount, never paginated.
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  // Full in-memory product set used by the SmartSearchBar's fuzzy typeahead.
  // The grid below uses server-paged queries; this set is independent and
  // loaded once so the typeahead is instant and works across all SKUs.
  const [allProducts, setAllProducts] = useState([]);
  const [bootError, setBootError] = useState('');

  // Filters
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 350);
  const [cat, setCat] = useState(0);
  // Two-step price state: `priceInput` follows the slider live (display only),
  // `priceFilter` is the value we actually send to the BE — it only updates
  // on slider release. This avoids firing one request per pixel of slider
  // movement.
  const [priceInput, setPriceInput] = useState(MAX_PRICE);
  const [priceFilter, setPriceFilter] = useState(MAX_PRICE);
  const [brand, setBrand] = useState('');
  const [sort, setSort] = useState('popular');

  // Boot — load categories + brands + the full product set for the typeahead.
  // The full product fetch is cached in `allProducts` and only used for the
  // SmartSearchBar suggestions; the grid below stays server-paged.
  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchCategories(), fetchBrands(), fetchProducts()])
      .then(([c, b, p]) => {
        if (cancelled) return;
        setCategories(c);
        setBrands(b);
        setAllProducts(p);
      })
      .catch(err => {
        if (!cancelled) {
          setBootError(err?.response?.data?.message || 'Could not load shop. Make sure the API is running.');
        }
      });
    return () => { cancelled = true; };
  }, []);

  // Server-paged products query — refetches whenever any filter changes.
  const fetcher = useCallback(
    (page, pageSize) => fetchProductsPaged({
      search: debouncedQuery || undefined,
      categoryId: cat ? cat : undefined,
      brandId: brand ? brands.find(b => b.name === brand)?.id : undefined,
      maxPrice: priceFilter < MAX_PRICE ? priceFilter : undefined,
      sortBy: sort && sort !== 'popular' ? sort : undefined,
      page,
      pageSize
    }),
    [debouncedQuery, cat, brand, priceFilter, sort, brands]
  );
  const q = usePagedQuery(fetcher, [debouncedQuery, cat, brand, priceFilter, sort, brands.length], PAGE_SIZE);

  return (
    <div>
      {/* Page header — taller to give the floating search bar room to overlap */}
      <div className="bg-gradient-to-r from-brand-600 to-brand-500 text-white pt-14 pb-24">
        <div className="container-x">
          <h1 className="font-display text-4xl sm:text-5xl font-bold">Shop</h1>
          <p className="mt-2 text-white/80">Home / Shop</p>
        </div>
      </div>

      {/* Hero search bar — overlaps the bottom of the green header */}
      <div className="container-x -mt-14 relative z-20">
        <SmartSearchBar
          query={query}
          onQueryChange={setQuery}
          allProducts={allProducts}
          categories={categories}
          selectedCategory={cat}
          onSelectCategory={setCat}
        />
      </div>

      <div className="container-x py-10 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8">
        {/* Sidebar */}
        <aside className="space-y-6">
          <div className="card p-5">
            <h3 className="font-display font-bold text-slate-900 mb-4">Categories</h3>
            <ul className="space-y-2">
              <li>
                <button onClick={() => setCat(0)} className={`w-full flex items-center py-1.5 text-sm ${cat === 0 ? 'text-brand-600 font-semibold' : 'text-slate-600 hover:text-brand-600'}`}>
                  All Products
                </button>
              </li>
              {categories.map(c => (
                <li key={c.id}>
                  <button onClick={() => setCat(c.id)} className={`w-full flex items-center py-1.5 text-sm ${cat === c.id ? 'text-brand-600 font-semibold' : 'text-slate-600 hover:text-brand-600'}`}>
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-5">
            <h3 className="font-display font-bold text-slate-900 mb-4">Price Range</h3>
            <input
              type="range"
              min="1"
              max={MAX_PRICE}
              value={priceInput}
              onChange={e => setPriceInput(Number(e.target.value))}
              onMouseUp={e => setPriceFilter(Number(e.target.value))}
              onTouchEnd={e => setPriceFilter(Number(e.target.value))}
              onKeyUp={e => setPriceFilter(Number(e.target.value))}
              className="w-full accent-brand-500"
            />
            <div className="flex justify-between text-sm text-slate-600 mt-2">
              <span>€0</span><span className="font-semibold text-brand-600">€{priceInput}</span>
            </div>
            {priceFilter !== priceInput && (
              <div className="text-[10px] text-slate-400 italic mt-1">Release to apply</div>
            )}
          </div>

          <div className="card p-5">
            <h3 className="font-display font-bold text-slate-900 mb-4">Brands</h3>
            {brands.length === 0 ? (
              <div className="text-sm text-slate-400">No brands yet.</div>
            ) : (
              <ul className="space-y-2">
                {brands.map(b => (
                  <li key={b.id}>
                    <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                      <input type="radio" name="brand" checked={brand === b.name} onChange={() => setBrand(b.name)} className="accent-brand-500"/>
                      {b.name}
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {brand && <button onClick={() => setBrand('')} className="text-xs text-brand-600 mt-3 hover:underline">Clear</button>}
          </div>

        </aside>

        {/* Results */}
        <div>
          <div className="flex flex-wrap items-center justify-between mb-6 gap-3">
            <div className="text-slate-600 text-sm">
              {q.loading
                ? 'Loading products…'
                : <><span className="font-semibold text-slate-900">{q.total}</span> products found</>}
            </div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={16} className="text-slate-500"/>
              <select value={sort} onChange={e => setSort(e.target.value)} className="text-sm border border-slate-200 rounded-full px-4 py-2 bg-white focus:outline-none focus:border-brand-400">
                <option value="popular">Sort: Popular</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          </div>

          {bootError ? (
            <div className="card p-16 text-center text-red-600">{bootError}</div>
          ) : q.error ? (
            <div className="card p-16 text-center text-red-600">{q.error}</div>
          ) : q.loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="card overflow-hidden animate-pulse">
                  <div className="aspect-square bg-slate-100"/>
                  <div className="p-4 space-y-3">
                    <div className="h-3 bg-slate-100 rounded w-2/3"/>
                    <div className="h-4 bg-slate-100 rounded w-5/6"/>
                    <div className="h-5 bg-slate-100 rounded w-1/3"/>
                  </div>
                </div>
              ))}
            </div>
          ) : q.items.length === 0 ? (
            <div className="card p-16 text-center text-slate-500">No products match your filters.</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {q.items.map(p => <ProductCard key={p.id} product={p}/>)}
              </div>
              <div className="card mt-6 overflow-hidden">
                <Pagination {...q} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
