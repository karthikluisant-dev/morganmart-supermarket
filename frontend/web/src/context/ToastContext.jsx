import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Tiny global toast system. Three flavors: success, error, info.
//
// Usage anywhere under <ToastProvider>:
//   const toast = useToast();
//   toast.success('Added to cart');
//   toast.error('Could not place order');
//   toast.info('Loading…');
//
// The viewport is rendered once at the provider level (top-right corner) so
// callers don't have to mount anything themselves.
// ─────────────────────────────────────────────────────────────────────────────

const ToastContext = createContext(null);

const DEFAULT_DURATION = 3500;

let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const push = useCallback((variant, message, opts = {}) => {
    const id = nextId++;
    const duration = opts.duration ?? DEFAULT_DURATION;
    setToasts(prev => [...prev, { id, variant, message }]);
    if (duration > 0) {
      const timer = setTimeout(() => dismiss(id), duration);
      timersRef.current.set(id, timer);
    }
    return id;
  }, [dismiss]);

  // Stable API object so consumers can destructure without re-renders.
  const apiRef = useRef(null);
  if (!apiRef.current) {
    apiRef.current = {
      success: (msg, opts) => push('success', msg, opts),
      error: (msg, opts) => push('error', msg, opts),
      info: (msg, opts) => push('info', msg, opts),
      dismiss: (id) => dismiss(id)
    };
  }
  // Re-bind to the latest closures so dispatched toasts reflect current state.
  apiRef.current.success = (msg, opts) => push('success', msg, opts);
  apiRef.current.error = (msg, opts) => push('error', msg, opts);
  apiRef.current.info = (msg, opts) => push('info', msg, opts);
  apiRef.current.dismiss = (id) => dismiss(id);

  // Clean up timers on unmount.
  useEffect(() => {
    const timers = timersRef.current;
    return () => { timers.forEach(t => clearTimeout(t)); timers.clear(); };
  }, []);

  return (
    <ToastContext.Provider value={apiRef.current}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Soft fallback so calling toast.success() doesn't crash if the provider
    // is somehow missing — important during partial renders / tests.
    return { success: () => {}, error: () => {}, info: () => {}, dismiss: () => {} };
  }
  return ctx;
}

// ── Viewport ───────────────────────────────────────────────────────────────

function ToastViewport({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} onDismiss={() => onDismiss(t.id)} />
      ))}
    </div>
  );
}

const VARIANT_STYLE = {
  success: { icon: CheckCircle, ring: 'border-green-200', bg: 'bg-white', accent: 'bg-green-50 text-green-600' },
  error:   { icon: AlertCircle, ring: 'border-red-200',   bg: 'bg-white', accent: 'bg-red-50 text-red-600' },
  info:    { icon: Info,        ring: 'border-blue-200',  bg: 'bg-white', accent: 'bg-blue-50 text-blue-600' }
};

function ToastItem({ toast, onDismiss }) {
  const { variant, message } = toast;
  const { icon: Icon, ring, bg, accent } = VARIANT_STYLE[variant] || VARIANT_STYLE.info;

  return (
    <div
      role="status"
      className={`pointer-events-auto flex items-start gap-3 ${bg} border ${ring} rounded-2xl shadow-lg p-3 pr-2 min-w-[260px] max-w-sm animate-[slideIn_0.2s_ease-out]`}
      style={{ animation: 'slideIn 0.2s ease-out' }}
    >
      <div className={`w-9 h-9 rounded-full grid place-items-center flex-shrink-0 ${accent}`}>
        <Icon size={18} />
      </div>
      <div className="flex-1 text-sm text-slate-800 pt-1.5 pr-1 break-words">
        {message}
      </div>
      <button
        onClick={onDismiss}
        aria-label="Dismiss"
        className="w-7 h-7 grid place-items-center rounded-full text-slate-400 hover:bg-slate-100 flex-shrink-0"
      >
        <X size={14} />
      </button>
    </div>
  );
}
