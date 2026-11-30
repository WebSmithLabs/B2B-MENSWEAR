'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Product } from '@/types';
import { useStore } from '@/context/StoreContext';
import { Heart, Eye, ShoppingBag, Star, Check } from 'lucide-react';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { 
    addToCart, 
    toggleWishlist, 
    isInWishlist, 
    setQuickViewProduct, 
    getProductRatingStats,
    formatPrice 
  } = useStore();

  const [isHovered, setIsHovered] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState<string>(product.colors[0]?.name || 'Standard');
  const [addedAnimation, setAddedAnimation] = useState(false);

  const isFavorited = isInWishlist(product.id);
  const ratingStats = getProductRatingStats(product.id);
  const primaryImage = product.images[0];
  const secondaryImage = product.images[1] || product.images[0];

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = addToCart(product, selectedSize, selectedColor, 1);
    if (!added) return;
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 1500);
  };

  return (
    <div 
      className="group relative flex flex-col bg-white border border-neutral-200 transition-all duration-300 hover:shadow-xl hover:border-neutral-400"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Product Image Box */}
      <div className="relative aspect-[3/4] w-full bg-neutral-100 overflow-hidden">
        <Link href={`/shop/${product.slug}`} className="block w-full h-full relative">
          <Image
            src={isHovered ? secondaryImage : primaryImage}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
          {product.discountPercentage && product.discountPercentage > 0 && (
            <span className="bg-brand-red text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5">
              -{product.discountPercentage}% OFF
            </span>
          )}
          {product.isNew && (
            <span className="bg-brand-black text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5">
              NEW
            </span>
          )}
          {product.isBestSeller && !product.isNew && (
            <span className="bg-neutral-800 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
              BESTSELLER
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-all z-10 shadow-sm ${
            isFavorited 
              ? 'bg-brand-red text-white' 
              : 'bg-white/90 text-brand-black hover:bg-white hover:text-brand-red'
          }`}
          aria-label={isFavorited ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-white' : ''}`} />
        </button>

        {/* Quick View overlay button */}
        <div className="absolute inset-x-3 bottom-3 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 z-10 hidden sm:flex gap-2">
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setQuickViewProduct(product);
            }}
            className="flex-1 bg-white text-brand-black hover:bg-brand-black hover:text-white py-2 text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1 shadow-md"
          >
            <Eye className="w-3.5 h-3.5" /> Quick View
          </button>
        </div>
      </div>

      {/* Product Content Details */}
      <div className="p-4 flex flex-col flex-1 justify-between bg-white">
        <div>
          {/* Category & Rating */}
          <div className="flex items-center justify-between text-[11px] text-neutral-400 uppercase tracking-wider mb-1">
            <span>{product.category.replace('-', ' ')}</span>
            {ratingStats.reviewCount > 0 ? (
              <div className="flex items-center text-amber-500 font-bold gap-1">
                <Star className="w-3 h-3 fill-amber-500" />
                <span className="text-neutral-800">{ratingStats.rating.toFixed(1)}</span>
                <span className="text-neutral-400 font-normal">({ratingStats.reviewCount})</span>
              </div>
            ) : (
              <div className="flex items-center text-neutral-400 gap-1">
                <Star className="w-3 h-3 text-neutral-300" />
                <span className="text-[10px] font-normal normal-case">No reviews</span>
              </div>
            )}
          </div>

          {/* Title */}
          <Link href={`/shop/${product.slug}`} className="block group-hover:text-brand-red transition-colors">
            <h3 className="text-sm font-normal text-brand-black uppercase tracking-tight line-clamp-1">
              {product.name}
            </h3>
          </Link>

          {/* Pricing */}
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-sm sm:text-base font-black text-brand-black">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && (
              <span className="text-xs text-neutral-400 line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          {/* Sizes quick picker */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto py-1">
            {product.sizes.slice(0, 5).map((size) => (
              <button
                key={size}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelectedSize(size);
                }}
                className={`text-[10px] font-bold px-2 py-0.5 border uppercase transition-colors ${
                  selectedSize === size
                    ? 'border-brand-black bg-brand-black text-white'
                    : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        {/* Add to Cart CTA */}
        <button
          onClick={handleQuickAdd}
          className={`mt-3 w-full py-2.5 text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
            addedAnimation
              ? 'bg-green-600 text-white'
              : 'bg-brand-red hover:bg-brand-red-hover text-white'
          }`}
        >
          {addedAnimation ? (
            <>
              <Check className="w-3.5 h-3.5" /> Added to Bag
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
            </>
          )}
        </button>
      </div>
    </div>
  );
};
