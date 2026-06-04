import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalOrders: 0, totalRevenue: 0, totalUsers: 0,
    totalCustomers: 0, totalDeliveryPersonnel: 0, pendingOrders: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData(false);
    const interval = setInterval(() => {
      fetchDashboardData(true);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const r = await api.get('/api/analytics/dashboard');
      setStats(r.data);
    } catch {
      console.error('Failed to fetch dashboard data');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-b-4 border-purple-600"></div>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Welcome back, {user?.fullName || user?.username}. Here's your business overview.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Orders',    value: stats.totalOrders || 0,            icon: 'cart3',         color: 'border-l-purple-500', bg: 'bg-purple-50', ic: 'text-purple-600' },
          { label: 'Revenue',         value: `₹${stats.totalRevenue || 0}`,     icon: 'currency-rupee',color: 'border-l-green-500',  bg: 'bg-green-50',  ic: 'text-green-600'  },
          { label: 'Customers',       value: stats.totalCustomers || 0,         icon: 'people-fill',   color: 'border-l-blue-500',   bg: 'bg-blue-50',   ic: 'text-blue-600'   },
          { label: 'Delivery Staff',  value: stats.totalDeliveryPersonnel || 0, icon: 'truck',         color: 'border-l-cyan-500',   bg: 'bg-cyan-50',   ic: 'text-cyan-600'   },
          { label: 'Pending Orders',  value: stats.pendingOrders || 0,          icon: 'box-seam',      color: 'border-l-orange-500', bg: 'bg-orange-50', ic: 'text-orange-600' },
        ].map(c => (
          <div key={c.label} className={`bg-white rounded-2xl border border-gray-100 shadow-premium p-5 border-l-4 ${c.color} hover:shadow-premium-lg transition-shadow duration-300`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">{c.label}</p>
                <p className="text-2xl font-black text-gray-900 mt-1">{c.value}</p>
              </div>
              <div className={`${c.bg} p-2.5 rounded-xl`}>
                <BI icon={c.icon} size={22} className={c.ic}/>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Nav */}
      <div>
        <h2 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Quick Navigation</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
            { to: '/admin/orders',   label: 'Orders',    desc: 'Manage all orders',  icon: 'cart3',          bg: 'bg-purple-50', ic: 'text-purple-600' },
            { to: '/admin/pizzas',   label: 'Pizzas',    desc: 'Manage menu items',  icon: 'box-seam',       bg: 'bg-orange-50', ic: 'text-orange-600' },
            { to: '/admin/users',    label: 'Users',     desc: 'Manage users',       icon: 'people-fill',    bg: 'bg-blue-50',   ic: 'text-blue-600'   },
            { to: '/admin/coupons',  label: 'Coupons',   desc: 'Manage discounts',   icon: 'graph-up-arrow', bg: 'bg-green-50',  ic: 'text-green-600'  },
            { to: '/admin/profile',  label: 'Profile',   desc: 'View your profile',  icon: 'person-circle',  bg: 'bg-gray-150',  ic: 'text-gray-600'   },
            { to: '/admin/overview', label: 'Analytics', desc: 'View analytics',     icon: 'bar-chart-line', bg: 'bg-indigo-50', ic: 'text-indigo-600' },
          ].map(({ to, label, desc, icon, bg, ic }) => (
            <Link key={to} to={to}
              className="bg-white rounded-2xl border border-gray-100 shadow-premium p-4.5 flex items-center gap-3.5 hover-card-border hover:shadow-premium-lg transition-all duration-300">
              <div className={`${bg} p-3 rounded-xl flex-shrink-0`}>
                <BI icon={icon} size={22} className={ic}/>
              </div>
              <div>
                <h3 className="font-extrabold text-gray-900 text-sm">{label}</h3>
                <p className="text-xs text-gray-400 font-medium mt-0.5">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

    </div>
  );
};

export default AdminDashboard;


