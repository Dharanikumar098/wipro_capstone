import React, { useState, useEffect } from 'react';
import BI from '../../components/BI';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

// ── Simulated Card Payment Form ──────────────────────────────────────────────
const CardForm = ({ onPay, loading }) => {
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvv: '' });

  const formatCardNumber = (v) =>
    v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

  const formatExpiry = (v) =>
    v.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2');

  const handleSubmit = (e) => {
    e.preventDefault();
    const digits = card.number.replace(/\s/g, '');
    if (digits.length < 16) { toast.error('Enter a valid 16-digit card number'); return; }
    if (!card.name.trim()) { toast.error('Enter cardholder name'); return; }
    if (card.expiry.length < 5) { toast.error('Enter a valid expiry date'); return; }
    if (card.cvv.length < 3) { toast.error('Enter a valid CVV'); return; }
    onPay();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Card Number</label>
        <div className="relative">
          <BI icon="credit-card" size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={card.number}
            onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })}
            className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent tracking-widest"
            placeholder="1234 5678 9012 3456"
            maxLength={19}
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Cardholder Name</label>
        <input
          type="text"
          value={card.name}
          onChange={(e) => setCard({ ...card, name: e.target.value })}
          className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent uppercase"
          placeholder="JOHN DOE"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Expiry Date</label>
          <input
            type="text"
            value={card.expiry}
            onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="MM/YY"
            maxLength={5}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">CVV</label>
          <input
            type="password"
            value={card.cvv}
            onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="•••"
            maxLength={4}
          />
        </div>
      </div>
      <button type="submit" disabled={loading}
        className="w-full bg-gradient-to-r from-primary-600 to-red-600 text-white py-4 rounded-xl font-bold text-lg hover:shadow-lg transition disabled:opacity-60 flex items-center justify-center gap-2">
        {loading ? (
          <><div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />Processing...</>
        ) : (
          <><BI icon="lock-fill" size={20} />Pay Securely</>
        )}
      </button>
    </form>
  );
};

// ── Simulated UPI Form ────────────────────────────────────────────────────────
const UpiForm = ({ onPay, loading }) => {
  const [upiId, setUpiId] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!upiId.includes('@')) { toast.error('Enter a valid UPI ID (e.g. name@upi)'); return; }
    onPay();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">UPI ID</label>
        <div className="relative">
          <BI icon="phone" size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="yourname@upi"
          />
        </div>
        <p className="text-xs text-gray-500 mt-1">e.g. name@okaxis, name@paytm, name@ybl</p>
      </div>

      {/* QR Code simulation */}
      <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center bg-gray-55">
        <div className="w-32 h-32 mx-auto bg-white border border-gray-200 rounded-lg flex items-center justify-center mb-3">
          <div className="grid grid-cols-5 gap-0.5">
            {Array.from({ length: 25 }).map((_, i) => (
              <div key={i} className={`w-4 h-4 rounded-sm ${Math.random() > 0.5 ? 'bg-gray-800' : 'bg-white'}`} />
            ))}
          </div>
        </div>
        <p className="text-sm text-gray-600">Scan with any UPI app</p>
        <p className="text-xs text-gray-400 mt-1">or enter UPI ID above</p>
      </div>

      <button type="submit" disabled={loading}
        className="w-full bg-gradient-to-r from-primary-600 to-red-600 text-white py-4 rounded-xl font-bold text-lg hover:shadow-lg transition disabled:opacity-60 flex items-center justify-center gap-2">
        {loading ? (
          <><div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />Verifying...</>
        ) : (
          <><BI icon="phone" size={20} />Pay via UPI</>
        )}
      </button>
    </form>
  );
};

// ── Main Payment Page ─────────────────────────────────────────────────────────
const Payment = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [step, setStep] = useState('form'); // 'form' | 'processing' | 'success'
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState(null);

  const state = location.state;

  useEffect(() => {
    if (!state?.formData) {
      navigate('/checkout');
    }
  }, []);

  if (!state?.formData) return null;

  const { formData, total } = state;

  const simulatePayment = async () => {
    setLoading(true);
    setStep('processing');

    // Simulate payment gateway delay (2 seconds)
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      const response = await api.post('/api/orders', null, { params: formData });
      setOrderId(response.data.orderNumber || response.data.id);
      setStep('success');
      toast.success('Payment successful! Order placed.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Order placement failed after payment');
      setStep('form');
    } finally {
      setLoading(false);
    }
  };

  // ── Processing Screen ──
  if (step === 'processing') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-12 max-w-sm w-full text-center">
          <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <div className="h-10 w-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Processing Payment</h2>
          <p className="text-gray-505">Please wait while we verify your payment...</p>
          <div className="mt-6 space-y-2">
            {['Connecting to payment gateway', 'Verifying transaction', 'Confirming order'].map((msg, i) => (
              <div key={i} className="flex items-center gap-3 text-sm text-gray-600">
                <div className="w-4 h-4 border-2 border-primary-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                {msg}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Success Screen ──
  if (step === 'success') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-xl p-10 max-w-md w-full text-center">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <BI icon="check-circle-fill" size={56} className="text-green-500" />
          </div>
          <h2 className="text-3xl font-bold text-gray-800 mb-2">Payment Successful!</h2>
          <p className="text-gray-505 mb-2">Your order has been placed successfully.</p>
          {orderId && (
            <p className="text-sm font-medium text-gray-700 bg-gray-100 rounded-lg px-4 py-2 inline-block mb-6">
              Order ID: <span className="text-primary-600 font-bold">{orderId}</span>
            </p>
          )}

          {/* Payment Receipt */}
          <div className="bg-gray-55 rounded-xl p-4 text-left mb-6 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-505">Payment Method</span>
              <span className="font-semibold">{formData.paymentMethod === 'CARD' ? '💳 Card' : '📱 UPI'}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-505">Amount Paid</span>
              <span className="font-bold text-green-600">₹{total?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-505">Status</span>
              <span className="font-semibold text-green-600">✓ Confirmed</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-505">Transaction Time</span>
              <span className="font-semibold">{new Date().toLocaleString()}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigate(`/tracking/${orderId}`)}
              className="flex-1 bg-primary-600 text-white py-3 rounded-xl font-bold hover:bg-primary-700 transition"
            >
              Track Order
            </button>
            <button
              onClick={() => navigate('/customer/orders')}
              className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition"
            >
              My Orders
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Payment Form ──
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <button onClick={() => navigate('/checkout')}
          className="flex items-center gap-2 text-gray-650 hover:text-gray-800 mb-6 transition">
          <BI icon="arrow-left" size={20} />
          Back to Checkout
        </button>

        <h1 className="text-3xl font-bold text-gray-800 mb-8">Complete Payment</h1>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Payment Form */}
          <div className="bg-white rounded-xl shadow-md p-6">
            {/* Security Badge */}
            <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-2 mb-6">
              <BI icon="shield-check" size={20} className="text-green-600" />
              <span className="text-sm text-green-700 font-medium">Secured & Encrypted Payment</span>
            </div>

            <h2 className="text-xl font-bold text-gray-800 mb-6">
              {formData.paymentMethod === 'CARD' ? '💳 Card Payment' : '📱 UPI Payment'}
            </h2>

            {formData.paymentMethod === 'CARD'
              ? <CardForm onPay={simulatePayment} loading={loading} />
              : <UpiForm onPay={simulatePayment} loading={loading} />
            }

            <p className="text-xs text-gray-400 text-center mt-4">
              This is a simulated payment for demonstration purposes only.
            </p>
          </div>

          {/* Order Summary */}
          <div className="bg-white rounded-xl shadow-md p-6 h-fit">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Order Summary</h2>
            <div className="space-y-3 mb-4">
              {state.cart?.cartItems?.map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-2 border-b border-gray-100">
                  <span className="text-2xl">🍕</span>
                  <div className="flex-1">
                    <p className="font-medium text-gray-800 text-sm">{item.pizzaName}</p>
                    <p className="text-xs text-gray-505">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-bold text-gray-800 text-sm">₹{parseFloat(item.totalPrice).toFixed(2)}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-2">
              <div className="flex justify-between text-sm text-gray-605">
                <span>Subtotal</span><span>₹{state.subtotal?.toFixed(2)}</span>
              </div>
              {state.discountAmount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Discount</span><span>-₹{state.discountAmount?.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-gray-655">
                <span>Delivery Fee</span><span>₹{state.deliveryFee?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-605">
                <span>Tax (8%)</span><span>₹{state.taxAmount?.toFixed(2)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-bold text-lg text-gray-800">
                <span>Total</span>
                <span className="text-primary-600">₹{state.total?.toFixed(2)}</span>
              </div>
            </div>
            <div className="mt-4 bg-gray-55 rounded-lg p-3">
              <p className="text-xs text-gray-505"><span className="font-semibold">Delivery to:</span> {formData.deliveryAddress}</p>
              <p className="text-xs text-gray-505 mt-1"><span className="font-semibold">Contact:</span> {formData.contactNumber}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payment;
