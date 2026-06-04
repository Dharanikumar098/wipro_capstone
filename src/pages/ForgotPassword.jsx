import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import BI from '../components/BI';
import api from '../services/api';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [securityQuestion, setSecurityQuestion] = useState('');
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) { toast.error('Please enter your email'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast.error('Please enter a valid email address'); return; }
    setLoading(true);
    try {
      // Dynamic GET request to retrieve the user's security question
      const response = await api.get(`/api/auth/security-question?email=${encodeURIComponent(email)}`);
      setSecurityQuestion(response.data.question);
      setStep(2);
    } catch (error) {
      toast.error(error.userMessage || error.response?.data || 'Email not found');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (!securityAnswer.trim()) { toast.error('Please answer the security question'); return; }
    if (!newPassword) { toast.error('Please enter a new password'); return; }
    if (newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    try {
      await api.post('/api/auth/forgot-password', { email, securityAnswer, newPassword });
      setStep(3);
      toast.success('Password reset successfully');
    } catch (error) {
      toast.error(error.userMessage || error.response?.data || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-50/30 flex items-center justify-center py-12 px-6 selection:bg-orange-500 selection:text-white font-sans">
      <div className="max-w-md w-full">
        {/* Sleek card container with subtle shadow and border */}
        <div className="bg-white rounded-3xl shadow-premium border border-gray-100 p-8 sm:p-10 space-y-8">
          
          {/* Header */}
          <div className="text-center space-y-3">
            <Link to="/" className="inline-flex items-center gap-2 group mb-2 focus:outline-none">
              <div className="w-11 h-11 bg-gradient-to-tr from-orange-500 to-amber-400 rounded-xl flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-300">
                <BI icon="egg-fried" size={24} className="text-white" />
              </div>
              <span className="font-black text-xl tracking-tight text-gray-900">
                SmartPizza <span className="text-orange-500">AI</span>
              </span>
            </Link>
            
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              {step === 1 && 'Reset Password'}
              {step === 2 && 'Security Verification'}
              {step === 3 && 'Success!'}
            </h1>
            <p className="text-gray-500 text-sm max-w-xs mx-auto leading-normal">
              {step === 1 && 'Enter your email address and we will fetch your security verification question.'}
              {step === 2 && 'Answer your security question below to set a new password.'}
              {step === 3 && 'Your password has been successfully reset. You can now login.'}
            </p>
          </div>

          {/* STEP 1: Enter Email */}
          {step === 1 && (
            <form onSubmit={handleEmailSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-700">Email Address</label>
                <div className="relative group">
                  <BI icon="envelope-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                  <input
                    type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 border border-gray-200 rounded-2xl text-sm focus:outline-none transition-all duration-300 input-focus-glow hover:border-gray-300"
                    placeholder="name@example.com"
                  />
                </div>
              </div>
              
              <button type="submit" disabled={loading}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 rounded-2xl transition-all duration-300 disabled:opacity-60 flex items-center justify-center gap-2 text-sm tracking-wide uppercase shadow-lg shadow-orange-500/15 hover:shadow-orange-500/25 hover:-translate-y-0.5 active:translate-y-0">
                {loading ? (
                  <>
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                    <span>Verifying email...</span>
                  </>
                ) : (
                  'Continue'
                )}
              </button>
              
              <div className="text-center pt-2">
                <Link to="/login" className="inline-flex items-center gap-2 text-gray-500 hover:text-orange-500 font-bold text-sm transition-colors">
                  <BI icon="arrow-left" size={16} />
                  Back to Login
                </Link>
              </div>
            </form>
          )}

          {/* STEP 2: Answer Question & Set New Password */}
          {step === 2 && (
            <form onSubmit={handleResetSubmit} className="space-y-5">
              {/* Security Question box */}
              <div className="bg-orange-50/50 border border-orange-100 p-4 rounded-2xl">
                <p className="text-xs font-bold text-orange-800 uppercase tracking-wider mb-1.5">Security Question</p>
                <p className="text-sm text-gray-700 font-semibold">{securityQuestion}</p>
              </div>

              {/* Answer input */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-gray-700">Your Answer</label>
                <div className="relative group">
                  <BI icon="shield-fill-check" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                  <input type="text" value={securityAnswer} onChange={(e) => setSecurityAnswer(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 border border-gray-200 rounded-2xl text-sm focus:outline-none transition-all duration-300 input-focus-glow hover:border-gray-300"
                    placeholder="Enter your security answer" />
                </div>
              </div>

              {/* New Password */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-gray-700">New Password</label>
                <div className="relative group">
                  <BI icon="lock-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 border border-gray-200 rounded-2xl text-sm focus:outline-none transition-all duration-300 input-focus-glow hover:border-gray-300"
                    placeholder="Create a new password" />
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-gray-700">Confirm New Password</label>
                <div className="relative group">
                  <BI icon="lock-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                  <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 border border-gray-200 rounded-2xl text-sm focus:outline-none transition-all duration-300 input-focus-glow hover:border-gray-300"
                    placeholder="Confirm your new password" />
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 rounded-2xl transition-all duration-300 disabled:opacity-60 flex items-center justify-center gap-2 text-sm tracking-wide uppercase shadow-lg shadow-orange-500/15 hover:shadow-orange-500/25 hover:-translate-y-0.5 active:translate-y-0 mt-4">
                {loading ? (
                  <>
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                    <span>Resetting password...</span>
                  </>
                ) : (
                  'Reset Password'
                )}
              </button>
              
              <div className="text-center pt-2">
                <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-2 text-gray-500 hover:text-orange-500 font-bold text-sm transition-colors focus:outline-none">
                  <BI icon="arrow-left" size={16} />
                  Back
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Reset Success */}
          {step === 3 && (
            <div className="text-center space-y-6 py-4">
              <div className="bg-green-50 border border-green-150 rounded-full p-4 w-20 h-20 mx-auto flex items-center justify-center animate-float">
                <BI icon="check-circle-fill" size={48} className="text-green-600" />
              </div>
              <p className="text-gray-600 text-sm leading-relaxed max-w-xs mx-auto">
                Your password has been reset successfully. You can now login with your new password.
              </p>
              <Link to="/login"
                className="inline-block bg-orange-500 hover:bg-orange-600 text-white font-bold px-8 py-3.5 rounded-2xl transition-all duration-300 shadow-lg shadow-orange-500/15 hover:-translate-y-0.5">
                Go to Login
              </Link>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
