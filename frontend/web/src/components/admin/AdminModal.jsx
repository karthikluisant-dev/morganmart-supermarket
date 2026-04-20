import { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Reusable modal shell for the admin portal.
 *
 * Handles:
 *  - Backdrop click to close
 *  - Escape key to close
 *  - Body scroll lock while open
 *  - Slide-up entrance via Tailwind transitions
 *
 * Children render inside the white panel — the form is supplied by the caller
 * (e.g. ProductFormModal) so this component stays generic and reusable across
 * every CRUD module.
 */
export default function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl'
  footer
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const widths = {
    sm: 'max-w-sm',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl'
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        onClick={onClose}
        aria-hidden="true"
        className="absolute inset-0 bg-slate-900/60"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative bg-white rounded-2xl shadow-2xl w-full ${widths[size]} max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between p-6 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-xl text-slate-900 truncate">{title}</h2>
            {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 grid place-items-center rounded-full hover:bg-slate-100 flex-shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {children}
        </div>

        {footer && (
          <div className="border-t border-slate-100 p-4 flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
