'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { ArrowRight, Sparkles } from 'lucide-react';

export default function CategoriesPage() {
  const { categories, products } = useStore();
  const activeCategories = categories.filter((c) => c.isActive !== false);

  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="bg-neutral-900 text-white py-14 px-4 sm:px-6 lg:px-8 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto text-center max-w-3xl">
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red block mb-2">
            MENSWEAR DEPARTMENTS
          </span>
          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white font-display">
            Explore All {activeCategories.length} Categories
          </h1>
          <p className="text-xs sm:text-base text-neutral-300 mt-3 font-light leading-relaxed">
            From handcrafted Italian-cut tailoring and genuine lambskin jackets to raw selvedge denim and Egyptian Supima cotton essentials.
          </p>
        </div>
      </div>

      {/* Categories Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {activeCategories.length === 0 ? (
          <div className="text-center py-16 text-xs text-neutral-500">
            No active categories configured yet.
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {activeCategories.map((cat, index) => {
            const count = products.filter((p) => p.category === cat.slug).length;

            return (
              <div
                key={cat.id}
                className="group relative bg-white border border-neutral-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
              >
                {/* Image */}
                <div className="relative aspect-[4/3] w-full bg-neutral-100 overflow-hidden">
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  
                  {cat.featured && (
                    <span className="absolute top-3 left-3 bg-brand-red text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 shadow-sm">
                      FEATURED
                    </span>
                  )}

                  <div className="absolute bottom-3 left-4 text-white">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-300">
                      Collection #{String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-xl font-black uppercase tracking-tight text-white group-hover:text-brand-red transition-colors">
                      {cat.name}
                    </h3>
                  </div>
                </div>

                {/* Description & Action */}
                <div className="p-5 flex-1 flex flex-col justify-between bg-white">
                  <p className="text-xs text-neutral-600 leading-relaxed mb-4">
                    {cat.description}
                  </p>

                  <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                      {count} Available Styles
                    </span>
                    <Link
                      href={`/shop?category=${cat.slug}`}
                      className="text-xs font-bold uppercase tracking-wider text-brand-red hover:text-brand-red-hover flex items-center gap-1.5 group-hover:translate-x-1 transition-all"
                    >
                      <span>Shop Now</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    </div>
  );
}
