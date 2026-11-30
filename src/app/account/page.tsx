'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { supabase } from '@/lib/supabase';
import { buildSafeTrackingLink } from '@/lib/geo';
import { 
  User, 
  Package, 
  Heart, 
  MapPin, 
  LogOut, 
  CheckCircle2, 
  Clock, 
  Truck, 
  ShoppingBag, 
  Trash2, 
  Plus, 
  ChevronRight,
  ShieldCheck,
  Calendar,
  Eye,
  X,
  KeyRound,
  Mail,
  Loader2,
  Copy,
  ExternalLink
} from 'lucide-react';
import { CustomerAddress, Order } from '@/types';

// Prevent React Strict Mode double-invocation from consuming single-use recovery token hashes twice
const attemptedTokenHashes = new Set<string>();

function AccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { 
    user, 
    authReady,
    isPasswordRecovery,
    clearPasswordRecovery,
    login, 
    register,
    loginWithOAuth,
    sendPasswordResetEmail,
    updatePassword,
    logout, 
    updateProfile, 
    addAddress, 
    removeAddress, 
    setDefaultAddress,
    orders, 
    deliveryProviders,
    refreshMyOrders,
    wishlist, 
    toggleWishlist, 
    products, 
    addToCart, 
    formatPrice,
    showToast 
  } = useStore();

  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'wishlist' | 'addresses'>('orders');
  
  // Auth form states
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [resetEmailSentMessage, setResetEmailSentMessage] = useState('');

  // Password recovery / change password states
  const tokenHashParam = searchParams.get('token_hash');
  const typeParam = searchParams.get('type');
  const modeParam = searchParams.get('mode');
  const redirectParam = searchParams.get('redirect');
  const safeRedirect =
    redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
      ? redirectParam
      : null;

  const [verifyingToken, setVerifyingToken] = useState(
    Boolean(tokenHashParam && typeParam === 'recovery')
  );
  const [recoveryVerifyError, setRecoveryVerifyError] = useState('');
  const [recoverySessionActive, setRecoverySessionActive] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Profile password change states
  const [profileNewPassword, setProfileNewPassword] = useState('');
  const [profileConfirmPassword, setProfileConfirmPassword] = useState('');
  const [isProfilePasswordSaving, setIsProfilePasswordSaving] = useState(false);
  const [isSendingResetEmail, setIsSendingResetEmail] = useState(false);
  const [profileResetMsg, setProfileResetMsg] = useState('');

  // Profile edit
  const [editName, setEditName] = useState(user?.name || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '');

  // Address modal form
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [newAddrName, setNewAddrName] = useState('');
  const [newAddrPhone, setNewAddrPhone] = useState('');
  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('');
  const [newAddrState, setNewAddrState] = useState('Maharashtra');
  const [newAddrPincode, setNewAddrPincode] = useState('');
  const [newAddrLandmark, setNewAddrLandmark] = useState('');
  const [newAddrType, setNewAddrType] = useState<'home' | 'work'>('home');

  // Tracking modal
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['profile', 'orders', 'wishlist', 'addresses'].includes(tabParam)) {
      setActiveTab(tabParam as any);
    }
  }, [searchParams]);

  // Verify custom-domain recovery token_hash links (?token_hash=...&type=recovery)
  useEffect(() => {
    if (!tokenHashParam || typeParam !== 'recovery') return;
    if (!supabase) {
      setVerifyingToken(false);
      setRecoveryVerifyError('Authentication is not configured.');
      return;
    }
    if (attemptedTokenHashes.has(tokenHashParam)) return;
    attemptedTokenHashes.add(tokenHashParam);

    setVerifyingToken(true);
    setRecoveryVerifyError('');
    supabase.auth
      .verifyOtp({ token_hash: tokenHashParam, type: 'recovery' })
      .then(({ error }) => {
        if (error) {
          setRecoveryVerifyError(error.message || 'Invalid or expired password reset link.');
        } else {
          setRecoverySessionActive(true);
        }
      })
      .finally(() => {
        setVerifyingToken(false);
      });
  }, [tokenHashParam, typeParam]);

  // Redirect back to requested destination after sign-in (when not resetting password)
  const inRecoveryFlow =
    isPasswordRecovery || recoverySessionActive || (Boolean(user) && modeParam === 'reset-password');

  useEffect(() => {
    if (!authReady || !user || inRecoveryFlow || verifyingToken) return;
    let target = safeRedirect;
    if (!target && typeof window !== 'undefined') {
      try {
        const storedRedirect = sessionStorage.getItem('b2b_mens_wear_post_auth_redirect');
        if (storedRedirect && storedRedirect.startsWith('/') && !storedRedirect.startsWith('//')) {
          target = storedRedirect;
          sessionStorage.removeItem('b2b_mens_wear_post_auth_redirect');
        }
      } catch (e) {}
    }
    if (target) {
      router.replace(target);
    }
  }, [authReady, user, inRecoveryFlow, verifyingToken, safeRedirect, router]);

  useEffect(() => {
    if (user) {
      setEditName(user.name);
      setEditPhone(user.phone);
    }
  }, [user]);

  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || isAuthSubmitting) return;
    setIsAuthSubmitting(true);
    setResetEmailSentMessage('');
    try {
      if (authMode === 'forgot') {
        const res = await sendPasswordResetEmail(authEmail);
        if (res.success) {
          setResetEmailSentMessage(res.message);
          showToast(res.message, 'success');
        } else {
          showToast(res.message, 'error');
        }
        return;
      }

      if (authMode === 'login') {
        const res = await login(authEmail, authPassword);
        if (res.success) {
          showToast(res.message, 'success');
          setAuthPassword('');
        } else {
          showToast(res.message, 'error');
        }
      } else {
        const res = await register(authEmail, authPassword, authName, authPhone);
        if (res.success) {
          showToast(res.message, 'success');
          setAuthPassword('');
          if (res.message.includes('check your email')) {
            setAuthMode('login');
          }
        } else {
          showToast(res.message, 'error');
        }
      }
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleRecoveryPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }
    setIsUpdatingPassword(true);
    try {
      const res = await updatePassword(newPassword);
      if (res.success) {
        showToast(res.message, 'success');
        setNewPassword('');
        setConfirmNewPassword('');
        setRecoverySessionActive(false);
        clearPasswordRecovery();
        router.replace(safeRedirect || '/account');
      } else {
        showToast(res.message, 'error');
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleProfilePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileNewPassword !== profileConfirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }
    setIsProfilePasswordSaving(true);
    try {
      const res = await updatePassword(profileNewPassword);
      if (res.success) {
        showToast(res.message, 'success');
        setProfileNewPassword('');
        setProfileConfirmPassword('');
      } else {
        showToast(res.message, 'error');
      }
    } finally {
      setIsProfilePasswordSaving(false);
    }
  };

  const handleProfileSendResetEmail = async () => {
    if (!user?.email || isSendingResetEmail) return;
    setIsSendingResetEmail(true);
    setProfileResetMsg('');
    try {
      const res = await sendPasswordResetEmail(user.email);
      if (res.success) {
        setProfileResetMsg(res.message);
        showToast(res.message, 'success');
      } else {
        showToast(res.message, 'error');
      }
    } finally {
      setIsSendingResetEmail(false);
    }
  };

  const handleOAuthLogin = async (provider: 'google') => {
    const res = await loginWithOAuth(provider, safeRedirect || undefined);
    if (!res.success) showToast(res.message, 'error');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name: editName, phone: editPhone });
  };

  const handleCreateAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddrName || !newAddrStreet || !newAddrCity || !newAddrPincode) {
      showToast('Please fill out required address fields', 'error');
      return;
    }
    addAddress({
      name: newAddrName,
      phone: newAddrPhone,
      street: newAddrStreet,
      city: newAddrCity,
      state: newAddrState,
      pincode: newAddrPincode,
      landmark: newAddrLandmark,
      type: newAddrType,
      isDefault: user?.addresses.length === 0,
    });
    setIsAddressModalOpen(false);
    setNewAddrName('');
    setNewAddrPhone('');
    setNewAddrStreet('');
    setNewAddrCity('');
    setNewAddrPincode('');
    setNewAddrLandmark('');
  };

  if (verifyingToken) {
    return (
      <div className="bg-neutral-50 min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-red mb-3" />
        <h2 className="text-lg font-black uppercase tracking-tight text-brand-black">
          Verifying Password Reset Link
        </h2>
        <p className="text-xs text-neutral-500 mt-1">Please wait a moment while we verify your email link.</p>
      </div>
    );
  }

  if (recoveryVerifyError) {
    return (
      <div className="bg-neutral-50 min-h-[70vh] py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto bg-white p-8 border border-neutral-300 shadow-xl text-center">
          <div className="w-12 h-12 bg-red-50 text-brand-red rounded-full flex items-center justify-center mx-auto mb-4">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black uppercase tracking-tight text-brand-black mb-2">
            Reset Link Invalid or Expired
          </h1>
          <p className="text-xs text-neutral-600 mb-6">{recoveryVerifyError}</p>
          <button
            onClick={() => {
              setRecoveryVerifyError('');
              setAuthMode('forgot');
              router.replace('/account');
            }}
            className="w-full btn-red py-3 text-xs uppercase font-bold tracking-wider"
          >
            Request a New Password Reset Email
          </button>
        </div>
      </div>
    );
  }

  if (inRecoveryFlow) {
    return (
      <div className="bg-neutral-50 min-h-screen py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto bg-white p-8 border border-neutral-300 shadow-xl">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-brand-black text-white rounded-full flex items-center justify-center mx-auto mb-3">
              <KeyRound className="w-5 h-5 text-brand-red" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red block mb-1">
              EMAIL VERIFIED RECOVERY
            </span>
            <h1 className="text-2xl font-black uppercase tracking-tight text-brand-black">
              Set New Password
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Enter your new password below for {user?.email || 'your account'}.
            </p>
          </div>

          <form onSubmit={handleRecoveryPasswordSubmit} className="space-y-4 text-xs">
            <div>
              <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
              />
            </div>

            <div>
              <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
              />
            </div>

            <button
              type="submit"
              disabled={isUpdatingPassword}
              className="w-full btn-red py-3.5 uppercase font-bold tracking-wider disabled:opacity-50"
            >
              {isUpdatingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // If user is not logged in, show elegant login/register/forgot view
  if (!user) {
    return (
      <div className="bg-neutral-50 min-h-screen py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto bg-white p-8 border border-neutral-300 shadow-xl">
          {safeRedirect && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 text-xs text-brand-black font-medium">
              Please sign in or register to add items to your cart and complete your purchase.
            </div>
          )}

          <div className="text-center mb-6">
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red block mb-1">
              B2B PRIVILEGE CLIENTELE
            </span>
            <h1 className="text-2xl font-black uppercase tracking-tight text-brand-black">
              {authMode === 'login'
                ? 'Gentleman Login'
                : authMode === 'register'
                ? 'Register Account'
                : 'Reset Password'}
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              {authMode === 'login'
                ? 'Sign in to add items to cart, complete checkout, and track orders.'
                : authMode === 'register'
                ? 'Create your account to shop, track orders, and unlock expedited checkouts.'
                : 'Enter your registered email address and we will send you a password reset link.'}
            </p>
          </div>

          {authMode !== 'forgot' && (
            <div className="flex border-b border-neutral-200 mb-6 text-xs font-bold uppercase">
              <button
                onClick={() => {
                  setAuthMode('login');
                  setResetEmailSentMessage('');
                }}
                className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                  authMode === 'login' ? 'border-brand-red text-brand-red' : 'border-transparent text-neutral-400 hover:text-black'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setAuthMode('register');
                  setResetEmailSentMessage('');
                }}
                className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                  authMode === 'register' ? 'border-brand-red text-brand-red' : 'border-transparent text-neutral-400 hover:text-black'
                }`}
              >
                Register
              </button>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            {authMode === 'register' && (
              <>
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Rohit Sharma"
                    className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={authPhone}
                    onChange={(e) => setAuthPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
                  />
                </div>
              </>
            )}

            <div>
              <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="client@b2bmenswear.com"
                className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
              />
            </div>

            {authMode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Password</label>
                  {authMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('forgot');
                        setResetEmailSentMessage('');
                      }}
                      className="text-[11px] font-bold text-brand-red hover:underline"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
                />
              </div>
            )}

            {authMode === 'forgot' && resetEmailSentMessage && (
              <div className="p-3 bg-green-50 border border-green-200 text-green-800 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                <span>{resetEmailSentMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isAuthSubmitting}
              className="w-full btn-red py-3.5 uppercase font-bold tracking-wider mt-4 disabled:opacity-50"
            >
              {isAuthSubmitting
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Sign In to Account'
                : authMode === 'register'
                ? 'Create Gentleman Account'
                : 'Send Reset Link via Email'}
            </button>

            {authMode === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setResetEmailSentMessage('');
                }}
                className="w-full text-center text-xs font-bold uppercase tracking-wider text-neutral-600 hover:text-brand-black pt-2"
              >
                &larr; Back to Sign In
              </button>
            )}

            {/* OAuth Providers (enable Google in Supabase Dashboard → Authentication → Providers) */}
            {authMode !== 'forgot' && (
              <div className="pt-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex-1 h-px bg-neutral-200" />
                  <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Or continue with</span>
                  <div className="flex-1 h-px bg-neutral-200" />
                </div>
                <button
                  type="button"
                  onClick={() => handleOAuthLogin('google')}
                  className="w-full border border-neutral-300 py-2.5 text-[11px] font-bold uppercase tracking-wider hover:border-brand-black transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                  Google
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    );
  }

  // Wishlist products
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  // Orders already scoped securely by authenticated user on the server
  const userOrders = orders;

  const ORDER_STATUS_FLOW = ['Processing', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'];
  const getStatusStepIndex = (status: Order['orderStatus']) => {
    if (status === 'Pending Payment') return -1;
    if (status === 'Ready for Pickup') return 2;
    return ORDER_STATUS_FLOW.indexOf(status);
  };

  const handleCopyTracking = (tracking: string) => {
    if (!tracking || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(tracking);
    showToast('Tracking number copied to clipboard', 'success');
  };

  return (
    <div className="bg-neutral-50 min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* User Header Greeting */}
        <div className="bg-neutral-900 text-white p-6 sm:p-8 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-brand-red text-white flex items-center justify-center font-bold text-xl uppercase font-display border border-white/20">
              {user.name.charAt(0)}
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red block">
                VIP GENTLEMAN ACCOUNT
              </span>
              <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white">
                {user.name}
              </h1>
              <p className="text-xs text-neutral-400 mt-0.5">{user.email} • {user.phone}</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="self-start sm:self-center flex items-center gap-1.5 text-xs text-neutral-400 hover:text-brand-red transition-colors font-bold uppercase tracking-wider"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Tab Navigation & Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Tab Menu (3 cols) */}
          <aside className="lg:col-span-3">
            <div className="bg-white border border-neutral-200 divide-y divide-neutral-100 text-xs font-bold uppercase tracking-wider">
              <button
                onClick={() => setActiveTab('orders')}
                className={`w-full p-4 flex items-center justify-between transition-colors ${
                  activeTab === 'orders' ? 'bg-brand-black text-white' : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Package className="w-4 h-4" />
                  <span>My Orders ({orders.length})</span>
                </div>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setActiveTab('wishlist')}
                className={`w-full p-4 flex items-center justify-between transition-colors ${
                  activeTab === 'wishlist' ? 'bg-brand-black text-white' : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Heart className="w-4 h-4" />
                  <span>Wishlist ({wishlist.length})</span>
                </div>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setActiveTab('addresses')}
                className={`w-full p-4 flex items-center justify-between transition-colors ${
                  activeTab === 'addresses' ? 'bg-brand-black text-white' : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4" />
                  <span>Saved Addresses ({user.addresses.length})</span>
                </div>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setActiveTab('profile')}
                className={`w-full p-4 flex items-center justify-between transition-colors ${
                  activeTab === 'profile' ? 'bg-brand-black text-white' : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4" />
                  <span>Profile Settings</span>
                </div>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </aside>

          {/* Right Main Content (9 cols) */}
          <main className="lg:col-span-9 bg-white border border-neutral-200 p-6 sm:p-8">
            
            {/* TAB 1: ORDERS */}
            {activeTab === 'orders' && (
              <div>
                <div className="flex justify-between items-center mb-6 pb-4 border-b border-neutral-200">
                  <h2 className="text-base font-black uppercase tracking-tight text-brand-black">
                    Your Order History ({userOrders.length})
                  </h2>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => refreshMyOrders()}
                      className="text-xs font-bold uppercase text-neutral-500 hover:text-brand-black"
                    >
                      Refresh
                    </button>
                    <Link href="/shop" className="text-xs font-bold uppercase text-brand-red hover:underline">
                      New Purchase &rarr;
                    </Link>
                  </div>
                </div>

                {userOrders.length === 0 ? (
                  <div className="text-center py-12 text-neutral-400">
                    <Package className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
                    <p className="text-xs">No orders placed yet.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {userOrders.map((order) => {
                      const trackNo = order.shipment?.trackingNumber || order.trackingNumber;
                      const shipStatus = order.shipment?.shipmentStatus || 'Not Booked';
                      const providerName =
                        order.shipment?.providerName || order.deliveryMethodName || 'Courier';
                      const trackLinks = buildSafeTrackingLink({
                        trackingNumber: trackNo,
                        explicitTrackingUrl: order.shipment?.trackingUrl,
                        providerCode: order.shipment?.providerCode || order.deliveryMethodCode,
                        providers: deliveryProviders,
                      });

                      return (
                        <div key={order.id} className="border border-neutral-200 overflow-hidden shadow-sm">
                          {/* Order Header Bar */}
                          <div className="bg-neutral-50 p-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                              <div>
                                <span className="text-[10px] uppercase font-bold text-neutral-400 block">Order Placed</span>
                                <span className="font-semibold text-brand-black">
                                  {new Date(order.createdAt).toLocaleDateString('en-IN', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  })}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] uppercase font-bold text-neutral-400 block">Order ID</span>
                                <span className="font-mono font-bold text-brand-black">{order.orderNumber}</span>
                              </div>
                              <div>
                                <span className="text-[10px] uppercase font-bold text-neutral-400 block">Total Amount</span>
                                <span className="font-bold text-brand-red">{formatPrice(order.total)}</span>
                              </div>
                              <div>
                                <span className="text-[10px] uppercase font-bold text-neutral-400 block">Payment Status</span>
                                <span
                                  className={`font-bold uppercase ${
                                    order.paymentStatus === 'paid'
                                      ? 'text-green-700'
                                      : order.paymentStatus === 'failed'
                                      ? 'text-red-600'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {order.paymentMethod} ({order.paymentStatus})
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2.5 py-1 text-[10px] uppercase font-bold tracking-wider ${
                                  order.orderStatus === 'Delivered'
                                    ? 'bg-green-100 text-green-800'
                                    : order.orderStatus === 'Shipped' || order.orderStatus === 'Out for Delivery'
                                    ? 'bg-blue-100 text-blue-800'
                                    : order.orderStatus === 'Cancelled' || order.orderStatus === 'Returned'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {order.orderStatus}
                              </span>

                              {trackNo && trackLinks.directTrackingUrl ? (
                                <a
                                  href={trackLinks.directTrackingUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn-red py-1.5 px-3 text-[10px] uppercase font-bold flex items-center gap-1"
                                >
                                  <Truck className="w-3.5 h-3.5" /> TRACK PACKAGE
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : null}

                              <button
                                onClick={() => setTrackingOrder(order)}
                                className="btn-black py-1.5 px-3 text-[10px] uppercase font-bold flex items-center gap-1"
                              >
                                <Truck className="w-3.5 h-3.5 text-brand-red" />
                                {trackNo ? 'TRACK PACKAGE Details' : 'Order & Shipment Status'}
                              </button>
                            </div>
                          </div>

                          {/* Order Items */}
                          <div className="p-4 divide-y divide-neutral-100">
                            {order.items.map((item, idx) => (
                              <div key={idx} className="py-3 flex items-center gap-4 text-xs">
                                <div className="relative w-14 h-18 bg-neutral-100 shrink-0 border border-neutral-200">
                                  <Image src={item.image} alt={item.name} fill className="object-cover" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-bold text-brand-black uppercase truncate">{item.name}</h4>
                                  <p className="text-[11px] text-neutral-500">
                                    Size: {item.size} • Color: {item.color} • Qty: {item.quantity}
                                  </p>
                                </div>
                                <span className="font-bold text-brand-black">
                                  {formatPrice(item.price * item.quantity)}
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Delivery & Shipment Summary Footer */}
                          <div className="px-4 py-3 bg-neutral-50 border-t border-neutral-100 text-[11px] text-neutral-600 flex flex-wrap justify-between items-center gap-3">
                            <div>
                              <span>
                                Delivery: <strong className="text-neutral-900">{providerName}</strong> (
                                {order.shippingFee === 0 ? 'FREE Shipping' : formatPrice(order.shippingFee)})
                              </span>
                              <span className="block text-neutral-500">
                                {order.deliveryMethodCode === 'local_pickup'
                                  ? `Pickup at ${order.deliverySnapshot?.pickupStoreName || order.shippingAddress.street}`
                                  : `Ship to: ${order.shippingAddress.street}, ${order.shippingAddress.city} — ${
                                      order.shippingPincode || order.shippingAddress.pincode || ''
                                    }`}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                              <span>
                                Shipment: <strong className="text-brand-black uppercase">{shipStatus}</strong>
                              </span>
                              {trackNo && (
                                <span className="inline-flex items-center gap-1.5 font-mono font-bold text-brand-black bg-white px-2 py-1 border border-neutral-300">
                                  {trackNo}
                                  <button
                                    type="button"
                                    onClick={() => handleCopyTracking(trackNo)}
                                    title="Copy tracking number"
                                    className="text-neutral-500 hover:text-brand-red"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: WISHLIST */}
            {activeTab === 'wishlist' && (
              <div>
                <h2 className="text-base font-black uppercase tracking-tight text-brand-black mb-6 pb-4 border-b border-neutral-200">
                  Saved Wishlist Items ({wishlist.length})
                </h2>

                {wishlistProducts.length === 0 ? (
                  <div className="text-center py-12 text-neutral-400">
                    <Heart className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
                    <p className="text-xs">Your wishlist is empty. Explore our catalog and tap the heart icon to save garments.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {wishlistProducts.map((p) => (
                      <div key={p.id} className="border border-neutral-200 p-3 bg-white flex flex-col justify-between">
                        <div>
                          <div className="relative aspect-[3/4] bg-neutral-100 mb-3 overflow-hidden">
                            <Image src={p.images[0]} alt={p.name} fill className="object-cover" />
                          </div>
                          <h4 className="text-xs font-bold text-brand-black uppercase line-clamp-1">{p.name}</h4>
                          <span className="text-xs font-black text-brand-red mt-1 block">{formatPrice(p.price)}</span>
                        </div>
                        <div className="mt-4 flex gap-2">
                          <button
                            onClick={() => addToCart(p, p.sizes[0] || 'M', p.colors[0]?.name || 'Standard', 1)}
                            className="flex-1 btn-red py-2 text-[10px] uppercase font-bold"
                          >
                            Move to Bag
                          </button>
                          <button
                            onClick={() => toggleWishlist(p.id)}
                            className="p-2 border border-neutral-300 hover:text-brand-red text-neutral-500"
                            title="Remove from wishlist"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: SAVED ADDRESSES */}
            {activeTab === 'addresses' && (
              <div>
                <div className="flex justify-between items-center mb-6 pb-4 border-b border-neutral-200">
                  <h2 className="text-base font-black uppercase tracking-tight text-brand-black">
                    Saved Delivery Addresses ({user.addresses.length})
                  </h2>
                  <button
                    onClick={() => setIsAddressModalOpen(true)}
                    className="btn-red py-2 px-3 text-xs uppercase font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Address
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {user.addresses.map((addr) => (
                    <div key={addr.id} className={`p-4 border text-xs flex flex-col justify-between ${
                      addr.isDefault ? 'border-brand-black bg-neutral-50 shadow-sm' : 'border-neutral-200 bg-white'
                    }`}>
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold uppercase text-brand-black">{addr.name}</span>
                            <span className="text-[9px] uppercase px-1.5 py-0.5 bg-neutral-200 font-bold">
                              {addr.type || 'Home'}
                            </span>
                          </div>
                          {addr.isDefault && (
                            <span className="text-[10px] font-bold uppercase text-brand-red">Default</span>
                          )}
                        </div>
                        <p className="text-neutral-600 leading-relaxed">
                          {addr.street}<br />
                          {addr.landmark && `${addr.landmark}, `}{addr.city}, {addr.state} - {addr.pincode}<br />
                          Phone: {addr.phone}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-neutral-200 flex justify-between items-center">
                        {!addr.isDefault && (
                          <button
                            onClick={() => setDefaultAddress(addr.id)}
                            className="text-brand-black hover:text-brand-red font-bold uppercase text-[10px]"
                          >
                            Set As Default
                          </button>
                        )}
                        <button
                          onClick={() => removeAddress(addr.id)}
                          className="text-neutral-400 hover:text-brand-red ml-auto text-[10px] uppercase font-bold"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: PROFILE SETTINGS */}
            {activeTab === 'profile' && (
              <div>
                <h2 className="text-base font-black uppercase tracking-tight text-brand-black mb-6 pb-4 border-b border-neutral-200">
                  Profile Management
                </h2>

                <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md text-xs">
                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Full Name</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
                    />
                  </div>

                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Primary Email</label>
                    <input
                      type="email"
                      disabled
                      value={user.email}
                      className="w-full border border-neutral-200 p-2.5 bg-neutral-100 text-neutral-500 cursor-not-allowed"
                    />
                    <span className="text-[10px] text-neutral-400 mt-1 block">Email address cannot be changed directly.</span>
                  </div>

                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
                    />
                  </div>

                  <button type="submit" className="btn-red py-3 px-6 uppercase font-bold tracking-wider">
                    Save Profile Changes
                  </button>
                </form>

                {/* Password & Email Reset Section */}
                <div className="mt-10 pt-8 border-t border-neutral-200 max-w-md space-y-6">
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-tight text-brand-black flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-brand-red" />
                      <span>Password &amp; Security</span>
                    </h3>
                    <p className="text-xs text-neutral-500 mt-1">
                      Update your password directly or send a password reset link to <strong>{user.email}</strong>.
                    </p>
                  </div>

                  <div className="p-4 bg-neutral-50 border border-neutral-200 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-xs">
                        <span className="font-bold uppercase text-brand-black block">Reset via Email</span>
                        <span className="text-[11px] text-neutral-500">Receive a secure verification link in your inbox.</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleProfileSendResetEmail}
                        disabled={isSendingResetEmail}
                        className="btn-outline py-2 px-3 text-[11px] shrink-0 flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{isSendingResetEmail ? 'Sending...' : 'Send Reset Email'}</span>
                      </button>
                    </div>
                    {profileResetMsg && (
                      <p className="text-[11px] text-green-700 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{profileResetMsg}</span>
                      </p>
                    )}
                  </div>

                  <form onSubmit={handleProfilePasswordChange} className="space-y-4 text-xs">
                    <div>
                      <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                        New Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={profileNewPassword}
                        onChange={(e) => setProfileNewPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
                      />
                    </div>

                    <div>
                      <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={profileConfirmPassword}
                        onChange={(e) => setProfileConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isProfilePasswordSaving}
                      className="btn-black py-3 px-6 uppercase font-bold tracking-wider disabled:opacity-50"
                    >
                      {isProfilePasswordSaving ? 'Updating...' : 'Update Password'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Order & Shipment Tracking Modal */}
      {trackingOrder && (() => {
        const trackNo = trackingOrder.shipment?.trackingNumber || trackingOrder.trackingNumber;
        const providerName =
          trackingOrder.shipment?.providerName || trackingOrder.deliveryMethodName || 'Delivery';
        const shipmentStatus = trackingOrder.shipment?.shipmentStatus || 'Not Booked';
        const trackLinks = buildSafeTrackingLink({
          trackingNumber: trackNo,
          explicitTrackingUrl: trackingOrder.shipment?.trackingUrl,
          providerCode: trackingOrder.shipment?.providerCode || trackingOrder.deliveryMethodCode,
          providers: deliveryProviders,
        });
        const events = trackingOrder.shipment?.events || [];

        return (
          <div className="fixed inset-0 z-50 overflow-y-auto animate-fade-in flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setTrackingOrder(null)} />
            <div className="relative bg-white w-full max-w-xl p-6 sm:p-8 shadow-2xl border border-neutral-300 z-10 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-brand-red block">
                    SHIPMENT & TRACKING DETAILS
                  </span>
                  <h3 className="text-lg font-black uppercase text-brand-black">
                    Order #{trackingOrder.orderNumber}
                  </h3>
                </div>
                <button onClick={() => setTrackingOrder(null)}>
                  <X className="w-5 h-5 text-neutral-400 hover:text-black" />
                </button>
              </div>

              <div className="my-5 p-4 bg-neutral-100 border border-neutral-200 text-xs grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] text-neutral-500 block uppercase font-bold">
                    {providerName} Tracking No
                  </span>
                  {trackNo ? (
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono font-bold text-brand-black">{trackNo}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyTracking(trackNo)}
                        className="text-neutral-500 hover:text-brand-red flex items-center gap-1 text-[11px] font-bold"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </button>
                    </div>
                  ) : (
                    <span className="text-neutral-500 font-medium">Awaiting manual courier booking</span>
                  )}
                </div>
                <div className="sm:text-right">
                  <span className="text-[10px] text-neutral-500 block uppercase font-bold">
                    Shipment Status
                  </span>
                  <span className="font-bold text-brand-red">{shipmentStatus}</span>
                </div>
              </div>

              {/* Official Courier Tracking CTA / Official Page Fallback */}
              {trackNo && (
                <div className="mb-6 flex flex-wrap gap-2">
                  {trackLinks.directTrackingUrl ? (
                    <a
                      href={trackLinks.directTrackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-red py-2.5 px-4 text-xs font-bold uppercase inline-flex items-center gap-1.5"
                    >
                      <Truck className="w-4 h-4" /> TRACK PACKAGE
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : trackLinks.officialPortalUrl ? (
                    <a
                      href={trackLinks.officialPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-red py-2.5 px-4 text-xs font-bold uppercase inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-4 h-4" /> Open {trackLinks.officialPortalLabel}
                    </a>
                  ) : null}
                </div>
              )}

              {/* Shipment Events Timeline (or fallback order progress) */}
              {events.length > 0 ? (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black">
                    Shipment History
                  </h4>
                  <div className="space-y-4 relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-brand-red">
                    {events.map((ev) => (
                      <div key={ev.id} className="relative">
                        <span className="absolute -left-6 top-0.5 w-4 h-4 rounded-full border-2 border-white bg-brand-red" />
                        <div className="flex justify-between items-start gap-2">
                          <h5 className="text-xs font-bold uppercase text-brand-black">{ev.status}</h5>
                          <span className="text-[10px] text-neutral-400">
                            {new Date(ev.createdAt).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-600">{ev.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-brand-red">
                  {trackingOrder.orderStatus === 'Cancelled' || trackingOrder.orderStatus === 'Returned' ? (
                    <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800">
                      This order is marked as <strong>{trackingOrder.orderStatus}</strong>. Contact support for assistance.
                    </div>
                  ) : (
                    ORDER_STATUS_FLOW.map((step, idx) => {
                      const isCompleted = idx <= getStatusStepIndex(trackingOrder.orderStatus);
                      const isCurrent = idx === getStatusStepIndex(trackingOrder.orderStatus);
                      return (
                        <div key={step} className="relative">
                          <span
                            className={`absolute -left-6 top-0.5 w-4 h-4 rounded-full border-2 border-white ${
                              isCompleted ? 'bg-brand-red' : 'bg-neutral-300'
                            }`}
                          />
                          <h4
                            className={`text-xs font-bold uppercase tracking-wide ${
                              isCompleted ? 'text-brand-black' : 'text-neutral-400'
                            }`}
                          >
                            {step}
                            {isCurrent && <span className="ml-2 text-[9px] text-brand-red normal-case">(current)</span>}
                          </h4>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              <button
                onClick={() => setTrackingOrder(null)}
                className="mt-8 w-full btn-black py-3 text-xs uppercase font-bold tracking-wider"
              >
                Close Tracker
              </button>
            </div>
          </div>
        );
      })()}

      {/* Add Address Modal */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto animate-fade-in flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsAddressModalOpen(false)} />
          <div className="relative bg-white w-full max-w-lg p-6 sm:p-8 shadow-2xl border border-neutral-300 z-10">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="text-base font-black uppercase text-brand-black">Add New Address</h3>
              <button onClick={() => setIsAddressModalOpen(false)}>
                <X className="w-5 h-5 text-neutral-400 hover:text-black" />
              </button>
            </div>

            <form onSubmit={handleCreateAddress} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold uppercase text-brand-black block mb-1">Recipient Name *</label>
                  <input
                    type="text"
                    required
                    value={newAddrName}
                    onChange={(e) => setNewAddrName(e.target.value)}
                    placeholder="Rohit Sharma"
                    className="w-full border p-2 bg-neutral-50 focus:border-brand-black"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase text-brand-black block mb-1">Mobile Phone *</label>
                  <input
                    type="tel"
                    required
                    value={newAddrPhone}
                    onChange={(e) => setNewAddrPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full border p-2 bg-neutral-50 focus:border-brand-black"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold uppercase text-brand-black block mb-1">Street Address *</label>
                <input
                  type="text"
                  required
                  value={newAddrStreet}
                  onChange={(e) => setNewAddrStreet(e.target.value)}
                  placeholder="Flat 402, High Street Towers"
                  className="w-full border p-2 bg-neutral-50 focus:border-brand-black"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold uppercase text-brand-black block mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={newAddrCity}
                    onChange={(e) => setNewAddrCity(e.target.value)}
                    placeholder="Mumbai"
                    className="w-full border p-2 bg-neutral-50 focus:border-brand-black"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase text-brand-black block mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={newAddrState}
                    onChange={(e) => setNewAddrState(e.target.value)}
                    placeholder="Maharashtra"
                    className="w-full border p-2 bg-neutral-50 focus:border-brand-black"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase text-brand-black block mb-1">PIN *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={newAddrPincode}
                    onChange={(e) => setNewAddrPincode(e.target.value)}
                    placeholder="400001"
                    className="w-full border p-2 bg-neutral-50 focus:border-brand-black"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold uppercase text-brand-black block mb-1">Landmark</label>
                <input
                  type="text"
                  value={newAddrLandmark}
                  onChange={(e) => setNewAddrLandmark(e.target.value)}
                  placeholder="Near Metro Station"
                  className="w-full border p-2 bg-neutral-50 focus:border-brand-black"
                />
              </div>

              <div className="pt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(false)}
                  className="flex-1 btn-outline py-2.5 text-xs text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-red py-2.5 text-xs text-center"
                >
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen py-24 flex items-center justify-center">
        <span className="text-xs uppercase font-bold tracking-widest text-neutral-400 animate-pulse">
          Loading Client Portal...
        </span>
      </div>
    }>
      <AccountContent />
    </Suspense>
  );
}
