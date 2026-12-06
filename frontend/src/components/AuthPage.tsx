import { shopkeeperCategories, shopkeeperPath, type ShopkeeperCategory } from '../lib/shopkeeperCategory';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Factory,
  Store,
  UserCheck,
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Building,
  User,
  Phone,
  MapPin,
  FileText,
  AlertCircle,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { requestCustomerLoginOtpApi } from '../lib/authApi';
import type { AuthRole } from '../types/auth';

export const AuthPage: React.FC<{ category?: ShopkeeperCategory | null }> = ({ category }) => {
  const { user, chooseShopkeeperCategory, logout } = useAuth();
  const choosingForSession = user?.role === 'SHOPKEEPER';
  const {
    login,
    loginCustomerWithOtp,
    loginShopkeeperWithOtp,
    requestShopkeeperLoginOtp,
    registerManufacturer,
    registerShopkeeper,
  } = useAuth();

  const [activeRole, setActiveRole] = useState<AuthRole>(() => category || choosingForSession || window.location.pathname.startsWith('/shopkeeper') ? 'SHOPKEEPER' : 'MANUFACTURER');
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState(''); // representative or owner name
  const [mobileNumber, setMobileNumber] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [gstin, setGstin] = useState('');

  // Shopkeeper OTP states
  const [shopkeeperAuthMode, setShopkeeperAuthMode] = useState<'otp' | 'password'>('otp');
  const [shopkeeperOtpChallenge, setShopkeeperOtpChallenge] = useState<{
    challengeId: string;
    maskedMobile: string;
    expiresAt: string;
    demoOtp?: string;
  } | null>(null);
  const [shopkeeperOtpCode, setShopkeeperOtpCode] = useState('');
  const [shopkeeperLoginMobile, setShopkeeperLoginMobile] = useState('');

  // Customer UI state
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerChallenge, setCustomerChallenge] = useState<Awaited<ReturnType<typeof requestCustomerLoginOtpApi>> | null>(null);
  const [customerCode, setCustomerCode] = useState('');

  const handleCustomerSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');
    setLoading(true);
    try {
      if (customerChallenge) {
        await loginCustomerWithOtp(customerChallenge.challengeId, customerCode);
      } else {
        setCustomerChallenge(await requestCustomerLoginOtpApi(customerMobile));
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Customer sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const resetFormState = () => {
    setErrorMessage('');
    setPassword('');
    setConfirmPassword('');
    setShopkeeperOtpChallenge(null);
    setShopkeeperOtpCode('');
    setCustomerChallenge(null);
    setCustomerCode('');
  };

  const handleRoleChange = (role: AuthRole) => {
    if (loading || choosingForSession) return;
    if (role === 'SHOPKEEPER') {
      if (!category && activeRole === 'SHOPKEEPER') return;
      window.location.assign('/shopkeeper');
      return;
    }
    if (activeRole === 'SHOPKEEPER') window.history.replaceState(null, '', '/');
    setActiveRole(role);
    setIsRegisterMode(false);
    resetFormState();
  };

  const handleRequestShopkeeperOtp = async () => {
    if (!shopkeeperLoginMobile.trim()) {
      setErrorMessage('Please enter your registered 10-digit mobile number.');
      return;
    }
    setErrorMessage('');
    setLoading(true);
    try {
      const res = await requestShopkeeperLoginOtp(shopkeeperLoginMobile.trim());
      setShopkeeperOtpChallenge(res);
      setShopkeeperOtpCode('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyShopkeeperOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopkeeperOtpChallenge || !category) return;
    if (shopkeeperOtpCode.trim().length !== 6) {
      setErrorMessage('Please enter the 6-digit OTP code.');
      return;
    }
    setErrorMessage('');
    setLoading(true);
    try {
      await loginShopkeeperWithOtp(shopkeeperOtpChallenge.challengeId, shopkeeperOtpCode.trim(), category);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (activeRole === 'CUSTOMER') {
      return;
    }

    if (!email.trim() || !password) {
      setErrorMessage('Please fill in all required credentials.');
      return;
    }

    if (isRegisterMode) {
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match. Please re-enter.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Password must be at least 6 characters long.');
        return;
      }
      if (!name.trim()) {
        setErrorMessage(
          activeRole === 'MANUFACTURER'
            ? 'Representative name is required.'
            : 'Shop owner name is required.'
        );
        return;
      }
      if (!mobileNumber.trim()) {
        setErrorMessage('Mobile number is required.');
        return;
      }

      if (activeRole === 'MANUFACTURER' && !companyName.trim()) {
        setErrorMessage('Company name is required.');
        return;
      }

      if (activeRole === 'SHOPKEEPER') {
        if (!shopName.trim()) {
          setErrorMessage('Shop name is required.');
          return;
        }
        if (!shopAddress.trim()) {
          setErrorMessage('Shop address is required.');
          return;
        }
      }
    }

    setLoading(true);

    try {
      if (isRegisterMode) {
        if (activeRole === 'MANUFACTURER') {
          await registerManufacturer({
            companyName: companyName.trim(),
            representativeName: name.trim(),
            email: email.trim(),
            mobileNumber: mobileNumber.trim(),
            password,
            gstin: gstin.trim() || undefined,
          });
        } else if (activeRole === 'SHOPKEEPER' && category) {
          await registerShopkeeper({
            shopName: shopName.trim(),
            ownerName: name.trim(),
            email: email.trim(),
            mobileNumber: mobileNumber.trim(),
            shopAddress: shopAddress.trim(),
            password,
            gstin: gstin.trim() || undefined,
          }, category);
        }
      } else {
        await login({
          email: email.trim(),
          password,
        }, activeRole === 'SHOPKEEPER' ? category ?? undefined : undefined);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden font-sans">
      {/* Background radial gradient glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-600/10 blur-[130px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[350px] h-[350px] bg-purple-600/10 blur-[110px] rounded-full pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-800 shadow-inner">
            <ShieldCheck className="w-5 h-5 text-blue-400" />
            <span className="text-sm font-semibold tracking-wide text-slate-200">Trackora Registry</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {activeRole === 'MANUFACTURER'
              ? 'Manufacturer Portal'
              : activeRole === 'SHOPKEEPER'
                ? category ? `${shopkeeperCategories[category].label} Shopkeeper` : 'Shopkeeper Portal'
                : 'Customer Warranty Access'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            {activeRole === 'MANUFACTURER'
              ? 'Register and sign in to issue QR-based electronic products and durable batches.'
              : activeRole === 'SHOPKEEPER'
                ? category === 'electronics'
                  ? 'Sign in to manage customer warranties.'
                  : category === 'durable'
                    ? 'Sign in to manage batch inventory and stock alerts.'
                    : 'Choose your Shopkeeper workspace.'
                : 'Scan & verify authentic product warranties and expiry notifications.'}
          </p>
        </div>

        {/* 3 Role Selection Tabs */}
        {!choosingForSession && <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-slate-900/80 border border-slate-800 rounded-2xl shadow-xl">
          <button
            type="button"
            onClick={() => handleRoleChange('MANUFACTURER')}
            className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-xs font-medium transition-all ${
              activeRole === 'MANUFACTURER'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-950/60'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Factory className="w-4 h-4" />
            <span>Manufacturer</span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleChange('SHOPKEEPER')}
            className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-xs font-medium transition-all ${
              activeRole === 'SHOPKEEPER'
                ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-950/60'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Shopkeeper</span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleChange('CUSTOMER')}
            className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-xs font-medium transition-all ${
              activeRole === 'CUSTOMER'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-950/60'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Customer</span>
          </button>
        </div>}

        {activeRole === 'SHOPKEEPER' && category && <a href="/shopkeeper" className="block text-sm text-emerald-300 underline">Choose another Shopkeeper workspace</a>}

        {/* Main Form Card */}
        <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-6 sm:p-7 shadow-2xl backdrop-blur-md">
          {/* Error Banner */}
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <div className="flex-1">
                <span>{errorMessage}</span>
                {errorMessage.includes('register first') && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegisterMode(true);
                      setMobileNumber(shopkeeperLoginMobile);
                      resetFormState();
                    }}
                    className="block mt-1.5 font-medium underline text-emerald-300 hover:text-emerald-200"
                  >
                    Click here to register this mobile as a Shopkeeper →
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {/* CUSTOMER TAB CONTENT */}
          {activeRole === 'SHOPKEEPER' && !category ? (
            <div className="grid gap-3">
              {(['electronics', 'durable'] as const).map((choice) => (
                <a
                  key={choice}
                  href={shopkeeperPath(choice, 'login')}
                  onClick={(event) => {
                    if (choosingForSession) {
                      event.preventDefault();
                      chooseShopkeeperCategory(choice);
                    }
                  }}
                  className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-emerald-300 hover:bg-slate-800"
                >
                  {shopkeeperCategories[choice].label} Shopkeeper
                </a>
              ))}
              {choosingForSession && <button type="button" onClick={logout} className="text-sm text-slate-300 underline">Sign Out</button>}
            </div>
          ) : activeRole === 'CUSTOMER' ? (
            <form onSubmit={handleCustomerSubmit} className="space-y-4">
              {customerChallenge ? (
                <div className="space-y-2">
                  <p className="text-xs text-slate-300">Verify the mobile number ending in {customerChallenge.maskedMobile.slice(-4)}.</p>
                  {customerChallenge.demoOtp && (
                    <p className="text-xs text-indigo-300">Development code <strong>{customerChallenge.demoOtp}</strong></p>
                  )}
                  <label htmlFor="customer-code" className="block text-xs font-medium text-slate-300">
                    Six-digit login code
                  </label>
                  <input
                    id="customer-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={customerCode}
                    onChange={(event) => setCustomerCode(event.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 text-sm text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setCustomerChallenge(null);
                      setCustomerCode('');
                      setErrorMessage('');
                    }}
                    className="text-xs font-medium text-indigo-300 underline"
                  >
                    Change number or request a new code
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <label htmlFor="customer-mobile" className="block text-xs font-medium text-slate-300">
                    Mobile number used for your electronic purchase
                  </label>
                  <input
                    id="customer-mobile"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91 98765 43210"
                    value={customerMobile}
                    onChange={(event) => setCustomerMobile(event.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 text-sm text-slate-100"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={loading || (customerChallenge ? customerCode.length !== 6 : !customerMobile.trim())}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {loading ? 'Please wait…' : customerChallenge ? 'Verify and sign in' : 'Request login code'}
              </button>
            </form>
          ) : activeRole === 'SHOPKEEPER' && !isRegisterMode && shopkeeperAuthMode === 'otp' ? (
            /* SHOPKEEPER OTP AUTHENTICATION */
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Shopkeeper Mobile OTP Sign In
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterMode(true);
                    resetFormState();
                  }}
                  className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  New here? Register
                </button>
              </div>

              {!shopkeeperOtpChallenge ? (
                <div className="space-y-3.5">
                  <div className="p-3 bg-emerald-950/30 border border-emerald-800/40 rounded-xl text-emerald-300 text-xs">
                    <p className="font-medium">Authorized Shopkeeper Access</p>
                    <p className="text-slate-400 text-[11px] mt-0.5">
                      Enter your registered shop mobile number to receive a one-time login OTP. Once signed in, you are authorized to scan products and batches without needing OTP for every batch.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Registered Mobile Number *</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 9876543210 or +91 98765 43210"
                        value={shopkeeperLoginMobile}
                        onChange={(e) => setShopkeeperLoginMobile(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRequestShopkeeperOtp}
                    disabled={loading || !shopkeeperLoginMobile.trim()}
                    className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 transition-all shadow-lg shadow-teal-950/60 flex items-center justify-center gap-2 mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sending Login OTP...</span>
                      </>
                    ) : (
                      <>
                        <span>Send Login OTP</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => setShopkeeperAuthMode('password')}
                      className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
                    >
                      Or sign in with Email &amp; Password
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleVerifyShopkeeperOtp} className="space-y-4">
                  <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-xl text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-300 font-medium">OTP Sent to {shopkeeperOtpChallenge.maskedMobile}</span>
                      <button
                        type="button"
                        onClick={handleRequestShopkeeperOtp}
                        disabled={loading}
                        className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
                      >
                        Resend
                      </button>
                    </div>

                    {shopkeeperOtpChallenge.demoOtp ? (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-emerald-800/40">
                        <span className="text-emerald-200 text-xs">Login OTP:</span>
                        <button
                          type="button"
                          onClick={() => setShopkeeperOtpCode(shopkeeperOtpChallenge.demoOtp || '')}
                          className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono font-bold hover:bg-emerald-500/30 text-xs border border-emerald-500/40"
                          title="Click to auto-fill"
                        >
                          {shopkeeperOtpChallenge.demoOtp}
                        </button>
                        <span className="text-slate-400 text-[11px]">(Click code to auto-fill)</span>
                      </div>
                    ) : (
                      <p className="text-slate-400 text-[11px]">
                        Please enter the 6-digit code received on your registered phone.
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500">
                      💡 In development mode, the OTP is also logged in your backend terminal console.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Enter 6-Digit OTP *</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        autoFocus
                        required
                        placeholder="••••••"
                        value={shopkeeperOtpCode}
                        onChange={(e) => setShopkeeperOtpCode(e.target.value.replace(/\D/g, ''))}
                        className="w-full pl-10 pr-4 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-mono tracking-widest text-center"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || shopkeeperOtpCode.length !== 6}
                    className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 transition-all shadow-lg shadow-teal-950/60 flex items-center justify-center gap-2 mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying &amp; Authorizing...</span>
                      </>
                    ) : (
                      <>
                        <span>Verify OTP &amp; Authorize Scanner</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShopkeeperOtpChallenge(null);
                        setShopkeeperOtpCode('');
                      }}
                      className="text-slate-400 hover:text-slate-200"
                    >
                      Change Mobile Number
                    </button>
                    <button
                      type="button"
                      onClick={() => setShopkeeperAuthMode('password')}
                      className="text-slate-400 hover:text-slate-200"
                    >
                      Sign In with Password
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            /* MANUFACTURER & SHOPKEEPER PASSWORD FORM */
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Form Mode Header (Sign in vs Register) */}
              <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {isRegisterMode ? 'Create Business Account' : 'Account Sign In'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterMode(!isRegisterMode);
                    resetFormState();
                  }}
                  className="text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors"
                >
                  {isRegisterMode ? 'Have an account? Sign In' : 'New here? Register'}
                </button>
              </div>

              {/* Registration Specific Fields */}
              <AnimatePresence>
                {isRegisterMode && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-3.5 overflow-hidden"
                  >
                    {/* Organization Name (Company vs Shop) */}
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300">
                        {activeRole === 'MANUFACTURER' ? 'Company Name *' : 'Shop / Store Name *'}
                      </label>
                      <div className="relative">
                        <Building className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          placeholder={
                            activeRole === 'MANUFACTURER'
                              ? 'e.g. Apex Electronics Ltd'
                              : 'e.g. Metro Tech Appliances'
                          }
                          value={activeRole === 'MANUFACTURER' ? companyName : shopName}
                          onChange={(e) =>
                            activeRole === 'MANUFACTURER'
                              ? setCompanyName(e.target.value)
                              : setShopName(e.target.value)
                          }
                          className="w-full pl-10 pr-4 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                        />
                      </div>
                    </div>

                    {/* Person Name (Representative vs Owner) */}
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300">
                        {activeRole === 'MANUFACTURER'
                          ? 'Authorized Representative Name *'
                          : 'Store Owner Name *'}
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Rajesh Kumar"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                        />
                      </div>
                    </div>

                    {/* Mobile Number */}
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300">Mobile Number *</label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          placeholder="+91 98201 11223"
                          value={mobileNumber}
                          onChange={(e) => setMobileNumber(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                        />
                      </div>
                    </div>

                    {/* Shop Address (Shopkeeper only) */}
                    {activeRole === 'SHOPKEEPER' && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-300">Shop / Store Address *</label>
                        <div className="relative">
                          <MapPin className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                          <textarea
                            rows={2}
                            required
                            placeholder="e.g. Shop 4, Linking Road, Bandra West, Mumbai"
                            value={shopAddress}
                            onChange={(e) => setShopAddress(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* Optional GSTIN */}
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-400">
                        GSTIN <span className="text-[11px] text-slate-500">(Optional)</span>
                      </label>
                      <div className="relative">
                        <FileText className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="e.g. 27AAPCA1234F1Z5"
                          value={gstin}
                          onChange={(e) => setGstin(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all uppercase"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email Address */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">
                  {activeRole === 'MANUFACTURER' ? 'Business Email *' : 'Email Address *'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password (Register mode only) */}
              {isRegisterMode && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Confirm Password *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2 bg-slate-950/70 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-600 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold text-white transition-all shadow-lg flex items-center justify-center gap-2 mt-2 ${
                  activeRole === 'MANUFACTURER'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-blue-950/60'
                    : 'bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-teal-950/60'
                } ${loading ? 'opacity-80 cursor-wait' : ''}`}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRegisterMode ? 'Registering Account...' : 'Authenticating...'}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {isRegisterMode
                        ? activeRole === 'MANUFACTURER'
                          ? 'Register Manufacturer'
                          : 'Register Shopkeeper'
                        : `Sign In as ${activeRole === 'MANUFACTURER' ? 'Manufacturer' : 'Shopkeeper'}`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {activeRole === 'SHOPKEEPER' && !isRegisterMode && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShopkeeperAuthMode('otp');
                      resetFormState();
                    }}
                    className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                  >
                    Or sign in with Mobile OTP
                  </button>
                </div>
              )}
            </form>
          )}
        </div>

        {/* Security & In-Memory Note */}
        <p className="text-center text-[11px] text-slate-500">
          🔒 Secure authentication with BCrypt &amp; signed JWT. Session is maintained in-memory for security.
        </p>
      </div>
    </div>
  );
};
