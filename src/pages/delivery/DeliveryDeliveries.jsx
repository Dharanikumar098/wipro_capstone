import React, { useState, useEffect, useRef } from 'react';
import BI from '../../components/BI';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const BASE_RATE   = 30;
const PER_KM_RATE = 5;
const calcEarning = (d) => BASE_RATE + (d.distance ? Math.round(d.distance * PER_KM_RATE) : 0);

const STATUS_STEPS = ['ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'];
const STATUS_CONFIG = {
  ASSIGNED:   { label: 'Assigned',   color: 'bg-blue-100 text-blue-800',    bar: 'border-l-blue-500',   next: 'PICKED_UP',  nextLabel: 'Mark as Picked Up', nextBg: 'from-blue-600 to-blue-700',     nextIcon: 'box-seam-fill' },
  PICKED_UP:  { label: 'Picked Up',  color: 'bg-purple-100 text-purple-800', bar: 'border-l-purple-500', next: 'IN_TRANSIT', nextLabel: 'Start Delivery',    nextBg: 'from-purple-600 to-purple-700', nextIcon: 'truck' },
  IN_TRANSIT: { label: 'In Transit', color: 'bg-orange-100 text-orange-800', bar: 'border-l-orange-500', next: 'DELIVERED',  nextLabel: 'Mark as Delivered',  nextBg: 'from-green-600 to-green-700',   nextIcon: 'check-circle-fill' },
  DELIVERED:  { label: 'Delivered',  color: 'bg-green-100 text-green-800',   bar: 'border-l-green-500',  next: null,         nextLabel: null,                   nextBg: '',                              nextIcon: null },
};

const DeliveryDeliveries = () => {
  const { user } = useAuth();
  const [deliveries, setDeliveries]   = useState([]);
  const [loading, setLoading]         = useState(true);
  const [expandedId, setExpandedId]   = useState(null);
  const [updatingId, setUpdatingId]   = useState(null);
  const [filterStatus, setFilterStatus] = useState('active');
  const [orderDetails, setOrderDetails] = useState({}); // orderId → order data
  const [gpsSharingId, setGpsSharingId] = useState(null);
  const [gpsLastUpdate, setGpsLastUpdate] = useState(null);
  const gpsWatchRef = useRef(null);

  useEffect(() => {
    fetchDeliveries(false);
    const interval = setInterval(() => {
      fetchDeliveries(true);
    }, 5000);
    return () => {
      clearInterval(interval);
      stopLiveGps(false);
    };
  }, []);

  const fetchDeliveries = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await api.get(`/api/delivery/delivery-person/${user.id}`);
      setDeliveries(res.data);
      // Fetch order details for each delivery
      res.data.forEach(d => {
        if (d.orderId && !orderDetails[d.orderId]) {
          fetchOrderDetails(d.orderId);
        }
      });
    } catch {
      if (!silent) toast.error('Failed to fetch deliveries');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchOrderDetails = async (orderId) => {
    try {
      const res = await api.get(`/api/orders/${orderId}`);
      setOrderDetails(prev => ({ ...prev, [orderId]: res.data }));
    } catch (_) {}
  };

  const stopLiveGps = (showToast = true) => {
    if (gpsWatchRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(gpsWatchRef.current);
      gpsWatchRef.current = null;
    }
    setGpsSharingId(null);
    if (showToast) toast.success('Live GPS sharing stopped');
  };

  const pushGpsLocation = async (deliveryId, position) => {
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;

    await api.put(`/api/delivery/${deliveryId}/location`, null, {
      params: { latitude, longitude }
    });

    const updatedAt = new Date().toISOString();
    setGpsLastUpdate(new Date());
    setDeliveries(prev => prev.map(d => d.id === deliveryId
      ? {
          ...d,
          currentLatitude: latitude,
          currentLongitude: longitude,
          currentLocationUpdatedAt: updatedAt,
        }
      : d
    ));
  };

  const startLiveGps = async (deliveryId) => {
    if (!navigator.geolocation) {
      toast.error('Location sharing is not supported in this browser');
      return;
    }

    if (gpsWatchRef.current !== null) {
      stopLiveGps(false);
    }

    setUpdatingId(deliveryId);
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        await pushGpsLocation(deliveryId, position);

        gpsWatchRef.current = navigator.geolocation.watchPosition(async (nextPosition) => {
          try {
            await pushGpsLocation(deliveryId, nextPosition);
          } catch {
            toast.error('Could not send latest GPS location');
          }
        }, (error) => {
          stopLiveGps(false);
          toast.error(error.code === 1
            ? 'Please allow location permission to share live GPS'
            : 'Live GPS stopped because location was unavailable');
        }, {
          enableHighAccuracy: true,
          maximumAge: 5000,
          timeout: 15000,
        });

        setGpsSharingId(deliveryId);
        toast.success('Live GPS sharing started');
      } catch {
        toast.error('Failed to update live location');
      } finally {
        setUpdatingId(null);
      }
    }, (error) => {
      setUpdatingId(null);
      toast.error(error.code === 1
        ? 'Please allow location permission to share live GPS'
        : 'Could not read your GPS location');
    }, {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 15000,
    });
  };

  const updateStatus = async (deliveryId, status) => {
    setUpdatingId(deliveryId);
    try {
      await api.put(`/api/delivery/${deliveryId}/status`, null, { params: { status } });
      if (status === 'DELIVERED' && gpsSharingId === deliveryId) {
        stopLiveGps(false);
      }
      toast.success(`Status updated: ${status.replace(/_/g, ' ')}`);
      fetchDeliveries();
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const advanceSimulatedLocation = async (deliveryId) => {
    setUpdatingId(deliveryId);
    try {
      await api.post(`/api/delivery/${deliveryId}/advance-location`);
      toast.success('Simulated live location advanced');
      fetchDeliveries();
    } catch {
      toast.error('Failed to advance live location');
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = deliveries.filter(d => {
    if (filterStatus === 'active')    return d.status !== 'DELIVERED' && d.status !== 'CANCELLED';
    if (filterStatus === 'completed') return d.status === 'DELIVERED';
    return true;
  });

  const activeCount    = deliveries.filter(d => d.status !== 'DELIVERED').length;
  const completedCount = deliveries.filter(d => d.status === 'DELIVERED').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">My Deliveries</h2>
        <button onClick={fetchDeliveries}
          className="flex items-center gap-2 text-sm text-blue-600 bg-blue-50 px-3 py-2 rounded-lg hover:bg-blue-100 transition font-semibold">
          <BI icon="arrow-clockwise" size={14} /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 shadow-sm text-center border-l-4 border-blue-500">
          <p className="text-2xl font-bold text-gray-800">{deliveries.length}</p>
          <p className="text-xs text-gray-505 mt-1">Total</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm text-center border-l-4 border-orange-500">
          <p className="text-2xl font-bold text-gray-800">{activeCount}</p>
          <p className="text-xs text-gray-505 mt-1">Active</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm text-center border-l-4 border-green-500">
          <p className="text-2xl font-bold text-gray-800">{completedCount}</p>
          <p className="text-xs text-gray-505 mt-1">Completed</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-5">
        {[
          { key: 'active',    label: `Active (${activeCount})`       },
          { key: 'completed', label: `Completed (${completedCount})` },
          { key: 'all',       label: 'All'                           },
        ].map(t => (
          <button key={t.key} onClick={() => setFilterStatus(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              filterStatus === t.key ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Empty */}
      {deliveries.length === 0 && (
        <div className="bg-white rounded-2xl shadow-md p-8 text-center border border-gray-100">
          <div className="text-blue-500 flex justify-center mb-4"><BI icon="truck" size={48} /></div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">No deliveries yet</h3>
          <p className="text-gray-500 mb-5">Admin will assign orders to you. Here's the flow:</p>
          <div className="text-left space-y-2 max-w-xs mx-auto">
            {[
              { icon: 'cart3',              text: 'Customer places an order' },
              { icon: 'fire',               text: 'Admin confirms & prepares' },
              { icon: 'journal-text',       text: 'Admin assigns order to you' },
              { icon: 'bell',               text: 'You get a notification here' },
              { icon: 'truck',              text: 'Accept & deliver!' },
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-3 bg-blue-50 rounded-xl p-3">
                <BI icon={s.icon} size={18} className="text-blue-600" />
                <span className="text-sm text-gray-700">{s.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {deliveries.length > 0 && filtered.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
          <p className="text-gray-505">No {filterStatus} deliveries</p>
        </div>
      )}

      {/* Delivery Cards */}
      <div className="space-y-4">
        {filtered.map(delivery => {
          const cfg        = STATUS_CONFIG[delivery.status] || STATUS_CONFIG.ASSIGNED;
          const stepIndex  = STATUS_STEPS.indexOf(delivery.status);
          const isExpanded = expandedId === delivery.id;
          const isUpdating = updatingId === delivery.id;
          const order      = orderDetails[delivery.orderId];
          const earning    = calcEarning(delivery);

          return (
            <div key={delivery.id} className={`bg-white rounded-2xl shadow-md overflow-hidden border-l-4 ${cfg.bar}`}>
              {/* Card Header */}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-bold text-gray-800 font-mono text-sm">{delivery.trackingId}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${cfg.color}`}>
                        {cfg.label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">Order #{delivery.orderId}</p>
                  </div>
                  {/* Earning badge */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="bg-green-100 text-green-700 px-3 py-1.5 rounded-xl text-sm font-bold">
                      ₹{earning}
                    </div>
                    <button onClick={() => setExpandedId(isExpanded ? null : delivery.id)}
                      className="text-gray-400 hover:text-gray-655 p-1 transition flex items-center justify-center">
                      {isExpanded ? <BI icon="chevron-up" size={18} /> : <BI icon="chevron-down" size={18} />}
                    </button>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-4">
                  <div className="flex gap-1">
                    {STATUS_STEPS.map((s, i) => (
                      <div key={s} className={`h-2 flex-1 rounded-full transition-all ${i <= stepIndex ? 'bg-blue-500' : 'bg-gray-200'}`} />
                    ))}
                  </div>
                  <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span>Assigned</span><span>Picked Up</span><span>In Transit</span><span>Delivered</span>
                  </div>
                </div>

                {/* Quick info row */}
                <div className="flex gap-4 mt-3 text-xs text-gray-500 flex-wrap">
                  {delivery.distance && (
                    <span className="flex items-center gap-1">
                      <BI icon="compass" size={14} className="text-blue-500" />
                      {delivery.distance.toFixed(1)} km
                    </span>
                  )}
                  {delivery.duration && (
                    <span className="flex items-center gap-1">
                      <BI icon="stopwatch" size={14} className="text-orange-500" />
                      ~{delivery.duration} min
                    </span>
                  )}
                  {delivery.estimatedArrivalTime && (
                    <span className="flex items-center gap-1">
                      <BI icon="clock-fill" size={14} className="text-purple-500" />
                      ETA: {new Date(delivery.estimatedArrivalTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                  {delivery.currentLocationUpdatedAt && (
                    <span className="flex items-center gap-1">
                      <BI icon="bullseye" size={14} className="text-green-500" />
                      GPS: {new Date(delivery.currentLocationUpdatedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  )}
                </div>
              </div>

              {/* Expanded — Full Details */}
              {isExpanded && (
                <div className="border-t border-gray-100 bg-gray-50 p-5 space-y-4">

                  {/* Addresses */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="bg-white rounded-xl p-3 flex items-start gap-2 shadow-sm">
                      <div className="bg-red-100 p-1.5 rounded-lg flex-shrink-0 flex items-center justify-center">
                        <BI icon="geo-alt-fill" size={16} className="text-red-500" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-505 uppercase mb-0.5">Pickup From</p>
                        <p className="text-sm text-gray-800 font-medium">{delivery.pickupAddress || 'SmartPizza Store'}</p>
                      </div>
                    </div>
                    <div className="bg-white rounded-xl p-3 flex items-start gap-2 shadow-sm">
                      <div className="bg-green-100 p-1.5 rounded-lg flex-shrink-0 flex items-center justify-center">
                        <BI icon="geo-alt-fill" size={16} className="text-green-600" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-505 uppercase mb-0.5">Deliver To</p>
                        <p className="text-sm text-gray-800 font-medium">{delivery.deliveryAddress}</p>
                      </div>
                    </div>
                  </div>

                  {/* Customer Details (from order) */}
                  {order && (
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                      <p className="text-xs font-bold text-blue-700 uppercase mb-3 flex items-center gap-1.5">
                        <BI icon="person-fill" size={14} /> Customer Details
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white rounded-lg p-3">
                          <p className="text-xs text-gray-500 mb-0.5">Contact Number</p>
                          <p className="font-bold text-gray-800 flex items-center gap-1.5">
                            <BI icon="telephone-fill" size={14} className="text-blue-500" />
                            {order.contactNumber || 'N/A'}
                          </p>
                        </div>
                        <div className="bg-white rounded-lg p-3">
                          <p className="text-xs text-gray-500 mb-0.5">Payment</p>
                          <p className="font-bold text-gray-800">{order.paymentMethod || 'N/A'}</p>
                        </div>
                        <div className="bg-white rounded-lg p-3 col-span-2">
                          <p className="text-xs text-gray-500 mb-0.5">Order Value</p>
                          <p className="font-bold text-gray-800 text-lg">₹{parseFloat(order.finalAmount || 0).toFixed(2)}</p>
                        </div>
                      </div>

                      {/* Order Items */}
                      {order.orderItems?.length > 0 && (
                        <div className="mt-3">
                          <p className="text-xs font-bold text-blue-700 mb-2">Items in Order:</p>
                          <div className="space-y-1.5">
                            {order.orderItems.map((item, i) => (
                              <div key={i} className="bg-white rounded-lg px-3 py-2 flex items-center justify-between text-sm">
                                <span className="flex items-center gap-2">
                                  <BI icon="pizza" size={14} className="text-orange-500" />
                                  <span className="font-medium text-gray-800">{item.pizzaName}</span>
                                  <span className="text-gray-400">× {item.quantity}</span>
                                </span>
                                <span className="font-bold text-gray-700">₹{parseFloat(item.totalPrice || 0).toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {order.specialInstructions && (
                        <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-2.5 text-xs text-yellow-800">
                          <strong>Special Instructions:</strong> {order.specialInstructions}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Earnings breakdown */}
                  <div className="bg-green-50 border border-green-200 rounded-xl p-3">
                    <p className="text-xs font-bold text-green-700 uppercase mb-2">Your Earnings for This Delivery</p>
                    <div className="flex justify-between text-sm">
                      <span className="text-green-600">Base pay</span>
                      <span className="font-semibold">₹{BASE_RATE}</span>
                    </div>
                    {delivery.distance && (
                      <div className="flex justify-between text-sm">
                        <span className="text-green-600">Distance bonus ({delivery.distance.toFixed(1)} km × ₹{PER_KM_RATE})</span>
                        <span className="font-semibold">₹{Math.round(delivery.distance * PER_KM_RATE)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-green-800 border-t border-green-200 pt-2 mt-2">
                      <span>Total</span>
                      <span className="text-lg">₹{earning}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Button */}
              {delivery.status === 'IN_TRANSIT' && (
                <div className="px-5 pb-3 grid sm:grid-cols-2 gap-2">
                  <button
                    onClick={() => gpsSharingId === delivery.id ? stopLiveGps() : startLiveGps(delivery.id)}
                    disabled={isUpdating}
                    className={`w-full border py-3 rounded-xl font-bold transition disabled:opacity-60 flex items-center justify-center gap-2 ${
                      gpsSharingId === delivery.id
                        ? 'bg-green-600 text-white border-green-600 hover:bg-green-700'
                        : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                    }`}
                  >
                    {gpsSharingId === delivery.id ? (
                      <>
                        <span className="h-2.5 w-2.5 rounded-full bg-white animate-pulse" />
                        Stop Live GPS
                      </>
                    ) : (
                      <>
                        <BI icon="bullseye" size={16} />
                        Start Real GPS
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => advanceSimulatedLocation(delivery.id)}
                    disabled={isUpdating}
                    className="w-full bg-orange-50 text-orange-700 border border-orange-200 py-3 rounded-xl font-bold hover:bg-orange-100 transition disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    <BI icon="compass" size={16} />
                    Demo Movement
                  </button>
                </div>
              )}

              {cfg.next && (
                <div className="px-5 pb-5">
                  <button
                    onClick={() => updateStatus(delivery.id, cfg.next)}
                    disabled={isUpdating}
                    className={`w-full bg-gradient-to-r ${cfg.nextBg} text-white py-3.5 rounded-xl font-bold hover:shadow-lg transition disabled:opacity-60 flex items-center justify-center gap-2`}
                  >
                    {isUpdating ? (
                      <><div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Updating...</>
                    ) : (
                      <>
                        <BI icon={cfg.nextIcon} size={16} />
                        {cfg.nextLabel}
                      </>
                    )}
                  </button>
                </div>
              )}

              {delivery.status === 'DELIVERED' && (
                <div className="px-5 pb-5">
                  <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-center">
                    <p className="text-green-700 font-semibold text-sm flex items-center justify-center gap-1.5">
                      <BI icon="check-circle-fill" size={16} className="text-green-600" /> Delivery Completed!
                    </p>
                    <p className="text-green-600 text-xs mt-1">
                      Delivered at {delivery.deliveryTime ? new Date(delivery.deliveryTime).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                    </p>
                    <p className="text-green-700 font-bold text-sm mt-1">Earned: ₹{earning}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DeliveryDeliveries;
