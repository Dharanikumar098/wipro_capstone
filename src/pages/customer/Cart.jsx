import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { toast } from 'react-hot-toast';
import BI from '../../components/BI';
import api from '../../services/api';

const Cart = () => {
  const { cart, loading, fetchCart, updateCartItem, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [showCoupons, setShowCoupons] = useState(false);
  const [couponsLoading, setCouponsLoading] = useState(false);

  useEffect(() => {
    fetchCart();
    fetchAvailableCoupons();
  }, []);

  useEffect(() => {
    if (cart?.couponCode) {
      setAppliedCoupon({ code: cart.couponCode, discount: cart.discountAmount || 0 });
    } else {
      setAppliedCoupon(null);
    }
  }, [cart?.couponCode, cart?.discountAmount]);

  const fetchAvailableCoupons = async () => {
    setCouponsLoading(true);
    try {
      const res = await api.get('/api/admin/coupons/available');
      const valid = res.data.filter(c => {
        const notExpired = new Date(c.endDate) >= new Date();
        return c.active && notExpired;
      });
      setAvailableCoupons(valid);
    } catch (error) {
      // silently fail
    } finally {
      setCouponsLoading(false);
    }
  };

  const handleUpdateQuantity = async (cartItemId, currentQuantity, change) => {
    const newQuantity = currentQuantity + change;
    if (newQuantity <= 0) {
      await removeFromCart(cartItemId);
      toast.success('Item removed from cart');
    } else {
      await updateCartItem(cartItemId, newQuantity);
    }
  };

  const handleRemoveItem = async (cartItemId) => {
    await removeFromCart(cartItemId);
    toast.success('Item removed from cart');
  };

  const handleClearCart = async () => {
    await clearCart();
    setAppliedCoupon(null);
    setCouponCode('');
    toast.success('Cart cleared');
  };

  const handleApplyCoupon = async (code) => {
    const codeToApply = (code || couponCode).trim().toUpperCase();
    if (!codeToApply) { toast.error('Please enter a coupon code'); return; }
    setCouponLoading(true);
    try {
      const response = await api.post('/api/cart/apply-coupon', null, {
        params: { couponCode: codeToApply }
      });
      setAppliedCoupon({ code: codeToApply, discount: response.data.discountAmount });
      setCouponCode('');
      setShowCoupons(false);
      await fetchCart();
      toast.success(`Coupon "${codeToApply}" applied!`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid or expired coupon');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = async () => {
    try {
      await api.post('/api/cart/remove-coupon');
    } catch (_) {}
    setAppliedCoupon(null);
    setCouponCode('');
    await fetchCart();
    toast.success('Coupon removed');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!cart || !cart.cartItems || cart.cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <BI icon="bag" size={96} className="text-gray-300 mx-auto mb-6" />
          <h2 className="text-3xl font-bold text-gray-800 mb-4">Your cart is empty</h2>
          <p className="text-gray-655 mb-8">Add some delicious pizzas to get started!</p>
          <Link to="/menu" className="inline-block bg-primary-600 text-white px-8 py-3 rounded-lg hover:bg-primary-700 transition font-semibold">
            Browse Menu
          </Link>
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
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Your Cart</h1>

        {/* Cart Items */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden mb-5">
          {cart.cartItems.map((item) => {
            const isCombo = item.customizations && item.customizations.startsWith('Combo Deal -');
            const comboDiscountPct = isCombo
              ? parseInt(item.customizations.replace('Combo Deal -', '').replace('%', ''))
              : 0;
            const originalUnitPrice = isCombo
              ? parseFloat(item.unitPrice) / (1 - comboDiscountPct / 100)
              : null;

            return (
            <div key={item.id} className="p-5 border-b border-gray-100 last:border-b-0">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gradient-to-br from-orange-100 to-yellow-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <BI icon="pizza" className="text-orange-500" size={32} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-800 truncate">{item.pizzaName}</h3>
                  {isCombo ? (
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs bg-purple-100 text-purple-700 font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <BI icon="gift-fill" size={12} className="text-purple-600" />
                        {item.customizations}
                      </span>
                    </div>
                  ) : item.customizations ? (
                    <p className="text-xs text-gray-500 mt-0.5">{item.customizations}</p>
                  ) : null}
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-primary-600 font-semibold text-sm">₹{parseFloat(item.unitPrice).toFixed(2)} each</p>
                    {isCombo && originalUnitPrice && (
                      <p className="text-xs text-gray-400 line-through">₹{originalUnitPrice.toFixed(2)}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => handleUpdateQuantity(item.id, item.quantity, -1)}
                    className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition">
                    <BI icon="dash-lg" size={14} />
                  </button>
                  <span className="w-8 text-center font-bold text-lg">{item.quantity}</span>
                  <button onClick={() => handleUpdateQuantity(item.id, item.quantity, 1)}
                    className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center hover:bg-primary-700 transition">
                    <BI icon="plus-lg" size={14} />
                  </button>
                </div>
                <div className="text-right min-w-[80px]">
                  <p className="font-bold text-gray-800">₹{parseFloat(item.totalPrice).toFixed(2)}</p>
                  {isCombo && originalUnitPrice && (
                    <p className="text-xs text-green-600 font-semibold">
                      Save ₹{((originalUnitPrice - parseFloat(item.unitPrice)) * item.quantity).toFixed(2)}
                    </p>
                  )}
                </div>
                <button onClick={() => handleRemoveItem(item.id)}
                  className="text-red-400 hover:text-red-600 transition ml-1">
                  <BI icon="trash3" size={16} />
                </button>
              </div>
            </div>
            );
          })}
        </div>

        {/* ── Coupon Section ── */}
        <div className="bg-white rounded-xl shadow-md p-5 mb-5">
          <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center gap-2">
            <BI icon="tag-fill" size={20} className="text-primary-600" />
            Apply Coupon
          </h3>

          {appliedCoupon ? (
            <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-3">
              <div className="flex items-center gap-3">
                <BI icon="check-circle-fill" size={20} className="text-green-600 flex-shrink-0" />
                <div>
                  <p className="font-bold text-green-800 tracking-wider">{appliedCoupon.code}</p>
                  <p className="text-sm text-green-600">
                    You save ₹{parseFloat(discountAmount).toFixed(2)} <BI icon="stars" className="text-yellow-500 ml-1" size={14} />
                  </p>
                </div>
              </div>
              <button onClick={handleRemoveCoupon}
                className="text-red-400 hover:text-red-655 transition p-1">
                <BI icon="x-lg" size={20} />
              </button>
            </div>
          ) : (
            <>
              {/* Manual input */}
              <div className="flex gap-3 mb-4">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                  placeholder="Enter coupon code (e.g. SAVE20)"
                  className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent uppercase placeholder:normal-case font-mono tracking-wider"
                />
                <button onClick={() => handleApplyCoupon()}
                  disabled={couponLoading}
                  className="bg-primary-600 text-white px-6 py-3 rounded-xl hover:bg-primary-700 transition disabled:opacity-60 font-semibold">
                  {couponLoading ? 'Applying...' : 'Apply'}
                </button>
              </div>

              {/* Available Coupons Toggle */}
              {availableCoupons.length > 0 && (
                <div>
                  <button
                    onClick={() => setShowCoupons(!showCoupons)}
                    className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-semibold transition"
                  >
                    <BI icon="lightning-charge-fill" size={16} />
                    {showCoupons ? 'Hide' : 'View'} {availableCoupons.length} available coupon{availableCoupons.length > 1 ? 's' : ''}
                    {showCoupons ? <BI icon="chevron-up" size={16} /> : <BI icon="chevron-down" size={16} />}
                  </button>

                  {showCoupons && (
                    <div className="mt-3 space-y-2">
                      {availableCoupons.map((coupon) => {
                        const meetsMin = subtotal >= parseFloat(coupon.minOrderAmount || 0);
                        const discountLabel = coupon.discountType === 'PERCENTAGE'
                          ? `${coupon.discountValue}% OFF`
                          : `₹${coupon.discountValue} OFF`;
                        const needMore = !meetsMin
                          ? `Add ₹${(parseFloat(coupon.minOrderAmount) - subtotal).toFixed(0)} more`
                          : null;

                        return (
                          <div key={coupon.id}
                            className={`rounded-xl border-2 transition ${
                              meetsMin
                                ? 'border-orange-300 bg-orange-50'
                                : 'border-gray-200 bg-gray-50 opacity-60'
                            }`}>
                            <div className="flex items-center gap-3 p-3">
                              <div className={`flex-shrink-0 px-3 py-2 rounded-lg text-center font-bold ${
                                meetsMin ? 'bg-orange-500 text-white' : 'bg-gray-300 text-gray-650'
                              }`}>
                                <p className="text-sm leading-none">{discountLabel}</p>
                              </div>

                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-gray-800 font-mono text-sm tracking-wider">{coupon.code}</p>
                                <p className="text-xs text-gray-505 mt-0.5 truncate">{coupon.description}</p>
                                {needMore ? (
                                  <p className="text-xs text-red-655 font-medium mt-0.5">{needMore} to unlock</p>
                                ) : (
                                  <p className="text-xs text-green-600 font-medium mt-0.5">✓ Eligible — min order ₹{parseFloat(coupon.minOrderAmount).toFixed(0)}</p>
                                )}
                              </div>

                              <button
                                onClick={() => meetsMin && handleApplyCoupon(coupon.code)}
                                disabled={!meetsMin || couponLoading}
                                className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-bold transition ${
                                  meetsMin
                                    ? 'bg-orange-500 text-white hover:bg-orange-655'
                                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                }`}>
                                {couponLoading ? '...' : 'Apply'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {!couponsLoading && availableCoupons.length === 0 && (
                <p className="text-xs text-gray-400 mt-2">No active coupons available right now.</p>
              )}
            </>
          )}
        </div>

        {/* Order Summary */}
        <div className="bg-white rounded-xl shadow-md p-5 mb-5">
          <h3 className="text-base font-bold text-gray-800 mb-4">Order Summary</h3>
          <div className="space-y-3">
            {(() => {
              const comboSavings = cart.cartItems.reduce((total, item) => {
                if (item.customizations && item.customizations.startsWith('Combo Deal -')) {
                  const pct = parseInt(item.customizations.replace('Combo Deal -', '').replace('%', ''));
                  const originalUnit = parseFloat(item.unitPrice) / (1 - pct / 100);
                  return total + (originalUnit - parseFloat(item.unitPrice)) * item.quantity;
                }
                return total;
              }, 0);
              return comboSavings > 0 ? (
                <div className="flex justify-between text-purple-650 font-semibold text-sm bg-purple-50 rounded-lg px-3 py-2 items-center">
                  <span className="flex items-center gap-1.5"><BI icon="gift-fill" size={14} className="text-purple-600" /> Combo Discount</span>
                  <span>-₹{comboSavings.toFixed(2)}</span>
                </div>
              ) : null;
            })()}
            <div className="flex justify-between text-gray-655 text-sm">
              <span>Subtotal ({cart.cartItems.length} item{cart.cartItems.length > 1 ? 's' : ''})</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-green-600 font-semibold text-sm">
                <span>Coupon Discount</span>
                <span>-₹{discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-655 text-sm">
              <span>Delivery Fee</span>
              <span>₹{deliveryFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-655 text-sm">
              <span>Tax (8%)</span>
              <span>₹{taxAmount.toFixed(2)}</span>
            </div>
            <div className="border-t border-gray-200 pt-3 flex justify-between text-xl font-bold text-gray-800">
              <span>Total</span>
              <span className="text-primary-600">₹{total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <button onClick={handleClearCart}
            className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl hover:bg-gray-300 transition font-semibold">
            Clear Cart
          </button>
          <button onClick={() => navigate('/checkout')}
            className="flex-1 bg-primary-600 text-white py-3 rounded-xl hover:bg-primary-700 transition font-semibold flex items-center justify-center gap-2">
            Proceed to Checkout
            <BI icon="arrow-right" size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Cart;
