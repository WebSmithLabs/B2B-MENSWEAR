'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { Search, X, ArrowRight, TrendingUp } from 'lucide-react';

export const SearchModal = () => {
  const { isSearchOpen, setIsSearchOpen, products, formatPrice } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isSearchOpen]);

  if (!isSearchOpen) return null;

  const popularSearches = [
    'Supima T-Shirt',
    'Italian Blazer',
    'Oxford Shirt',
    'Leather Jacket',
    'Selvedge Jeans',
    'Bandhgala',
  ];

  const filteredProducts = query.trim()
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(query.toLowerCase()) ||
          p.category.toLowerCase().includes(query.toLowerCase()) ||
          p.fabric.toLowerCase().includes(query.toLowerCase()) ||
          p.description.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto animate-fade-in flex flex-col justify-start">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={() => setIsSearchOpen(false)}
      />

      <div className="relative w-full bg-white shadow-2xl border-b border-neutral-300 z-10 pt-6 pb-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          {/* Search Header Input */}
          <div className="flex items-center justify-between pb-4 border-b-2 border-brand-black">
            <div className="flex items-center flex-1 mr-4">
              <Search className="w-6 h-6 text-brand-red shrink-0 mr-3" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search luxury suits, shirts, selvedge denim, leather..."
                className="w-full text-base sm:text-lg font-medium text-brand-black placeholder-neutral-400 focus:outline-none bg-transparent"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="p-1 text-neutral-400 hover:text-brand-black text-xs uppercase font-bold"
                >
                  Clear
                </button>
              )}
            </div>

            <button
              onClick={() => setIsSearchOpen(false)}
              className="p-2 text-neutral-400 hover:text-brand-black transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Popular searches suggestions */}
          {!query && (
            <div className="mt-6">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">
                <TrendingUp className="w-3.5 h-3.5 text-brand-red" />
                <span>Trending Searches</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {popularSearches.map((term) => (
                  <button
                    key={term}
                    onClick={() => setQuery(term)}
                    className="text-xs font-medium px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Search Results */}
          {query.trim() && (
            <div className="mt-6 max-h-[60vh] overflow-y-auto">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-3">
                Found {filteredProducts.length} results for &ldquo;{query}&rdquo;
              </div>

              {filteredProducts.length === 0 ? (
                <div className="py-8 text-center text-sm text-neutral-500">
                  No products found matching your search. Try searching for &ldquo;shirt&rdquo;, &ldquo;jacket&rdquo; or &ldquo;blazer&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {filteredProducts.map((p) => (
                    <Link
                      key={p.id}
                      href={`/shop/${p.slug}`}
                      onClick={() => setIsSearchOpen(false)}
                      className="group flex items-center gap-3 p-2 border border-neutral-100 hover:border-brand-red transition-all bg-neutral-50"
                    >
                      <div className="relative w-16 h-20 bg-neutral-200 shrink-0 overflow-hidden">
                        <Image src={p.images[0]} alt={p.name} fill className="object-cover group-hover:scale-105 transition-transform" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block">
                          {p.category}
                        </span>
                        <h4 className="text-xs font-bold text-brand-black line-clamp-1 group-hover:text-brand-red transition-colors">
                          {p.name}
                        </h4>
                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="text-xs font-bold text-brand-black">
                            {formatPrice(p.price)}
                          </span>
                          {p.originalPrice && (
                            <span className="text-[10px] text-neutral-400 line-through">
                              {formatPrice(p.originalPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-neutral-300 group-hover:text-brand-red group-hover:translate-x-1 transition-all" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
