import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Server-side pagination shared by every CRUD list page (admin + customer).
//
// All BE list endpoints now accept ?page=&pageSize= and return a PagedResult<T>
// shape: { items, total, page, pageSize, totalPages }.
//
// Three pieces are exported from this file:
//
//   1. <Pagination/>          A controlled footer component (prev/next, page
//                             numbers, page size selector). Wire its props to
//                             your hook output.
//
//   2. usePagedQuery(...)     A hook that owns page+pageSize state, refetches
//                             when filters change, debounces nothing on its
//                             own (use useDebouncedValue for search inputs),
//                             and exposes a `reload()` callback for manual
//                             refresh + post-mutation re-fetches.
//
//   3. useDebouncedValue(v,d) Tiny debounce hook for search inputs so we
//                             don't fire a request on every keystroke.
// ─────────────────────────────────────────────────────────────────────────────

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 50;

/**
 * Debounce a value by `delay` ms. Useful for search inputs:
 *
 *   const [search, setSearch] = useState('');
 *   const debouncedSearch = useDebouncedValue(search, 350);
 *   // ...then pass debouncedSearch into your fetcher.
 */
export function useDebouncedValue(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/**
 * Server-paged query hook.
 *
 * Args:
 *   fetcher: (page, pageSize) => Promise<PagedResult<T>>
 *     A closure that takes the current page+pageSize and returns a paged
 *     result. Capture filters via closure — when filters change you re-create
 *     this fetcher (typically via useCallback) and pass the new identity in
 *     `deps` so the hook knows to refetch.
 *
 *   deps: any[]
 *     Filter values that should trigger a refetch + page-1 reset when they
 *     change. Pass the SAME values you closed over in `fetcher`.
 *
 *   defaultPageSize?: number
 *     Initial page size. Defaults to 25.
 *
 * Returns:
 *   {
 *     items, total, page, setPage, pageSize, setPageSize,
 *     totalPages, start, end,
 *     loading, error, reload
 *   }
 *
 * Behavior:
 *   - Fetches on mount and whenever page, pageSize, or any of `deps` changes.
 *   - When `deps` change (filters), page is reset to 1 BEFORE the fetch.
 *   - `reload()` re-fetches the current page without changing state — useful
 *     after a mutation (create/update/delete in the same list).
 */
export function usePagedQuery(fetcher, deps = [], defaultPageSize = DEFAULT_PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Track which deps caused the last reset so we don't snap back to page 1
  // on the very first mount.
  const firstMountRef = useRef(true);

  // Reset page to 1 whenever filters change (but not on first mount).
  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  // Bumping `nonce` triggers a manual reload without changing other state.
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce(n => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetcher(page, pageSize)
      .then(res => {
        if (cancelled) return;
        // Defensive: BE should always return PagedResult-shaped data, but
        // handle a bare array gracefully too in case some endpoint slips
        // through unwrapped.
        if (Array.isArray(res)) {
          setData({ items: res, total: res.length, totalPages: 1 });
        } else {
          setData({
            items: res?.items ?? [],
            total: res?.total ?? 0,
            totalPages: res?.totalPages ?? 1
          });
        }
      })
      .catch(err => {
        if (cancelled) return;
        setError(err?.response?.data?.message || 'Could not load data.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, nonce, ...deps]);

  const changePageSize = useCallback((size) => {
    setPageSize(size);
    setPage(1);
  }, []);

  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, data.total);

  return {
    items: data.items,
    total: data.total,
    page,
    setPage,
    pageSize,
    setPageSize: changePageSize,
    totalPages: data.totalPages,
    start,
    end,
    loading,
    error,
    reload
  };
}

// Smart page-number truncation: 1 … 4 5 [6] 7 8 … 20
function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  if (currentPage > 3) pages.push('...');
  const from = Math.max(2, currentPage - 1);
  const to = Math.min(totalPages - 1, currentPage + 1);
  for (let i = from; i <= to; i++) pages.push(i);
  if (currentPage < totalPages - 2) pages.push('...');
  pages.push(totalPages);
  return pages;
}

/**
 * Pagination footer. Spread the relevant fields from usePagedQuery() as props.
 *
 *   const q = usePagedQuery(fetcher, [search, brand]);
 *   ...
 *   <table>{q.items.map(...)}</table>
 *   <Pagination {...q} />
 *
 * Returns null when total === 0 so the parent's empty-state row is the only
 * thing the user sees on an empty list.
 */
export default function Pagination({
  page,
  setPage,
  pageSize,
  setPageSize,
  total,
  totalPages,
  start,
  end,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  extra = null
}) {
  if (!total || total === 0) return null;

  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
      <div className="flex items-center gap-4 flex-wrap">
        <div>
          Showing <span className="font-semibold text-slate-900">{start + 1}</span>–
          <span className="font-semibold text-slate-900">{end}</span> of{' '}
          <span className="font-semibold text-slate-900">{total}</span>
        </div>
        {extra && <div className="text-slate-700 font-semibold">{extra}</div>}
      </div>

      <div className="flex items-center gap-3">
        {/* Page size selector is optional — when callers omit setPageSize
            (e.g. customer-facing Shop with a fixed 12-per-page) we hide it. */}
        {setPageSize && (
          <label className="flex items-center gap-2">
            Rows per page
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2 py-1 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-brand-400"
            >
              {pageSizeOptions.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}

        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              aria-label="Previous page"
              className="w-7 h-7 grid place-items-center rounded-full hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft size={14}/>
            </button>
            {pageNumbers.map((n, i) =>
              n === '...' ? (
                <span key={`e${i}`} className="px-1 text-slate-400 select-none">…</span>
              ) : (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`min-w-[28px] h-7 px-2 rounded-full text-xs font-semibold transition ${
                    n === page
                      ? 'bg-brand-500 text-white'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  {n}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              aria-label="Next page"
              className="w-7 h-7 grid place-items-center rounded-full hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <ChevronRight size={14}/>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
