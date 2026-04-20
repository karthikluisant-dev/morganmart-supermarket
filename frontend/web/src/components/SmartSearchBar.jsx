import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ChevronDown, TrendingUp, Clock, Sparkles } from 'lucide-react';
import { fuzzySearchProducts } from '../utils/fuzzySearch.js';

// ─────────────────────────────────────────────────────────────────────────────
// Hero search bar for the customer Shop page.
//
// Behavior:
//   - Large prominent input with category dropdown attached on the left
//   - Debounced query feeds the parent (which filters the grid below)
//   - Live fuzzy-matched suggestions render in a floating dropdown
//   - Empty input + focus → shows recent searches + popular items
//   - Suggestions show thumbnail, name (with highlighted match), brand,
//     subcategory, price
//   - ↑/↓ navigate, Enter selects (navigates to product detail), Esc closes
// ─────────────────────────────────────────────────────────────────────────────

const RECENT_KEY = 'msm_recent_searches';
const RECENT_LIMIT = 5;

function loadRecent() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecent(query) {
  if (!query?.trim()) return loadRecent();
  const trimmed = query.trim();
  const existing = loadRecent().filter(r => r.toLowerCase() !== trimmed.toLowerCase());
  const next = [trimmed, ...existing].slice(0, RECENT_LIMIT);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

export default function SmartSearchBar({
  query,
  onQueryChange,
  allProducts,
  categories,
  selectedCategory,
  onSelectCategory
}) {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [recent, setRecent] = useState(loadRecent);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  // Suggestions:
  //   - Empty query → "popular" (first 6 from full set)
  //   - Has query   → fuzzy matches against name + sku + brand
  const suggestions = useMemo(() => {
    if (!query?.trim()) return allProducts.slice(0, 6);
    return fuzzySearchProducts(allProducts, query, 8);
  }, [query, allProducts]);

  const showingRecent = !query?.trim() && recent.length > 0;

  // Reset highlight on query change
  useEffect(() => { setHighlight(0); }, [query]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const submitQuery = (q) => {
    setRecent(saveRecent(q));
  };

  const choose = (product) => {
    if (!product) return;
    submitQuery(query);
    setOpen(false);
    nav(`/shop/${product.id}`);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        setOpen(true);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight(h => Math.min(h + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight(h => Math.max(0, h - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (suggestions[highlight]) {
        choose(suggestions[highlight]);
      } else if (query?.trim()) {
        // No selection but typed something — keep grid filtered, save recent
        submitQuery(query);
        setOpen(false);
      }
    }
  };

  const clearQuery = () => {
    onQueryChange('');
    inputRef.current?.focus();
  };

  return (
    <div ref={wrapperRef} className="relative">
      {/* Main bar */}
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 flex items-stretch overflow-hidden">
        {/* Category dropdown */}
        <div className="relative border-r border-slate-100 hidden sm:block">
          <select
            value={selectedCategory}
            onChange={(e) => onSelectCategory(Number(e.target.value))}
            aria-label="Filter by category"
            className="appearance-none bg-slate-50 text-sm font-semibold text-slate-700 pl-4 pr-10 py-4 focus:outline-none cursor-pointer min-w-[170px] h-full"
          >
            <option value={0}>All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
        </div>

        {/* Search input */}
        <div className="relative flex-1">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-500 pointer-events-none"/>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { onQueryChange(e.target.value); if (!open) setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder="Search for products, brands or categories…"
            className="w-full pl-12 pr-12 py-4 text-base text-slate-900 placeholder-slate-400 focus:outline-none"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={clearQuery}
              aria-label="Clear search"
              className="absolute right-4 top-1/2 -translate-y-1/2 w-7 h-7 grid place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={14}/>
            </button>
          )}
        </div>
      </div>

      {/* Suggestions dropdown */}
      {open && (
        <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-30 max-h-[480px] overflow-y-auto">
          {showingRecent && (
            <div className="p-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500 font-bold mb-3">
                <Clock size={12}/> Recent searches
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map(r => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onQueryChange(r)}
                    className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-xs font-semibold text-slate-700 transition"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {suggestions.length > 0 ? (
            <>
              <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500 font-bold">
                {query?.trim() ? <Sparkles size={12} className="text-brand-500"/> : <TrendingUp size={12} className="text-amber-500"/>}
                {query?.trim() ? `Smart suggestions for "${query}"` : 'Popular right now'}
              </div>
              <ul role="listbox" className="divide-y divide-slate-50">
                {suggestions.map((p, i) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => choose(p)}
                      onMouseEnter={() => setHighlight(i)}
                      className={`w-full flex items-center gap-3 p-3 text-left transition ${
                        i === highlight ? 'bg-brand-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <img
                        src={p.image}
                        alt=""
                        loading="lazy"
                        className="w-12 h-12 rounded-lg object-cover bg-slate-100 flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-slate-800 truncate">
                          <Highlight text={p.name} query={query}/>
                        </div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">
                          {p.brand && <span className="font-medium">{p.brand}</span>}
                          {p.brand && p.subcategoryName && <span> · </span>}
                          {p.subcategoryName}
                        </div>
                      </div>
                      <div className="text-sm font-bold text-brand-600 flex-shrink-0">
                        €{Number(p.price ?? 0).toFixed(2)}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : query?.trim() ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No products match <span className="font-semibold text-slate-700">"{query}"</span>. Try a different keyword.
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

// ── Highlight helper ────────────────────────────────────────────────────────
// Wraps the matching substring (case-insensitive) in a styled <mark>.

function Highlight({ text, query }) {
  if (!query?.trim() || !text) return text || '';
  const t = String(text);
  const q = query.trim();
  const idx = t.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return t;
  return (
    <>
      {t.slice(0, idx)}
      <mark className="bg-amber-100 text-amber-900 font-bold rounded px-0.5">
        {t.slice(idx, idx + q.length)}
      </mark>
      {t.slice(idx + q.length)}
    </>
  );
}
