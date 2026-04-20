import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, XCircle, RotateCcw, User, Warehouse, CreditCard,
  Hash, Calendar, RefreshCw
} from 'lucide-react';
import {
  fetchOrder, cancelOrder, refundOrder,
  STATUS_NAME, STATUS_STYLE, PAYMENT_NAME,
  CAN_CANCEL, CAN_REFUND
} from '../../api/orders.js';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDateTime = (s) =>
  s ? new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export default function OrderDetail() {
  const { id } = useParams();
  const orderId = Number(id);
  const nav = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    return fetchOrder(orderId)
      .then(setOrder)
      .catch(err => {
        if (err?.response?.status === 404) setNotFound(true);
        else setError(err?.response?.data?.message || 'Could not load order.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [orderId]);

  const handleCancel = async () => {
    setActionBusy(true);
    try {
      const updated = await cancelOrder(orderId);
      setOrder(updated);
      setCancelOpen(false);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not cancel this order.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRefund = async () => {
    setActionBusy(true);
    try {
      const updated = await refundOrder(orderId);
      setOrder(updated);
      setRefundOpen(false);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not refund this order.');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-slate-100 rounded w-1/3"/>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 p-6 h-64"/>
          <div className="bg-white rounded-2xl border border-slate-100 p-6 h-64"/>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
        <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">Order not found</h2>
        <p className="text-slate-500 mb-6">This order may have been deleted.</p>
        <Link to="/admin/orders" className="btn-primary">← Back to orders</Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-6">{error || 'Order unavailable.'}</div>
    );
  }

  const canCancel = CAN_CANCEL(order.status);
  const canRefund = CAN_REFUND(order.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to="/admin/orders" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600 mb-2">
            <ArrowLeft size={14}/> Back to orders
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-2xl font-bold text-slate-900 font-mono">{order.orderNumber}</h2>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase ${STATUS_STYLE[order.status] || 'bg-slate-100 text-slate-500'}`}>
              {STATUS_NAME[order.status] || '—'}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">{fmtDateTime(order.orderDate)}</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={14}/> Refresh
          </button>
          {canCancel && (
            <button
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border border-amber-200 text-amber-700 hover:bg-amber-50"
            >
              <XCircle size={14}/> Cancel order
            </button>
          )}
          {canRefund && (
            <button
              onClick={() => setRefundOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border border-red-200 text-red-600 hover:bg-red-50"
            >
              <RotateCcw size={14}/> Refund
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Items */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-display font-bold text-slate-900">Line items</h3>
            <p className="text-xs text-slate-500 mt-1">{order.items?.length || 0} {order.items?.length === 1 ? 'item' : 'items'}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Product</th>
                  <th className="px-6 py-3 text-right">Qty</th>
                  <th className="px-6 py-3 text-right">Unit</th>
                  <th className="px-6 py-3 text-right">Discount</th>
                  <th className="px-6 py-3 text-right">Tax</th>
                  <th className="px-6 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(!order.items || order.items.length === 0) ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-500">No line items.</td>
                  </tr>
                ) : order.items.map(it => (
                  <tr key={it.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3">
                      <div className="font-semibold text-slate-800">{it.productName}</div>
                      <div className="text-xs text-slate-400 font-mono">{it.sku}</div>
                    </td>
                    <td className="px-6 py-3 text-right text-slate-700">{Number(it.quantity).toLocaleString()}</td>
                    <td className="px-6 py-3 text-right text-slate-700">{eur(it.unitPrice)}</td>
                    <td className="px-6 py-3 text-right text-slate-500">{it.discountAmount ? `-${eur(it.discountAmount)}` : '—'}</td>
                    <td className="px-6 py-3 text-right text-slate-500">{it.taxAmount ? eur(it.taxAmount) : '—'}</td>
                    <td className="px-6 py-3 text-right font-bold text-slate-900">{eur(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary */}
        <div className="space-y-6">
          {/* Totals */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-display font-bold text-slate-900 mb-4">Summary</h3>
            <dl className="space-y-2 text-sm">
              <Row label="Subtotal" value={eur(order.subTotal)} />
              {order.discountAmount > 0 && (
                <Row label="Discount" value={`-${eur(order.discountAmount)}`} negative />
              )}
              {order.taxAmount > 0 && (
                <Row label="Tax" value={eur(order.taxAmount)} />
              )}
              <div className="border-t border-slate-100 pt-2 mt-2">
                <Row label="Total" value={eur(order.totalAmount)} bold />
              </div>
              <div className="border-t border-slate-100 pt-2 mt-2 space-y-2">
                <Row label="Paid" value={eur(order.paidAmount)} />
                {order.changeAmount > 0 && (
                  <Row label="Change" value={eur(order.changeAmount)} />
                )}
              </div>
            </dl>
          </div>

          {/* Customer / payment / fulfilment */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-display font-bold text-slate-900 mb-4">Details</h3>
            <dl className="space-y-3 text-sm">
              <DetailRow icon={User} label="Customer">
                {order.customerId ? (
                  <Link to={`/admin/customers/${order.customerId}`} className="text-brand-600 hover:underline">
                    {order.customerName || `#${order.customerId}`}
                  </Link>
                ) : (
                  <span className="text-slate-400 italic">Walk-in</span>
                )}
              </DetailRow>
              <DetailRow icon={CreditCard} label="Payment">
                {PAYMENT_NAME[order.paymentMethod] || '—'}
              </DetailRow>
              <DetailRow icon={Warehouse} label="Warehouse">
                {order.warehouseName || `#${order.warehouseId}`}
              </DetailRow>
              <DetailRow icon={Hash} label="Cashier">
                <span className="font-mono text-xs text-slate-600">{order.cashierUserId ? order.cashierUserId.slice(0, 8) + '…' : '—'}</span>
              </DetailRow>
              <DetailRow icon={Calendar} label="Order date">
                {fmtDateTime(order.orderDate)}
              </DetailRow>
            </dl>
          </div>

          {/* Loyalty */}
          {(order.loyaltyPointsEarned > 0 || order.loyaltyPointsRedeemed > 0) && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-display font-bold text-slate-900 mb-4">Loyalty</h3>
              <div className="grid grid-cols-2 gap-3">
                {order.loyaltyPointsEarned > 0 && (
                  <div className="bg-green-50 rounded-xl p-3 text-center">
                    <div className="text-[10px] uppercase tracking-wider text-green-700 font-bold">Earned</div>
                    <div className="font-display font-bold text-xl text-green-700">+{order.loyaltyPointsEarned}</div>
                  </div>
                )}
                {order.loyaltyPointsRedeemed > 0 && (
                  <div className="bg-amber-50 rounded-xl p-3 text-center">
                    <div className="text-[10px] uppercase tracking-wider text-amber-700 font-bold">Redeemed</div>
                    <div className="font-display font-bold text-xl text-amber-700">−{order.loyaltyPointsRedeemed}</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {order.notes && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-display font-bold text-slate-900 mb-2">Notes</h3>
          <p className="text-sm text-slate-600 whitespace-pre-line">{order.notes}</p>
        </div>
      )}

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        title="Cancel this order?"
        message={`Order ${order.orderNumber} will be marked as cancelled. Stock will be restored. This cannot be undone.`}
        confirmLabel="Cancel order"
        busy={actionBusy}
      />

      <ConfirmDialog
        open={refundOpen}
        onClose={() => setRefundOpen(false)}
        onConfirm={handleRefund}
        title="Refund this order?"
        message={`Order ${order.orderNumber} (${eur(order.totalAmount)}) will be marked as refunded. Stock will be returned to inventory and any loyalty points reversed.`}
        confirmLabel="Refund"
        busy={actionBusy}
      />
    </div>
  );
}

function Row({ label, value, bold, negative }) {
  return (
    <div className="flex items-center justify-between">
      <dt className={`${bold ? 'font-display font-bold text-slate-900' : 'text-slate-500'}`}>{label}</dt>
      <dd className={`${bold ? 'font-display font-bold text-xl text-slate-900' : negative ? 'text-amber-600' : 'text-slate-900'}`}>{value}</dd>
    </div>
  );
}

function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 rounded-full bg-slate-50 text-slate-500 grid place-items-center flex-shrink-0">
        <Icon size={12}/>
      </div>
      <div className="min-w-0 flex-1">
        <dt className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</dt>
        <dd className="text-sm text-slate-800">{children}</dd>
      </div>
    </div>
  );
}
