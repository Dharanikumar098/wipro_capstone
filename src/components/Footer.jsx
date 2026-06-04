import React from 'react';
import { Link } from 'react-router-dom';
import BI from './BI';

const linkSets = {
  customer: [
    { to: '/menu', label: 'Menu' },
    { to: '/customer/orders', label: 'Orders' },
    { to: '/customer/profile', label: 'Profile' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard' },
    { to: '/admin/orders', label: 'Orders' },
    { to: '/admin/overview', label: 'Analytics' },
  ],
  delivery: [
    { to: '/delivery', label: 'Dashboard' },
    { to: '/delivery/deliveries', label: 'Deliveries' },
    { to: '/delivery/profile', label: 'Profile' },
  ],
  public: [
    { to: '/menu', label: 'Menu' },
    { to: '/login', label: 'Login' },
    { to: '/register', label: 'Register' },
  ],
  minimal: [
    { to: '/', label: 'Home' },
    { to: '/login', label: 'Login' },
  ],
};

const Footer = ({ variant = 'customer' }) => {
  const links = linkSets[variant] || linkSets.customer;

  return (
    <footer className="mt-auto border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2 font-semibold text-gray-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-white">
            <BI icon="egg-fried" size={17} />
          </span>
          <span>SmartPizza AI</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="transition hover:text-orange-600">
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-400">
          <BI icon="shield-fill-check" size={14} className="text-green-500" />
          <span>© {new Date().getFullYear()} SmartPizza AI</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
