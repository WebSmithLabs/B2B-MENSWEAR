'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { X, Star, ShoppingBag, Heart, ShieldCheck, Truck, RotateCcw, ArrowRight } from 'lucide-react';

export const QuickViewModal = () => {
  const { 
    quickViewProduct, 
    setQuickViewProduct, 
    addToCart, 
    toggleWishlist, 
    isInWishlist, 
    getProductRatingStats,
    formatPrice 
  } = useStore();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const isFavorited = isInWishlist(product.id);
  const ratingStats = getProductRatingStats(product.id);

  // Initialize selected size and color if not set
  const currentSize = selectedSize || product.sizes[0] || 'M';
  const currentColor = selectedColor || product.colors[0]?.name || 'Standard';

  const handleAddToCart = () => {
    addToCart(product, currentSize, currentColor, quantity);
    setQuickViewProduct(null);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto animate-fade-in flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={() => setQuickViewProduct(null)}
      />

      <div className="relative bg-white w-full max-w-4xl shadow-2xl border border-neutral-200 overflow-hidden z-10 flex flex-col md:flex-row my-8">
        {/* Close Button */}
        <button
          onClick={() => setQuickViewProduct(null)}
          className="absolute top-4 right-4 z-20 p-2 bg-white/90 text-brand-black hover:text-brand-red rounded-full shadow-md transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Product Gallery (Left) */}
        <div className="w-full md:w-1/2 p-6 bg-neutral-50 flex flex-col">
          <div className="relative aspect-[3/4] w-full bg-neutral-200 overflow-hidden border border-neutral-200">
            <Image
              src={product.images[selectedImageIndex] || product.images[0]}
              alt={product.name}
              fill
              className="object-cover"
            />
          </div>

          {/* Thumbnails */}
          {product.images.length > 1 && (
            <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative w-16 h-20 bg-neutral-200 border-2 shrink-0 ${
                    selectedImageIndex === idx ? 'border-brand-red' : 'border-transparent'
                  }`}
                >
                  <Image src={img} alt={`Thumbnail ${idx + 1}`} fill className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Details (Right) */}
        <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col justify-between overflow-y-auto max-h-[85vh]">
          <div>
            <div className="flex items-center justify-between text-xs text-neutral-500 uppercase tracking-widest mb-1">
              <span>{product.category.replace('-', ' ')}</span>
              {ratingStats.reviewCount > 0 ? (
                <div className="flex items-center gap-1 text-amber-500 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-500" />
                  <span className="text-neutral-900">{ratingStats.rating.toFixed(1)}</span>
                  <span className="text-neutral-400">({ratingStats.reviewCount} reviews)</span>
                </div>
              ) : (
                <span className="text-[11px] text-neutral-400 normal-case">No reviews yet</span>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-brand-black uppercase tracking-tight">
              {product.name}
            </h2>

            {/* Price Box */}
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-2xl font-black text-brand-black">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && (
                <span className="text-sm text-neutral-400 line-through">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
              {product.discountPercentage && (
                <span className="text-xs bg-brand-red text-white font-bold px-2 py-0.5 uppercase tracking-wider">
                  Save {product.discountPercentage}%
                </span>
              )}
            </div>

            <p className="mt-4 text-xs text-neutral-600 leading-relaxed line-clamp-3">
              {product.description}
            </p>

            {/* Color Swatches */}
            <div className="mt-5">
              <label className="text-xs font-bold uppercase tracking-wider text-brand-black block mb-2">
                Color: <span className="text-neutral-500 font-normal">{currentColor}</span>
              </label>
              <div className="flex items-center gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setSelectedColor(c.name)}
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      currentColor === c.name
                        ? 'ring-2 ring-brand-red ring-offset-2 scale-110 border-white'
                        : 'border-neutral-300 hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Size Selector */}
            <div className="mt-5">
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                  Select Size: <span className="text-neutral-500 font-normal">{currentSize}</span>
                </label>
                <Link
                  href={`/shop/${product.slug}`}
                  onClick={() => setQuickViewProduct(null)}
                  className="text-[11px] text-brand-red hover:underline uppercase font-bold"
                >
                  Size Guide &rarr;
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedSize(s)}
                    className={`px-3 py-1.5 text-xs font-bold uppercase border transition-all ${
                      currentSize === s
                        ? 'border-brand-black bg-brand-black text-white'
                        : 'border-neutral-300 text-neutral-800 hover:border-neutral-500'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="mt-5 flex items-center gap-4">
              <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                Quantity:
              </label>
              <div className="flex items-center border border-neutral-300">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-1 text-neutral-600 hover:bg-neutral-100 font-bold"
                >
                  -
                </button>
                <span className="px-3 py-1 text-xs font-bold text-neutral-900">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  className="px-3 py-1 text-neutral-600 hover:bg-neutral-100 font-bold"
                >
                  +
                </button>
              </div>
              <span className="text-[11px] text-green-700 font-semibold">
                In Stock ({product.stock} units left)
              </span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="mt-8 pt-4 border-t border-neutral-200 space-y-3">
            <div className="flex gap-3">
              <button
                onClick={handleAddToCart}
                className="flex-1 btn-red py-3.5 flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" /> Add to Shopping Bag
              </button>

              <button
                onClick={() => toggleWishlist(product.id)}
                className={`p-3.5 border transition-colors flex items-center justify-center ${
                  isFavorited
                    ? 'border-brand-red bg-brand-red text-white'
                    : 'border-neutral-300 text-neutral-700 hover:border-brand-red hover:text-brand-red'
                }`}
                title="Save to Wishlist"
              >
                <Heart className={`w-5 h-5 ${isFavorited ? 'fill-white' : ''}`} />
              </button>
            </div>

            <Link
              href={`/shop/${product.slug}`}
              onClick={() => setQuickViewProduct(null)}
              className="w-full text-center block text-xs font-bold uppercase tracking-wider text-neutral-700 hover:text-brand-red py-1"
            >
              View Full Product Specifications &rarr;
            </Link>

            <div className="pt-2 flex items-center justify-around text-[10px] text-neutral-500 border-t border-neutral-100">
              <span className="flex items-center gap-1"><Truck className="w-3 h-3 text-brand-red" /> Express Shipping</span>
              <span className="flex items-center gap-1"><RotateCcw className="w-3 h-3 text-brand-red" /> 7-Day Returns</span>
              <span className="flex items-center gap-1"><ShieldCheck className="w-3 h-3 text-brand-red" /> Genuine Fabric</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
