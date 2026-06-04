import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import BI from './BI';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { getCartCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2">
            <BI icon="egg-fried" size={32} className="text-primary-600" />
            <span className="text-2xl font-bold text-gray-800">SmartPizza AI</span>
          </Link>

          <div className="flex items-center space-x-6">
            {/* Menu - Only for customers */}
            {user?.role === 'CUSTOMER' && (
              <Link to="/menu" className="text-gray-700 hover:text-primary-600 transition">
                Menu
              </Link>
            )}

            {isAuthenticated && (
              <>
                {/* My Orders - Only for customers */}
                {user?.role === 'CUSTOMER' && (
                  <Link to="/orders" className="text-gray-700 hover:text-primary-600 transition">
                    My Orders
                  </Link>
                )}

                {/* Cart - Only for customers */}
                {user?.role === 'CUSTOMER' && (
                  <Link to="/cart" className="relative">
                    <BI icon="cart3" size={24} className="text-gray-700 hover:text-primary-600 transition" />
                    {getCartCount() > 0 && (
                      <span className="absolute -top-2 -right-2 bg-primary-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {getCartCount()}
                      </span>
                    )}
                  </Link>
                )}

                {/* Dashboard links based on role */}
                {user?.role === 'ADMIN' && (
                  <Link to="/admin" className="text-gray-700 hover:text-primary-600 transition">
                    Admin Dashboard
                  </Link>
                )}
                {user?.role === 'DELIVERY' && (
                  <Link to="/delivery" className="text-gray-700 hover:text-primary-600 transition">
                    Delivery Dashboard
                  </Link>
                )}
                {user?.role === 'CUSTOMER' && (
                  <Link to="/dashboard" className="text-gray-700 hover:text-primary-600 transition">
                    Dashboard
                  </Link>
                )}
              </>
            )}

            {isAuthenticated ? (
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <BI icon="person" size={20} className="text-gray-700" />
                  <span className="text-gray-700">{user?.username}</span>
                  <span className="text-xs text-gray-500">({user?.role})</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 text-gray-700 hover:text-primary-600 transition"
                >
                  <BI icon="box-arrow-left" size={20} />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link
                  to="/login"
                  className="text-gray-700 hover:text-primary-600 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

