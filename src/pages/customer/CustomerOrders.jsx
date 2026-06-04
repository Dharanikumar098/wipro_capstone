import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const STATUS_CONFIG = {
  PENDING:          { label: 'Pending',          color: 'bg-yellow-100 text-yellow-800 border-yellow-200',  icon: 'clock',              dot: 'bg-yellow-400',  bar: 'border-l-yellow-400'  },
  CONFIRMED:        { label: 'Confirmed',         color: 'bg-blue-100 text-blue-800 border-blue-200',        icon: 'check-circle-fill',  dot: 'bg-blue-400',    bar: 'border-l-blue-400'    },
  PREPARING:        { label: 'Preparing',         color: 'bg-purple-100 text-purple-800 border-purple-200',  icon: 'fire',               dot: 'bg-purple-400',  bar: 'border-l-purple-400'  },
  READY:            { label: 'Ready',             color: 'bg-teal-100 text-teal-800 border-teal-200',        icon: 'box-seam-fill',      dot: 'bg-teal-400',    bar: 'border-l-teal-400'    },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery',  color: 'bg-orange-100 text-orange-800 border-orange-200',  icon: 'truck',              dot: 'bg-orange-400',  bar: 'border-l-orange-400'  },
  DELIVERED:        { label: 'Delivered',         color: 'bg-green-100 text-green-800 border-green-200',     icon: 'bag-check-fill',     dot: 'bg-green-400',   bar: 'border-l-green-400'   },
  CANCELLED:        { label: 'Cancelled',         color: 'bg-red-100 text-red-800 border-red-200',           icon: 'x-circle-fill',      dot: 'bg-red-400',     bar: 'border-l-red-400'     },
};

// Orders that customer can cancel
const CANCELLABLE = ['PENDING', 'CONFIRMED'];

const CustomerOrders = () => {
  const [orders, setOrders]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [expandedId, setExpandedId]   = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [cancelModal, setCancelModal] = useState(null); // order object
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling]   = useState(false);

  useEffect(() => {
    fetchOrders(false);
    const interval = setInterval(() => {
      fetchOrders(true);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await api.get('/api/orders/user');
      setOrders(res.data);
    } catch {
      if (!silent) toast.error('Failed to load orders');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const openCancelModal = (order) => {
    setCancelModal(order);
    setCancelReason('');
  };

  const handleCancelOrder = async () => {
    if (!cancelReason.trim()) {
      toast.error('Please enter a cancellation reason');
      return;
    }
    setCancelling(true);
    try {
      await api.put(`/api/orders/${cancelModal.id}/cancel`, { reason: cancelReason });
      toast.success('Order cancelled successfully. Refund will be processed.');
      setCancelModal(null);
      setCancelReason('');
      fetchOrders();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || 'Failed to cancel order';
      toast.error(typeof msg === 'string' ? msg : 'Cannot cancel this order at current stage');
    } finally {
      setCancelling(false);
    }
  };

  const filteredOrders = filterStatus === 'all'
    ? orders
    : orders.filter(o => o.status === filterStatus);

  const getTrackingPath = (order) => {
    if (order.delivery?.trackingId) return `/tracking/${order.delivery.trackingId}`;
    return `/tracking/${order.orderNumber}`;
  };

  const downloadInvoice = async (order) => {
    try {
      const response = await api.get(`/api/orders/${order.id}/invoice`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/html' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${order.orderNumber}.html`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Invoice downloaded');
    } catch {
      toast.error('Failed to download invoice');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-4 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Order History</h2>
        <button onClick={fetchOrders}
          className="flex items-center gap-2 text-sm text-orange-600 bg-orange-50 px-3 py-2 rounded-lg hover:bg-orange-100 transition">
          <BI icon="arrow-clockwise" size={16} /> Refresh
        </button>
      </div>

      {/* Summary Stats */}
      {orders.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <div className="bg-white rounded-xl p-3 shadow-sm text-center border-l-4 border-orange-400">
            <p className="text-xl font-bold text-gray-800">{orders.length}</p>
            <p className="text-xs text-gray-500">Total Orders</p>
          </div>
          <div className="bg-white rounded-xl p-3 shadow-sm text-center border-l-4 border-green-400">
            <p className="text-xl font-bold text-gray-800">{orders.filter(o => o.status === 'DELIVERED').length}</p>
            <p className="text-xs text-gray-500">Delivered</p>
          </div>
          <div className="bg-white rounded-xl p-3 shadow-sm text-center border-l-4 border-blue-400">
            <p className="text-xl font-bold text-gray-800">
              ₹{orders.filter(o => o.status === 'DELIVERED').reduce((s, o) => s + parseFloat(o.finalAmount || 0), 0).toFixed(0)}
            </p>
            <p className="text-xs text-gray-500">Total Spent</p>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      {orders.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 mb-5">
          {['all', 'PENDING', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition flex-shrink-0 ${
                filterStatus === s ? 'bg-orange-500 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:border-orange-300'
              }`}>
              {s === 'all' ? `All (${orders.length})` : s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      )}

      {/* Empty State */}
      {orders.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl shadow-sm">
          <div className="text-orange-500 mb-4 flex justify-center"><BI icon="pizza" size={56} /></div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">No orders yet</h3>
          <p className="text-gray-500 mb-6">Start ordering delicious pizzas today!</p>
          <Link to="/menu" className="inline-flex items-center gap-1.5 bg-gradient-to-r from-orange-500 to-red-500 text-white px-8 py-3 rounded-xl font-bold hover:shadow-lg transition">
            Browse Menu <BI icon="arrow-right" size={16} />
          </Link>
        </div>
      )}

      {filteredOrders.length === 0 && orders.length > 0 && (
        <div className="text-center py-10 bg-white rounded-xl">
          <p className="text-gray-500">No {filterStatus.replace(/_/g, ' ').toLowerCase()} orders</p>
        </div>
      )}

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.map((order) => {
          const config = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING;
          const isExpanded = expandedId === order.id;
          const canCancel = CANCELLABLE.includes(order.status);

          return (
            <div key={order.id} className={`bg-white rounded-2xl shadow-md overflow-hidden border-l-4 ${config.bar}`}>
              {/* Order Header */}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-xl border ${config.color} flex-shrink-0`}>
                      <BI icon={config.icon} size={16} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-gray-800 font-mono">{order.orderNumber}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${config.color}`}>
                          {config.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(order.orderDate).toLocaleString('en-IN', {
                          day: '2-digit', month: 'short', year: 'numeric',
                          hour: '2-digit', minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xl text-orange-600">
                      ₹{parseFloat(order.finalAmount || 0).toFixed(2)}
                    </span>
                    <button onClick={() => setExpandedId(isExpanded ? null : order.id)}
                      className="text-gray-400 hover:text-gray-600 transition">
                      {isExpanded ? <BI icon="chevron-up" size={20} /> : <BI icon="chevron-down" size={20} />}
                    </button>
                  </div>
                </div>

                {/* Quick info */}
                <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 flex-wrap">
                  <span className="flex items-center gap-1">
                    <BI icon="egg-fried" size={14} />
                    {order.orderItems?.length || 0} item{(order.orderItems?.length || 0) !== 1 ? 's' : ''}
                  </span>
                  <span className="flex items-center gap-1">
                    <BI icon="credit-card" size={14} />
                    {order.paymentMethod || 'N/A'}
                  </span>
                  {order.deliveryAddress && (
                    <span className="flex items-center gap-1 truncate max-w-[200px]">
                      <BI icon="geo-alt-fill" size={14} className="flex-shrink-0" />
                      {order.deliveryAddress}
                    </span>
                  )}
                </div>
              </div>

              {/* Expanded Details */}
              {isExpanded && (
                <div className="border-t border-gray-100 bg-orange-50/40 p-5">
                  <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">Order Items</p>
                  <div className="space-y-2 mb-4">
                    {order.orderItems?.length > 0 ? order.orderItems.map((item, i) => (
                      <div key={i} className="flex items-center gap-3 bg-white rounded-xl p-3 shadow-sm">
                        <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-yellow-100 rounded-lg flex items-center justify-center flex-shrink-0 text-orange-500 text-xl"><BI icon="pizza" size={24} /></div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-800 text-sm truncate">{item.pizzaName || 'Pizza'}</p>
                          <p className="text-xs text-gray-500">Qty: {item.quantity} × ₹{parseFloat(item.unitPrice || 0).toFixed(2)}</p>
                        </div>
                        <p className="font-bold text-orange-600 text-sm flex-shrink-0">₹{parseFloat(item.totalPrice || 0).toFixed(2)}</p>
                      </div>
                    )) : (
                      <p className="text-sm text-gray-400 text-center py-2">No item details available</p>
                    )}
                  </div>

                  {/* Price Breakdown */}
                  <div className="bg-white rounded-xl p-4 shadow-sm space-y-1.5 text-sm">
                    <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>₹{parseFloat(order.totalAmount || 0).toFixed(2)}</span></div>
                    {parseFloat(order.discountAmount || 0) > 0 && (
                      <div className="flex justify-between text-green-600"><span>Discount</span><span>-₹{parseFloat(order.discountAmount).toFixed(2)}</span></div>
                    )}
                    <div className="flex justify-between text-gray-600"><span>Delivery Fee</span><span>₹{parseFloat(order.deliveryFee || 5).toFixed(2)}</span></div>
                    <div className="flex justify-between text-gray-600"><span>Tax</span><span>₹{parseFloat(order.taxAmount || 0).toFixed(2)}</span></div>
                    <div className="flex justify-between font-bold text-gray-800 border-t pt-1.5">
                      <span>Total</span><span className="text-orange-600">₹{parseFloat(order.finalAmount || 0).toFixed(2)}</span>
                    </div>
                  </div>

                  {order.specialInstructions && (
                    <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800">
                      <strong>Special Instructions:</strong> {order.specialInstructions}
                    </div>
                  )}

                  {order.status === 'CANCELLED' && (
                    <div className="mt-3 bg-red-50 border border-red-200 rounded-xl p-4 text-sm space-y-2">
                      <div className="flex items-center gap-2">
                        <BI icon="x-circle-fill" size={16} className="text-red-500 flex-shrink-0" />
                        <span className="font-bold text-red-800">Order Cancelled</span>
                        {order.cancelledBy === 'CUSTOMER' ? (
                          <span className="bg-red-200 text-red-800 text-xs font-bold px-2 py-0.5 rounded-full">By You</span>
                        ) : order.cancelledBy === 'ADMIN' ? (
                          <span className="bg-purple-100 text-purple-800 text-xs font-bold px-2 py-0.5 rounded-full">By Restaurant</span>
                        ) : (
                          <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-0.5 rounded-full">System</span>
                        )}
                      </div>
                      <p className="text-red-700 text-xs pl-6 leading-relaxed">
                        <strong>Reason:</strong> {order.cancellationReason || 'No reason provided'}
                      </p>
                      {parseFloat(order.refundAmount || 0) > 0 && (
                        <p className="text-green-700 text-xs font-semibold pl-6 flex items-center gap-1">
                          <BI icon="arrow-counterclockwise" size={12} />
                          Refund of ₹{parseFloat(order.refundAmount).toFixed(2)} has been initiated
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Footer Actions */}
              <div className="px-5 pb-4 flex items-center justify-between gap-3 flex-wrap">
                <span className="text-xs text-gray-400">
                  {order.delivery?.trackingId ? `Tracking: ${order.delivery.trackingId}`
                    : order.status === 'DELIVERED' ? '✓ Delivered'
                    : order.status === 'CANCELLED'
                      ? `✗ Cancelled ${order.cancelledBy === 'ADMIN' ? 'by Restaurant' : order.cancelledBy === 'CUSTOMER' ? 'by You' : ''}${order.cancellationReason ? ` — ${order.cancellationReason}` : ''}`
                      : 'Awaiting delivery assignment'}
                </span>

                <div className="flex items-center gap-2">
                  {/* Cancel button — only for PENDING or CONFIRMED */}
                  {canCancel && (
                    <button
                      onClick={() => openCancelModal(order)}
                      className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition"
                    >
                      <BI icon="x-circle-fill" size={14} /> Cancel Order
                    </button>
                  )}

                  {/* Invoice download */}
                  <button
                    onClick={() => downloadInvoice(order)}
                    className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 transition"
                  >
                    <BI icon="download" size={14} /> Invoice
                  </button>

                  {order.status === 'DELIVERED' && (
                    <span className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-xl bg-green-50 text-green-700 border border-green-200">
                      <BI icon="check-circle-fill" size={16} />
                      Delivered
                    </span>
                  )}

                  {!['CANCELLED', 'DELIVERED'].includes(order.status) && (
                    <Link to={getTrackingPath(order)}
                      className={`flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-xl transition ${
                        order.delivery?.trackingId
                          ? 'bg-orange-500 text-white hover:bg-orange-600'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}>
                      <BI icon="truck" size={16} />
                      {order.delivery?.trackingId ? 'Track Order' : 'View Status'}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Cancel Order Modal ── */}
      {cancelModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full">
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-gray-800">Cancel Order</h2>
              <button onClick={() => setCancelModal(null)} className="text-gray-400 hover:text-gray-600">
                <BI icon="x-lg" size={24} />
              </button>
            </div>

            {/* Order Info */}
            <div className="bg-red-50 rounded-xl p-4 mb-5">
              <p className="font-bold text-gray-800 font-mono">{cancelModal.orderNumber}</p>
              <p className="text-sm text-red-650 font-semibold mt-1 flex items-center gap-1.5">
                <BI icon="cash-coin" size={16} /> Refund Amount: ₹{parseFloat(cancelModal.finalAmount || 0).toFixed(2)}
              </p>
              <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                <BI icon="egg-fried" size={12} /> {cancelModal.orderItems?.length || 0} item{(cancelModal.orderItems?.length || 0) !== 1 ? 's' : ''}
              </p>
            </div>

            {/* Reason */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Cancellation Reason *
              </label>
              {/* Quick reason buttons */}
              <div className="flex flex-wrap gap-2 mb-3">
                {['Changed my mind', 'Ordered by mistake', 'Delivery too long', 'Found better option'].map(r => (
                  <button key={r} type="button"
                    onClick={() => setCancelReason(r)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition ${
                      cancelReason === r
                        ? 'bg-red-500 text-white border-red-500'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-red-400'
                    }`}>
                    {r}
                  </button>
                ))}
              </div>
              <textarea
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                rows={3}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-red-400 focus:border-transparent text-sm resize-none"
                placeholder="Enter your reason for cancellation..."
              />
            </div>

            {/* Refund Info */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 mb-5 flex items-start gap-2">
              <BI icon="exclamation-triangle-fill" size={16} className="text-yellow-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-yellow-800">
                <strong>Important:</strong> Cancelling this order will initiate a full refund of{' '}
                <strong>₹{parseFloat(cancelModal.finalAmount || 0).toFixed(2)}</strong> to the customer's original payment method.
              </p>
            </div>

            {/* Note: only PENDING/CONFIRMED can be cancelled */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-5">
              <p className="text-xs text-blue-700">
                ℹ️ Orders can only be cancelled when status is <strong>Pending</strong> or <strong>Confirmed</strong>.
                Once preparation starts, cancellation is not possible.
              </p>
            </div>

            {/* Buttons */}
            <div className="flex gap-3">
              <button onClick={() => setCancelModal(null)}
                className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition">
                Keep Order
              </button>
              <button onClick={handleCancelOrder} disabled={cancelling || !cancelReason.trim()}
                className="flex-1 bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition disabled:opacity-60 flex items-center justify-center gap-2">
                {cancelling
                  ? <><div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Cancelling...</>
                  : <><BI icon="x-circle-fill" size={20} />Cancel & Refund</>
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerOrders;


