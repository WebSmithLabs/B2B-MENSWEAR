'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/product/ProductCard';
import { formatThresholdRuleLabel } from '@/lib/geo';
import { Banner } from '@/types';
import { 
  ArrowRight, 
  Sparkles, 
  Truck, 
  ShieldCheck, 
  RotateCcw, 
  Clock, 
  Star, 
  CheckCircle2, 
  Tag, 
  SlidersHorizontal 
} from 'lucide-react';

const DEFAULT_BANNER: Banner = {
  id: 'default-hero',
  title: 'STYLE THAT DEFINES YOU.',
  subtitle: 'Discover precision-tailored menswear crafted from Supima cotton, Italian wool and Japanese denim.',
  badge: 'NEW SEASON',
  ctaText: 'Shop Now',
  ctaLink: '/shop',
  image: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=1600&q=80',
  isActive: true,
};

export default function HomePage() {
  const { products, categories, banners, reviews, shippingSettings, siteSettings } = useStore();
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);

  // Only active banners rotate; fall back to a default hero when none exist
  const displayBanners =
    banners.length > 0 ? banners.filter((b) => b.isActive) : [];
  const heroSlides =
    displayBanners.length > 0 ? displayBanners : [DEFAULT_BANNER];

  // Auto rotate banners every 7 seconds
  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentBannerIndex((prev) => (prev + 1) % heroSlides.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const activeBanner = heroSlides[currentBannerIndex] || heroSlides[0];

  const newArrivals = products.filter((p) => p.isNew).slice(0, 4);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);
  const featuredCategories = categories.filter((c) => c.featured).slice(0, 6);

  // Countdown timer simulation for special offers
  const [timeLeft, setTimeLeft] = useState({ hours: 14, minutes: 42, seconds: 18 });
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: 59, seconds: 59 };
        if (prev.hours > 0) return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 24, minutes: 0, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-white">
      {/* 1. HERO BANNER SECTION */}
      <section className="relative w-full h-[68svh] min-h-[420px] max-h-[700px] sm:h-[82vh] sm:min-h-[580px] sm:max-h-[850px] bg-neutral-900 overflow-hidden">
        {heroSlides.map((banner, idx) => (
          <div
            key={banner.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              idx === currentBannerIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
          >
            <Image
              src={banner.image}
              alt={banner.title}
              fill
              priority={idx === 0}
              className="object-cover object-top filter brightness-[0.78]"
            />
            {/* Gradient Overlays */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/40 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

            {/* Hero Content */}
            <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-start text-white">
              {banner.badge && (
                <div className="inline-flex items-center gap-2 bg-brand-red text-white text-[10px] sm:text-xs font-bold uppercase tracking-[0.25em] px-3.5 py-1 mb-4 shadow-sm animate-fade-in">
                  <Sparkles className="w-3.5 h-3.5" />
                  {banner.badge}
                </div>
              )}

              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black uppercase tracking-tight text-white max-w-2xl font-display leading-[1.05] drop-shadow-md">
                {banner.title.split('DEFINES').length > 1 ? (
                  <>
                    STYLE THAT <span className="text-brand-red">DEFINES</span> YOU.
                  </>
                ) : (
                  banner.title
                )}
              </h1>

              <p className="mt-4 sm:mt-5 text-sm sm:text-base lg:text-lg text-neutral-200 max-w-xl font-light leading-relaxed drop-shadow">
                {banner.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/shop"
                  className="btn-red py-3.5 px-8 text-xs sm:text-sm tracking-widest font-bold shadow-lg"
                >
                  Shop Now &rarr;
                </Link>
                <Link
                  href="/categories"
                  className="bg-white/10 hover:bg-white text-white hover:text-brand-black backdrop-blur-sm border border-white/30 py-3.5 px-8 text-xs sm:text-sm tracking-widest font-bold uppercase transition-all duration-200"
                >
                  Explore Collection
                </Link>
              </div>
            </div>
          </div>
        ))}

        {/* Carousel Slide Indicators */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {heroSlides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentBannerIndex(idx)}
              className={`h-1.5 transition-all duration-300 ${
                idx === currentBannerIndex ? 'w-8 bg-brand-red' : 'w-2 bg-white/40 hover:bg-white'
              }`}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
        </div>
      </section>

      {/* 2. VALUE PROPOSITIONS STRIP */}
      <section className="bg-neutral-50 border-y border-neutral-200 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="p-2.5 bg-white border border-neutral-200 text-brand-red shadow-sm">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black">Verified Courier &amp; Pickup</h4>
                <p className="text-[11px] text-neutral-500">
                  {shippingSettings.freeShippingEnabled
                    ? formatThresholdRuleLabel(
                        shippingSettings.freeShippingThreshold,
                        shippingSettings.thresholdOperator
                      )
                    : 'PIN-verified Indian courier options'}
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="p-2.5 bg-white border border-neutral-200 text-brand-red shadow-sm">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black">Supima & Italian Wool</h4>
                <p className="text-[11px] text-neutral-500">Curated menswear fabrics &amp; tailoring</p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="p-2.5 bg-white border border-neutral-200 text-brand-red shadow-sm">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black">Clear Returns</h4>
                <p className="text-[11px] text-neutral-500">
                  {siteSettings.returnWindowDays != null
                    ? `${siteSettings.returnWindowDays}-day return eligibility`
                    : 'Transparent store return policy'}
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="p-2.5 bg-white border border-neutral-200 text-brand-red shadow-sm">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black">5 KM Local Pickup</h4>
                <p className="text-[11px] text-neutral-500">Free store collection within pickup radius</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FEATURED CATEGORIES SECTION */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 pb-4 border-b border-neutral-200">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-red block mb-1">
              Curated Wardrobe
            </span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-brand-black">
              Featured Categories
            </h2>
          </div>
          <Link
            href="/categories"
            className="mt-3 sm:mt-0 text-xs font-bold uppercase tracking-wider text-neutral-900 hover:text-brand-red flex items-center gap-1 group"
          >
            <span>View All 10 Categories</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {featuredCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group relative aspect-[3/4] bg-neutral-100 overflow-hidden border border-neutral-200"
            >
              <Image
                src={cat.image}
                alt={cat.name}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute inset-x-3 bottom-3 text-white">
                <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-300 block">
                  {cat.itemCount} Items
                </span>
                <h3 className="text-sm font-bold uppercase tracking-tight text-white group-hover:text-brand-red transition-colors">
                  {cat.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. NEW ARRIVALS SECTION */}
      <section className="py-14 bg-neutral-50 border-t border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-neutral-200">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-red block mb-1">
                Fresh Drops
              </span>
              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-brand-black">
                New Arrivals
              </h2>
            </div>
            <Link
              href="/shop?filter=new"
              className="mt-3 sm:mt-0 text-xs font-bold uppercase tracking-wider text-neutral-900 hover:text-brand-red flex items-center gap-1 group"
            >
              <span>Explore New Releases</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. SPECIAL OFFERS & DISCOUNT PROMOTIONAL BANNER */}
      <section className="py-16 bg-brand-black text-white relative overflow-hidden">
        {/* Subtle background texture */}
        <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-brand-red/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-1.5 bg-brand-red text-white text-[11px] font-black uppercase tracking-widest px-3 py-1 mb-4">
                <Tag className="w-3.5 h-3.5" /> FLASH PROMOTION
              </div>
              <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white font-display">
                MID-SEASON ARCHIVE SALE
              </h2>
              <p className="mt-3 text-neutral-300 text-sm sm:text-base font-light max-w-xl leading-relaxed">
                Unlock an additional <strong className="text-brand-red font-bold">20% discount</strong> on tailored blazers, leather jackets, and selvedge denim. Limited seasonal stock reserved.
              </p>

              {/* Coupon Code Pill */}
              <div className="mt-6 inline-flex items-center gap-3 bg-neutral-900 border border-neutral-700 p-2 sm:px-4">
                <span className="text-xs uppercase text-neutral-400 font-semibold tracking-wider">
                  Promo Code:
                </span>
                <span className="font-mono text-sm sm:text-base font-bold text-brand-red bg-neutral-800 px-2 py-0.5 border border-brand-red/30">
                  MENFASHION20
                </span>
                <span className="text-[11px] text-neutral-400 border-l border-neutral-700 pl-3 hidden sm:inline">
                  Orders over ₹2,999
                </span>
              </div>

              {/* Countdown Timer */}
              <div className="mt-6 flex items-center gap-3">
                <span className="text-xs uppercase text-neutral-400 font-bold tracking-wider">
                  Ends In:
                </span>
                <div className="flex gap-2 text-center font-mono">
                  <div className="bg-neutral-900 border border-neutral-800 px-3 py-1.5">
                    <span className="text-lg font-bold text-white block">{String(timeLeft.hours).padStart(2, '0')}</span>
                    <span className="text-[9px] uppercase text-neutral-400">Hours</span>
                  </div>
                  <div className="bg-neutral-900 border border-neutral-800 px-3 py-1.5">
                    <span className="text-lg font-bold text-white block">{String(timeLeft.minutes).padStart(2, '0')}</span>
                    <span className="text-[9px] uppercase text-neutral-400">Mins</span>
                  </div>
                  <div className="bg-neutral-900 border border-neutral-800 px-3 py-1.5">
                    <span className="text-lg font-bold text-brand-red block">{String(timeLeft.seconds).padStart(2, '0')}</span>
                    <span className="text-[9px] uppercase text-neutral-400">Secs</span>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Link href="/shop" className="btn-red py-3.5 px-8">
                  Claim Offer Now &rarr;
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 relative aspect-[4/3] sm:aspect-square overflow-hidden border border-neutral-800 shadow-2xl">
              <Image
                src="https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80"
                alt="Men fashion offer"
                fill
                className="object-cover"
              />
              <div className="absolute top-4 right-4 bg-brand-red text-white p-3 text-center shadow-lg">
                <span className="block text-2xl font-black leading-none">UP TO</span>
                <span className="block text-3xl font-black leading-tight">40%</span>
                <span className="block text-[10px] uppercase font-bold tracking-widest">OFF</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. BEST SELLERS SECTION */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-neutral-200">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-red block mb-1">
              Gentleman&apos;s Favorites
            </span>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-brand-black">
              Best Sellers
            </h2>
          </div>
          <Link
            href="/shop?filter=bestseller"
            className="mt-3 sm:mt-0 text-xs font-bold uppercase tracking-wider text-neutral-900 hover:text-brand-red flex items-center gap-1 group"
          >
            <span>View All Best Sellers</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. BRAND CRAFTSMANSHIP & HERITAGE HIGHLIGHT */}
      <section className="py-16 bg-neutral-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="relative aspect-[4/3] bg-neutral-800 overflow-hidden border border-neutral-700 shadow-xl">
              <Image
                src="https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=900&q=80"
                alt="Craftsmanship"
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-black/30" />
              <div className="absolute bottom-6 left-6 right-6 p-4 bg-black/80 backdrop-blur-sm border border-neutral-700">
                <span className="text-[10px] font-bold uppercase tracking-widest text-brand-red block mb-0.5">
                  Direct From Atelier
                </span>
                <p className="text-xs text-neutral-300">
                  Eliminating traditional middleman markups so you experience bespoke-grade tailoring at fair prices.
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-red block mb-2">
                  The B2B Difference
                </span>
                <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-display">
                  Precision Engineering In Every Stitch
                </h2>
              </div>

              <p className="text-neutral-300 text-sm leading-relaxed font-light">
                At B2B Mens Wear, we do not follow fleeting fads. We design enduring menswear silhouettes cut with architectural precision. Every button is hand-anchored, every seam is micro-finished, and every textile is tested for lifelong durability.
              </p>

              <div className="grid grid-cols-2 gap-6 pt-2">
                <div className="border-l-2 border-brand-red pl-4">
                  <h4 className="text-2xl font-black text-white">100%</h4>
                  <p className="text-xs text-neutral-400 uppercase tracking-wider font-semibold mt-0.5">
                    Supima Cotton & Virgin Wool
                  </p>
                </div>
                <div className="border-l-2 border-brand-red pl-4">
                  <h4 className="text-2xl font-black text-white">5 KM</h4>
                  <p className="text-xs text-neutral-400 uppercase tracking-wider font-semibold mt-0.5">
                    Free Local Pickup & PIN-Verified Delivery
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <Link href="/about" className="btn-outline text-white border-white hover:bg-white hover:text-black">
                  Read Our Heritage &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. CUSTOMER TESTIMONIALS */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-red block mb-1">
            Verified Experiences
          </span>
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-brand-black">
            What Gentlemen Say
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 mt-2">
            Real feedback from discerning men who demand style, structure, and quality.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.length > 0 ? (
            reviews.slice(0, 3).map((rev) => {
              const reviewedProduct = products.find((p) => p.id === rev.productId);
              return (
                <div key={rev.id} className="p-6 bg-neutral-50 border border-neutral-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1 text-amber-500 mb-3">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${i < rev.rating ? 'fill-amber-500' : 'text-neutral-300'}`}
                        />
                      ))}
                    </div>
                    <h4 className="text-sm font-bold text-brand-black uppercase tracking-tight mb-2">
                      &ldquo;{rev.title}&rdquo;
                    </h4>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-neutral-200 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-brand-black block truncate">{rev.userName}</span>
                      {reviewedProduct ? (
                        <Link
                          href={`/shop/${reviewedProduct.slug}#reviews`}
                          className="text-[10px] text-brand-red hover:underline uppercase font-semibold block truncate"
                        >
                          {reviewedProduct.name}
                        </Link>
                      ) : (
                        <span className="text-[10px] text-neutral-400 uppercase">
                          {rev.verifiedPurchase ? 'Verified Buyer' : 'Customer Review'}
                        </span>
                      )}
                    </div>
                    {rev.verifiedPurchase && <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />}
                  </div>
                </div>
              );
            })
          ) : (
            <>
              <div className="p-6 bg-neutral-50 border border-neutral-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1 text-amber-500 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-500" />
                    ))}
                  </div>
                  <h4 className="text-sm font-bold text-brand-black uppercase tracking-tight mb-2">
                    &ldquo;Tailoring rivals Savile Row imports&rdquo;
                  </h4>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    The Sovereign Midnight Blazer fitted like it was custom made for me right out of the box. Exceptional merino wool drape and subtle red lapel stitch detail.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-neutral-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-brand-black block">Aditya Roy Kapur</span>
                    <span className="text-[10px] text-neutral-400 uppercase">Bengaluru • Verified Buyer</span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                </div>
              </div>

              <div className="p-6 bg-neutral-50 border border-neutral-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1 text-amber-500 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-500" />
                    ))}
                  </div>
                  <h4 className="text-sm font-bold text-brand-black uppercase tracking-tight mb-2">
                    &ldquo;Supima cotton that stays brand new&rdquo;
                  </h4>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    I bought 4 of the Monochrome Supima T-Shirts. The collar doesn&apos;t wrinkle or lose shape after machine wash. The crimson red and pitch black colors are deep and rich.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-neutral-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-brand-black block">Kabir Vashisht</span>
                    <span className="text-[10px] text-neutral-400 uppercase">Mumbai • Verified Buyer</span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                </div>
              </div>

              <div className="p-6 bg-neutral-50 border border-neutral-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1 text-amber-500 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-500" />
                    ))}
                  </div>
                  <h4 className="text-sm font-bold text-brand-black uppercase tracking-tight mb-2">
                    &ldquo;Unbelievable leather craftsmanship&rdquo;
                  </h4>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    The Vanguard Biker Jacket is heavyweight, soft, and lined with crimson satin. Deliveries were packed in luxury garment bags. Truly impressed with B2B Mens Wear.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-neutral-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-brand-black block">Pranav Singhania</span>
                    <span className="text-[10px] text-neutral-400 uppercase">Delhi NCR • Verified Buyer</span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
