import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BI from '../BI';
import Footer from '../Footer';
import NotificationBell from '../NotificationBell';
import api from '../../services/api';
import { toast } from 'react-hot-toast';

const navItems = [
  { path: '/delivery',            label: 'Dashboard',    icon: 'speedometer2',    exact: true },
  { path: '/delivery/deliveries', label: 'My Deliveries',icon: 'truck'                        },
  { path: '/delivery/incentives', label: 'Incentives',   icon: 'gift'                         },
  { path: '/delivery/profile',    label: 'My Profile',   icon: 'person-circle'                },
];

// ── Incoming Delivery Alert ──
const IncomingAlert = ({ delivery, onAccept, onDecline, accepting }) => {
  const [countdown, setCountdown] = useState(30);

  useEffect(() => {
    // Play alert sound repeatedly every 1.5 seconds
    const playAlarm = () => {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [880, 660, 880].forEach((freq, i) => {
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
      onDecline('timeout');
    }
  }, [countdown, onDecline]);

  const earning = 30 + (delivery.distance ? Math.round(delivery.distance * 5) : 0);
  const eta     = delivery.duration ? `~${delivery.duration} min` : '~30 min';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="relative">
        <div className="absolute -inset-3 rounded-3xl bg-blue-500 animate-ping opacity-20"></div>
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-blue-105">
          <div className="bg-blue-600 p-5 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2.5 rounded-xl animate-bounce flex items-center justify-center">
                  <BI icon="bell-fill" size={24} />
                </div>
                <div>
                  <p className="font-bold text-lg">New Delivery!</p>
                  <p className="text-blue-200 text-xs">Order assigned to you</p>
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
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
              <p className="text-xs text-green-600 font-semibold uppercase tracking-wide mb-1">You'll Earn</p>
              <p className="text-4xl font-bold text-green-700">₹{earning}</p>
              <p className="text-xs text-green-500 mt-1">
                ₹30 base{delivery.distance ? ` + ₹${Math.round(delivery.distance * 5)} distance` : ''}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-500 mb-1 flex items-center gap-1"><BI icon="compass" size={12} /> Distance</p>
                <p className="font-bold text-gray-900">{delivery.distance ? `${delivery.distance.toFixed(1)} km` : 'N/A'}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-500 mb-1 flex items-center gap-1"><BI icon="clock" size={12} /> Est. Time</p>
                <p className="font-bold text-gray-900">{eta}</p>
              </div>
            </div>

            <div className="bg-blue-50 rounded-xl p-3">
              <p className="text-xs font-bold text-blue-605 uppercase mb-1 flex items-center gap-1"><BI icon="geo-alt-fill" size={12} /> Deliver To</p>
              <p className="text-sm text-gray-900 font-medium">{delivery.deliveryAddress}</p>
            </div>
          </div>

          <div className="px-5 pb-5 grid grid-cols-2 gap-3">
            <button onClick={() => onDecline('declined')} disabled={accepting}
              className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-red-655 bg-red-50 border border-red-200 hover:bg-red-100 transition">
              <BI icon="x-lg" size={16} /> Decline
            </button>
            <button onClick={onAccept} disabled={accepting}
              className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-white bg-green-600 hover:bg-green-700 transition">
              {accepting
                ? <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                : <><BI icon="check-lg" size={16} /> Accept</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const DeliveryLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [incoming, setIncoming] = useState(null);
  const [accepting, setAccepting] = useState(false);
  const [seenIds] = useState(() => {
    try {
      const s = localStorage.getItem(`seen_del_${user?.id}`);
      const arr = s ? JSON.parse(s) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  });

  const markSeen = useCallback((id) => {
    seenIds.add(id);
    try {
      localStorage.setItem(`seen_del_${user?.id}`, JSON.stringify([...seenIds]));
    } catch (_) {}
  }, [seenIds, user?.id]);

  const handleAccept = async () => {
    if (!incoming) return;
    setAccepting(true);
    try {
      await api.put(`/api/delivery/${incoming.id}/accept`, null, {
        params: { deliveryPersonId: user.id }
      });
      markSeen(incoming.id);
      setIncoming(null);
      toast.success('Delivery accepted! Head to the store.');
      if (location.pathname === '/delivery/deliveries') {
        window.location.reload();
      } else {
        navigate('/delivery/deliveries');
      }
    } catch (err) {
      const data = err.response?.data;
      const msg = data?.message || data?.error || (typeof data === 'string' ? data : null) || 'Failed to accept delivery';
      toast.error(msg);
      markSeen(incoming.id);
      setIncoming(null);
    } finally {
      setAccepting(false);
    }
  };

  const handleDecline = async (reason) => {
    if (!incoming) return;
    try {
      await api.put(`/api/delivery/${incoming.id}/decline`, null, {
        params: { deliveryPersonId: user.id }
      });
    } catch (err) {
      console.error("Failed to notify backend of decline:", err);
    } finally {
      markSeen(incoming.id);
      setIncoming(null);
      if (reason === 'timeout') toast('Auto-declined — no response');
      else toast('Delivery declined');
    }
  };

  useEffect(() => {
    const fetchDeliveries = async () => {
      try {
        const res = await api.get(`/api/delivery/delivery-person/${user.id}`);
        if (!Array.isArray(res.data)) return;

        // Check if current alert is still available & ASSIGNED
        if (incoming) {
          const stillAvailable = res.data.some(d => d.id === incoming.id && d.status === 'ASSIGNED');
          if (!stillAvailable) {
            setIncoming(null);
            toast('This delivery is no longer available (accepted or reassigned)');
          }
        }

        const newOnes = res.data.filter(d => d.status === 'ASSIGNED' && !seenIds.has(d.id));
        if (newOnes.length > 0 && !incoming) {
          setIncoming(newOnes[newOnes.length - 1]);
        }
      } catch (_) {}
    };

    fetchDeliveries();
    const interval = setInterval(fetchDeliveries, 5000);
    return () => clearInterval(interval);
  }, [user.id, seenIds, incoming]);

  const handleLogout = () => { logout(); navigate('/login'); };

  const isActive = (item) =>
    item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path);

  return (
    <>
      {incoming && (
        <IncomingAlert
          delivery={incoming}
          onAccept={handleAccept}
          onDecline={handleDecline}
          accepting={accepting}
        />
      )}
      <div className="min-h-screen bg-gray-50 flex">
        <aside className={`fixed inset-y-0 left-0 z-40 w-56 bg-white border-r border-gray-200 flex flex-col transform transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 lg:static lg:inset-auto`}>

          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="bg-blue-600 p-1.5 rounded-lg">
                <BI icon="truck" size={18} className="text-white"/>
              </div>
              <div>
                <p className="font-bold text-gray-900 text-sm leading-tight">SmartPizza</p>
                <p className="text-xs text-gray-400">Delivery Portal</p>
              </div>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-400 hover:text-gray-600">
              <BI icon="x-lg" size={16}/>
            </button>
          </div>

          <div className="px-4 py-3 border-b border-gray-100">
            <div className="flex items-center gap-2.5 bg-gray-50 rounded-lg p-2.5">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-xs">
                  {(user?.fullName || user?.username || 'D').charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="overflow-hidden">
                <p className="font-semibold text-gray-900 text-xs truncate">{user?.fullName || user?.username}</p>
                <p className="text-xs text-gray-400 truncate">{user?.email}</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
            {navItems.map((item) => {
              const active = isActive(item);
              return (
                <Link key={item.path} to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition text-sm ${
                    active
                      ? 'bg-blue-50 text-blue-700 border-l-2 border-blue-600 font-semibold'
                      : 'text-gray-600 hover:bg-gray-55 hover:text-gray-900'
                  }`}>
                  <BI icon={item.icon} size={16} className="flex-shrink-0"/>
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mx-3 mb-3 bg-green-50 border border-green-200 rounded-lg px-3 py-2.5">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse flex-shrink-0"></div>
              <span className="text-xs font-semibold text-green-700">Online — available for deliveries</span>
            </div>
          </div>

          <div className="p-3 border-t border-gray-100">
            <button onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-650 transition w-full text-sm font-medium">
              <BI icon="box-arrow-left" size={16}/>
              Logout
            </button>
          </div>
        </aside>

        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setSidebarOpen(false)}/>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <header className="bg-white border-b border-gray-200 px-6 py-3.5 flex items-center justify-between sticky top-0 z-20">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-500 hover:text-gray-700">
              <BI icon="list" size={22}/>
            </button>
            <h1 className="text-base font-bold text-gray-900 hidden lg:block">
              {navItems.find(i => isActive(i))?.label || 'Delivery'}
            </h1>
            <div className="flex items-center gap-3 ml-auto">
              <NotificationBell colorScheme="blue" />
              <span className="text-sm text-gray-500 hidden sm:block">{user?.username}</span>
              <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-full">DELIVERY</span>
            </div>
          </header>
          <main className="flex-1 p-6 overflow-auto">
            {children}
          </main>
          <Footer variant="delivery" />
        </div>
      </div>
    </>
  );
};

export default DeliveryLayout;
