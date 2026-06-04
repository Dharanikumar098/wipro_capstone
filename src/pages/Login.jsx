import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import BI from '../components/BI';

const validate = (email, password) => {
  const e = {};
  if (!email.trim()) e.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email';
  if (!password) e.password = 'Password is required';
  else if (password.length < 6) e.password = 'At least 6 characters';
  return e;
};

const Login = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    if (errors[name]) setErrors(er => ({ ...er, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate(form.email, form.password);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setLoading(true);
    try {
      const res = await login(form.email, form.password);
      toast.success('Welcome back to SmartPizza AI!');
      if (res.role === 'ADMIN') navigate('/admin');
      else if (res.role === 'DELIVERY') navigate('/delivery');
      else navigate('/menu');
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid email or password';
      toast.error(msg);
      setErrors({ form: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex selection:bg-orange-500 selection:text-white bg-gray-50 font-outfit">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gray-950">
        <div className="absolute inset-0 bg-dot-pattern-dark opacity-30 pointer-events-none z-0" />
        <div className="absolute top-1/4 right-0 w-[500px] h-[500px] bg-gradient-to-br from-orange-500/20 to-red-600/15 rounded-full blur-3xl z-0 pointer-events-none animate-pulse-slow" />
        <div className="absolute bottom-12 left-12 w-[350px] h-[350px] bg-amber-500/10 rounded-full blur-3xl z-0 pointer-events-none" />
        <div
          className="absolute inset-0 z-0 bg-cover bg-center opacity-40 scale-105 animate-pulse-slow"
          style={{ backgroundImage: `url('https://images.unsplash.com/photo-1513104890138-7c749659a591?w=900&q=80')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-orange-950/80 via-gray-950/95 to-transparent z-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-transparent z-0" />

        <div className="relative z-10 flex flex-col justify-between p-16 w-full text-white">
          <Link to="/" className="flex items-center gap-3 self-start group">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 via-red-500 to-amber-400 rounded-xl flex items-center justify-center text-xl shadow-lg ring-2 ring-white/10 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
              <BI icon="egg-fried" size={20} className="text-white" />
            </div>
            <div>
              <span className="font-black text-xl tracking-tight">SmartPizza</span>
              <span className="text-orange-400 font-black text-xl text-glow-orange"> AI</span>
            </div>
          </Link>

          <div className="my-auto max-w-md space-y-8">
            <div className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-black uppercase tracking-widest px-4 py-2.5 rounded-full backdrop-blur-md animate-float">
              <BI icon="stars" size={14} />
              Smart Pizza Ordering
            </div>

            <h2 className="text-5xl sm:text-6xl font-black leading-tight tracking-tight text-white">
              Welcome<br />
              Back!
            </h2>

            <p className="text-gray-300 text-lg leading-relaxed font-medium">
              Log in to continue enjoying delicious AI-recommended pizzas, custom combo offers, and real-time delivery updates.
            </p>

            <div className="glass-card-dark p-6 rounded-3xl shadow-2xl relative border border-white/10 overflow-hidden group hover:border-orange-500/30 transition-all duration-500">
              <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/10 rounded-full blur-xl pointer-events-none group-hover:bg-orange-500/25 transition-all duration-500" />
              <p className="text-gray-200 text-sm italic leading-relaxed font-medium relative z-10">
                "The AI suggestions are so convenient. It is like the app knows exactly what pizza I want before I even order!"
              </p>
              <div className="flex items-center justify-between mt-5 relative z-10">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map(i => (
                    <BI key={i} icon="star-fill" size={12} className="text-amber-400 orange-glow" />
                  ))}
                </div>
                <span className="text-[10px] bg-white/10 text-orange-400 font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Verified customer
                </span>
              </div>
              <p className="text-xs font-black text-white mt-3">— Priya S., Gourmet Enthusiast</p>
            </div>
          </div>

          <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">© 2024 SmartPizza AI. All rights reserved.</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center bg-gray-50/50 px-6 sm:px-16 py-12 relative z-10">
        <div className="absolute inset-0 bg-dot-pattern opacity-60 pointer-events-none z-0" />
        <div className="w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 shadow-premium border border-gray-100 space-y-8 relative z-10 hover-card-border">
          <Link to="/" className="flex items-center gap-2.5 lg:hidden mb-2 group">
            <div className="w-10 h-10 bg-gradient-to-tr from-orange-500 to-amber-400 rounded-xl flex items-center justify-center text-xl shadow-md group-hover:scale-105 transition-transform duration-300">
              <BI icon="egg-fried" size={20} className="text-white" />
            </div>
            <span className="font-black text-xl tracking-tight text-gray-900">
              SmartPizza <span className="text-orange-500">AI</span>
            </span>
          </Link>

          <div className="space-y-1.5">
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Log in</h1>
            <p className="text-gray-400 text-sm font-medium">Welcome back! Please enter your credentials below.</p>
          </div>

          {errors.form && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-250 rounded-2xl px-5 py-4 transition-all">
              <BI icon="exclamation-circle-fill" size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 leading-normal font-bold">{errors.form}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <div className="space-y-2">
              <label className="block text-sm font-extrabold text-gray-700 uppercase tracking-wider">Email Address</label>
              <div className="relative group">
                <BI icon="envelope-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  autoComplete="email"
                  className={`w-full pl-12 pr-4 py-3.5 border rounded-2xl text-sm focus:outline-none transition-all duration-300 input-focus-glow ${
                    errors.email ? 'border-red-400 focus:ring-red-150 bg-red-50/50' : 'border-gray-250 hover:border-gray-300'
                  }`}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-650 flex items-center gap-1.5 font-bold">
                  <BI icon="exclamation-circle-fill" size={12} />
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-extrabold text-gray-700 uppercase tracking-wider">Password</label>
                <Link to="/forgot-password" className="text-xs text-orange-500 hover:text-orange-650 font-black transition-colors">
                  Forgot Password?
                </Link>
              </div>
              <div className="relative group">
                <BI icon="lock-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                <input
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className={`w-full pl-12 pr-12 py-3.5 border rounded-2xl text-sm focus:outline-none transition-all duration-300 input-focus-glow ${
                    errors.password ? 'border-red-400 focus:ring-red-150 bg-red-50/50' : 'border-gray-250 hover:border-gray-300'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-650 transition-colors focus:outline-none"
                >
                  {showPass ? <BI icon="eye-slash-fill" size={18} /> : <BI icon="eye-fill" size={18} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-650 flex items-center gap-1.5 font-bold">
                  <BI icon="exclamation-circle-fill" size={12} />
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-650 text-white font-black py-4 rounded-2xl transition-all duration-300 disabled:opacity-60 flex items-center justify-center gap-2 text-xs tracking-widest uppercase shadow-lg shadow-orange-500/15 hover:shadow-orange-500/25 hover:-translate-y-0.5 active:translate-y-0 hover:scale-[1.03] active:scale-100"
            >
              {loading ? (
                <>
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Logging in...</span>
                </>
              ) : (
                'Login'
              )}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 pt-2 font-medium">
            Don't have an account?{' '}
            <Link to="/register" className="text-orange-500 hover:text-orange-650 font-black transition-colors">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
