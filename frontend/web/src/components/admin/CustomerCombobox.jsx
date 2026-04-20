import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Phone, UserPlus, Award } from 'lucide-react';
import { fetchCustomersPaged, TIER_NAME, TIER_STYLE } from '../../api/customers.js';
import { useDebouncedValue } from '../Pagination.jsx';

// ─────────────────────────────────────────────────────────────────────────────
// Customer search combobox for the POS.
//
// Behavior:
//   - User types phone number or name → debounced server search
//   - Dropdown shows up to 8 matching customers (name, phone, tier, points)
//   - ↑/↓ navigates · Enter selects the highlighted match
//   - Empty input + Enter → fires onSubmitEmpty (walk-in)
//   - Text + no matches + Enter → fires onSubmitNoMatch (parent shows
//     inline "Add new customer" form)
//   - Click outside / Esc closes the dropdown
//
// Props:
//   value             controlled string (current input)
//   onChange          (string) => void
//   onSelect          (customer) => void  — called when a suggestion is picked
//   onSubmitEmpty     () => void          — Enter on empty input (walk-in)
//   onSubmitNoMatch   (typed) => void     — Enter with text but no results
//
// Imperative handle: `.focus()` exposed via forwardRef so the parent can
// auto-focus this input as part of the keyboard chain.
// ─────────────────────────────────────────────────────────────────────────────

const CustomerCombobox = forwardRef(function CustomerCombobox(
  { value, onChange, onSelect, onSubmitEmpty, onSubmitNoMatch },
  forwardedRef
) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  useImperativeHandle(forwardedRef, () => ({
    focus: () => inputRef.current?.focus()
  }));

  const debouncedQuery = useDebouncedValue(value, 250);

  // Fire suggestions whenever the debounced query changes.
  useEffect(() => {
    if (!debouncedQuery?.trim()) {
      setResults([]);
      setBusy(false);
      return;
    }
    let cancelled = false;
    setBusy(true);
    fetchCustomersPaged({ search: debouncedQuery.trim(), pageSize: 8 })
      .then(res => {
        if (!cancelled) {
          setResults(res.items || []);
          setHighlight(0);
        }
      })
      .catch(() => { if (!cancelled) setResults([]); })
      .finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; };
  }, [debouncedQuery]);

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

  const pickCustomer = (c) => {
    onSelect?.(c);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      setHighlight(h => Math.min(h + 1, Math.max(0, results.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight(h => Math.max(0, h - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!value?.trim()) {
        onSubmitEmpty?.();
        return;
      }
      if (results[highlight]) {
        pickCustomer(results[highlight]);
        return;
      }
      // Has text, no matches → trigger create-new path
      if (!busy && results.length === 0) {
        onSubmitNoMatch?.(value.trim());
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  };

  const showDropdown = open && value?.trim() && (busy || results.length >= 0);

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => { if (value?.trim()) setOpen(true); }}
          onKeyDown={onKeyDown}
          placeholder="Phone number or name…"
          autoComplete="off"
          className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400"
        />
      </div>

      {showDropdown && (
        <ul
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-1 max-h-80 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-50"
        >
          {busy && (
            <li className="px-3 py-3 text-xs text-slate-400 text-center">Searching…</li>
          )}
          {!busy && results.length === 0 && (
            <li className="p-3">
              <div className="text-xs text-slate-500 mb-2">
                No customer matches <span className="font-semibold text-slate-700">"{value}"</span>
              </div>
              <button
                type="button"
                onClick={() => onSubmitNoMatch?.(value.trim())}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-sm font-semibold transition"
              >
                <UserPlus size={14}/> Add as new customer
              </button>
              <div className="text-[10px] text-slate-400 text-center mt-1">
                or press <kbd className="px-1 py-0.5 bg-slate-100 rounded font-mono">Enter</kbd>
              </div>
            </li>
          )}
          {!busy && results.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => pickCustomer(c)}
                onMouseEnter={() => setHighlight(i)}
                className={`w-full text-left p-3 flex items-center gap-3 transition ${
                  i === highlight ? 'bg-brand-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 grid place-items-center font-bold flex-shrink-0">
                  {c.fullName?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-800 text-sm truncate">{c.fullName}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <Phone size={10}/> {c.phone}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase border ${TIER_STYLE[c.loyaltyTier] || 'border-slate-200'}`}>
                    <Award size={8}/> {TIER_NAME[c.loyaltyTier] || '—'}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{c.loyaltyPoints?.toLocaleString() || 0} pts</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

export default CustomerCombobox;
