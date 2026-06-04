import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import BI from '../BI';
import NotificationBell from '../NotificationBell';

const drawerItems = [
  { to: '/menu',               label: 'Menu',         icon: 'egg-fried',     desc: 'Browse & order pizzas'     },
  { to: '/cart',               label: 'My Cart',      icon: 'cart3',         desc: 'View cart & checkout', badge: true },
  { to: '/customer/orders',    label: 'My Orders',    icon: 'clock-history', desc: 'Track order history'       },
  { to: '/customer/addresses', label: 'My Addresses', icon: 'geo-alt',       desc: 'Saved delivery addresses'  },
  { to: '/customer/profile',   label: 'My Profile',   icon: 'person-circle', desc: 'Account settings'          },
];

const CustomerNavbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { getCartCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const cartCount = getCartCount();

  const handleLogout = () => {
    logout();
    navigate('/login');
    setDrawerOpen(false);
  };

  return (
    <>
      {/* ── Top Navbar ── */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">

          {/* Logo */}
          <Link to="/menu" className="flex items-center gap-2">
            <div className="bg-orange-500 p-1.5 rounded-lg">
              <BI icon="egg-fried" size={18} className="text-white"/>
            </div>
            <span className="font-bold text-gray-900 text-base">SmartPizza AI</span>
          </Link>

          {/* Center nav (desktop) */}
          {isAuthenticated && (
            <div className="hidden md:flex items-center gap-1">
              {[
                { to: '/menu',            label: 'Menu',      icon: 'egg-fried'     },
                { to: '/customer/orders', label: 'My Orders', icon: 'clock-history' },
              ].map(n => {
                const active = location.pathname === n.to || location.pathname.startsWith(n.to + '/');
                return (
                  <Link key={n.to} to={n.to}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                      active ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-100'
                    }`}>
                    <BI icon={n.icon} size={15}/>
                    {n.label}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Right */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                {/* Notifications */}
                <NotificationBell colorScheme="orange" />

                {/* Cart */}
                <Link to="/cart"
                  className={`relative p-2 rounded-lg transition ${
                    location.pathname === '/cart' ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-100'
                  }`}>
                  <BI icon="cart3" size={20}/>
                  {cartCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-orange-500 text-white text-xs font-bold w-4 h-4 rounded-full flex items-center justify-center leading-none">
                      {cartCount > 9 ? '9+' : cartCount}
                    </span>
                  )}
                </Link>

                {/* Avatar */}
                <Link to="/customer/profile"
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition ${
                    location.pathname === '/customer/profile' ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-100'
                  }`}>
                  <div className="w-7 h-7 bg-orange-100 rounded-full flex items-center justify-center">
                    <span className="text-orange-700 font-bold text-xs">
                      {(user?.fullName || user?.username || 'U').charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="text-sm font-medium hidden sm:block max-w-[80px] truncate">
                    {user?.fullName?.split(' ')[0] || user?.username}
                  </span>
                </Link>

                {/* Hamburger */}
                <button onClick={() => setDrawerOpen(true)}
                  className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition">
                  <BI icon="list" size={22}/>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-100 transition">
                  Login
                </Link>
                <Link to="/register" className="bg-orange-500 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-orange-600 transition">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ── Drawer ── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40" onClick={() => setDrawerOpen(false)}/>
          <div className="w-72 bg-white h-full flex flex-col shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-orange-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-sm">
                    {(user?.fullName || user?.username || 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{user?.fullName || user?.username}</p>
                  <p className="text-xs text-gray-400 truncate max-w-[160px]">{user?.email}</p>
                </div>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition">
                <BI icon="x-lg" size={16}/>
              </button>
            </div>

            {/* Nav items */}
            <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
              {drawerItems.map((item) => {
                const active = location.pathname === item.to || location.pathname.startsWith(item.to + '/');
                const badge = item.badge && cartCount > 0 ? cartCount : 0;
                return (
                  <Link key={item.to} to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 px-3 py-3 rounded-xl transition ${
                      active ? 'bg-orange-50 text-orange-600' : 'text-gray-700 hover:bg-gray-55'
                    }`}>
                    <div className={`p-2 rounded-lg flex-shrink-0 ${active ? 'bg-orange-100' : 'bg-gray-100'}`}>
                      <BI icon={item.icon} size={16} className={active ? 'text-orange-600' : 'text-gray-500'}/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold ${active ? 'text-orange-600' : 'text-gray-800'}`}>{item.label}</p>
                      <p className="text-xs text-gray-400">{item.desc}</p>
                    </div>
                    {badge > 0 && (
                      <span className="bg-orange-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">{badge}</span>
                    )}
                    <BI icon="chevron-right" size={14} className={active ? 'text-orange-400' : 'text-gray-300'}/>
                  </Link>
                );
              })}
            </nav>

            {/* Logout */}
            <div className="p-3 border-t border-gray-100">
              <button onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-3 rounded-xl text-gray-600 hover:bg-red-50 hover:text-red-650 transition w-full">
                <div className="bg-gray-100 p-2 rounded-lg flex-shrink-0">
                  <BI icon="box-arrow-left" size={16}/>
                </div>
                <span className="text-sm font-semibold">Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CustomerNavbar;
