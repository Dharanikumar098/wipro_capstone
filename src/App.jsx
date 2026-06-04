import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { AddressProvider } from './context/AddressContext';
import { NotificationProvider } from './context/NotificationContext';
import { Toaster } from 'react-hot-toast';

// Layouts
import CustomerNavbar from './components/customer/CustomerNavbar';
import AdminLayout from './components/admin/AdminLayout';
import DeliveryLayout from './components/delivery/DeliveryLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Footer from './components/Footer';

// Public pages
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import ForgotPassword from './pages/ForgotPassword';

// Customer pages — all use CustomerNavbar (no sidebar)
import Menu from './pages/customer/Menu';
import Cart from './pages/customer/Cart';
import Checkout from './pages/customer/Checkout';
import Payment from './pages/customer/Payment';
import OrderTracking from './pages/customer/OrderTracking';
import CustomerProfile from './pages/customer/CustomerProfile';
import CustomerOrders from './pages/customer/CustomerOrders';
import CustomerAddresses from './pages/customer/CustomerAddresses';
import AIRecommendations from './pages/customer/AIRecommendations';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminOverview from './pages/admin/AdminOverview';
import AdminOrders from './pages/admin/AdminOrders';
import AdminPizzas from './pages/admin/AdminPizzas';
import AdminCoupons from './pages/admin/AdminCoupons';
import AdminUsers from './pages/admin/AdminUsers';
import AdminProfile from './pages/admin/AdminProfile';

// Delivery pages
import DeliveryDashboard from './pages/delivery/DeliveryDashboard';
import DeliveryProfile from './pages/delivery/DeliveryProfile';
import DeliveryDeliveries from './pages/delivery/DeliveryDeliveries';
import DeliveryIncentives from './pages/delivery/DeliveryIncentives';

// Wrapper: CustomerNavbar + page content + footer
const CustomerPage = ({ children }) => (
  <div className="flex flex-col min-h-screen bg-gray-50">
    <CustomerNavbar />
    <main className="flex-1">
      {children}
    </main>
    <Footer variant="customer" />
  </div>
);

// Wrapper: simple nav + page content + minimal footer (for login/register/forgot)
const AuthPage = ({ children }) => (
  <>
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <div className="bg-orange-500 p-1.5 rounded-lg">
            <span className="text-white text-base">🍕</span>
          </div>
          <span className="font-bold text-gray-900">SmartPizza <span className="text-orange-500">AI</span></span>
        </a>
        <div className="flex items-center gap-3 text-sm">
          <a href="/login"    className="text-gray-600 hover:text-gray-900 font-medium transition px-3 py-1.5 rounded-lg hover:bg-gray-100">Login</a>
          <a href="/register" className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-4 py-1.5 rounded-lg transition">Register</a>
        </div>
      </div>
    </nav>
    {children}
    <Footer variant="minimal" />
  </>
);

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
      <CartProvider>
        <AddressProvider>
          <Router>
            <Toaster position="top-right" />
            <Routes>

              {/* ── Fully public (no global Navbar, pages handle their own headers) ── */}
              <Route path="/login"           element={<AuthPage><Login /></AuthPage>} />
              <Route path="/register"        element={<AuthPage><Register /></AuthPage>} />
              <Route path="/forgot-password" element={<AuthPage><ForgotPassword /></AuthPage>} />
              <Route path="/"                element={<Home />} />

              {/* ── Customer pages — CustomerNavbar, no sidebar ── */}
              {/* Menu is the main customer landing page after login */}
              <Route path="/menu" element={
                <CustomerPage><Menu /></CustomerPage>
              } />
              <Route path="/cart" element={
                <ProtectedRoute requiredRole="CUSTOMER">
                  <CustomerPage><Cart /></CustomerPage>
                </ProtectedRoute>
              } />
              <Route path="/checkout" element={
                <ProtectedRoute requiredRole="CUSTOMER">
                  <CustomerPage><Checkout /></CustomerPage>
                </ProtectedRoute>
              } />
              <Route path="/payment" element={
                <ProtectedRoute requiredRole="CUSTOMER">
                  <CustomerPage><Payment /></CustomerPage>
                </ProtectedRoute>
              } />
              <Route path="/orders" element={
                <ProtectedRoute requiredRole="CUSTOMER">
                  <CustomerPage><CustomerOrders /></CustomerPage>
                </ProtectedRoute>
              } />
              <Route path="/tracking/:trackingId" element={
                <ProtectedRoute requiredRole="CUSTOMER">
                  <CustomerPage><OrderTracking /></CustomerPage>
                </ProtectedRoute>
              } />
              <Route path="/customer/orders" element={
                <ProtectedRoute requiredRole="CUSTOMER">
                  <CustomerPage><CustomerOrders /></CustomerPage>
                </ProtectedRoute>
              } />
              <Route path="/customer/addresses" element={
                <ProtectedRoute requiredRole="CUSTOMER">
                  <CustomerPage><CustomerAddresses /></CustomerPage>
                </ProtectedRoute>
              } />
              <Route path="/customer/profile" element={
                <ProtectedRoute requiredRole="CUSTOMER">
                  <CustomerPage><CustomerProfile /></CustomerPage>
                </ProtectedRoute>
              } />
              <Route path="/recommendations" element={
                <ProtectedRoute requiredRole="CUSTOMER">
                  <CustomerPage><AIRecommendations /></CustomerPage>
                </ProtectedRoute>
              } />
              {/* /dashboard redirects to /menu for customers */}
              <Route path="/dashboard" element={
                <ProtectedRoute requiredRole="CUSTOMER">
                  <Navigate to="/menu" replace />
                </ProtectedRoute>
              } />

              {/* ── Admin pages — AdminLayout sidebar ── */}
              <Route path="/admin" element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminLayout><AdminDashboard /></AdminLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/overview" element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminLayout><AdminOverview /></AdminLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/orders" element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminLayout><AdminOrders /></AdminLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/pizzas" element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminLayout><AdminPizzas /></AdminLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/coupons" element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminLayout><AdminCoupons /></AdminLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/users" element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminLayout><AdminUsers /></AdminLayout>
                </ProtectedRoute>
              } />
              <Route path="/admin/profile" element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminLayout><AdminProfile /></AdminLayout>
                </ProtectedRoute>
              } />

              {/* ── Delivery pages — DeliveryLayout sidebar ── */}
              <Route path="/delivery" element={
                <ProtectedRoute requiredRole="DELIVERY">
                  <DeliveryLayout><DeliveryDashboard /></DeliveryLayout>
                </ProtectedRoute>
              } />
              <Route path="/delivery/deliveries" element={
                <ProtectedRoute requiredRole="DELIVERY">
                  <DeliveryLayout><DeliveryDeliveries /></DeliveryLayout>
                </ProtectedRoute>
              } />
              <Route path="/delivery/incentives" element={
                <ProtectedRoute requiredRole="DELIVERY">
                  <DeliveryLayout><DeliveryIncentives /></DeliveryLayout>
                </ProtectedRoute>
              } />
              <Route path="/delivery/profile" element={
                <ProtectedRoute requiredRole="DELIVERY">
                  <DeliveryLayout><DeliveryProfile /></DeliveryLayout>
                </ProtectedRoute>
              } />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </AddressProvider>
      </CartProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
