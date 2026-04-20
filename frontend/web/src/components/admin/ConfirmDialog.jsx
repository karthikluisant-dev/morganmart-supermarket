import { AlertTriangle } from 'lucide-react';
import AdminModal from './AdminModal.jsx';

/**
 * Generic destructive-action confirmation. Used for deletes across all admin
 * CRUD modules. Defaults to red because every current caller is a delete —
 * pass `tone="warn"` if we ever need a softer variant.
 */
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Delete',
  busy = false
}) {
  return (
    <AdminModal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2 rounded-full text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="px-4 py-2 rounded-full text-sm font-semibold bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex gap-4">
        <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 grid place-items-center flex-shrink-0">
          <AlertTriangle size={20} />
        </div>
        <p className="text-sm text-slate-600 leading-relaxed pt-2">{message}</p>
      </div>
    </AdminModal>
  );
}
