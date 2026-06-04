import React, { useState, useEffect, useRef, useCallback } from 'react';
import BI from '../../components/BI';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const BASE_RATE   = 30;
const PER_KM_RATE = 5;

const DAILY_TIERS = [
  { min: 1,  max: 2,  bonus: 0,   label: 'Getting Started' },
  { min: 3,  max: 4,  bonus: 20,  label: 'On a Roll'       },
  { min: 5,  max: 6,  bonus: 50,  label: 'Hot Streak'      },
  { min: 7,  max: 9,  bonus: 100, label: 'Superstar'       },
  { min: 10, max: 99, bonus: 200, label: 'Legend'          },
];

const getDailyTier = (n) => DAILY_TIERS.find(t => n >= t.min && n <= t.max) || DAILY_TIERS[0];
const calcEarning  = (d) => BASE_RATE + (d.distance ? Math.round(d.distance * PER_KM_RATE) : 0);
const isToday      = (s) => s && new Date(s).toDateString() === new Date().toDateString();

// ── Main Dashboard ────────────────────────────────────────────────────────────
const DeliveryDashboard = () => {
  const { user }  = useAuth();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading]       = useState(true);
  const pollRef = useRef(null);

  const fetchDeliveries = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await api.get(`/api/delivery/delivery-person/${user.id}`);
      setDeliveries(res.data);
    } catch (_) {}
    finally { if (!silent) setLoading(false); }
  }, [user.id]);

  useEffect(() => {
    fetchDeliveries();
    pollRef.current = setInterval(() => fetchDeliveries(true), 5000);
    return () => clearInterval(pollRef.current);
  }, [fetchDeliveries]);

  // Stats
  const completed  = deliveries.filter(d => d.status === 'DELIVERED');
  const pending    = deliveries.filter(d => d.status === 'ASSIGNED');
  const inTransit  = deliveries.filter(d => d.status === 'IN_TRANSIT');
  const todayDone  = completed.filter(d => isToday(d.deliveryTime));
  const todayCount = todayDone.length;
  const todayEarn  = todayDone.reduce((s, d) => s + calcEarning(d), 0);
  const totalEarn  = completed.reduce((s, d) => s + calcEarning(d), 0);
  const tier       = getDailyTier(todayCount);
  const nextTier   = DAILY_TIERS.find(t => t.min > todayCount);
  const todayTotal = todayEarn + tier.bonus;
  const weeklyDone = completed.filter(d => d.deliveryTime && (new Date() - new Date(d.deliveryTime)) / 86400000 <= 7);
  const weeklyEarn = weeklyDone.reduce((s, d) => s + calcEarning(d), 0);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-b-4 border-blue-600"></div>
    </div>
  );

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';

  return (
    <>
      <div className="space-y-5">

        {/* Welcome */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Good {greeting}, {user?.fullName?.split(' ')[0] || user?.username}!</h1>
            <p className="text-gray-500 text-sm mt-0.5 flex items-center gap-1.5">
              {pending.length > 0
                ? <><BI icon="bell-fill" size={14} className="text-amber-500 animate-bounce" /> {pending.length} order{pending.length > 1 ? 's' : ''} waiting for pickup</>
                : inTransit.length > 0 ? <><BI icon="truck" size={14} className="text-orange-500" /> {inTransit.length} delivery in progress</>
                : <><BI icon="check-circle-fill" size={14} className="text-green-500" /> All clear — ready for new orders</>}
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-xs font-semibold text-green-700">Online</span>
          </div>
        </div>

        {/* Pending Alert */}
        {pending.length > 0 && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex items-center gap-3">
            <BI icon="bell-fill" size={18} className="text-amber-600 flex-shrink-0"/>
            <div className="flex-1">
              <p className="font-semibold text-amber-800 text-sm">{pending.length} delivery{pending.length > 1 ? 'ies' : ''} assigned — go pick up!</p>
            </div>
            <Link to="/delivery/deliveries" className="bg-amber-500 text-white px-3 py-1.5 rounded-lg font-semibold text-xs hover:bg-amber-600 transition flex-shrink-0">
              View →
            </Link>
          </div>
        )}

        {/* Status Cards */}
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'Total',      value: deliveries.length, sub: 'All time',    icon: 'truck',              bg: 'bg-blue-50',   ic: 'text-blue-600',   border: 'border-l-blue-500'   },
            { label: 'Pending',    value: pending.length,    sub: 'Pick up now', icon: 'clock',              bg: 'bg-amber-50',  ic: 'text-amber-600',  border: 'border-l-amber-500'  },
            { label: 'In Transit', value: inTransit.length,  sub: 'On the way',  icon: 'compass',            bg: 'bg-orange-50', ic: 'text-orange-600', border: 'border-l-orange-500' },
            { label: 'Completed',  value: completed.length,  sub: 'Delivered',   icon: 'check-circle-fill', bg: 'bg-green-50',  ic: 'text-green-600',  border: 'border-l-green-500'  },
          ].map(c => (
            <div key={c.label} className={`bg-white rounded-2xl border border-gray-100 shadow-premium p-5 border-l-4 ${c.border} hover:shadow-premium-lg hover-card-border transition-all duration-300`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">{c.label}</p>
                  <p className="text-2xl font-black text-gray-900 mt-1">{c.value}</p>
                  <p className={`text-xs mt-1 font-bold ${c.ic}`}>{c.sub}</p>
                </div>
                <div className={`${c.bg} p-2.5 rounded-xl flex items-center justify-center`}>
                  <BI icon={c.icon} size={24} className={c.ic} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Today's Earnings */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-premium p-6 border-l-4 border-l-green-500 hover:shadow-premium-lg transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3.5">
              <div className="bg-green-50 p-2.5 rounded-xl flex items-center justify-center">
                <BI icon="graph-up-arrow" size={20} className="text-green-600" />
              </div>
              <div>
                <h3 className="font-extrabold text-gray-900 text-sm">Today's Earnings</h3>
                <p className="text-gray-400 text-xs font-semibold mt-0.5">{todayCount} delivery{todayCount !== 1 ? 'ies' : ''} · {tier.label}</p>
              </div>
            </div>
            <Link to="/delivery/incentives"
              className="text-xs font-semibold text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full hover:bg-green-100 transition">
              Incentives →
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-gray-400 text-xs mb-1">Base Pay</p>
              <p className="font-bold text-gray-900">₹{todayEarn}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-gray-400 text-xs mb-1">Daily Bonus</p>
              <p className="font-bold text-green-600">+₹{tier.bonus}</p>
            </div>
            <div className="bg-green-50 rounded-xl p-3 text-center border border-green-200">
              <p className="text-gray-400 text-xs mb-1">Total</p>
              <p className="font-bold text-green-700">₹{todayTotal}</p>
            </div>
          </div>

          {nextTier && (
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                <span>{todayCount} done today</span>
                <span>{nextTier.min - todayCount} more → +₹{nextTier.bonus}</span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full transition-all"
                  style={{ width: `${Math.min((todayCount / nextTier.min) * 100, 100)}%` }}/>
              </div>
            </div>
          )}
        </div>

        {/* Weekly + All Time */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="bg-indigo-50 p-2 rounded-lg flex items-center justify-center"><BI icon="flag" size={16} className="text-indigo-600"/></div>
              <p className="font-semibold text-gray-900 text-sm">This Week</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{weeklyDone.length}</p>
            <p className="text-xs text-gray-400">deliveries</p>
            <p className="text-base font-bold text-indigo-600 mt-1">₹{weeklyEarn}</p>
            <p className="text-xs text-gray-400">earned</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="bg-orange-50 p-2 rounded-lg flex items-center justify-center"><BI icon="award" size={16} className="text-orange-600"/></div>
              <p className="font-semibold text-gray-900 text-sm">All Time</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{completed.length}</p>
            <p className="text-xs text-gray-400">deliveries</p>
            <p className="text-base font-bold text-orange-600 mt-1">₹{totalEarn}</p>
            <p className="text-xs text-gray-400">earned</p>
          </div>
        </div>

        {/* Quick Nav */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { to: '/delivery/deliveries', label: 'Deliveries', sub: pending.length > 0 ? `${pending.length} pending` : 'View all', icon: 'truck',     bg: 'bg-blue-50',   ic: 'text-blue-600'   },
            { to: '/delivery/incentives', label: 'Incentives', sub: 'Rewards',                                                      icon: 'gift-fill', bg: 'bg-purple-50', ic: 'text-purple-600' },
            { to: '/delivery/profile',    label: 'Profile',    sub: 'View & edit',                                                  icon: 'person-fill',   bg: 'bg-gray-100',  ic: 'text-gray-600'   },
          ].map(c => (
            <Link key={c.to} to={c.to}
              className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 hover:border-blue-200 transition">
              <div className="flex flex-col items-center gap-2 text-center">
                <div className={`${c.bg} p-2.5 rounded-xl flex items-center justify-center`}><BI icon={c.icon} size={20} className={c.ic}/></div>
                <div>
                  <h3 className="font-semibold text-sm text-gray-900">{c.label}</h3>
                  <p className="text-xs text-gray-400">{c.sub}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </>
  );
};

export default DeliveryDashboard;
