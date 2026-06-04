import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import api from '../../services/api';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const { cart } = useCart();
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchRecentOrders(); }, []);

  const fetchRecentOrders = async () => {
    try {
      const r = await api.get('/api/orders/user');
      setRecentOrders(r.data);
    } catch { console.error('Failed to fetch orders'); }
    finally { setLoading(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-b-4 border-orange-500"></div>
    </div>
  );

  const delivered = recentOrders.filter(o => o.status === 'DELIVERED').length;
  const pending   = recentOrders.filter(o => ['PENDING','CONFIRMED','PREPARING','READY','OUT_FOR_DELIVERY'].includes(o.status)).length;
  const points    = delivered * 10;

  return (
    <div className="space-y-5">

      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.fullName?.split(' ')[0] || user?.username}!
        </h1>
        <p className="text-gray-505 text-sm mt-1">Ready to order your favourite pizza today?</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Orders', value: recentOrders.length,          sub: 'All time',          icon: 'cart3',     color: 'border-l-orange-400', bg: 'bg-orange-50', ic: 'text-orange-600' },
          { label: 'Cart Items',   value: cart?.cartItems?.length || 0, sub: 'Ready to checkout', icon: 'pizza',     color: 'border-l-red-400',    bg: 'bg-red-50',    ic: 'text-red-600'    },
          { label: 'Pending',      value: pending,                       sub: 'In progress',       icon: 'clock',     color: 'border-l-yellow-400', bg: 'bg-yellow-50', ic: 'text-yellow-600' },
          { label: 'Delivered',    value: delivered,                     sub: 'Completed',         icon: 'star-fill', color: 'border-l-green-400',  bg: 'bg-green-50',  ic: 'text-green-600'  },
        ].map(c => {
          return (
            <div key={c.label} className={`bg-white rounded-xl border border-gray-205 shadow-sm p-4 border-l-4 ${c.color}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400 font-medium">{c.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{c.value}</p>
                  <p className={`text-xs mt-0.5 ${c.ic}`}>{c.sub}</p>
                </div>
                <div className={`${c.bg} p-2.5 rounded-xl flex items-center justify-center`}>
                  <BI icon={c.icon} size={24} className={c.ic} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Nav */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Link to="/menu"
          className="bg-orange-500 text-white rounded-xl border border-orange-500 shadow-sm p-4 hover:bg-orange-600 transition">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2.5 rounded-xl flex items-center justify-center"><BI icon="pizza" size={24} /></div>
            <div>
              <h3 className="font-bold text-base">Order Now</h3>
              <p className="text-xs opacity-80">Browse menu</p>
            </div>
          </div>
        </Link>

        <Link to="/cart"
          className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 hover:border-orange-200 transition">
          <div className="flex items-center gap-3">
            <div className="bg-orange-50 p-2.5 rounded-xl flex items-center justify-center"><BI icon="cart3" size={24} className="text-orange-600" /></div>
            <div>
              <h3 className="font-bold text-base text-gray-900">My Cart</h3>
              <p className="text-xs text-gray-400">{cart?.cartItems?.length || 0} items</p>
            </div>
          </div>
        </Link>

        <Link to="/customer/orders"
          className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 hover:border-orange-200 transition">
          <div className="flex items-center gap-3">
            <div className="bg-orange-50 p-2.5 rounded-xl flex items-center justify-center"><BI icon="clock" size={24} className="text-orange-600" /></div>
            <div>
              <h3 className="font-bold text-base text-gray-900">Orders</h3>
              <p className="text-xs text-gray-400">Track history</p>
            </div>
          </div>
        </Link>

        <Link to="/recommendations"
          className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 hover:border-orange-200 transition">
          <div className="flex items-center gap-3">
            <div className="bg-orange-50 p-2.5 rounded-xl flex items-center justify-center"><BI icon="star-fill" size={24} className="text-orange-600" /></div>
            <div>
              <h3 className="font-bold text-base text-gray-900">AI Picks</h3>
              <p className="text-xs text-gray-400">For you</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Special Offer */}
      <div className="bg-orange-500 rounded-xl p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <BI icon="lightning-fill" size={28} className="text-white" />
          <div className="text-white">
            <h3 className="font-bold text-base">Special Offer!</h3>
            <p className="text-orange-100 text-sm">Get 20% off with code: PIZZA20</p>
          </div>
        </div>
        <Link to="/menu" className="bg-white text-orange-600 px-4 py-2 rounded-lg font-bold text-sm hover:bg-orange-50 transition flex-shrink-0">
          Order Now
        </Link>
      </div>

      {/* Loyalty Points */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="bg-orange-50 p-3 rounded-xl flex-shrink-0 flex items-center justify-center">
            <BI icon="award-fill" size={28} className="text-orange-600" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">Loyalty Points</h3>
            <p className="text-gray-505 text-sm">Earn 10 points per delivered order</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-orange-600">{points}</p>
          <p className="text-xs text-gray-400">points earned</p>
        </div>
      </div>

    </div>
  );
};

export default CustomerDashboard;
