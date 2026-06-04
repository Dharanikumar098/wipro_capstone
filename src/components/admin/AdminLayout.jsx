import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BI from '../BI';
import Footer from '../Footer';
import NotificationBell from '../NotificationBell';
import api from '../../services/api';
import { toast } from 'react-hot-toast';

const navItems = [
  { path: '/admin',          label: 'Dashboard', icon: 'speedometer2'   },
  { path: '/admin/overview', label: 'Analytics', icon: 'bar-chart-line' },
  { path: '/admin/orders',   label: 'Orders',    icon: 'bag-check'      },
  { path: '/admin/pizzas',   label: 'Pizzas',    icon: 'egg-fried'      },
  { path: '/admin/coupons',  label: 'Coupons',   icon: 'ticket-perforated' },
  { path: '/admin/users',    label: 'Users',     icon: 'people'         },
  { path: '/admin/profile',  label: 'Profile',   icon: 'person-circle'  },
];

// ── Incoming Admin Order Alert ──
const AdminOrderAlert = ({ order, onConfirm, onDecline, confirming }) => {
  const [countdown, setCountdown] = useState(30);

  useEffect(() => {
    // Play alert sound repeatedly every 1.5 seconds
    const playAlarm = () => {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [523.25, 659.25, 783.99].forEach((freq, i) => {
          const osc = ctx.createOscillator(); const g = ctx.createGain();
          osc.connect(g); g.connect(ctx.destination);
          osc.frequency.value = freq;
          g.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.15);
          g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.12);
          osc.start(ctx.currentTime + i * 0.15);
          osc.stop(ctx.currentTime + i * 0.15 + 0.12);
        });
      } catch (_) {}
    };

    playAlarm();
    const alarmInterval = setInterval(playAlarm, 1500);

    const t = setInterval(() => {
      setCountdown(c => c - 1);
    }, 1000);

    return () => {
      clearInterval(t);
      clearInterval(alarmInterval);
    };
  }, []);

  useEffect(() => {
    if (countdown <= 0) {
      onDecline();
    }
  }, [countdown, onDecline]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="relative">
        <div className="absolute -inset-3 rounded-3xl bg-purple-500 animate-ping opacity-20"></div>
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-purple-100">
          <div className="bg-purple-650 p-5 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2.5 rounded-xl animate-bounce flex items-center justify-center">
                  <BI icon="bell-fill" size={24} />
                </div>
                <div>
                  <p className="font-bold text-lg">New Order Placed!</p>
                  <p className="text-purple-200 text-xs">Awaiting confirmation</p>
                </div>
              </div>
              <div className="relative w-12 h-12 flex-shrink-0">
                <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3"/>
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="white" strokeWidth="3"
                    strokeDasharray={`${(countdown / 30) * 100} 100`} strokeLinecap="round"/>
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold">{countdown}</span>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 text-center">
              <p className="text-xs text-purple-650 font-semibold uppercase tracking-wide mb-1">Order Total</p>
              <p className="text-3xl font-bold text-purple-700">₹{parseFloat(order.finalAmount || 0).toFixed(0)}</p>
              <p className="text-xs text-purple-500 mt-1 font-mono font-bold">{order.orderNumber}</p>
            </div>

            <div className="bg-gray-50 rounded-xl p-3 text-xs space-y-1.5 text-gray-750">
              <p className="font-extrabold text-gray-800 mb-1">Customer Info:</p>
              <p><span className="text-gray-400 font-semibold">Name:</span> <strong className="text-gray-800">{order.customerName || 'N/A'}</strong></p>
              <p><span className="text-gray-400 font-semibold">Phone:</span> <strong className="text-gray-800">{order.contactNumber || 'N/A'}</strong></p>
              <p><span className="text-gray-400 font-semibold">Address:</span> <strong className="text-gray-850">{order.deliveryAddress || 'N/A'}</strong></p>
            </div>

            {order.orderItems?.length > 0 && (
              <div className="bg-gray-50 rounded-xl p-3 text-xs">
                <p className="font-extrabold text-gray-800 mb-1">Items:</p>
                <div className="max-h-24 overflow-y-auto space-y-1">
                  {order.orderItems.map((item, i) => (
                    <p key={i} className="text-gray-600 flex justify-between">
                      <span>{item.pizzaName} x {item.quantity}</span>
                      <span className="font-bold text-purple-650">₹{parseFloat(item.totalPrice || 0).toFixed(0)}</span>
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="px-5 pb-5 grid grid-cols-2 gap-3">
            <button onClick={onDecline} disabled={confirming}
              className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-red-600 bg-red-50 border border-red-200 hover:bg-red-100 transition">
              <BI icon="x-lg" size={16} /> Dismiss
            </button>
            <button onClick={onConfirm} disabled={confirming}
              className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-750 transition shadow-lg shadow-purple-500/10">
              {confirming
                ? <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                : <><BI icon="check-lg" size={16} /> Confirm</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [incoming, setIncoming] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [seenIds] = useState(() => {
    try {
      const s = localStorage.getItem(`seen_orders_${user?.id}`);
      const arr = s ? JSON.parse(s) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  });

  const markSeen = useCallback((id) => {
    seenIds.add(id);
    try {
      localStorage.setItem(`seen_orders_${user?.id}`, JSON.stringify([...seenIds]));
    } catch (_) {}
  }, [seenIds, user?.id]);

  const handleConfirmOrder = async () => {
    if (!incoming) return;
    setConfirming(true);
    try {
      await api.put(`/api/orders/${incoming.id}/status`, null, { params: { status: 'CONFIRMED' } });
      toast.success('Order confirmed successfully!');
      markSeen(incoming.id);
      setIncoming(null);
      if (location.pathname === '/admin/orders') {
        window.location.reload();
      }
    } catch {
      toast.error('Failed to confirm order');
    } finally {
      setConfirming(false);
    }
  };

  const handleDecline = () => {
    if (!incoming) return;
    markSeen(incoming.id);
    setIncoming(null);
  };

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.get('/api/orders');
        if (!Array.isArray(res.data)) return;
        const pending = res.data.filter(o => o.status === 'PENDING');
        const unseen = pending.filter(o => !seenIds.has(o.id));
        if (unseen.length > 0 && !incoming) {
          setIncoming(unseen[unseen.length - 1]);
        }
      } catch (_) {}
    };

    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [seenIds, incoming]);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <>
      {incoming && (
        <AdminOrderAlert
          order={incoming}
          onConfirm={handleConfirmOrder}
          onDecline={handleDecline}
          confirming={confirming}
        />
      )}
      <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-56 bg-white border-r border-gray-200 flex flex-col transform transition-transform duration-300 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0 lg:static lg:inset-auto`}>

        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="bg-purple-600 p-1.5 rounded-lg">
              <BI icon="egg-fried" size={18} className="text-white"/>
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm leading-tight">SmartPizza</p>
              <p className="text-xs text-gray-400">Admin Panel</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-400 hover:text-gray-605">
            <BI icon="x-lg" size={16}/>
          </button>
        </div>

        {/* User */}
        <div className="px-4 py-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5 bg-gray-50 rounded-lg p-2.5">
            <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-xs">
                {(user?.fullName || user?.username || 'A').charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="overflow-hidden">
              <p className="font-semibold text-gray-900 text-xs truncate">{user?.fullName || user?.username}</p>
              <p className="text-xs text-gray-400 truncate">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const active = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path));
            return (
              <Link key={item.path} to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition text-sm ${
                  active
                    ? 'bg-purple-50 text-purple-700 border-l-2 border-purple-600 font-semibold'
                    : 'text-gray-600 hover:bg-gray-55 hover:text-gray-900'
                }`}>
                <BI icon={item.icon} size={16} className="flex-shrink-0"/>
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-gray-100">
          <button onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600 transition w-full text-sm font-medium">
            <BI icon="box-arrow-left" size={16}/>
            Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setSidebarOpen(false)}/>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-gray-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-20">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-500 hover:text-gray-700">
            <BI icon="list" size={22}/>
          </button>
          <h1 className="text-base font-bold text-gray-900 hidden lg:block">
            {navItems.find(i => location.pathname === i.path || (i.path !== '/admin' && location.pathname.startsWith(i.path)))?.label || 'Admin'}
          </h1>
          <div className="flex items-center gap-3 ml-auto">
            <NotificationBell colorScheme="purple" />
            <span className="text-sm text-gray-500 hidden sm:block">{user?.username}</span>
            <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-full">ADMIN</span>
          </div>
        </header>
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
        <Footer variant="admin" />
      </div>
    </div>
    </>
  );
};

export default AdminLayout;
