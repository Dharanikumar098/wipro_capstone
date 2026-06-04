import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useAddress } from '../../context/AddressContext';
import BI from '../BI';

const navItems = [
  { path: '/dashboard',          label: 'Dashboard',    biIcon: 'speedometer2',    exact: true },
  { path: '/menu',               label: 'Order Pizza',  biIcon: 'egg-fried',       exact: true },
  { path: '/cart',               label: 'My Cart',      biIcon: 'cart3',           exact: true, showBadge: true },
  { path: '/recommendations',    label: 'AI Picks',     biIcon: 'stars',           exact: true },
  { path: '/customer/orders',    label: 'Order History',biIcon: 'clock-fill' },
  { path: '/customer/addresses', label: 'My Addresses', biIcon: 'geo-alt-fill' },
  { path: '/customer/profile',   label: 'My Profile',   biIcon: 'person' },
];

const PAGE_TITLES = {
  '/checkout': 'Checkout', '/payment': 'Payment', '/orders': 'My Orders',
};
const getPageTitle = (pathname) => {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname.startsWith('/tracking/')) return 'Track Order';
  return navItems.find(i => i.exact ? pathname === i.path : pathname.startsWith(i.path))?.label || 'Dashboard';
};

const CustomerLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const { getCartCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  const isActive = (item) =>
    item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path);

  const cartCount = getCartCount();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* ── Top Navbar ── */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center justify-between px-4 h-14">

          {/* Left: hamburger + logo */}
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition">
              <BI icon="list" size={20} />
            </button>
            <Link to="/dashboard" className="flex items-center gap-2">
              <div className="bg-orange-500 p-1.5 rounded-lg">
                <BI icon="egg-fried" size={20} className="text-white" />
              </div>
              <span className="font-bold text-gray-800 text-base hidden sm:block">SmartPizza AI</span>
            </Link>
          </div>

          {/* Center: quick nav links (desktop) */}
          <nav className="hidden lg:flex items-center gap-1">
            {[
              { to: '/menu',               label: 'Menu',       biIcon: 'egg-fried'   },
              { to: '/customer/orders',    label: 'My Orders',  biIcon: 'clock-fill'  },
              { to: '/recommendations',    label: 'AI Picks',   biIcon: 'stars'       },
              { to: '/customer/addresses', label: 'Addresses',  biIcon: 'geo-alt-fill'},
            ].map(n => {
              const active = location.pathname === n.to || location.pathname.startsWith(n.to + '/');
              return (
                <Link key={n.to} to={n.to}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                    active ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'
                  }`}>
                  <BI icon={n.biIcon} size={16} />
                  {n.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: cart + profile */}
          <div className="flex items-center gap-2">
            {/* Cart icon with badge */}
            <Link to="/cart"
              className={`relative p-2 rounded-lg transition ${
                location.pathname === '/cart' ? 'bg-orange-50 text-orange-600' : 'text-gray-600 hover:bg-gray-100'
              }`}>
              <BI icon="cart3" size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-orange-500 text-white text-xs font-bold w-4 h-4 rounded-full flex items-center justify-center leading-none">
                  {cartCount > 9 ? '9+' : cartCount}
                </span>
              )}
            </Link>

            {/* Profile link */}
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

            {/* Logout */}
            <button onClick={handleLogout}
              className="p-2 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600 transition"
              title="Logout">
              <BI icon="box-arrow-left" size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* ── Body: Sidebar + Content ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-40 w-56 bg-white border-r border-gray-200 flex flex-col transform transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 lg:static lg:inset-auto`}
          style={{ top: '56px' }}>

          {/* User card */}
          <div className="p-4 border-b border-gray-100">
            <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
              <div className="w-9 h-9 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-sm">
                  {(user?.fullName || user?.username || 'U').charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="overflow-hidden">
                <p className="font-semibold text-gray-900 text-sm truncate">{user?.fullName || user?.username}</p>
                <p className="text-xs text-gray-400 truncate">{user?.email}</p>
              </div>
            </div>
          </div>

          {/* Nav items */}
          <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
            {navItems.map((item) => {
              const active = isActive(item);
              const badge = item.showBadge && cartCount > 0 ? cartCount : 0;
              return (
                <Link key={item.path} to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm ${
                    active
                      ? 'bg-orange-55 text-orange-600 border-l-2 border-orange-500 font-semibold'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800'
                  }`}>
                  <BI icon={item.biIcon} size={16} className="flex-shrink-0" />
                  <span className="flex-1 font-medium">{item.label}</span>
                  {badge > 0 && (
                    <span className="text-xs font-bold px-1.5 py-0.5 rounded-full bg-orange-500 text-white">
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Bottom logout */}
          <div className="p-3 border-t border-gray-100">
            <button onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600 transition w-full text-sm font-medium">
              <BI icon="box-arrow-left" size={16} />
              Logout
            </button>
          </div>
        </aside>

        {/* Overlay mobile */}
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setSidebarOpen(false)}/>
        )}

        {/* Main content */}
        <main className="flex-1 overflow-auto">
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default CustomerLayout;
