import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ChevronDown } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Reusable autocomplete product picker.
//
// Drop-in replacement for plain product <select> dropdowns across the admin
// side. Type to filter by SKU/name/brand, arrow keys to navigate, Enter to
// select, Escape to close. Click outside also closes.
//
// Props:
//   - value:     selected product id (number) or '' for none
//   - onChange:  (id|'') => void
//   - products:  array of { id, sku, name, brand } (from fetchProducts)
//   - placeholder: input placeholder when nothing selected
//   - allowClear: show an X to clear (default true)
//   - allOptionLabel: when set, adds an "All products" / "All …" option at top
//                     that maps to value '' (used by filter dropdowns)
//   - required:  reflected on hidden input for native form validation (rare)
//   - disabled:  greys it out
//   - className: extra classes for the wrapper
// ─────────────────────────────────────────────────────────────────────────────

export default function ProductCombobox({
  value,
  onChange,
  products,
  placeholder = 'Search product…',
  allowClear = true,
  allOptionLabel = null,
  disabled = false,
  className = ''
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  // Resolve the currently-selected product (for label display)
  const selected = useMemo(
    () => (value ? products.find(p => p.id === Number(value)) : null),
    [products, value]
  );

  // When closed, the input shows the selected product's label.
  // When open, it shows the user's live query.
  const displayValue = open
    ? query
    : (selected ? `${selected.sku} — ${selected.name}` : '');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 50); // cap unfiltered list
    return products
      .filter(p => `${p.sku} ${p.name} ${p.brand ?? ''}`.toLowerCase().includes(q))
      .slice(0, 50);
  }, [products, query]);

  // Reset highlight whenever the filtered list changes shape.
  useEffect(() => { setHighlight(0); }, [query, open]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const choose = (productOrNull) => {
    onChange(productOrNull ? productOrNull.id : '');
    setOpen(false);
    setQuery('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setQuery('');
      return;
    }
    if (!open) {
      // Any printable key or arrow opens the dropdown
      if (e.key.length === 1 || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        setOpen(true);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight(h => Math.min(h + 1, filtered.length - 1 + (allOptionLabel ? 1 : 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight(h => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // If allOptionLabel, slot 0 is the "all" entry → null selection
      if (allOptionLabel && highlight === 0) {
        choose(null);
        return;
      }
      const realIdx = allOptionLabel ? highlight - 1 : highlight;
      if (filtered[realIdx]) choose(filtered[realIdx]);
    }
  };

  const clear = (e) => {
    e?.stopPropagation();
    onChange('');
    setQuery('');
    setOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
        <input
          ref={inputRef}
          type="text"
          value={displayValue}
          onChange={(e) => { setQuery(e.target.value); if (!open) setOpen(true); }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          disabled={disabled}
          placeholder={selected ? '' : placeholder}
          className="w-full pl-9 pr-16 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400 disabled:bg-slate-50 disabled:opacity-60"
        />
        {/* Right-side controls: clear (when value) + chevron */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {allowClear && value && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              onClick={clear}
              aria-label="Clear selection"
              className="w-6 h-6 grid place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={12}/>
            </button>
          )}
          <ChevronDown size={14} className="text-slate-400 pointer-events-none"/>
        </div>
      </div>

      {open && !disabled && (
        <ul
          role="listbox"
          className="absolute z-30 mt-1 w-full max-h-72 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-50"
        >
          {allOptionLabel && (
            <li>
              <button
                type="button"
                onClick={() => choose(null)}
                onMouseEnter={() => setHighlight(0)}
                className={`w-full text-left px-3 py-2 text-sm font-semibold ${
                  highlight === 0 ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {allOptionLabel}
              </button>
            </li>
          )}
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-slate-400">
              {query ? `No products match "${query}".` : 'No products available.'}
            </li>
          ) : (
            filtered.map((p, i) => {
              const idx = allOptionLabel ? i + 1 : i;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => choose(p)}
                    onMouseEnter={() => setHighlight(idx)}
                    className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between gap-2 ${
                      idx === highlight ? 'bg-brand-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-800 truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono truncate">
                        {p.sku}{p.brand ? ` · ${p.brand}` : ''}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
