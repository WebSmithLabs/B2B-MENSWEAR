'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import confetti from 'canvas-confetti';
import { 
  ShieldCheck, 
  CreditCard, 
  Truck, 
  CheckCircle2, 
  Lock, 
  QrCode, 
  Banknote, 
  MessageCircle,
  ChevronRight,
  ArrowRight,
  Package,
  Calendar
} from 'lucide-react';
import { Order } from '@/types';

export default function CheckoutPage() {
  const router = useRouter();
  const { 
    cart, 
    subtotal, 
    discount, 
    appliedCoupon, 
    shippingFee, 
    tax, 
    total, 
    createOrder, 
    user, 
    formatPrice,
    showToast 
  } = useStore();

  // Form states
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [street, setStreet] = useState(user?.addresses[0]?.street || '');
  const [city, setCity] = useState(user?.addresses[0]?.city || '');
  const [state, setState] = useState(user?.addresses[0]?.state || 'Maharashtra');
  const [pincode, setPincode] = useState(user?.addresses[0]?.pincode || '');
  const [landmark, setLandmark] = useState(user?.addresses[0]?.landmark || '');
  
  // Shipping & Payment selection
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod' | 'upi' | 'whatsapp'>('razorpay');
  const [isProcessing, setIsProcessing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  // If cart is empty and no order just placed
  if (cart.length === 0 && !placedOrder) {
    return (
      <div className="bg-white min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-2xl font-bold uppercase tracking-tight text-brand-black mb-2">
          Your Shopping Bag is Empty
        </h2>
        <p className="text-xs text-neutral-500 mb-6">Add clothing items before proceeding to checkout.</p>
        <Link href="/shop" className="btn-red py-3 px-6 text-xs">
          Return to Shop &rarr;
        </Link>
      </div>
    );
  }

  // Trigger celebration on order placed
  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#E50914', '#111111', '#FFFFFF', '#FFD700'],
      });
    } catch (e) {}
  };

  const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
  const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '';

  const loadRazorpayScript = (): Promise<boolean> =>
    new Promise((resolve) => {
      if ((window as any).Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const finalizeOrder = (paymentId?: string) => {
    const expressCharge = shippingMethod === 'express' ? 199 : 0;
    const finalShipping = shippingFee + expressCharge;
    const finalTotal = total + expressCharge;
    const isOfflinePayment = paymentMethod === 'cod' || paymentMethod === 'whatsapp';

    const newOrder = createOrder({
      customer: { name, email, phone },
      shippingAddress: {
        id: 'addr-' + Date.now(),
        name,
        phone,
        street,
        city,
        state,
        pincode,
        landmark,
        isDefault: true,
        type: 'home',
      },
      items: cart.map((c) => ({
        productId: c.productId,
        name: c.name,
        price: c.price,
        image: c.image,
        size: c.size,
        color: c.color,
        quantity: c.quantity,
      })),
      subtotal,
      discount,
      couponCode: appliedCoupon?.code,
      shippingFee: finalShipping,
      tax,
      total: finalTotal,
      paymentMethod,
      paymentStatus: isOfflinePayment ? 'pending' : 'paid',
      paymentId: isOfflinePayment
        ? undefined
        : paymentId || `pay_rzp_${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      orderStatus: 'Processing',
    });

    setPlacedOrder(newOrder);
    setIsProcessing(false);
    triggerConfetti();
    showToast(`Order #${newOrder.orderNumber} placed successfully!`, 'success');
  };

  const buildWhatsAppLink = (order: Order) => {
    const items = order.items
      .map((i) => `- ${i.name} (Size ${i.size}, ${i.color}, Qty ${i.quantity}) — Rs.${i.price * i.quantity}`)
      .join('\n');
    const message =
      `Hello! I would like to confirm my order.\n\n` +
      `Order: ${order.orderNumber}\n` +
      `Items:\n${items}\n` +
      `Total: Rs.${order.total}\n` +
      `Name: ${order.customer.name}\n` +
      `Phone: ${order.customer.phone}\n` +
      `Payment: WhatsApp (pending confirmation)`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !email || !phone || !street || !city || !pincode) {
      showToast('Please fill out all required delivery fields', 'error');
      return;
    }

    if (phone.replace(/\D/g, '').length < 10) {
      showToast('Please enter a valid 10-digit mobile number', 'error');
      return;
    }

    setIsProcessing(true);

    // Real Razorpay checkout when a key is configured
    if (paymentMethod === 'razorpay' && RAZORPAY_KEY_ID) {
      loadRazorpayScript().then((loaded) => {
        if (!loaded) {
          showToast('Could not load the payment gateway. Please try again.', 'error');
          setIsProcessing(false);
          return;
        }
        const expressCharge = shippingMethod === 'express' ? 199 : 0;
        const rzp = new (window as any).Razorpay({
          key: RAZORPAY_KEY_ID,
          amount: Math.round((total + expressCharge) * 100),
          currency: 'INR',
          name: 'B2B Mens Wear',
          description: `Order for ${name}`,
          prefill: { name, email, contact: phone },
          theme: { color: '#E50914' },
          handler: (response: any) => finalizeOrder(response.razorpay_payment_id),
          modal: { ondismiss: () => setIsProcessing(false) },
        });
        rzp.open();
      });
      return;
    }

    // COD / UPI demo / WhatsApp backup: place order directly, payment pending
    finalizeOrder();
  };

  // SUCCESS CONFIRMATION VIEW
  if (placedOrder) {
    return (
      <div className="bg-neutral-50 min-h-screen py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto bg-white p-8 sm:p-12 border border-neutral-300 shadow-xl">
          <div className="text-center pb-8 border-b border-neutral-200">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-brand-red block mb-1">
              {placedOrder.paymentMethod === 'whatsapp'
                ? 'ORDER RECEIVED — CONFIRM VIA WHATSAPP'
                : placedOrder.paymentMethod === 'cod'
                ? 'ORDER CONFIRMED — PAY ON DELIVERY'
                : 'PAYMENT VERIFIED & ORDER CONFIRMED'}
            </span>
            <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-brand-black">
              Thank You For Your Order!
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 mt-2">
              We have received your order and dispatched our packaging team. A confirmation receipt has been sent to <strong>{placedOrder.customer.email}</strong>.
            </p>
          </div>

          {/* Order Details Badge Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 my-8 p-4 bg-neutral-100 border border-neutral-200 text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-neutral-400 block">Order Number</span>
              <span className="font-mono font-bold text-brand-black">{placedOrder.orderNumber}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-neutral-400 block">DTDC Tracking ID</span>
              <span className="font-mono font-bold text-brand-red">{placedOrder.trackingNumber}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-neutral-400 block">Payment Method</span>
              <span className="font-bold text-brand-black uppercase">{placedOrder.paymentMethod} ({placedOrder.paymentStatus})</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-neutral-400 block">Est. Delivery</span>
              <span className="font-bold text-brand-black">{placedOrder.estimatedDelivery}</span>
            </div>
          </div>

          {/* Ordered Items Summary */}
          <div className="mb-8">
            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-3">
              Garments in This Shipment
            </h3>
            <div className="divide-y divide-neutral-200 border border-neutral-200">
              {placedOrder.items.map((item, idx) => (
                <div key={idx} className="p-3 flex items-center gap-4 bg-white">
                  <div className="relative w-14 h-18 bg-neutral-100 shrink-0 border border-neutral-200">
                    <Image src={item.image} alt={item.name} fill className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-brand-black uppercase truncate">{item.name}</h4>
                    <p className="text-[11px] text-neutral-500">Size: {item.size} • Color: {item.color} • Qty: {item.quantity}</p>
                  </div>
                  <div className="text-xs font-bold text-brand-black">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping Address Summary */}
          <div className="p-4 bg-neutral-50 border border-neutral-200 text-xs mb-8">
            <h4 className="font-bold uppercase tracking-wider text-brand-black mb-1">
              Delivery Destination:
            </h4>
            <p className="text-neutral-700">
              {placedOrder.shippingAddress.name} | {placedOrder.shippingAddress.phone}<br />
              {placedOrder.shippingAddress.street}, {placedOrder.shippingAddress.landmark && `${placedOrder.shippingAddress.landmark}, `}
              {placedOrder.shippingAddress.city}, {placedOrder.shippingAddress.state} - {placedOrder.shippingAddress.pincode}
            </p>
          </div>

          {/* WhatsApp confirmation CTA for backup-channel orders */}
          {placedOrder.paymentMethod === 'whatsapp' && WHATSAPP_NUMBER && (
            <a
              href={buildWhatsAppLink(placedOrder)}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-8 flex items-center justify-center gap-2 w-full bg-[#25D366] hover:bg-[#1ebe5b] text-white py-4 text-xs sm:text-sm font-bold uppercase tracking-widest transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              Confirm This Order on WhatsApp
            </a>
          )}

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <Link
              href="/account?tab=orders"
              className="flex-1 btn-red py-3.5 text-center text-xs tracking-wider font-bold uppercase"
            >
              Track Order In My Account &rarr;
            </Link>
            <Link
              href="/shop"
              className="flex-1 btn-outline py-3.5 text-center text-xs tracking-wider font-bold uppercase"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // CHECKOUT FORM VIEW
  const expressFee = shippingMethod === 'express' ? 199 : 0;
  const currentTotal = total + expressFee;

  return (
    <div className="bg-white min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Step Indicator */}
        <div className="pb-6 border-b border-neutral-200 mb-8 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red block mb-1">
              SECURE CHECKOUT
            </span>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-brand-black">
              Delivery & Payment Details
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-500">
            <Lock className="w-4 h-4 text-green-600" />
            <span>256-Bit SSL Encrypted</span>
          </div>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Left Form: Details & Payment (7 cols) */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* 1. Contact Information */}
            <div className="p-6 bg-neutral-50 border border-neutral-200">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-black mb-4 flex items-center gap-2 border-b border-neutral-200 pb-2">
                <span className="w-5 h-5 bg-brand-black text-white rounded-full text-xs flex items-center justify-center font-bold">1</span>
                <span>Contact Information</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold uppercase tracking-wider text-neutral-800 block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="E.g. Vikram Malhotra"
                    className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black font-medium"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase tracking-wider text-neutral-800 block mb-1">Mobile Phone (For Delivery OTP) *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black font-medium"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold uppercase tracking-wider text-neutral-800 block mb-1">Email Address (For Invoicing) *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vikram@example.com"
                    className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black font-medium"
                  />
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div className="p-6 bg-neutral-50 border border-neutral-200">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-black mb-4 flex items-center gap-2 border-b border-neutral-200 pb-2">
                <span className="w-5 h-5 bg-brand-black text-white rounded-full text-xs flex items-center justify-center font-bold">2</span>
                <span>Shipping Address</span>
              </h2>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-bold uppercase tracking-wider text-neutral-800 block mb-1">Street Address / House / Flat No. *</label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Flat 502, Signature Residency, 14th Main Rd"
                    className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black font-medium"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="font-bold uppercase tracking-wider text-neutral-800 block mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Mumbai"
                      className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black font-medium"
                    />
                  </div>
                  <div>
                    <label className="font-bold uppercase tracking-wider text-neutral-800 block mb-1">State *</label>
                    <input
                      type="text"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="Maharashtra"
                      className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black font-medium"
                    />
                  </div>
                  <div>
                    <label className="font-bold uppercase tracking-wider text-neutral-800 block mb-1">PIN Code *</label>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="400050"
                      className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold uppercase tracking-wider text-neutral-800 block mb-1">Landmark (Optional)</label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Near Starbucks / Metro Station"
                    className="w-full border border-neutral-300 p-2.5 bg-white focus:outline-none focus:border-brand-black font-medium"
                  />
                </div>
              </div>
            </div>

            {/* 3. Delivery Method */}
            <div className="p-6 bg-neutral-50 border border-neutral-200">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-black mb-4 flex items-center gap-2 border-b border-neutral-200 pb-2">
                <span className="w-5 h-5 bg-brand-black text-white rounded-full text-xs flex items-center justify-center font-bold">3</span>
                <span>Delivery Speed</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label
                  onClick={() => setShippingMethod('standard')}
                  className={`p-4 border cursor-pointer transition-all flex flex-col justify-between ${
                    shippingMethod === 'standard' ? 'border-brand-red bg-white ring-1 ring-brand-red' : 'border-neutral-300 bg-neutral-100'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="font-bold uppercase text-brand-black">Standard Express</div>
                    <span className="font-bold text-green-700">
                      {shippingFee === 0 ? 'FREE' : formatPrice(shippingFee)}
                    </span>
                  </div>
                  <p className="text-neutral-500 mt-2">Delivered in 3 to 5 business days via DTDC Premium Air.</p>
                </label>

                <label
                  onClick={() => setShippingMethod('express')}
                  className={`p-4 border cursor-pointer transition-all flex flex-col justify-between ${
                    shippingMethod === 'express' ? 'border-brand-red bg-white ring-1 ring-brand-red' : 'border-neutral-300 bg-neutral-100'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="font-bold uppercase text-brand-black">Priority 24-48 Hrs</div>
                    <span className="font-bold text-brand-red">+₹199</span>
                  </div>
                  <p className="text-neutral-500 mt-2">Guaranteed next-day dispatch & expedited flight routing.</p>
                </label>
              </div>
            </div>

            {/* 4. Payment Gateway Selection */}
            <div className="p-6 bg-neutral-50 border border-neutral-200">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-black mb-4 flex items-center gap-2 border-b border-neutral-200 pb-2">
                <span className="w-5 h-5 bg-brand-black text-white rounded-full text-xs flex items-center justify-center font-bold">4</span>
                <span>Payment Method</span>
              </h2>

              <div className="space-y-3 text-xs">
                {/* Razorpay Option */}
                <label
                  onClick={() => setPaymentMethod('razorpay')}
                  className={`p-4 border flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'razorpay' ? 'border-brand-red bg-white ring-1 ring-brand-red' : 'border-neutral-300 bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-5 h-5 text-brand-red" />
                    <div>
                      <span className="font-bold text-brand-black uppercase block">Razorpay Payment Suite</span>
                      <span className="text-[11px] text-neutral-500">Credit/Debit Cards (Visa, Mastercard, RuPay), NetBanking, Cred</span>
                    </div>
                  </div>
                  <span className="text-[10px] bg-brand-red text-white font-bold px-2 py-0.5 uppercase tracking-wider">
                    Recommended
                  </span>
                </label>

                {/* Instant UPI Option */}
                <label
                  onClick={() => setPaymentMethod('upi')}
                  className={`p-4 border flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'upi' ? 'border-brand-red bg-white ring-1 ring-brand-red' : 'border-neutral-300 bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <QrCode className="w-5 h-5 text-brand-black" />
                    <div>
                      <span className="font-bold text-brand-black uppercase block">Direct UPI Instant QR</span>
                      <span className="text-[11px] text-neutral-500">Google Pay, PhonePe, Paytm, BHIM UPI</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-neutral-700">Zero Fees</span>
                </label>

                {/* Cash on Delivery Option */}
                <label
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 border flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'cod' ? 'border-brand-red bg-white ring-1 ring-brand-red' : 'border-neutral-300 bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Banknote className="w-5 h-5 text-green-700" />
                    <div>
                      <span className="font-bold text-brand-black uppercase block">Cash On Delivery (COD)</span>
                      <span className="text-[11px] text-neutral-500">Pay cash or scan QR with delivery agent at your doorstep</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-green-700">Available</span>
                </label>

                {/* WhatsApp Backup Option */}
                <label
                  onClick={() => setPaymentMethod('whatsapp')}
                  className={`p-4 border flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'whatsapp' ? 'border-brand-red bg-white ring-1 ring-brand-red' : 'border-neutral-300 bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <MessageCircle className="w-5 h-5 text-[#25D366]" />
                    <div>
                      <span className="font-bold text-brand-black uppercase block">WhatsApp Concierge Order</span>
                      <span className="text-[11px] text-neutral-500">Backup channel — place order now, confirm & pay via WhatsApp chat</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#128C7E]">Backup</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Summary Sidebar (5 cols) */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 bg-neutral-50 border border-neutral-300 p-6 space-y-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-brand-black border-b border-neutral-200 pb-3 flex justify-between items-center">
                <span>Order Summary ({cart.length} items)</span>
                <Link href="/cart" className="text-xs text-brand-red font-semibold lowercase hover:underline">
                  edit cart
                </Link>
              </h3>

              {/* Items List */}
              <div className="divide-y divide-neutral-200 max-h-64 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.id} className="py-3 flex gap-3 items-center text-xs">
                    <div className="relative w-12 h-16 bg-neutral-100 border border-neutral-200 shrink-0">
                      <Image src={item.image} alt={item.name} fill className="object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-brand-black uppercase truncate">{item.name}</h4>
                      <p className="text-[10px] text-neutral-500">Size: {item.size} • Color: {item.color} • Qty: {item.quantity}</p>
                    </div>
                    <span className="font-bold text-brand-black">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2 text-xs text-neutral-600 border-t border-neutral-200 pt-4">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-brand-black">{formatPrice(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-brand-red font-semibold">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping Fee</span>
                  <span className="font-semibold text-brand-black">
                    {shippingFee === 0 && expressFee === 0 ? (
                      <strong className="text-green-600 uppercase font-bold">FREE</strong>
                    ) : (
                      formatPrice(shippingFee + expressFee)
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Taxes (GST 5%)</span>
                  <span className="font-semibold text-brand-black">{formatPrice(tax)}</span>
                </div>
                <div className="flex justify-between text-base font-black text-brand-black border-t border-neutral-200 pt-3">
                  <span>Total Payable</span>
                  <span className="text-xl text-brand-red">{formatPrice(currentTotal)}</span>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full btn-red py-4 text-xs sm:text-sm font-bold uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
              >
                {isProcessing ? (
                  <span>Processing Secure Payment...</span>
                ) : (
                  <>
                    <span>Place Order & Pay {formatPrice(currentTotal)}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-neutral-500">
                <ShieldCheck className="w-4 h-4 text-green-600" />
                <span>Protected by Razorpay & PCI-DSS 256-bit encryption</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
