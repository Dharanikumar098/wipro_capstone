import React, { useState } from 'react';
import BI from '../components/BI';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';

const validateStep = (currentStep, form) => {
  const e = {};
  if (currentStep === 1) {
    if (!form.fullName.trim())                                    e.fullName        = 'Full name is required';
    else if (form.fullName.trim().length < 2)                    e.fullName        = 'At least 2 characters';
    if (!form.username.trim())                                    e.username        = 'Username is required';
    else if (form.username.length < 3)                           e.username        = 'At least 3 characters';
    else if (!/^[a-zA-Z0-9_]+$/.test(form.username))            e.username        = 'Letters, numbers, _ only';
    if (!form.phoneNumber.trim())                                 e.phoneNumber     = 'Phone number is required';
    else if (!/^\d{10}$/.test(form.phoneNumber))                 e.phoneNumber     = 'Enter a valid 10-digit number';
  }
  if (currentStep === 2) {
    if (!form.email.trim())                                       e.email           = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))   e.email           = 'Enter a valid email';
    if (!form.password)                                           e.password        = 'Password is required';
    else if (form.password.length < 6)                           e.password        = 'At least 6 characters';
    else if (!/(?=.*[A-Za-z])(?=.*\d)/.test(form.password))    e.password        = 'Include a letter and a number';
    if (!form.confirmPassword)                                    e.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword)             e.confirmPassword = 'Passwords do not match';
  }
  if (currentStep === 4) {
    if (!form.securityAnswer.trim())                              e.securityAnswer  = 'Security answer is required';
    if (!form.agreed)                                             e.agreed          = 'Please agree to the terms';
  }
  return e;
};

const getStrength = (p) => {
  if (!p) return { score: 0, label: '', color: '' };
  let s = 0;
  if (p.length >= 6)           s++;
  if (p.length >= 10)          s++;
  if (/[A-Z]/.test(p))         s++;
  if (/\d/.test(p))             s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  if (s <= 1) return { score: s, label: 'Weak',   color: 'bg-red-500'    };
  if (s <= 3) return { score: s, label: 'Fair',   color: 'bg-yellow-500' };
  return             { score: s, label: 'Strong', color: 'bg-green-500'  };
};

const SECURITY_QUESTIONS = [
  "What is your pet's name?",
  "What city were you born in?",
  "What is your mother's maiden name?",
  "What was your first car?",
  "What is your favorite color?",
];

const Register = () => {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    fullName: '', username: '', email: '', phoneNumber: '',
    password: '', confirmPassword: '',
    securityQuestion: SECURITY_QUESTIONS[0], securityAnswer: '',
    role: 'CUSTOMER', agreed: false,
  });
  const [errors, setErrors]     = useState({});
  const [showPass, setShowPass] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [loading, setLoading]   = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;
    setForm(f => ({ ...f, [name]: val }));
    if (errors[name]) setErrors(er => ({ ...er, [name]: '' }));
  };

  const handleNext = () => {
    const errs = validateStep(step, form);
    if (Object.keys(errs).length) {
      setErrors(errs);
      // Generate individual toast warnings for the current step errors
      Object.values(errs).forEach(err => toast.error(err));
      return;
    }
    setErrors({});
    setStep(s => s + 1);
  };

  const handleBack = () => {
    setErrors({});
    setStep(s => s - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateStep(4, form);
    if (Object.keys(errs).length) {
      setErrors(errs);
      Object.values(errs).forEach(err => toast.error(err));
      return;
    }
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created successfully! Please sign in.');
      navigate('/login');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please try again.';
      toast.error(msg);
      setErrors({ form: msg });
    } finally { setLoading(false); }
  };

  const strength = getStrength(form.password);

  const inputCls = (name) =>
    `w-full pl-12 pr-4 py-3.5 border rounded-2xl text-sm focus:outline-none transition-all duration-300 input-focus-glow ${
      errors[name] ? 'border-red-400 focus:ring-red-100 bg-red-50/50' : 'border-gray-250 hover:border-gray-300'
    }`;

  return (
    <div className="min-h-screen flex selection:bg-orange-500 selection:text-white bg-gray-50 font-outfit">

      {/* ── Left Side: Brand & Visual Panel ── */}
      <div className="hidden lg:flex lg:w-5/12 relative overflow-hidden bg-gray-950">
        
        {/* Subtle grid pattern background */}
        <div className="absolute inset-0 bg-dot-pattern-dark opacity-30 pointer-events-none z-0" />

        {/* Glowing background blobs */}
        <div className="absolute top-1/4 right-0 w-[450px] h-[450px] bg-gradient-to-br from-orange-500/15 to-red-600/15 rounded-full blur-3xl z-0 pointer-events-none animate-pulse-slow"/>
        <div className="absolute bottom-10 left-10 w-[300px] h-[300px] bg-amber-500/10 rounded-full blur-3xl z-0 pointer-events-none"/>

        {/* Background image with slow zoom */}
        <div className="absolute inset-0 z-0 bg-cover bg-center opacity-40 scale-105 animate-pulse-slow"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=900&q=80')`,
          }}/>
        
        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-br from-orange-950/80 via-gray-950/95 to-transparent z-0"/>
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-transparent z-0"/>

        {/* Content Container */}
        <div className="relative z-10 flex flex-col justify-between p-16 w-full text-white">
          {/* Logo Header */}
          <Link to="/" className="flex items-center gap-3 self-start group">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 via-red-500 to-amber-400 rounded-xl flex items-center justify-center text-xl shadow-lg ring-2 ring-white/10 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
              <BI icon="egg-fried" size={20} className="text-white" />
            </div>
            <div>
              <span className="font-black text-xl tracking-tight">SmartPizza</span>
              <span className="text-orange-400 font-black text-xl text-glow-orange"> AI</span>
            </div>
          </Link>

          {/* Brand Bullet points */}
          <div className="my-auto max-w-sm space-y-6">
            <div className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-black uppercase tracking-widest px-4 py-2.5 rounded-full backdrop-blur-md animate-float">
              <BI icon="stars" size={14}/>
              Smart Pizza Ordering
            </div>
            
            <h2 className="text-4xl sm:text-5xl font-black leading-tight tracking-tight text-white">
              Join<br/>SmartPizza!
            </h2>
            
            <p className="text-gray-300 text-base leading-relaxed font-medium">
              Create an account today and enjoy a personalized AI ordering system, real-time tracking, and exclusive combo deals.
            </p>

            <div className="glass-card-dark p-6 rounded-3xl border border-white/10 shadow-2xl space-y-4">
              {[
                { icon: 'gift-fill', text: 'Exclusive deals & custom combo recommendations' },
                { icon: 'stars', text: 'AI personalized taste matches' },
                { icon: 'egg-fried', text: 'Build & customize pizzas with interactive topping previews' },
                { icon: 'clock-history', text: 'Real-time tracking of preparation & dispatch status' },
              ].map(f => (
                <div key={f.text} className="flex items-start gap-3.5 text-gray-200">
                  <div className="mt-0.5 text-orange-400 flex-shrink-0">
                    <BI icon={f.icon} size={15}/>
                  </div>
                  <span className="text-sm font-medium leading-relaxed">{f.text}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">© 2024 SmartPizza AI. All rights reserved.</p>
        </div>
      </div>

      {/* ── Right Side: Elevated Form Container ── */}
      <div className="flex-1 flex items-center justify-center bg-gray-50/50 px-6 sm:px-16 py-12 relative overflow-y-auto relative">
        <div className="absolute inset-0 bg-dot-pattern opacity-60 pointer-events-none z-0" />
        
        {/* Elevated Form Card (Spacious Layout) */}
        <div className="w-full max-w-xl bg-white rounded-3xl p-8 sm:p-10 shadow-premium border border-gray-100 space-y-8 my-auto relative z-10 hover-card-border">
          
          {/* Logo visible only on mobile */}
          <Link to="/" className="flex items-center gap-2.5 lg:hidden mb-2 group">
            <div className="w-10 h-10 bg-gradient-to-tr from-orange-500 to-amber-400 rounded-xl flex items-center justify-center text-xl shadow-md group-hover:scale-105 transition-transform duration-300">
              <BI icon="egg-fried" size={20} className="text-white" />
            </div>
            <span className="font-black text-xl tracking-tight text-gray-900">
              SmartPizza <span className="text-orange-500">AI</span>
            </span>
          </Link>

          <div className="space-y-2">
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Create your account</h1>
            
            {/* Step Wizard indicator */}
            <div className="flex items-center justify-between gap-2 pt-4 pb-2">
              {[
                { number: 1, label: 'Profile' },
                { number: 2, label: 'Auth' },
                { number: 3, label: 'Role' },
                { number: 4, label: 'Security' }
              ].map(s => (
                <div key={s.number} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all duration-300 ${
                    step === s.number
                      ? 'bg-orange-500 text-white ring-4 ring-orange-100 shadow-md shadow-orange-500/25 scale-110'
                      : step > s.number
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-150 text-gray-400'
                  }`}>
                    {step > s.number ? <BI icon="check-lg" size={13}/> : s.number}
                  </div>
                  <span className={`text-[10px] uppercase tracking-wider font-extrabold transition-colors duration-300 ${
                    step === s.number ? 'text-orange-650' : step > s.number ? 'text-green-650' : 'text-gray-400'
                  }`}>
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Error Alert */}
          {errors.form && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-250 rounded-2xl px-5 py-4 transition-all">
              <BI icon="exclamation-circle-fill" size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 leading-normal font-medium">{errors.form}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            
            {/* Step 1: Personal Details */}
            {step === 1 && (
              <div className="space-y-5 animate-float-micro">
                <div className="border-b border-gray-150 pb-2 flex items-center gap-2">
                  <BI icon="person-circle" size={18} className="text-gray-400" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">1. Personal Profile Details</h3>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider">Full Name</label>
                  <div className="relative group">
                    <BI icon="person-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                    <input type="text" name="fullName" value={form.fullName} onChange={handleChange}
                      placeholder="John Doe" className={inputCls('fullName')}/>
                  </div>
                  {errors.fullName && <p className="mt-1.5 text-xs text-red-650 flex items-center gap-1.5 font-bold"><BI icon="exclamation-circle-fill" size={12}/>{errors.fullName}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider">Username</label>
                    <div className="relative group">
                      <BI icon="person-badge-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                      <input type="text" name="username" value={form.username} onChange={handleChange}
                        placeholder="johndoe" className={inputCls('username')}/>
                    </div>
                    {errors.username && <p className="mt-1.5 text-xs text-red-650 flex items-center gap-1.5 font-bold"><BI icon="exclamation-circle-fill" size={12}/>{errors.username}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider">Phone Number</label>
                    <div className="relative group">
                      <BI icon="telephone-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                      <input type="tel" name="phoneNumber" value={form.phoneNumber} onChange={handleChange}
                        placeholder="9876543210" className={inputCls('phoneNumber')}/>
                    </div>
                    {errors.phoneNumber && <p className="mt-1.5 text-xs text-red-650 flex items-center gap-1.5 font-bold"><BI icon="exclamation-circle-fill" size={12}/>{errors.phoneNumber}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Credentials */}
            {step === 2 && (
              <div className="space-y-5 animate-float-micro">
                <div className="border-b border-gray-150 pb-2 flex items-center gap-2">
                  <BI icon="key-fill" size={18} className="text-gray-400" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">2. Authentication Credentials</h3>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider">Email Address</label>
                  <div className="relative group">
                    <BI icon="envelope-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                    <input type="email" name="email" value={form.email} onChange={handleChange}
                      placeholder="name@example.com" className={inputCls('email')}/>
                  </div>
                  {errors.email && <p className="mt-1.5 text-xs text-red-650 flex items-center gap-1.5 font-bold"><BI icon="exclamation-circle-fill" size={12}/>{errors.email}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider">Password</label>
                    <div className="relative group">
                      <BI icon="lock-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                      <input type={showPass ? 'text' : 'password'} name="password" value={form.password}
                        onChange={handleChange} placeholder="Create password"
                        className={`${inputCls('password')} pr-12`}/>
                      <button type="button" onClick={() => setShowPass(s => !s)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-650 transition-colors focus:outline-none">
                        {showPass ? <BI icon="eye-slash-fill" size={16}/> : <BI icon="eye-fill" size={16}/>}
                      </button>
                    </div>
                    {errors.password && <p className="mt-1.5 text-xs text-red-650 flex items-center gap-1.5 font-bold"><BI icon="exclamation-circle-fill" size={12}/>{errors.password}</p>}
                    
                    {/* Strength Bar */}
                    {form.password && !errors.password && (
                      <div className="mt-2 space-y-1">
                        <div className="flex gap-1">
                          {[1,2,3,4,5].map(i => (
                            <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= strength.score ? strength.color : 'bg-gray-150'}`}/>
                          ))}
                        </div>
                        <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                          <span>Strength:</span>
                          <span className={strength.score <= 1 ? 'text-red-500' : strength.score <= 3 ? 'text-yellow-500' : 'text-green-500'}>{strength.label}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider">Confirm Password</label>
                    <div className="relative group">
                      <BI icon="lock-fill" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500" />
                      <input type={showConf ? 'text' : 'password'} name="confirmPassword" value={form.confirmPassword}
                        onChange={handleChange} placeholder="Confirm password"
                        className={`${inputCls('confirmPassword')} pr-12`}/>
                      <button type="button" onClick={() => setShowConf(s => !s)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-650 transition-colors focus:outline-none">
                        {showConf ? <BI icon="eye-slash-fill" size={16}/> : <BI icon="eye-fill" size={16}/>}
                      </button>
                    </div>
                    {errors.confirmPassword && <p className="mt-1.5 text-xs text-red-650 flex items-center gap-1.5 font-bold"><BI icon="exclamation-circle-fill" size={12}/>{errors.confirmPassword}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Account Type / Role */}
            {step === 3 && (
              <div className="space-y-5 animate-float-micro">
                <div className="border-b border-gray-150 pb-2 flex items-center gap-2">
                  <BI icon="egg-fried" size={18} className="text-gray-400" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">3. Select Account Role</h3>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {[
                    { value: 'CUSTOMER', label: 'Customer', icon: 'cart3', desc: 'Order pizzas, save combos, track deliveries' },
                    { value: 'DELIVERY', label: 'Delivery', icon: 'truck', desc: 'Deliver hot meals, manage routes, earn pay' },
                    { value: 'ADMIN',    label: 'Admin',    icon: 'gear-fill', desc: 'Manage system, configure coupons, pizzas' },
                  ].map(r => (
                    <label key={r.value}
                      className={`flex flex-col items-center justify-center p-4.5 border-2 rounded-2xl cursor-pointer transition-all duration-300 select-none text-center relative ${
                        form.role === r.value
                          ? 'border-orange-500 bg-orange-50/40 text-orange-700 ring-4 ring-orange-50 shadow-md scale-105'
                          : 'border-gray-250 text-gray-500 hover:border-orange-300 hover:bg-gray-50/20'
                      }`}>
                      <input type="radio" name="role" value={r.value}
                        checked={form.role === r.value} onChange={handleChange} className="sr-only"/>
                      
                      {/* Selection dot */}
                      {form.role === r.value && (
                        <div className="absolute top-2.5 right-2.5 w-4 h-4 bg-orange-500 text-white rounded-full flex items-center justify-center text-[10px] shadow-sm animate-pulse-slow">
                          ✓
                        </div>
                      )}
                      
                      <BI icon={r.icon} size={28} className="mb-2 text-gray-500" />
                      <span className="text-sm font-black tracking-tight">{r.label}</span>
                      <span className="text-[10px] text-gray-400 font-bold mt-1.5 leading-normal hidden sm:block">{r.desc}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Step 4: Security Verification */}
            {step === 4 && (
              <div className="space-y-5 animate-float-micro">
                <div className="border-b border-gray-150 pb-2 flex items-center gap-2">
                  <BI icon="shield-lock-fill" size={18} className="text-gray-400" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">4. Security Verification</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider">Security Question</label>
                    <select name="securityQuestion" value={form.securityQuestion} onChange={handleChange}
                      className="w-full px-4 py-3.5 border border-gray-250 rounded-2xl text-sm focus:outline-none transition-all duration-300 focus:border-orange-400 focus:ring-2 focus:ring-orange-100 bg-white cursor-pointer hover:border-gray-300 font-medium">
                      {SECURITY_QUESTIONS.map(q => <option key={q} value={q}>{q}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider">Answer</label>
                    <div className="relative group">
                      <BI icon="shield-fill-check" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-orange-500"/>
                      <input type="text" name="securityAnswer" value={form.securityAnswer}
                        onChange={handleChange} placeholder="Your secret answer" className={inputCls('securityAnswer')}/>
                    </div>
                    {errors.securityAnswer && <p className="mt-1.5 text-xs text-red-650 flex items-center gap-1.5 font-bold"><BI icon="exclamation-circle-fill" size={12}/>{errors.securityAnswer}</p>}
                  </div>
                </div>

                {/* Terms */}
                <div className="pt-2">
                  <label className="flex items-start gap-3 cursor-pointer group select-none">
                    <input type="checkbox" name="agreed" checked={form.agreed} onChange={handleChange}
                      className="mt-1 w-4 h-4 text-orange-500 border-gray-300 rounded focus:ring-orange-400/30 cursor-pointer"/>
                    <span className="text-sm text-gray-600 leading-snug font-medium">
                      I agree to the{' '}
                      <span className="text-orange-500 font-black hover:underline transition-all">Terms of Service</span>
                      {' '}and{' '}
                      <span className="text-orange-500 font-black hover:underline transition-all">Privacy Policy</span>
                    </span>
                  </label>
                  {errors.agreed && <p className="mt-1.5 text-xs text-red-650 flex items-center gap-1.5 font-bold"><BI icon="exclamation-circle-fill" size={12}/>{errors.agreed}</p>}
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex gap-4 pt-4 border-t border-gray-150">
              {step > 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex-1 border border-gray-250 hover:bg-gray-50 text-gray-700 font-extrabold py-3.5 rounded-2xl text-xs tracking-wider uppercase transition-all duration-300 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-100"
                >
                  <BI icon="chevron-left" size={14}/> Back
                </button>
              )}
              
              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 bg-gray-900 hover:bg-gray-800 text-white font-extrabold py-3.5 rounded-2xl text-xs tracking-wider uppercase transition-all duration-300 flex items-center justify-center gap-2 hover:shadow-lg hover:scale-[1.02] active:scale-100"
                >
                  Continue <BI icon="chevron-right" size={14}/>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-650 hover:to-red-600 text-white font-black py-3.5 rounded-2xl transition-all duration-300 disabled:opacity-60 flex items-center justify-center gap-2 text-xs tracking-widest uppercase shadow-lg shadow-orange-500/15 hover:shadow-orange-500/25 hover:scale-[1.02] active:scale-100"
                >
                  {loading ? (
                    <>
                      <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                      <span>Registering...</span>
                    </>
                  ) : (
                    'Register Now'
                  )}
                </button>
              )}
            </div>
          </form>



          {/* Redirect */}
          <p className="text-center text-sm text-gray-500 pt-2 font-medium">
            Already have an account?{' '}
            <Link to="/login" className="text-orange-500 hover:text-orange-650 font-black transition-colors">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
