'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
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
  X
} from 'lucide-react';
import { CustomerAddress, Order } from '@/types';

function AccountContent() {
  const searchParams = useSearchParams();
  const { 
    user, 
    login, 
    register,
    loginWithOAuth,
    logout, 
    updateProfile, 
    addAddress, 
    removeAddress, 
    setDefaultAddress,
    orders, 
    wishlist, 
    toggleWishlist, 
    products, 
    addToCart, 
    formatPrice,
    showToast 
  } = useStore();

  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'wishlist' | 'addresses'>('orders');
  
  // Auth form states
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');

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
    try {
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

  const handleOAuthLogin = async (provider: 'google') => {
    const res = await loginWithOAuth(provider);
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

  // If user is not logged in, show elegant login/register view
  if (!user) {
    return (
      <div className="bg-neutral-50 min-h-screen py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto bg-white p-8 border border-neutral-300 shadow-xl">
          <div className="text-center mb-6">
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red block mb-1">
              B2B PRIVILEGE CLIENTELE
            </span>
            <h1 className="text-2xl font-black uppercase tracking-tight text-brand-black">
              {authMode === 'login' ? 'Gentleman Login' : 'Register Account'}
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              {authMode === 'login'
                ? 'Sign in to track orders, manage delivery addresses & save wishlist items.'
                : 'Create your account to unlock private access and expedited checkouts.'}
            </p>
          </div>

          <div className="flex border-b border-neutral-200 mb-6 text-xs font-bold uppercase">
            <button
              onClick={() => setAuthMode('login')}
              className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                authMode === 'login' ? 'border-brand-red text-brand-red' : 'border-transparent text-neutral-400 hover:text-black'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setAuthMode('register')}
              className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                authMode === 'register' ? 'border-brand-red text-brand-red' : 'border-transparent text-neutral-400 hover:text-black'
              }`}
            >
              Register
            </button>
          </div>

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

            <div>
              <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">Password</label>
              <input
                type="password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-neutral-300 p-2.5 bg-neutral-50 focus:outline-none focus:border-brand-black"
              />
            </div>

            <button
              type="submit"
              disabled={isAuthSubmitting}
              className="w-full btn-red py-3.5 uppercase font-bold tracking-wider mt-4 disabled:opacity-50"
            >
              {isAuthSubmitting
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Sign In to Account'
                : 'Create Gentleman Account'}
            </button>

            {/* OAuth Providers (enable Google in Supabase Dashboard → Authentication → Providers) */}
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
          </form>
        </div>
      </div>
    );
  }

  // Wishlist products
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  // Orders belonging to the logged-in customer (matched by checkout email)
  const userOrders = orders.filter(
    (o) => o.customer?.email && o.customer.email.toLowerCase() === user.email.toLowerCase()
  );

  const ORDER_STATUS_FLOW = ['Processing', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'];

  const getStatusStepIndex = (status: Order['orderStatus']) => ORDER_STATUS_FLOW.indexOf(status);

  // Tracking step helper
  const trackingSteps = [
    { title: 'Order Confirmed', desc: 'Garments verified & payment captured' },
    { title: 'Tailoring & QC Packed', desc: 'Garments steamed & sealed in luxury box' },
    { title: 'Shipped via Air', desc: 'Dispatched from Mumbai Central Hub' },
    { title: 'Out For Delivery', desc: 'Courier agent en route to your address' },
    { title: 'Delivered', desc: 'Signed & handed over to customer' },
  ];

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
                  <Link href="/shop" className="text-xs font-bold uppercase text-brand-red hover:underline">
                    New Purchase &rarr;
                  </Link>
                </div>

                {userOrders.length === 0 ? (
                  <div className="text-center py-12 text-neutral-400">
                    <Package className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
                    <p className="text-xs">No orders placed yet.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {userOrders.map((order) => (
                      <div key={order.id} className="border border-neutral-200 overflow-hidden shadow-sm">
                        {/* Order Header Bar */}
                        <div className="bg-neutral-50 p-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-neutral-400 block">Order Placed</span>
                              <span className="font-semibold text-brand-black">
                                {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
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
                          </div>

                          <div className="flex items-center gap-2">
                            <span className={`px-2.5 py-1 text-[10px] uppercase font-bold tracking-wider ${
                              order.orderStatus === 'Delivered'
                                ? 'bg-green-100 text-green-800'
                                : order.orderStatus === 'Shipped' || order.orderStatus === 'Out for Delivery'
                                ? 'bg-blue-100 text-blue-800'
                                : order.orderStatus === 'Cancelled'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {order.orderStatus}
                            </span>
                            <button
                              onClick={() => setTrackingOrder(order)}
                              className="btn-black py-1.5 px-3 text-[10px] uppercase font-bold flex items-center gap-1"
                            >
                              <Truck className="w-3.5 h-3.5 text-brand-red" /> Live Track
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
                                <p className="text-[11px] text-neutral-500">Size: {item.size} • Color: {item.color} • Qty: {item.quantity}</p>
                              </div>
                              <span className="font-bold text-brand-black">
                                {formatPrice(item.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Shipping Destination */}
                        <div className="px-4 py-2.5 bg-neutral-50 border-t border-neutral-100 text-[11px] text-neutral-500 flex justify-between items-center">
                          <span>Delivering to: <strong className="text-neutral-800">{order.shippingAddress.street}, {order.shippingAddress.city}</strong></span>
                          <span>Est: <strong className="text-neutral-800">{order.estimatedDelivery}</strong></span>
                        </div>
                      </div>
                    ))}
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
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Live Order Tracking Modal */}
      {trackingOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto animate-fade-in flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setTrackingOrder(null)} />
          <div className="relative bg-white w-full max-w-xl p-6 sm:p-8 shadow-2xl border border-neutral-300 z-10">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <div>
                <span className="text-[10px] uppercase font-bold text-brand-red block">LIVE CONCIERGE TRACKER</span>
                <h3 className="text-lg font-black uppercase text-brand-black">Order #{trackingOrder.orderNumber}</h3>
              </div>
              <button onClick={() => setTrackingOrder(null)}>
                <X className="w-5 h-5 text-neutral-400 hover:text-black" />
              </button>
            </div>

            <div className="my-6 p-3 bg-neutral-100 border border-neutral-200 text-xs flex justify-between items-center">
              <div>
                <span className="text-[10px] text-neutral-500 block uppercase font-bold">DTDC Air Tracking No</span>
                <span className="font-mono font-bold text-brand-black">{trackingOrder.trackingNumber}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-neutral-500 block uppercase font-bold">Estimated Arrival</span>
                <span className="font-bold text-brand-red">{trackingOrder.estimatedDelivery}</span>
              </div>
            </div>

            {/* Stepper Timeline */}
            <div className="space-y-6 relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-brand-red">
              {trackingOrder.orderStatus === 'Cancelled' ? (
                <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800">
                  This order has been cancelled. Please contact support for refunds or re-ordering.
                </div>
              ) : (
                <div className="space-y-6 relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-brand-red">
                  {trackingSteps.map((step, idx) => {
                    const isCompleted = idx <= getStatusStepIndex(trackingOrder.orderStatus);
                    const isCurrent = idx === getStatusStepIndex(trackingOrder.orderStatus);
                    return (
                      <div key={idx} className="relative">
                        <span className={`absolute -left-6 top-0.5 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center ${
                          isCompleted ? 'bg-brand-red' : 'bg-neutral-300'
                        }`} />
                        <h4 className={`text-xs font-bold uppercase tracking-wide ${isCompleted ? 'text-brand-black' : 'text-neutral-400'}`}>
                          {step.title}
                          {isCurrent && <span className="ml-2 text-[9px] text-brand-red normal-case">(current)</span>}
                        </h4>
                        <p className="text-[11px] text-neutral-500">{step.desc}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              onClick={() => setTrackingOrder(null)}
              className="mt-8 w-full btn-black py-3 text-xs uppercase font-bold tracking-wider"
            >
              Close Tracker
            </button>
          </div>
        </div>
      )}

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
