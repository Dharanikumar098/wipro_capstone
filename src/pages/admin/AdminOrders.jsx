import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const STATUS_CONFIG = {
  PENDING:          { label: 'Pending',          bg: 'bg-yellow-100',  text: 'text-yellow-800',  border: 'border-yellow-300',  dot: 'bg-yellow-400',  bar: 'border-l-yellow-400'  },
  CONFIRMED:        { label: 'Confirmed',         bg: 'bg-blue-100',    text: 'text-blue-800',    border: 'border-blue-300',    dot: 'bg-blue-400',    bar: 'border-l-blue-400'    },
  PREPARING:        { label: 'Preparing',         bg: 'bg-purple-100',  text: 'text-purple-800',  border: 'border-purple-300',  dot: 'bg-purple-400',  bar: 'border-l-purple-400'  },
  READY:            { label: 'Ready',             bg: 'bg-teal-100',    text: 'text-teal-800',    border: 'border-teal-300',    dot: 'bg-teal-400',    bar: 'border-l-teal-400'    },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery',  bg: 'bg-orange-100',  text: 'text-orange-800',  border: 'border-orange-300',  dot: 'bg-orange-400',  bar: 'border-l-orange-400'  },
  DELIVERED:        { label: 'Delivered',         bg: 'bg-green-100',   text: 'text-green-800',   border: 'border-green-300',   dot: 'bg-green-400',   bar: 'border-l-green-400'   },
  CANCELLED:        { label: 'Cancelled',         bg: 'bg-red-100',     text: 'text-red-800',     border: 'border-red-300',     dot: 'bg-red-400',     bar: 'border-l-red-400'     },
};

const NEXT_ACTIONS = {
  PENDING:   { label: 'Confirm Order',     next: 'CONFIRMED',        color: 'bg-blue-600 hover:bg-blue-700 text-white'   },
  CONFIRMED: { label: 'Start Preparing',  next: 'PREPARING',        color: 'bg-purple-600 hover:bg-purple-700 text-white'},
  PREPARING: { label: 'Mark Ready',       next: 'READY',            color: 'bg-teal-600 hover:bg-teal-700 text-white'   },
  READY:     { label: 'Assign Delivery',  next: 'ASSIGN_DELIVERY',  color: 'bg-orange-600 hover:bg-orange-700 text-white'},
};

const AdminOrders = () => {
  const [orders, setOrders]               = useState([]);
  const [loading, setLoading]             = useState(true);
  const [expandedId, setExpandedId]       = useState(null);
  const [filterStatus, setFilterStatus]   = useState('all');
  const [searchTerm, setSearchTerm]       = useState('');
  const [assignModal, setAssignModal]     = useState(null);
  const [deliveryPersonnel, setPersonnel] = useState([]);
  const [assignForm, setAssignForm]       = useState({
    deliveryPersonId: '',
    estimatedDistanceKm: '5',
    trafficCondition: 'moderate',
  });
  const [assigning, setAssigning] = useState(false);
  const [cancelModal, setCancelModal]     = useState(null);
  const [cancelReason, setCancelReason]   = useState('');
  const [cancelling, setCancelling]       = useState(false);

  useEffect(() => {
    fetchOrders(false);
    fetchPersonnel();
    const interval = setInterval(() => {
      fetchOrders(true);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await api.get('/api/orders');
      setOrders(res.data);
    } catch {
      if (!silent) toast.error('Failed to fetch orders');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchPersonnel = async () => {
    try {
      const res = await api.get('/api/users/delivery');
      setPersonnel(res.data);
    } catch { console.error('Failed to fetch delivery personnel'); }
  };

  const updateStatus = async (orderId, status) => {
    try {
      await api.put(`/api/orders/${orderId}/status`, null, { params: { status } });
      toast.success(`Order marked as ${status.replace(/_/g, ' ')}`);
      fetchOrders();
    } catch { toast.error('Failed to update status'); }
  };

  const handleCancelOrder = async (e) => {
    e.preventDefault();
    if (!cancelReason.trim()) {
      toast.error('Please provide a cancellation reason');
      return;
    }
    setCancelling(true);
    try {
      await api.put(`/api/orders/${cancelModal.id}/cancel`, {
        cancellationReason: cancelReason,
        refundAmount: parseFloat(cancelModal.finalAmount || 0)
      });
      toast.success('Order cancelled and refund initiated');
      setCancelModal(null);
      setCancelReason('');
      fetchOrders();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignForm.deliveryPersonId) { toast.error('Select a delivery person'); return; }
    setAssigning(true);
    try {
      const targetPersonId = assignForm.deliveryPersonId === 'all' ? 0 : parseFloat(assignForm.deliveryPersonId);
      await api.post('/api/delivery', null, {
        params: {
          orderId:              assignModal.id,
          deliveryPersonId:     targetPersonId,
          estimatedDistanceKm:  parseFloat(assignForm.estimatedDistanceKm),
          trafficCondition:     assignForm.trafficCondition,
        }
      });
      toast.success(assignForm.deliveryPersonId === 'all' ? 'Order offered to all delivery partners!' : 'Delivery assigned! Order is out for delivery.');
      setAssignModal(null);
      fetchOrders();
    } catch (err) {
      // Extract message from ErrorResponse DTO: { timestamp, status, error, message }
      const data = err.response?.data;
      const msg = data?.message || data?.error || (typeof data === 'string' ? data : null);
      if (msg) {
        toast.error(msg);
      } else if (err.response?.status === 409) {
        toast.error('This order already has a delivery assigned.');
      } else {
        toast.error('Failed to assign delivery. Please try again.');
      }
    } finally { setAssigning(false); }
  };

  // Filter + Search — newest first
  const filtered = orders
    .slice()
    .sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate))
    .filter(o => filterStatus === 'all' || o.status === filterStatus)
    .filter(o => {
      if (!searchTerm) return true;
      const q = searchTerm.toLowerCase();
      return o.orderNumber?.toLowerCase().includes(q) ||
             o.customerName?.toLowerCase().includes(q) ||
             o.contactNumber?.includes(q);
    });

  // Stats
  const stats = Object.keys(STATUS_CONFIG).map(s => ({
    status: s, count: orders.filter(o => o.status === s).length,
    ...STATUS_CONFIG[s]
  })).filter(s => s.count > 0);

  if (loading) return (
    <div className="flex items-center justify-center py-12">
      <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-purple-600"></div>
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Manage Orders</h2>
          <p className="text-sm text-gray-500 mt-0.5">{orders.length} total orders</p>
        </div>
        <button onClick={fetchOrders}
          className="flex items-center gap-2 text-sm text-purple-600 bg-purple-50 px-3 py-2 rounded-xl hover:bg-purple-100 transition">
          <BI icon="arrow-clockwise" size={16} /> Refresh
        </button>
      </div>

      {/* Status Summary Pills */}
      {stats.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-5">
          <button onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${filterStatus === 'all' ? 'bg-gray-800 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-400'}`}>
            All ({orders.length})
          </button>
          {stats.map(s => (
            <button key={s.status} onClick={() => setFilterStatus(s.status)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition border ${
                filterStatus === s.status
                  ? `${s.bg} ${s.text} ${s.border}`
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
              }`}>
              <span className={`inline-block w-2 h-2 rounded-full ${s.dot} mr-1.5`}></span>
              {s.label} ({s.count})
            </button>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="relative mb-5">
        <BI icon="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
          placeholder="Search by order number, customer name or phone..."
          className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white" />
      </div>

      {/* Empty */}
      {filtered.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl shadow-sm">
          <BI icon="box-seam" size={64} className="text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No orders found</p>
        </div>
      )}

      {/* Orders List */}
      <div className="space-y-3">
        {filtered.map(order => {
          const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING;
          const action = NEXT_ACTIONS[order.status];
          const isExpanded = expandedId === order.id;

          return (
            <div key={order.id} className={`bg-white rounded-2xl shadow-sm border-l-4 ${cfg.bar} overflow-hidden hover:shadow-md transition`}>
              {/* Main Row */}
              <div className="p-4">
                <div className="flex items-center gap-3 flex-wrap">
                  {/* Status dot + Order number */}
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${cfg.dot}`}></span>
                    <span className="font-bold text-gray-800 font-mono text-sm">{order.orderNumber}</span>
                  </div>

                  {/* Status badge */}
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${cfg.bg} ${cfg.text}`}>
                    {cfg.label}
                  </span>

                  {/* Date */}
                  <span className="text-xs text-gray-400 hidden sm:block">
                    {new Date(order.orderDate).toLocaleString('en-IN', {
                      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                    })}
                  </span>

                  {/* Spacer */}
                  <div className="flex-1" />

                  {/* Amount */}
                  <span className="font-bold text-purple-700 text-base">
                    ₹{parseFloat(order.finalAmount || 0).toFixed(2)}
                  </span>

                  {/* Expand toggle */}
                  <button onClick={() => setExpandedId(isExpanded ? null : order.id)}
                    className="text-gray-400 hover:text-gray-600 transition p-1">
                    {isExpanded ? <BI icon="chevron-up" size={20} /> : <BI icon="chevron-down" size={20} />}
                  </button>
                </div>

                {/* Quick info */}
                <div className="flex gap-4 mt-2 text-xs text-gray-500 flex-wrap">
                  {order.customerName && order.customerName !== 'N/A' && (
                    <span className="flex items-center gap-1"><BI icon="person" size={13} /> {order.customerName}</span>
                  )}
                  {order.contactNumber && <span className="flex items-center gap-1"><BI icon="telephone" size={13} /> {order.contactNumber}</span>}
                  {order.paymentMethod && <span className="flex items-center gap-1"><BI icon="credit-card" size={13} /> {order.paymentMethod}</span>}
                  <span className="flex items-center gap-1"><BI icon="pizza" size={13} /> {order.orderItems?.length || 0} item{(order.orderItems?.length || 0) !== 1 ? 's' : ''}</span>
                </div>

                {/* Cancellation reason preview for cancelled orders */}
                {order.status === 'CANCELLED' && order.cancellationReason && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600">
                    <BI icon="x-circle-fill" size={12} />
                    <span className="font-medium">
                      {order.cancelledBy === 'CUSTOMER' ? 'Customer' : order.cancelledBy === 'ADMIN' ? 'Admin' : 'System'} cancelled:
                    </span>
                    <span className="text-red-500 truncate max-w-xs">{order.cancellationReason}</span>
                  </div>
                )}
              </div>

              {/* Expanded Details */}
              {isExpanded && (
                <div className="border-t border-gray-100 bg-gray-50 p-4 space-y-4">
                  {/* Order Items */}
                  {order.orderItems?.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Order Items</p>
                      <div className="space-y-1.5">
                        {order.orderItems.map((item, i) => (
                          <div key={i} className="flex items-center gap-3 bg-white rounded-xl px-4 py-2.5 shadow-sm">
                            <BI icon="pizza" className="text-orange-500" size={16} />
                            <span className="flex-1 font-medium text-gray-800 text-sm">{item.pizzaName}</span>
                            <span className="text-xs text-gray-500">× {item.quantity}</span>
                            <span className="font-bold text-gray-800 text-sm">₹{parseFloat(item.totalPrice || 0).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Delivery Address */}
                  <div className="flex items-start gap-2 bg-white rounded-xl p-3 shadow-sm">
                    <BI icon="geo-alt-fill" size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-gray-500 uppercase mb-0.5">Delivery Address</p>
                      <p className="text-sm text-gray-800">{order.deliveryAddress || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Delivery Status & Location (GPS/ETA) */}
                  {order.delivery && (
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-orange-100 space-y-3">
                      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                        <span className="text-xs font-bold text-gray-550 uppercase flex items-center gap-1.5">
                          <BI icon="truck" size={14} className="text-orange-500" />
                          Delivery Tracking Details
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${
                          order.delivery.status === 'DELIVERED' ? 'bg-green-50 text-green-700 border-green-200' :
                          order.delivery.status === 'IN_TRANSIT' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                          'bg-blue-50 text-blue-700 border-blue-205'
                        }`}>
                          {order.delivery.status?.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <p className="text-gray-400 font-medium">Delivery Partner</p>
                          <p className="font-bold text-gray-800 mt-0.5">{order.delivery.deliveryPersonName || 'Assigned'}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 font-medium">Tracking ID</p>
                          <p className="font-bold text-gray-800 font-mono mt-0.5">{order.delivery.trackingId || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 font-medium">Estimated Arrival Time</p>
                          <p className="font-bold text-gray-800 mt-0.5">
                            {order.delivery.estimatedArrivalTime
                              ? new Date(order.delivery.estimatedArrivalTime).toLocaleString('en-IN', {
                                  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                                })
                              : 'Calculating...'}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-400 font-medium">Distance & Duration</p>
                          <p className="font-bold text-gray-800 mt-0.5">
                            {order.delivery.distance ? `${order.delivery.distance.toFixed(1)} km` : 'N/A'}
                            {order.delivery.duration ? ` (~${order.delivery.duration} min)` : ''}
                          </p>
                        </div>
                      </div>

                      {/* GPS Location Coordinates */}
                      {order.delivery.currentLatitude && order.delivery.currentLongitude && (
                        <div className="bg-orange-50/50 rounded-xl p-3 border border-orange-100 text-xs">
                          <p className="font-bold text-orange-700 flex items-center gap-1.5 mb-1.5">
                            <BI icon="geo-alt-fill" size={12} className="text-orange-500" />
                            Live GPS Location coordinates
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <p className="text-gray-450">Latitude</p>
                              <p className="font-bold text-gray-800 font-mono">{order.delivery.currentLatitude.toFixed(6)}</p>
                            </div>
                            <div>
                              <p className="text-gray-450">Longitude</p>
                              <p className="font-bold text-gray-800 font-mono">{order.delivery.currentLongitude.toFixed(6)}</p>
                            </div>
                          </div>
                          {order.delivery.currentLocationUpdatedAt && (
                            <p className="text-[10px] text-orange-600 font-semibold mt-1.5">
                              Last GPS refresh: {new Date(order.delivery.currentLocationUpdatedAt).toLocaleTimeString()}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Price Breakdown */}
                  <div className="bg-white rounded-xl p-3 shadow-sm text-xs space-y-1">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span><span>₹{parseFloat(order.totalAmount || 0).toFixed(2)}</span>
                    </div>
                    {parseFloat(order.discountAmount || 0) > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>Discount {order.couponCode && `(${order.couponCode})`}</span>
                        <span>-₹{parseFloat(order.discountAmount).toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-gray-600">
                      <span>Delivery Fee</span><span>₹{parseFloat(order.deliveryFee || 5).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Tax</span><span>₹{parseFloat(order.taxAmount || 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-gray-800 border-t pt-1">
                      <span>Total</span><span className="text-purple-700">₹{parseFloat(order.finalAmount || 0).toFixed(2)}</span>
                    </div>
                  </div>

                  {order.specialInstructions && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-xs text-yellow-800">
                      <strong>Special Instructions:</strong> {order.specialInstructions}
                    </div>
                  )}

                  {/* Cancellation reason — shown to admin */}
                  {order.status === 'CANCELLED' && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <BI icon="x-circle-fill" size={14} className="text-red-500 flex-shrink-0" />
                        <span className="font-bold text-red-800">Cancellation Details</span>
                        {order.cancelledBy === 'CUSTOMER' && (
                          <span className="bg-red-200 text-red-800 text-xs font-bold px-2 py-0.5 rounded-full">By Customer</span>
                        )}
                        {order.cancelledBy === 'ADMIN' && (
                          <span className="bg-purple-100 text-purple-800 text-xs font-bold px-2 py-0.5 rounded-full">By Admin</span>
                        )}
                      </div>
                      <p className="text-red-700 text-xs leading-relaxed pl-5">
                        {order.cancellationReason || 'No reason provided'}
                      </p>
                      {parseFloat(order.refundAmount || 0) > 0 && (
                        <p className="text-xs text-green-700 font-semibold mt-1.5 pl-5 flex items-center gap-1">
                          <BI icon="arrow-counterclockwise" size={12} />
                          Refund: ₹{parseFloat(order.refundAmount).toFixed(2)} initiated
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="px-4 pb-4 flex gap-2 flex-wrap">
                {/* Main next action */}
                {action && (
                  action.next === 'ASSIGN_DELIVERY' ? (
                    <button
                      onClick={() => { setAssignModal(order); setAssignForm(f => ({ ...f, deliveryPersonId: '' })); }}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${action.color}`}>
                      <BI icon="person-check-fill" size={16} /> {action.label}
                    </button>
                  ) : (
                    <button onClick={() => updateStatus(order.id, action.next)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${action.color}`}>
                      {action.next === 'CONFIRMED' && <BI icon="check-lg" size={16} />}
                      {action.next === 'PREPARING' && <BI icon="fire" size={16} />}
                      {action.next === 'READY' && <BI icon="box-seam-fill" size={16} />}
                      {action.label}
                    </button>
                  )
                )}

                {/* OUT_FOR_DELIVERY info */}
                {order.status === 'OUT_FOR_DELIVERY' && (
                  <span className="flex items-center gap-1.5 text-xs text-orange-600 bg-orange-50 px-3 py-2 rounded-xl">
                    <BI icon="truck" size={16} /> Delivery in progress...
                  </span>
                )}

                {/* Cancel button */}
                {!['DELIVERED', 'CANCELLED'].includes(order.status) && (
                  <button onClick={() => { setCancelModal(order); setCancelReason(''); }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition ml-auto">
                    <BI icon="x-circle-fill" size={16} /> Cancel
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Assign Delivery Modal */}
      {assignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-gray-800">Assign Delivery Person</h2>
              <button onClick={() => setAssignModal(null)} className="text-gray-400 hover:text-gray-600">
                <BI icon="x-lg" size={24} />
              </button>
            </div>

            {/* Order info */}
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-5">
              <p className="font-bold text-gray-800 font-mono">{assignModal.orderNumber}</p>
              <p className="text-xs text-gray-600 mt-1 flex items-center gap-1">
                <BI icon="geo-alt-fill" size={12} /> {assignModal.deliveryAddress}
              </p>
              <p className="text-xs text-gray-600 mt-0.5 flex items-center gap-1.5">
                <BI icon="cash-coin" size={13} /> ₹{parseFloat(assignModal.finalAmount || 0).toFixed(2)} · <BI icon="pizza" size={13} /> {assignModal.orderItems?.length || 0} items
              </p>
            </div>

            <form onSubmit={handleAssign} className="space-y-4">
              {/* Delivery Person */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Select Delivery Person *
                </label>
                {deliveryPersonnel.length === 0 ? (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
                    No delivery personnel registered. Ask delivery staff to register with DELIVERY role.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {deliveryPersonnel.length > 1 && (
                      <label key="all"
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition ${
                          assignForm.deliveryPersonId === 'all'
                            ? 'border-orange-500 bg-orange-50'
                            : 'border-gray-200 hover:border-orange-300'
                        }`}>
                        <input type="radio" name="deliveryPerson" value="all"
                          checked={assignForm.deliveryPersonId === 'all'}
                          onChange={e => setAssignForm({ ...assignForm, deliveryPersonId: e.target.value })}
                          className="sr-only" />
                        <div className="w-9 h-9 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <BI icon="people-fill" className="text-purple-650" size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-800 text-sm">Assign Both (First to accept claims it)</p>
                          <p className="text-xs text-gray-500">Offer to all available delivery staff</p>
                        </div>
                        {assignForm.deliveryPersonId === 'all' && (
                          <div className="w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
                            <BI icon="check-lg" size={12} className="text-white" />
                          </div>
                        )}
                      </label>
                    )}
                    {deliveryPersonnel.map(p => (
                      <label key={p.id}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition ${
                          assignForm.deliveryPersonId == p.id
                            ? 'border-orange-500 bg-orange-50'
                            : 'border-gray-200 hover:border-orange-300'
                        }`}>
                        <input type="radio" name="deliveryPerson" value={p.id}
                          checked={assignForm.deliveryPersonId == p.id}
                          onChange={e => setAssignForm({ ...assignForm, deliveryPersonId: e.target.value })}
                          className="sr-only" />
                        <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-blue-700 font-bold text-sm">
                            {p.fullName?.charAt(0)?.toUpperCase() || 'D'}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-800 text-sm">{p.fullName}</p>
                          <p className="text-xs text-gray-500">{p.phoneNumber || p.email}</p>
                        </div>
                        {assignForm.deliveryPersonId == p.id && (
                          <div className="w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
                            <BI icon="check-lg" size={12} className="text-white" />
                          </div>
                        )}
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Estimated Distance */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Estimated Delivery Distance
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['2', '5', '8', '12'].map(km => (
                    <button key={km} type="button"
                      onClick={() => setAssignForm({ ...assignForm, estimatedDistanceKm: km })}
                      className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition ${
                        assignForm.estimatedDistanceKm === km
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-gray-200 text-gray-600 hover:border-orange-300'
                      }`}>
                      {km} km
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="number" min="0.5" max="50" step="0.5"
                    value={assignForm.estimatedDistanceKm}
                    onChange={e => setAssignForm({ ...assignForm, estimatedDistanceKm: e.target.value })}
                    className="w-24 px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-400 focus:border-transparent"
                  />
                  <span className="text-sm text-gray-500">km (custom)</span>
                </div>
              </div>

              {/* Traffic Condition */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Traffic Condition
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'light',    label: 'Light',    color: 'bg-green-500',  sub: '+0 min'  },
                    { value: 'moderate', label: 'Moderate', color: 'bg-yellow-500', sub: '+5 min'  },
                    { value: 'heavy',    label: 'Heavy',    color: 'bg-red-500',    sub: '+15 min' },
                  ].map(t => (
                    <button key={t.value} type="button"
                      onClick={() => setAssignForm({ ...assignForm, trafficCondition: t.value })}
                      className={`py-2.5 px-2 rounded-xl text-xs font-semibold border-2 transition text-center ${
                        assignForm.trafficCondition === t.value
                          ? 'border-orange-500 bg-orange-50 text-orange-700'
                          : 'border-gray-200 text-gray-600 hover:border-orange-300'
                      }`}>
                      <div className="flex items-center justify-center gap-1.5 mb-0.5">
                        <span className={`w-2 h-2 rounded-full ${t.color}`}></span>
                        <span>{t.label}</span>
                      </div>
                      <div className="text-gray-400 font-normal mt-0.5">{t.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* ETA Preview */}
              {assignForm.estimatedDistanceKm && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm">
                  <p className="font-semibold text-blue-800 mb-1">📍 Estimated Delivery Info</p>
                  <div className="text-blue-700 space-y-0.5 text-xs">
                    <p>Distance: <strong>{assignForm.estimatedDistanceKm} km</strong></p>
                    <p>
                      ETA: <strong>
                        {Math.round(
                          15 +
                          parseFloat(assignForm.estimatedDistanceKm || 5) * 3 +
                          (assignForm.trafficCondition === 'light' ? 0 : assignForm.trafficCondition === 'heavy' ? 15 : 5)
                        )} minutes
                      </strong> from pickup
                    </p>
                    <p>Delivery earnings: <strong>₹{30 + Math.round(parseFloat(assignForm.estimatedDistanceKm || 5) * 5)}</strong></p>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setAssignModal(null)}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition">
                  Cancel
                </button>
                <button type="submit" disabled={assigning || deliveryPersonnel.length === 0}
                  className="flex-1 bg-orange-600 text-white py-3 rounded-xl font-bold hover:bg-orange-700 transition disabled:opacity-60 flex items-center justify-center gap-2">
                  {assigning ? 'Assigning...' : <><BI icon="person-check-fill" size={20} /> Assign & Dispatch</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Order Modal */}
      {cancelModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-gray-800">Cancel Order</h2>
              <button onClick={() => { setCancelModal(null); setCancelReason(''); }} className="text-gray-400 hover:text-gray-600">
                <BI icon="x-lg" size={24} />
              </button>
            </div>

            {/* Order info */}
            <div className="bg-red-50 rounded-xl p-4 mb-5">
              <p className="font-bold text-gray-800 font-mono">{cancelModal.orderNumber}</p>
              <p className="text-xs text-gray-600 mt-1">
                💰 Refund Amount: <span className="font-bold text-red-700">₹{parseFloat(cancelModal.finalAmount || 0).toFixed(2)}</span>
              </p>
              <p className="text-xs text-gray-600 mt-0.5">
                🍕 {cancelModal.orderItems?.length || 0} item{(cancelModal.orderItems?.length || 0) !== 1 ? 's' : ''}
              </p>
            </div>

            <form onSubmit={handleCancelOrder} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Cancellation Reason *</label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Please provide a reason for cancelling this order..."
                  rows="3"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">This reason will be sent to the customer and the refund will be processed.</p>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-xs text-yellow-800">
                <strong>⚠️ Important:</strong> Cancelling this order will initiate a full refund of ₹{parseFloat(cancelModal.finalAmount || 0).toFixed(2)} to the customer's original payment method.
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setCancelModal(null); setCancelReason(''); }}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition">
                  Keep Order
                </button>
                <button type="submit" disabled={cancelling}
                  className="flex-1 bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition disabled:opacity-60 flex items-center justify-center gap-2">
                  {cancelling ? 'Cancelling...' : <><BI icon="x-circle-fill" size={20} /> Cancel & Refund</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;


