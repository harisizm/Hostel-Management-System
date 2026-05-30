import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Home, 
  ShieldAlert, 
  Lock, 
  Mail, 
  User, 
  Phone, 
  MapPin, 
  Award, 
  Users, 
  ArrowLeft, 
  CheckCircle2, 
  ShieldCheck, 
  HelpCircle,
  Eye,
  EyeOff
} from 'lucide-react';

/**
 * SmartSelect Component
 * Renders an intelligent dropdown with pre-populated options and a "Custom..." override.
 * Selecting "Custom..." dynamically displays a text input to save clicks and allow arbitrary inputs.
 */
const SmartSelect = ({ label, options, value, onChange, placeholder, required = true }) => {
  const [isCustom, setIsCustom] = useState(false);
  const [customValue, setCustomValue] = useState('');

  // Handle dropdown selection change
  const handleSelectChange = (e) => {
    const val = e.target.value;
    if (val === 'custom') {
      setIsCustom(true);
      onChange('');
    } else {
      setIsCustom(false);
      onChange(val);
    }
  };

  // Handle manual typing for custom entries
  const handleCustomTextChange = (e) => {
    const val = e.target.value;
    setCustomValue(val);
    onChange(val);
  };

  // Swap back to select dropdown
  const handleBackToSelect = () => {
    setIsCustom(false);
    onChange(options[0] || '');
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-350 uppercase tracking-wider">
        {label}
        {required ? (
          <span className="text-rose-500 font-bold ml-1">*</span>
        ) : (
          <span className="text-slate-500 text-[10px] lowercase italic font-normal ml-1">(optional)</span>
        )}
      </label>
      {!isCustom ? (
        <select
          required={required}
          value={value}
          onChange={handleSelectChange}
          className="w-full px-4 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all text-sm cursor-pointer"
        >
          <option value="" disabled>{placeholder || 'Select option'}</option>
          {options.map((opt, idx) => (
            <option key={idx} value={opt} className="bg-slate-900">{opt}</option>
          ))}
          <option value="custom" className="bg-slate-900 text-brand-400 font-bold">Custom Option...</option>
        </select>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            required={required}
            value={customValue}
            placeholder={`Enter custom ${label.toLowerCase()}`}
            onChange={handleCustomTextChange}
            className="flex-1 px-4 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all text-sm"
          />
          <button
            type="button"
            onClick={handleBackToSelect}
            className="px-3 bg-slate-750 hover:bg-slate-700 border border-slate-600 rounded-xl text-xs font-bold transition-all text-slate-300"
          >
            Select List
          </button>
        </div>
      )}
    </div>
  );
};

const Login = ({ isAdmin = false }) => {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  // Control card displays: 'login' | 'signup' | 'forgot' | 'reset'
  const [viewMode, setViewMode] = useState('login');
  
  // React state variables
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Password visibility states
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // --- SIGNUP WIZARD STATES ---
  // Reduced to 2-step simplified process
  const [signupStep, setSignupStep] = useState(1);
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    password: '',
    gender: 'male',
    registrationNo: '', // Set as empty, backend will resolve this as a safe unique NULL
    cnic: '',
    phone: '',
    department: 'N/A',
    degreeProgram: 'N/A',
    semester: '1',
    guardianName: '',
    guardianPhone: '',
    permanentAddress: '',
    bloodGroup: 'B+'
  });

  // Smart options configurations
  const genderOptions = ['male', 'female'];
  const bloodOptions = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  // --- FORGOT PASSWORD STATES ---
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [checkStatusLoading, setCheckStatusLoading] = useState(false);
  const [requestStatus, setRequestStatus] = useState(null); // 'pending' | 'approved' | 'rejected' | 'completed' | 'none'

  // Sync reset email if forgot email was typed
  useEffect(() => {
    if (forgotEmail) {
      setResetEmail(forgotEmail);
    }
  }, [forgotEmail]);

  // Sign In Handler
  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const expectedRole = isAdmin ? 'manager' : 'student';
    const res = await login(email, password, expectedRole);
    setSubmitting(false);

    if (res.success) {
      navigate('/dashboard');
    } else {
      setError(res.error || 'Invalid email or password.');
    }
  };

  // Sign Up / Registration Handler
  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      ...regForm,
      role: 'student'
    };

    const res = await register(payload);
    setSubmitting(false);

    if (res.success) {
      setSuccessMsg('Account created successfully! Logging you in...');
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    } else {
      setError(res.error || 'Registration failed. Please verify your entries.');
    }
  };

  // Lodge Forgot Password Request
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });
      const data = await response.json();
      setSubmitting(false);

      if (data.success) {
        setSuccessMsg(data.message);
        if (data.approved) {
          setRequestStatus('approved');
        } else {
          setRequestStatus('pending');
        }
      } else {
        setError(data.error || 'Failed to lodge request.');
      }
    } catch (err) {
      setSubmitting(false);
      setError('Connection failure to server.');
    }
  };

  // Check reset status manually
  const checkRequestStatusApi = async () => {
    if (!resetEmail) {
      setError('Please provide your email address first.');
      return;
    }
    setError('');
    setSuccessMsg('');
    setCheckStatusLoading(true);

    try {
      const response = await fetch('/api/auth/check-reset-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail })
      });
      const data = await response.json();
      setCheckStatusLoading(false);

      if (data.success) {
        setRequestStatus(data.status);
        if (data.status === 'approved') {
          setSuccessMsg('Your request is approved! You can now input a new password.');
        } else if (data.status === 'pending') {
          setError('Your request is still pending Admin approval.');
        } else if (data.status === 'rejected') {
          setError('Your request was rejected by the Admin. Please contact support.');
        } else if (data.status === 'completed') {
          setSuccessMsg('Your password change request has already been completed.');
        } else {
          setError('No reset request found for this email address. Lodge a request first.');
        }
      } else {
        setError(data.error || 'Failed to check request status.');
      }
    } catch (err) {
      setCheckStatusLoading(false);
      setError('Connection failure.');
    }
  };

  // Complete Password Reset
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail, newPassword })
      });
      const data = await response.json();
      setSubmitting(false);

      if (data.success) {
        setSuccessMsg('Password changed successfully! Redirecting to Sign In...');
        setTimeout(() => {
          setViewMode('login');
          setEmail(resetEmail);
          setPassword('');
          setNewPassword('');
          setConfirmPassword('');
          setRequestStatus(null);
          setSuccessMsg('');
        }, 2000);
      } else {
        setError(data.error || 'Password update failed.');
      }
    } catch (err) {
      setSubmitting(false);
      setError('Connection failure.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-slate-900 via-slate-950 to-slate-900 p-4 relative overflow-hidden font-sans">
      {/* Background Blurs */}
      {isAdmin ? (
        <>
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-rose-600 rounded-full filter blur-3xl opacity-10 animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-red-600 rounded-full filter blur-3xl opacity-10 animate-pulse"></div>
        </>
      ) : (
        <>
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-500 rounded-full filter blur-3xl opacity-10 animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500 rounded-full filter blur-3xl opacity-10 animate-pulse"></div>
        </>
      )}

      {/* Main Container Card */}
      <div className={`w-full ${viewMode === 'signup' ? 'max-w-2xl' : 'max-w-md'} bg-slate-900/60 backdrop-blur-md border ${isAdmin ? 'border-rose-900/40' : 'border-slate-800'} rounded-2xl shadow-2xl p-8 relative z-10 text-white transition-all duration-300`}>
        
        {/* Header Block */}
        <div className="text-center mb-8">
          <div className={`inline-flex p-3 ${isAdmin ? 'bg-rose-600 shadow-rose-500/20' : 'bg-brand-600 shadow-brand-500/20'} rounded-xl mb-4 shadow-lg`}>
            <Home className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            Paradise Hostel
          </h1>
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest mt-1">
            Hostel Management System
          </p>

          {isAdmin ? (
            <div className="mt-6 space-y-3">
              <p className="text-4xl sm:text-5xl font-black uppercase tracking-tight text-white leading-tight">
                Admin
                <span className="block text-rose-400">Welcome Back</span>
              </p>
              <span className="inline-block text-sm sm:text-base font-extrabold uppercase tracking-[0.2em] px-5 py-2 rounded-full bg-rose-600/20 border-2 border-rose-500 text-rose-300">
                Admin Panel
              </span>
            </div>
          ) : (
            <div className="mt-6">
              <span className="inline-block text-sm sm:text-base font-extrabold uppercase tracking-[0.2em] px-5 py-2.5 rounded-full bg-brand-600/20 border-2 border-brand-500 text-brand-300">
                 Student 
              </span>
            </div>
          )}
        </div>

        {/* Dynamic Alerts */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/40 text-red-200 text-xs p-3 rounded-lg mb-6 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/40 text-emerald-200 text-xs p-3 rounded-lg mb-6 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* ==========================================
            VIEW MODE: SIGN IN
            ========================================== */}
        {viewMode === 'login' && (
          <form onSubmit={handleSignIn} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Email Address <span className="text-rose-500 font-bold ml-1">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                <input 
                  type="email" 
                  required
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all text-sm"
                  placeholder={isAdmin ? 'admin@gmail.com' : 'student1@hostel.com'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Password <span className="text-rose-500 font-bold ml-1">*</span>
                </label>
                {!isAdmin && (
                  <button 
                    type="button"
                    onClick={() => { setViewMode('forgot'); setError(''); setSuccessMsg(''); }}
                    className="text-xs text-brand-400 hover:underline font-semibold"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                <input 
                  type={showSignInPassword ? "text" : "password"} 
                  required
                  className="w-full pl-10 pr-10 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all text-sm"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowSignInPassword(!showSignInPassword)}
                  className="absolute right-3 top-3.5 text-slate-400 hover:text-white transition-colors"
                >
                  {showSignInPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={submitting}
              className={`w-full py-3 px-4 ${isAdmin ? 'bg-rose-600 hover:bg-rose-500 focus:ring-rose-500 shadow-rose-600/30' : 'bg-brand-600 hover:bg-brand-500 focus:ring-brand-500 shadow-brand-600/30'} text-white font-semibold rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg text-sm`}
            >
              {submitting ? 'Authenticating...' : 'Sign In'}
            </button>

            {!isAdmin && (
              <div className="text-center pt-2">
                <p className="text-xs text-slate-400">
                  New student?{' '}
                  <button
                    type="button"
                    onClick={() => { setViewMode('signup'); setError(''); setSuccessMsg(''); setSignupStep(1); }}
                    className="text-brand-400 hover:underline font-bold"
                  >
                    Create an Account
                  </button>
                </p>
              </div>
            )}
          </form>
        )}

        {/* ==========================================
            VIEW MODE: SIGN UP (Multi-step student signup)
            ========================================== */}
        {viewMode === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-6">
            
            {/* Step Wizard Progress Bar - Reduced to 2 Steps */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-850">
              <div className="flex items-center gap-2">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold bg-brand-600 text-white`}>1</span>
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Personal details</span>
              </div>
              <div className="flex-1 h-0.5 bg-slate-800 mx-2">
                <div className={`h-full bg-brand-500 transition-all duration-300`} style={{ width: signupStep === 1 ? '0%' : '100%' }}></div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${signupStep >= 2 ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-400'}`}>2</span>
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Contacts & Profile</span>
              </div>
            </div>

            {/* STEP 1: Personal Details */}
            {signupStep === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Full Name <span className="text-rose-500 font-bold ml-1">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      required
                      placeholder="Enter full name"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none"
                      value={regForm.name}
                      onChange={(e) => setRegForm({...regForm, name: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Email Address <span className="text-rose-500 font-bold ml-1">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type="email" 
                      required
                      placeholder="student@hostel.com"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none"
                      value={regForm.email}
                      onChange={(e) => setRegForm({...regForm, email: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Password <span className="text-rose-500 font-bold ml-1">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type={showSignUpPassword ? "text" : "password"} 
                      required
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none"
                      value={regForm.password}
                      onChange={(e) => setRegForm({...regForm, password: e.target.value})}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-white transition-colors"
                    >
                      {showSignUpPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Phone Number <span className="text-rose-500 font-bold ml-1">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      required
                      placeholder="+92 321 5556667"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none"
                      value={regForm.phone}
                      onChange={(e) => setRegForm({...regForm, phone: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    CNIC <span className="text-rose-500 font-bold ml-1">*</span>
                  </label>
                  <div className="relative">
                    <Award className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      required
                      placeholder="35201-XXXXXXXX-X"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none"
                      value={regForm.cnic}
                      onChange={(e) => setRegForm({...regForm, cnic: e.target.value})}
                    />
                  </div>
                </div>

                {/* Dropdown for Gender */}
                <SmartSelect 
                  label="Gender" 
                  options={genderOptions} 
                  value={regForm.gender} 
                  onChange={(val) => setRegForm({...regForm, gender: val})} 
                  placeholder="Select Gender"
                />
              </div>
            )}

            {/* STEP 2: Guardian Details & Contacts */}
            {signupStep === 2 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Guardian Name <span className="text-rose-500 font-bold ml-1">*</span>
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      required
                      placeholder="Guardian full name"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none"
                      value={regForm.guardianName}
                      onChange={(e) => setRegForm({...regForm, guardianName: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Guardian Phone <span className="text-rose-500 font-bold ml-1">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      required
                      placeholder="Guardian contact number"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none"
                      value={regForm.guardianPhone}
                      onChange={(e) => setRegForm({...regForm, guardianPhone: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Permanent Address <span className="text-rose-500 font-bold ml-1">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. House 42, Block B, Model Town, Lahore"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none"
                      value={regForm.permanentAddress}
                      onChange={(e) => setRegForm({...regForm, permanentAddress: e.target.value})}
                    />
                  </div>
                </div>

                {/* Dropdown for Blood Group */}
                <SmartSelect 
                  label="Blood Group" 
                  options={bloodOptions} 
                  value={regForm.bloodGroup} 
                  onChange={(val) => setRegForm({...regForm, bloodGroup: val})} 
                  placeholder="Select Blood Group"
                  required={false}
                />
              </div>
            )}

            {/* Signup Actions */}
            <div className="flex gap-4 pt-4 border-t border-slate-850">
              {signupStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setSignupStep(signupStep - 1)}
                  className="px-6 py-2.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-white font-semibold rounded-xl text-sm transition-all"
                >
                  Back
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => { setViewMode('login'); setError(''); setSuccessMsg(''); }}
                  className="px-6 py-2.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-white font-semibold rounded-xl text-sm transition-all flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Login</span>
                </button>
              )}

              {signupStep < 2 ? (
                <button
                  type="button"
                  onClick={() => setSignupStep(2)}
                  className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl text-sm transition-all text-center shadow-lg shadow-brand-600/10"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl text-sm transition-all text-center disabled:opacity-50 shadow-lg shadow-brand-600/10"
                >
                  {submitting ? 'Creating Profile...' : 'Complete Signup'}
                </button>
              )}
            </div>

          </form>
        )}

        {/* ==========================================
            VIEW MODE: FORGOT PASSWORD REQUEST
            ========================================== */}
        {viewMode === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-5">
            <div className="text-center mb-2">
              <h3 className="font-bold text-slate-100 text-lg flex items-center justify-center gap-2">
                <HelpCircle className="w-5 h-5 text-brand-400" />
                <span>Forgot Password</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Enter your registered student email address. We will lodge a password reset request with the Admin.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Email Address <span className="text-rose-500 font-bold ml-1">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                <input 
                  type="email" 
                  required
                  placeholder="student1@hostel.com"
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all text-sm"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={submitting}
              className="w-full py-3 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50 text-sm shadow-lg shadow-brand-600/20"
            >
              {submitting ? 'Lodging Request...' : 'Lodge Reset Request'}
            </button>

            {requestStatus === 'pending' && (
              <div className="bg-amber-500/10 border border-amber-500/40 text-amber-200 text-xs p-4 rounded-xl text-center space-y-2">
                <p className="font-semibold">Request pending Admin approval.</p>
                <p className="text-[10px] text-slate-400">Once the admin authorizes your request, you will be able to complete the reset.</p>
                <button
                  type="button"
                  onClick={() => { setViewMode('reset'); setError(''); setSuccessMsg(''); }}
                  className="text-xs font-bold text-brand-400 hover:underline block mx-auto"
                >
                  Proceed to Reset Screen
                </button>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-850">
              <button 
                type="button"
                onClick={() => { setViewMode('login'); setError(''); setSuccessMsg(''); }}
                className="text-xs text-slate-400 hover:text-white flex items-center gap-1 font-semibold"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Login</span>
              </button>
              <button 
                type="button"
                onClick={() => { setViewMode('reset'); setError(''); setSuccessMsg(''); }}
                className="text-xs text-brand-400 hover:underline font-bold"
              >
                Have an approved request? Reset here
              </button>
            </div>
          </form>
        )}

        {/* ==========================================
            VIEW MODE: COMPLETE PASSWORD RESET
            ========================================== */}
        {viewMode === 'reset' && (
          <form onSubmit={handleResetSubmit} className="space-y-5">
            <div className="text-center mb-2">
              <h3 className="font-bold text-slate-100 text-lg flex items-center justify-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span>Complete Password Reset</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                First check if your request was approved by typing your email and clicking "Verify Request Approval".
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Email Address <span className="text-rose-500 font-bold ml-1">*</span>
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Mail className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                  <input 
                    type="email" 
                    required
                    placeholder="student1@hostel.com"
                    className="w-full pl-10 pr-4 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all text-sm"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  disabled={checkStatusLoading}
                  onClick={checkRequestStatusApi}
                  className="px-4 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                >
                  {checkStatusLoading ? 'Checking...' : 'Verify Request'}
                </button>
              </div>
            </div>

            {requestStatus === 'approved' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    New Password <span className="text-rose-500 font-bold ml-1">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                    <input 
                      type={showNewPassword ? "text" : "password"} 
                      required
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all text-sm"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-3.5 text-slate-400 hover:text-white transition-colors"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Confirm New Password <span className="text-rose-500 font-bold ml-1">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                    <input 
                      type={showConfirmPassword ? "text" : "password"} 
                      required
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all text-sm"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-3.5 text-slate-400 hover:text-white transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={submitting}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50 text-sm shadow-lg shadow-emerald-600/20"
                >
                  {submitting ? 'Changing Password...' : 'Reset Password'}
                </button>
              </>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-850">
              <button 
                type="button"
                onClick={() => { setViewMode('login'); setError(''); setSuccessMsg(''); }}
                className="text-xs text-slate-400 hover:text-white flex items-center gap-1 font-semibold"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Login</span>
              </button>
              <button 
                type="button"
                onClick={() => { setViewMode('forgot'); setError(''); setSuccessMsg(''); }}
                className="text-xs text-brand-400 hover:underline font-bold"
              >
                Lodge another request
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};

export default Login;
