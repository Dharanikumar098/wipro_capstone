import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import BI from '../../components/BI';
import api from '../../services/api';
import { useAddress } from '../../context/AddressContext';
import AddressManager from '../../components/customer/AddressManager';

const Checkout = () => {
  const [address, setAddress] = useState({
    flatNo: '', street: '', landmark: '', city: '', pincode: '',
  });
  const [contactNumber, setContactNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSavedAddresses, setShowSavedAddresses] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const { cart, fetchCart } = useCart();
  const { user } = useAuth();
  const { addresses, getDefaultAddress, formatAddress } = useAddress();
  const navigate = useNavigate();

  useEffect(() => { fetchCart(); }, []);

  useEffect(() => {
    if (user?.phoneNumber) setContactNumber(user.phoneNumber);
    const def = getDefaultAddress();
    if (def) {
      setAddress({
        flatNo:   def.flatNo   || '',
        street:   def.street   || '',
        landmark: def.landmark || '',
        city:     def.city     || '',
        pincode:  def.pincode  || '',
      });
    }
  }, [user]);

  const selectSavedAddress = (addr) => {
    setAddress({
      flatNo:   addr.flatNo   || '',
      street:   addr.street   || '',
      landmark: addr.landmark || '',
      city:     addr.city     || '',
      pincode:  addr.pincode  || '',
    });
    setShowSavedAddresses(false);
  };

  const buildFullAddress = () =>
    [address.flatNo, address.street, address.landmark, address.city, address.pincode]
      .filter(Boolean).join(', ');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!address.street.trim() || !address.city.trim()) {
      toast.error('Please enter street and city');
      return;
    }
    if (!contactNumber.trim()) {
      toast.error('Please enter a contact number');
      return;
    }

    const formData = {
      deliveryAddress: buildFullAddress(),
      contactNumber,
      paymentMethod,
      specialInstructions,
    };

    if (paymentMethod === 'CARD' || paymentMethod === 'UPI') {
      navigate('/payment', { state: { formData, cart, subtotal, discountAmount, deliveryFee, taxAmount, total } });
      return;
    }
    await placeOrder(formData);
  };

  const placeOrder = async (data) => {
    setLoading(true);
    try {
      const response = await api.post('/api/orders', null, { params: data });
      toast.success('Order placed successfully!');
      navigate('/customer/orders');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      toast.error('Please enter a coupon code');
      return;
    }
    setCouponLoading(true);
    try {
      await api.post('/api/cart/apply-coupon', null, { params: { couponCode: code } });
      setCouponCode('');
      await fetchCart();
      toast.success(`Coupon "${code}" applied`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid or expired coupon');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = async () => {
    setCouponLoading(true);
    try {
      await api.post('/api/cart/remove-coupon');
      await fetchCart();
      toast.success('Coupon removed');
    } catch {
      toast.error('Failed to remove coupon');
    } finally {
      setCouponLoading(false);
    }
  };

  if (!cart || !cart.cartItems || cart.cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <BI icon="bag" size={96} className="text-gray-300 mx-auto mb-6" />
          <h2 className="text-3xl font-bold text-gray-800 mb-4">Your cart is empty</h2>
          <button onClick={() => navigate('/menu')} className="bg-primary-600 text-white px-8 py-3 rounded-lg hover:bg-primary-700 transition">
            Browse Menu
          </button>
        </div>
      </div>
    );
  }

  const subtotal = parseFloat(cart.totalAmount || 0);
  const discountAmount = parseFloat(cart.discountAmount || 0);
  const deliveryFee = 5.00;
  const taxAmount = (subtotal - discountAmount) * 0.08;
  const total = subtotal - discountAmount + deliveryFee + taxAmount;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-805 mb-8">Checkout</h1>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left — Delivery Details */}
          <div className="space-y-5">

            {/* Delivery Address Card */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <BI icon="geo-alt-fill" size={20} className="text-primary-600" />
                  Delivery Address
                </h2>
                {addresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowSavedAddresses(!showSavedAddresses)}
                    className="flex items-center gap-1.5 text-sm text-orange-655 bg-orange-50 px-3 py-1.5 rounded-xl hover:bg-orange-100 transition font-semibold"
                  >
                    <BI icon="geo-alt-fill" size={16} />
                    Saved ({addresses.length})
                    <BI icon="chevron-down" size={16} className={`transition-transform ${showSavedAddresses ? 'rotate-180' : ''}`} />
                  </button>
                )}
              </div>

              {/* Saved addresses dropdown */}
              {showSavedAddresses && (
                <div className="mb-4 bg-orange-50 rounded-xl p-3 border border-orange-200">
                  <p className="text-xs font-bold text-orange-700 mb-2 uppercase tracking-wide">Select a saved address</p>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {addresses.map(addr => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => selectSavedAddress(addr)}
                        className="w-full text-left bg-white rounded-lg p-3 border-2 border-gray-200 hover:border-orange-400 transition flex items-start gap-2"
                      >
                        <BI icon="geo-alt-fill" size={16} className="text-orange-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <span className="text-xs font-bold text-orange-650">{addr.label}</span>
                          {addr.isDefault && <span className="ml-1 text-xs text-green-600">★ Default</span>}
                          <p className="text-xs text-gray-605 mt-0.5">{formatAddress(addr)}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSavedAddresses(false)}
                    className="mt-2 text-xs text-gray-500 hover:text-gray-700 w-full text-center"
                  >
                    Enter manually instead ↓
                  </button>
                </div>
              )}

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      <BI icon="house-fill" size={12} className="inline mr-1" />Flat / House No.
                    </label>
                    <input type="text" value={address.flatNo}
                      onChange={e => setAddress({ ...address, flatNo: e.target.value })}
                      className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                      placeholder="e.g. 4B, Flat 12" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      <BI icon="building" size={12} className="inline mr-1" />Pincode *
                    </label>
                    <input type="text" value={address.pincode}
                      onChange={e => setAddress({ ...address, pincode: e.target.value })}
                      className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                      placeholder="e.g. 560001" maxLength={6} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Street / Area *</label>
                  <input type="text" value={address.street}
                    onChange={e => setAddress({ ...address, street: e.target.value })}
                    className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                    placeholder="e.g. MG Road, Koramangala" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    <BI icon="compass-fill" size={12} className="inline mr-1" />Landmark (Optional)
                  </label>
                  <input type="text" value={address.landmark}
                    onChange={e => setAddress({ ...address, landmark: e.target.value })}
                    className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                    placeholder="e.g. Near City Mall, Opposite Park" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">City *</label>
                  <input type="text" value={address.city}
                    onChange={e => setAddress({ ...address, city: e.target.value })}
                    className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                    placeholder="e.g. Bangalore" required />
                </div>

                {buildFullAddress() && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
                    <p className="font-semibold text-xs text-green-600 mb-1">📍 Delivery to:</p>
                    {buildFullAddress()}
                  </div>
                )}

                {!addresses.find(a => formatAddress(a) === buildFullAddress()) && buildFullAddress() && (
                  <p className="text-xs text-gray-400">
                    💡 Save this address from{' '}
                    <a href="/customer/addresses" className="text-orange-655 font-semibold hover:underline">
                      My Addresses
                    </a>{' '}
                    for faster checkout next time.
                  </p>
                )}
              </div>
            </div>

            {/* Contact */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <BI icon="telephone-fill" size={20} className="text-primary-600" />
                Contact Details
              </h2>
              <input type="tel" value={contactNumber}
                onChange={e => setContactNumber(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="10-digit mobile number" required />
            </div>

            {/* Payment Method */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <BI icon="credit-card-fill" size={20} className="text-primary-600" />
                Payment Method
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { value: 'CASH', label: 'Cash on Delivery', icon: 'cash-coin' },
                  { value: 'CARD', label: 'Card Payment', icon: 'credit-card-2-front-fill' },
                  { value: 'UPI',  label: 'UPI Payment',  icon: 'qr-code-scan' },
                ].map(m => (
                  <label key={m.value}
                    className={`flex flex-col items-center gap-2 p-4 border-2 rounded-xl cursor-pointer transition ${
                      paymentMethod === m.value ? 'border-primary-600 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
                    }`}>
                    <input type="radio" name="paymentMethod" value={m.value}
                      checked={paymentMethod === m.value}
                      onChange={e => setPaymentMethod(e.target.value)} className="sr-only" />
                    <BI icon={m.icon} size={24} className={paymentMethod === m.value ? 'text-primary-600' : 'text-gray-500'} />
                    <span className="text-xs font-semibold text-center text-gray-750">{m.label}</span>
                  </label>
                ))}
              </div>
              {(paymentMethod === 'CARD' || paymentMethod === 'UPI') && (
                <p className="mt-3 text-sm text-blue-600 bg-blue-50 px-3 py-2 rounded-lg">
                  You'll be redirected to the payment page to complete your transaction.
                </p>
              )}
            </div>

            {/* Special Instructions */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <BI icon="journal-text" size={18} className="text-primary-600" />
                Special Instructions
                <span className="text-xs text-gray-400 font-normal">(Optional)</span>
              </h2>
              <textarea value={specialInstructions}
                onChange={e => setSpecialInstructions(e.target.value)}
                rows={2}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g. Ring the bell twice, Leave at door, Extra napkins..." />
            </div>

            {/* Coupon */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <BI icon="tag-fill" size={20} className="text-primary-600" />
                Coupon
              </h2>
              {cart.couponCode ? (
                <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                  <div className="flex items-center gap-3">
                    <BI icon="check-circle-fill" size={20} className="text-green-600" />
                    <div>
                      <p className="font-bold text-green-800 font-mono">{cart.couponCode}</p>
                      <p className="text-sm text-green-600">You save ₹{discountAmount.toFixed(2)}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    disabled={couponLoading}
                    className="text-red-550 hover:text-red-600 p-1 disabled:opacity-60"
                  >
                    <BI icon="x-lg" size={20} />
                  </button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                    placeholder="Enter coupon code"
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent uppercase font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading}
                    className="bg-primary-600 text-white px-5 py-3 rounded-xl hover:bg-primary-700 transition disabled:opacity-60 font-semibold"
                  >
                    {couponLoading ? 'Applying...' : 'Apply'}
                  </button>
                </div>
              )}
            </div>

            <button onClick={handleSubmit} disabled={loading}
              className="w-full bg-primary-600 text-white py-4 rounded-xl hover:bg-primary-700 transition disabled:opacity-60 font-bold text-lg flex items-center justify-center gap-2">
              {loading ? 'Placing Order...' : (
                <>{paymentMethod === 'CASH' ? 'Place Order' : 'Proceed to Payment'}<BI icon="arrow-right" size={20} /></>
              )}
            </button>
          </div>

          {/* Right — Order Summary */}
          <div className="bg-white rounded-xl shadow-md p-6 h-fit sticky top-24">
            <h2 className="text-lg font-bold text-gray-800 mb-5">Order Summary</h2>
            <div className="space-y-3 mb-5">
              {cart.cartItems.map(item => (
                <div key={item.id} className="flex items-center gap-3 pb-3 border-b border-gray-100">
                  <BI icon="pizza" size={24} className="text-orange-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 text-sm truncate">{item.pizzaName}</p>
                    <p className="text-xs text-gray-500">Qty: {item.quantity} × ₹{parseFloat(item.unitPrice).toFixed(2)}</p>
                  </div>
                  <p className="font-bold text-gray-800 text-sm">₹{parseFloat(item.totalPrice).toFixed(2)}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2.5 border-t border-gray-200 pt-4">
              <div className="flex justify-between text-sm text-gray-605">
                <span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-sm text-green-600 font-medium">
                  <span>Coupon Discount</span><span>-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-gray-605">
                <span>Delivery Fee</span><span>₹{deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-605">
                <span>Tax (8%)</span><span>₹{taxAmount.toFixed(2)}</span>
              </div>
              <div className="border-t border-gray-200 pt-3 flex justify-between font-bold text-lg text-gray-800">
                <span>Total</span>
                <span className="text-primary-600">₹{total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
