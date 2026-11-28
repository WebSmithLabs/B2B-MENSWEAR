'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Mail, 
  Phone, 
  MapPin, 
  MessageSquare, 
  CreditCard, 
  ShieldCheck, 
  Truck, 
  RotateCcw,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';

export const Footer = () => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setSubscribed(true);
    setNewsletterEmail('');
  };

  return (
    <footer className="bg-[#0A0A0A] text-white pt-16 pb-10 border-t border-neutral-800">
      {/* Brand Value Pillars */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 border-b border-neutral-800">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-neutral-900 border border-neutral-800 text-brand-red shrink-0">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-white">Free Express Shipping</h4>
              <p className="text-xs text-neutral-400 mt-1">Complimentary delivery across India on orders over ₹1,999.</p>
            </div>
          </div>

          <div className="flex items-start space-x-4">
            <div className="p-3 bg-neutral-900 border border-neutral-800 text-brand-red shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-white">100% Genuine Fabrics</h4>
              <p className="text-xs text-neutral-400 mt-1">Ethically sourced Supima cotton, Japanese denim & pure Italian wool.</p>
            </div>
          </div>

          <div className="flex items-start space-x-4">
            <div className="p-3 bg-neutral-900 border border-neutral-800 text-brand-red shrink-0">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-white">7-Day Hassle-Free Returns</h4>
              <p className="text-xs text-neutral-400 mt-1">Doorstep return pickup & instant refunds or exchanges.</p>
            </div>
          </div>

          <div className="flex items-start space-x-4">
            <div className="p-3 bg-neutral-900 border border-neutral-800 text-brand-red shrink-0">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-white">Secure Encrypted Payments</h4>
              <p className="text-xs text-neutral-400 mt-1">Protected via Razorpay 256-bit SSL, UPI, Cards & COD.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links & Info */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Info */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-block mb-4">
              <div className="flex flex-col">
                <span className="text-3xl font-black tracking-tighter text-white uppercase font-display">
                  B2B<span className="text-brand-red">.</span>
                </span>
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-neutral-400">
                  MENS WEAR
                </span>
              </div>
            </Link>
            <p className="text-neutral-400 text-xs leading-relaxed max-w-sm mb-6">
              B2B Mens Wear is India&apos;s premier destination for contemporary men&apos;s tailoring and luxury everyday essentials. Combining modern minimalism, architectural silhouettes, and unmatched fabric craft.
            </p>

            <div className="space-y-2 text-xs text-neutral-300">
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-brand-red" />
                <a href="tel:+919876543210" className="hover:text-white transition-colors">+91 98765 43210</a> (Mon - Sat: 10AM - 8PM)
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-brand-red" />
                <a href="mailto:concierge@b2bmenswear.com" className="hover:text-white transition-colors">concierge@b2bmenswear.com</a>
              </p>
              <p className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-green-500" />
                <a 
                  href="https://wa.me/919876543210?text=Hello%20B2B%20Mens%20Wear,%20I%20need%20assistance%20with%20my%20order." 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="hover:text-green-400 text-green-500 font-semibold transition-colors"
                >
                  WhatsApp VIP Support &rarr;
                </a>
              </p>
              <p className="flex items-start gap-2 pt-1 text-neutral-400">
                <MapPin className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
                <span>B2B Mens Wear Flagship Store, 42 Luxury Fashion Boulevard, Bandra West, Mumbai 400050</span>
              </p>
            </div>
          </div>

          {/* Clothing Categories */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4 border-l-2 border-brand-red pl-2">
              Collections
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li><Link href="/shop?category=t-shirts" className="hover:text-brand-red transition-colors">Supima T-Shirts</Link></li>
              <li><Link href="/shop?category=shirts" className="hover:text-brand-red transition-colors">Oxford & Linen Shirts</Link></li>
              <li><Link href="/shop?category=formal-wear" className="hover:text-brand-red transition-colors">Italian Blazers & Suits</Link></li>
              <li><Link href="/shop?category=jackets" className="hover:text-brand-red transition-colors">Leather & Bomber Jackets</Link></li>
              <li><Link href="/shop?category=jeans" className="hover:text-brand-red transition-colors">Selvedge Denim</Link></li>
              <li><Link href="/shop?category=traditional-wear" className="hover:text-brand-red transition-colors">Bandhgala & Kurtas</Link></li>
              <li><Link href="/shop?category=accessories" className="hover:text-brand-red transition-colors">Belts & Accessories</Link></li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4 border-l-2 border-brand-red pl-2">
              Customer Care
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li><Link href="/account?tab=orders" className="hover:text-brand-red transition-colors">Track Your Order</Link></li>
              <li><Link href="/contact" className="hover:text-brand-red transition-colors">Contact Concierge</Link></li>
              <li><Link href="/account" className="hover:text-brand-red transition-colors">My Account & Wishlist</Link></li>
              <li><Link href="/about" className="hover:text-brand-red transition-colors">Our Brand Heritage</Link></li>
              <li><Link href="/admin" className="text-brand-red hover:underline font-semibold">Admin Panel Portal</Link></li>
            </ul>
          </div>

          {/* Newsletter Box */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4 border-l-2 border-brand-red pl-2">
              Privilege Club
            </h4>
            <p className="text-xs text-neutral-400 leading-relaxed mb-4">
              Subscribe to unlock private seasonal sales, runway previews, and an instant <strong>15% voucher</strong>.
            </p>

            {subscribed ? (
              <div className="p-3 bg-neutral-900 border border-green-800 text-green-400 text-xs">
                <div className="flex items-center gap-1.5 font-bold mb-1">
                  <CheckCircle2 className="w-4 h-4 text-green-400" /> You&apos;re on the list!
                </div>
                Use code <span className="text-white font-mono bg-neutral-800 px-1 py-0.5 font-bold">B2BFIRST15</span> at checkout.
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2">
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full bg-neutral-900 border border-neutral-700 text-white placeholder-neutral-500 text-xs px-3 py-2.5 focus:outline-none focus:border-brand-red"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-brand-red text-white text-xs font-bold uppercase tracking-wider py-2.5 hover:bg-brand-red-hover transition-colors flex items-center justify-center gap-2"
                >
                  Join Club <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Copyright & Payment Methods */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-neutral-900 flex flex-col md:flex-row items-center justify-between text-xs text-neutral-500 gap-4">
        <div>
          &copy; {new Date().getFullYear()} B2B MENS WEAR. All rights reserved. Crafted for the modern gentleman.
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-3 gap-y-2 text-neutral-400">
          <span className="text-[10px] uppercase tracking-wider font-semibold">Payment Partners:</span>
          <span className="font-semibold text-neutral-300">Razorpay</span>
          <span>•</span>
          <span className="font-semibold text-neutral-300">UPI (GPay / PhonePe)</span>
          <span>•</span>
          <span className="font-semibold text-neutral-300">Visa / Mastercard</span>
          <span>•</span>
          <span className="font-semibold text-neutral-300">Cash on Delivery</span>
        </div>
      </div>
    </footer>
  );
};
