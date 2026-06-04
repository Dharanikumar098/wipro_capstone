import React, { useState, useEffect, useRef } from 'react';
import BI from '../../components/BI';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const DELIVERY_STEPS = [
  { key: 'ASSIGNED',   label: 'Delivery Assigned', desc: 'A delivery person has been assigned',     icon: 'person-fill'       },
  { key: 'PICKED_UP',  label: 'Picked Up',          desc: 'Order picked up from the store',          icon: 'box-seam'          },
  { key: 'IN_TRANSIT', label: 'On the Way',         desc: 'Your order is heading to you',            icon: 'truck'             },
  { key: 'DELIVERED',  label: 'Delivered',          desc: 'Your order has been delivered. Enjoy!',   icon: 'check-circle-fill' },
];

const ORDER_STEPS = [
  { key: 'PENDING',          label: 'Order Placed',     desc: 'Your order has been received',           icon: 'box-seam'          },
  { key: 'CONFIRMED',        label: 'Confirmed',        desc: 'Restaurant confirmed your order',         icon: 'check-circle-fill' },
  { key: 'PREPARING',        label: 'Preparing',        desc: 'Your pizza is being prepared',            icon: 'box-seam'          },
  { key: 'READY',            label: 'Ready',            desc: 'Order is ready for pickup by delivery',   icon: 'check-circle-fill' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', desc: 'Delivery person is on the way',           icon: 'truck'             },
  { key: 'DELIVERED',        label: 'Delivered',        desc: 'Your order has been delivered!',          icon: 'check-circle-fill' },
];

const OrderTracking = () => {
  const { trackingId } = useParams();
  const navigate = useNavigate();
  const [delivery, setDelivery] = useState(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [leafletReady, setLeafletReady] = useState(false);
  const intervalRef = useRef(null);

  const isTrackingId = trackingId?.startsWith('TRK-');
  const isOrderNumber = trackingId?.startsWith('ORD-');

  const fetchData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);

      if (isTrackingId) {
        // Direct tracking ID — fetch delivery directly
        const res = await api.get(`/api/delivery/track/${trackingId}`);
        setDelivery(res.data);
      } else if (isOrderNumber) {
        // Order number — fetch order (which now includes delivery info)
        const orderRes = await api.get(`/api/orders/number/${trackingId}`);
        setOrder(orderRes.data);
        // If order has delivery, set it
        if (orderRes.data.delivery) {
          setDelivery(orderRes.data.delivery);
        } else {
          setDelivery(null);
        }
      } else {
        // Unknown format — try as tracking ID first, then order number
        try {
          const res = await api.get(`/api/delivery/track/${trackingId}`);
          setDelivery(res.data);
        } catch {
          try {
            const orderRes = await api.get(`/api/orders/number/${trackingId}`);
            setOrder(orderRes.data);
            if (orderRes.data.delivery) setDelivery(orderRes.data.delivery);
          } catch {
            setError('Could not find order or delivery with this ID.');
          }
        }
      }
      setLastUpdated(new Date());
    } catch (err) {
      if (!silent) {
        const status = err.response?.status;
        if (status === 404) {
          setError('Order or delivery not found. Please check the ID.');
        } else if (status === 403) {
          setError('You do not have permission to view this order.');
        } else {
          setError('Failed to load tracking information. Please try again.');
        }
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!trackingId || trackingId === 'null' || trackingId === 'undefined') {
      setError('Invalid tracking ID. Please go back to your orders.');
      setLoading(false);
      return;
    }

    fetchData();

    // Auto-refresh quickly while active so real GPS updates feel live.
    intervalRef.current = setInterval(() => {
      setDelivery(prev => {
        if (prev?.status === 'DELIVERED') {
          clearInterval(intervalRef.current);
          return prev;
        }
        fetchData(true);
        return prev;
      });
    }, 5000);

    return () => clearInterval(intervalRef.current);
  }, [trackingId]);

  // ── Load Leaflet CDN script and styles dynamically ──
  useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    if (!window.L) {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => setLeafletReady(true);
      document.body.appendChild(script);
    } else {
      setLeafletReady(true);
    }
  }, []);

  const mapRef = useRef(null);
  const leafletMapInstance = useRef(null);

  useEffect(() => {
    if (!leafletReady || !delivery || !mapRef.current) return;
    const L = window.L;
    if (!L) return;

    const pickup = [delivery.pickupLatitude || 12.9716, delivery.pickupLongitude || 77.5946];
    const destination = [delivery.deliveryLatitude || 12.9816, delivery.deliveryLongitude || 77.6046];
    const current = [delivery.currentLatitude || pickup[0], delivery.currentLongitude || pickup[1]];

    if (!leafletMapInstance.current) {
      leafletMapInstance.current = L.map(mapRef.current, {
        zoomControl: true,
        scrollWheelZoom: false,
      }).setView(current, 13);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(leafletMapInstance.current);
    }

    const map = leafletMapInstance.current;

    // Clear existing markers/polylines
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Polyline) {
        map.removeLayer(layer);
      }
    });

    const storeIcon = L.divIcon({
      html: '<div class="bg-orange-500 text-white rounded-full w-8 h-8 flex items-center justify-center shadow border-2 border-white"><i class="bi bi-shop text-[16px]"></i></div>',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    const clientIcon = L.divIcon({
      html: '<div class="bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center shadow border-2 border-white"><i class="bi bi-geo-alt-fill text-[16px]"></i></div>',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    const driverIcon = L.divIcon({
      html: '<div class="bg-blue-600 text-white rounded-full w-10 h-10 flex items-center justify-center shadow border-2 border-white animate-bounce"><i class="bi bi-bicycle text-[20px]"></i></div>',
      iconSize: [40, 40],
      iconAnchor: [20, 20]
    });

    L.marker(pickup, { icon: storeIcon }).addTo(map).bindPopup('<b>SmartPizza Store</b>');
    L.marker(destination, { icon: clientIcon }).addTo(map).bindPopup('<b>Your Address</b>');
    
    if (delivery.status !== 'DELIVERED') {
      const updated = delivery.currentLocationUpdatedAt
        ? new Date(delivery.currentLocationUpdatedAt).toLocaleTimeString('en-IN')
        : 'Waiting for GPS';
      L.marker(current, { icon: driverIcon }).addTo(map)
        .bindPopup(`<b>Delivery Partner</b><br/>GPS updated: ${updated}`)
        .openPopup();
    }

    let routeWaypoints = [];
    try {
      const parsed = delivery.route ? JSON.parse(delivery.route) : null;
      if (parsed && parsed.waypoints) {
        routeWaypoints = parsed.waypoints.map(w => [w.lat, w.lng]);
      }
    } catch (_) {}

    if (routeWaypoints.length > 0) {
      L.polyline(routeWaypoints, { color: '#f97316', weight: 4, opacity: 0.8 }).addTo(map);
      map.fitBounds(L.polyline(routeWaypoints).getBounds(), { padding: [40, 40] });
    } else {
      L.polyline([pickup, destination], { color: '#f97316', weight: 4, dashArray: '5, 10' }).addTo(map);
      map.fitBounds([pickup, destination], { padding: [40, 40] });
    }

    if (delivery.status === 'IN_TRANSIT') {
      map.panTo(current);
    }
  }, [leafletReady, delivery]);

  // ── Loading ──
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-3"></div>
          <p className="text-gray-500 text-sm">Loading tracking info...</p>
        </div>
      </div>
    );
  }

  // ── Error ──
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="bg-white rounded-2xl shadow-md p-10">
            <BI icon="exclamation-circle" size={64} className="text-red-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Tracking Unavailable</h2>
            <p className="text-gray-550 mb-6">{error}</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => navigate(-1)}
                className="flex items-center gap-2 bg-gray-100 text-gray-700 px-5 py-2.5 rounded-xl font-semibold hover:bg-gray-200 transition">
                <BI icon="arrow-left" size={16} /> Go Back
              </button>
              <Link to="/customer/orders"
                className="bg-primary-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-primary-700 transition">
                My Orders
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Order placed but no delivery assigned yet ──
  if (!delivery && order) {
    const orderStepIndex = ORDER_STEPS.findIndex(s => s.key === order.status);

    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center justify-between mb-6">
            <button onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-gray-650 hover:text-gray-800 transition">
              <BI icon="arrow-left" size={20} /> Back
            </button>
            <button onClick={() => fetchData()}
              className="flex items-center gap-2 text-sm text-primary-600 bg-primary-50 px-3 py-2 rounded-lg hover:bg-primary-100 transition">
              <BI icon="arrow-clockwise" size={16} /> Refresh
            </button>
          </div>

          {lastUpdated && (
            <p className="text-xs text-gray-400 mb-4 text-center">
              Last updated: {lastUpdated.toLocaleTimeString()} · Auto-refreshes every 5s
            </p>
          )}

          {/* Order Status Card */}
          <div className="bg-white rounded-2xl shadow-md p-6 mb-5">
            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="text-xs text-gray-505 mb-1">Order Number</p>
                <p className="font-bold text-gray-800 font-mono text-lg">{order.orderNumber}</p>
              </div>
              <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                order.status === 'DELIVERED' ? 'bg-green-100 text-green-800 border-green-200' :
                order.status === 'CANCELLED' ? 'bg-red-100 text-red-800 border-red-200' :
                'bg-orange-100 text-orange-800 border-orange-200'
              }`}>
                {order.status?.replace(/_/g, ' ')}
              </span>
            </div>

            {/* Order Progress Steps */}
            <div className="relative">
              <div className="absolute left-4 top-4 bottom-4 w-0.5 bg-gray-200 z-0"></div>
              {orderStepIndex > 0 && (
                <div className="absolute left-4 top-4 w-0.5 bg-primary-500 z-0 transition-all duration-700"
                  style={{ height: `${(orderStepIndex / (ORDER_STEPS.length - 1)) * 100}%` }} />
              )}
              <div className="space-y-6 relative z-10">
                {ORDER_STEPS.map((step, index) => {
                  const done = index <= orderStepIndex;
                  const active = index === orderStepIndex;
                  return (
                    <div key={step.key} className="flex items-start gap-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                        done
                          ? active ? 'bg-primary-600 text-white ring-4 ring-primary-100 scale-110' : 'bg-primary-600 text-white'
                          : 'bg-gray-200 text-gray-400'
                      }`}>
                        <BI icon={step.icon} size={14} />
                      </div>
                      <div className="flex-1 pt-0.5">
                        <p className={`font-semibold text-sm ${done ? 'text-gray-800' : 'text-gray-400'}`}>{step.label}</p>
                        <p className={`text-xs mt-0.5 ${done ? 'text-gray-505' : 'text-gray-300'}`}>{step.desc}</p>
                        {active && (
                          <span className="inline-block mt-1 text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full font-medium animate-pulse">
                            Current Status
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Order Details */}
          <div className="bg-white rounded-2xl shadow-md p-5">
            <h3 className="font-bold text-gray-800 mb-4">Order Details</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-55 rounded-xl p-3">
                <p className="text-xs text-gray-505 mb-1">Total Amount</p>
                <p className="font-bold text-gray-800">₹{parseFloat(order.finalAmount || 0).toFixed(2)}</p>
              </div>
              <div className="bg-gray-55 rounded-xl p-3">
                <p className="text-xs text-gray-550 mb-1">Payment</p>
                <p className="font-bold text-gray-800">{order.paymentMethod || 'N/A'}</p>
              </div>
              <div className="bg-gray-55 rounded-xl p-3 col-span-2">
                <p className="text-xs text-gray-505 mb-1 flex items-center gap-1">
                  <BI icon="geo-alt-fill" size={12} /> Delivery Address
                </p>
                <p className="font-medium text-gray-800 text-sm">{order.deliveryAddress}</p>
              </div>
            </div>
            {['READY', 'CONFIRMED', 'PREPARING', 'PENDING'].includes(order.status) && (
              <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-700">
                <strong>Note:</strong> Delivery tracking will be available once a delivery person is assigned by the restaurant.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Delivery exists — show live tracking ──
  if (!delivery) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <BI icon="box-seam" size={64} className="text-gray-300 mx-auto mb-4" />
          <p className="text-gray-550">No tracking information available.</p>
          <Link to="/customer/orders" className="mt-4 inline-block text-primary-600 font-semibold">
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  const currentStep = DELIVERY_STEPS.findIndex(s => s.key === delivery.status);
  let optimizedRoute = null;
  try {
    optimizedRoute = delivery.route ? JSON.parse(delivery.route) : null;
  } catch (_) {
    optimizedRoute = null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-gray-650 hover:text-gray-800 transition">
            <BI icon="arrow-left" size={20} /> Back
          </button>
          <button onClick={() => fetchData()}
            className="flex items-center gap-2 text-sm text-primary-600 bg-primary-50 px-3 py-2 rounded-lg hover:bg-primary-100 transition">
            <BI icon="arrow-clockwise" size={16} /> Refresh
          </button>
        </div>

        {lastUpdated && (
          <p className="text-xs text-gray-400 mb-4 text-center">
            Last updated: {lastUpdated.toLocaleTimeString()} · Live GPS refreshes every 5s
          </p>
        )}

        {/* Status Banner */}
        <div className={`rounded-2xl p-5 mb-5 border-2 ${
          delivery.status === 'DELIVERED'
            ? 'bg-green-50 border-green-200'
            : 'bg-gradient-to-r from-orange-50 to-yellow-50 border-orange-200'
        }`}>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-xs text-gray-505 mb-1">Tracking ID</p>
              <p className="font-bold text-gray-800 font-mono">{delivery.trackingId}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-505 mb-1">
                {delivery.status === 'DELIVERED' ? 'Delivered at' : 'Estimated Arrival'}
              </p>
              <p className="font-bold text-gray-800 text-sm">
                {delivery.estimatedArrivalTime
                  ? new Date(delivery.estimatedArrivalTime).toLocaleString()
                  : 'Calculating...'}
              </p>
            </div>
            <span className={`px-4 py-2 rounded-full font-bold text-sm ${
              delivery.status === 'DELIVERED' ? 'bg-green-100 text-green-800' :
              delivery.status === 'IN_TRANSIT' ? 'bg-orange-100 text-orange-800' :
              'bg-blue-100 text-blue-800'
            }`}>
              {delivery.status.replace(/_/g, ' ')}
            </span>
          </div>
          {delivery.duration && delivery.status !== 'DELIVERED' && (
            <div className="mt-3 bg-white/70 rounded-lg px-4 py-2 flex items-center gap-3">
              <BI icon="clock" size={16} className="text-orange-500" />
              <span className="text-sm font-medium text-gray-700">
                ~<strong>{delivery.duration} minutes</strong> estimated delivery time
              </span>
              {delivery.distance && (
                <span className="text-xs text-gray-500 ml-auto">{delivery.distance.toFixed(1)} km</span>
              )}
            </div>
          )}
        </div>

        {/* Progress Steps */}
        <div className="bg-white rounded-2xl shadow-md p-6 mb-5">
          <h3 className="font-bold text-gray-800 mb-6">Live Delivery Progress</h3>
          <div className="relative">
            <div className="absolute left-5 top-5 bottom-5 w-0.5 bg-gray-200 z-0"></div>
            {currentStep > 0 && (
              <div className="absolute left-5 top-5 w-0.5 bg-primary-500 z-0 transition-all duration-700"
                style={{ height: `${(currentStep / (DELIVERY_STEPS.length - 1)) * 100}%` }} />
            )}
            <div className="space-y-8 relative z-10">
              {DELIVERY_STEPS.map((step, index) => {
                const done = index <= currentStep;
                const active = index === currentStep;
                return (
                  <div key={step.key} className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                      done
                        ? active ? 'bg-primary-600 text-white ring-4 ring-primary-100 scale-110' : 'bg-primary-600 text-white'
                        : 'bg-gray-200 text-gray-400'
                    }`}>
                      <BI icon={step.icon} size={18} />
                    </div>
                    <div className="flex-1 pt-1.5">
                      <p className={`font-bold ${done ? 'text-gray-800' : 'text-gray-400'}`}>{step.label}</p>
                      <p className={`text-sm mt-0.5 ${done ? 'text-gray-600' : 'text-gray-400'}`}>{step.desc}</p>
                      {active && delivery.status !== 'DELIVERED' && (
                        <span className="inline-block mt-1 text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full font-medium animate-pulse">
                          Current Status
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Delivery Details */}
        {optimizedRoute && (
          <div className="bg-white rounded-2xl shadow-md p-5 mb-5">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <BI icon="signpost-split" size={20} className="text-orange-500" />
              Optimized Route
            </h3>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-orange-50 rounded-xl p-3">
                <p className="text-xs text-gray-550 mb-1">Strategy</p>
                <p className="font-bold text-gray-800 capitalize">{optimizedRoute.strategy?.replace(/_/g, ' ')}</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-3">
                <p className="text-xs text-gray-505 mb-1">Traffic</p>
                <p className="font-bold text-gray-800 capitalize">{optimizedRoute.traffic}</p>
              </div>
              <div className="bg-green-50 rounded-xl p-3">
                <p className="text-xs text-gray-505 mb-1">ETA</p>
                <p className="font-bold text-gray-800">{optimizedRoute.durationMinutes} min</p>
              </div>
            </div>
            <div className="relative bg-gray-55 rounded-xl p-4 overflow-hidden">
              <div className="absolute left-8 right-8 top-1/2 h-1 bg-orange-200 rounded-full" />
              <div className="relative grid grid-cols-3 gap-2">
                {optimizedRoute.waypoints?.map((point, index) => (
                  <div key={`${point.label}-${index}`} className="text-center">
                    <div className={`mx-auto w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow ${
                      index === 0 ? 'bg-red-500' : index === optimizedRoute.waypoints.length - 1 ? 'bg-green-600' : 'bg-orange-500'
                    }`}>
                      {index + 1}
                    </div>
                    <p className="font-semibold text-gray-800 text-xs mt-2">{point.label}</p>
                    <p className="text-[11px] text-gray-400">{point.lat?.toFixed(4)}, {point.lng?.toFixed(4)}</p>
                  </div>
                ))}
              </div>
            </div>
            {optimizedRoute.alternatives?.length > 0 && (
              <div className="mt-4 grid sm:grid-cols-3 gap-2">
                {optimizedRoute.alternatives.map((route) => (
                  <div key={route.name} className="bg-gray-55 border border-gray-100 rounded-xl p-3">
                    <p className="font-bold text-gray-800 text-sm">{route.name}</p>
                    <p className="text-xs text-gray-505 mt-0.5">{route.minutes} min · score {route.score}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-md p-5">
          <h3 className="font-bold text-gray-800 mb-4">Delivery Details</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="flex items-start gap-3 bg-red-50 rounded-xl p-3">
              <BI icon="geo-alt-fill" size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-bold text-gray-505 uppercase mb-1">Pickup From</p>
                <p className="text-sm text-gray-800 font-medium">{delivery.pickupAddress || 'SmartPizza Store'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-green-50 rounded-xl p-3">
              <BI icon="geo-alt-fill" size={16} className="text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-bold text-gray-505 uppercase mb-1">Delivering To</p>
                <p className="text-sm text-gray-800 font-medium">{delivery.deliveryAddress}</p>
              </div>
            </div>
            {delivery.deliveryPersonName && (
              <div className="flex items-start gap-3 bg-purple-50 rounded-xl p-3">
                <BI icon="person-fill" size={16} className="text-purple-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-gray-505 uppercase mb-1">Delivery Person</p>
                  <p className="text-sm text-gray-800 font-medium">{delivery.deliveryPersonName}</p>
                </div>
              </div>
            )}
            {delivery.distance && (
              <div className="flex items-start gap-3 bg-orange-50 rounded-xl p-3">
                <BI icon="compass" size={16} className="text-orange-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-gray-505 uppercase mb-1">Distance</p>
                  <p className="text-sm text-gray-800 font-medium">
                    {delivery.distance.toFixed(1)} km · ~{delivery.duration} min
                  </p>
                </div>
              </div>
            )}
            {delivery.currentLatitude && delivery.currentLongitude && (
              <div className="flex items-start gap-3 bg-blue-50 rounded-xl p-3 sm:col-span-2">
                <BI icon="compass" size={16} className="text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-gray-550 uppercase mb-1">Live Location</p>
                  <p className="text-sm text-gray-800 font-medium">
                    {delivery.currentLatitude.toFixed(5)}, {delivery.currentLongitude.toFixed(5)}
                  </p>
                  <p className="text-xs text-blue-600 mt-1">
                    {delivery.currentLocationUpdatedAt
                      ? `GPS received at ${new Date(delivery.currentLocationUpdatedAt).toLocaleTimeString('en-IN')}.`
                      : 'Waiting for the delivery person to start real GPS sharing.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderTracking;
