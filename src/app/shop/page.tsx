'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/product/ProductCard';
import { 
  Filter, 
  X, 
  Search, 
  ChevronDown, 
  SlidersHorizontal, 
  RotateCcw,
  Sparkles,
  Check
} from 'lucide-react';

function ShopContent() {
  const searchParams = useSearchParams();
  const { products, categories, formatPrice } = useStore();

  // Filters state
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<number>(25000);
  const [specialFilter, setSpecialFilter] = useState<string>('all'); // 'all' | 'new' | 'bestseller' | 'sale'
  const [sortBy, setSortBy] = useState<string>('featured');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Sync from URL params
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    }
    const filterParam = searchParams.get('filter');
    if (filterParam) {
      setSpecialFilter(filterParam);
    }
    const searchParam = searchParams.get('search');
    if (searchParam) {
      setSearchQuery(searchParam);
    }
  }, [searchParams]);

  // Available unique sizes and colors across all products
  const availableSizes = ['S', 'M', 'L', 'XL', 'XXL', '30', '32', '34', '36', '38', '40R', '42R'];
  const availableColors = [
    { name: 'Black', hex: '#111111' },
    { name: 'White', hex: '#FFFFFF' },
    { name: 'Red', hex: '#E50914' },
    { name: 'Navy', hex: '#0F172A' },
    { name: 'Grey', hex: '#4B5563' },
    { name: 'Brown', hex: '#78350F' },
    { name: 'Olive', hex: '#365314' },
  ];

  // Filtering & Sorting logic
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Category filter
        if (selectedCategory !== 'all' && p.category !== selectedCategory) {
          return false;
        }

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match =
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.fabric.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q);
          if (!match) return false;
        }

        // Price range
        if (p.price > priceRange) return false;

        // Size filter
        if (selectedSizes.length > 0) {
          const hasSize = p.sizes.some((s) => selectedSizes.includes(s));
          if (!hasSize) return false;
        }

        // Color filter
        if (selectedColors.length > 0) {
          const hasColor = p.colors.some((c) =>
            selectedColors.some((sc) => c.name.toLowerCase().includes(sc.toLowerCase()))
          );
          if (!hasColor) return false;
        }

        // Special filter
        if (specialFilter === 'new' && !p.isNew) return false;
        if (specialFilter === 'bestseller' && !p.isBestSeller) return false;
        if (specialFilter === 'sale' && (!p.discountPercentage || p.discountPercentage <= 0)) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-low') return a.price - b.price;
        if (sortBy === 'price-high') return b.price - a.price;
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        return 0; // featured default
      });
  }, [
    products,
    selectedCategory,
    searchQuery,
    priceRange,
    selectedSizes,
    selectedColors,
    specialFilter,
    sortBy,
  ]);

  const handleToggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handleToggleColor = (colorName: string) => {
    setSelectedColors((prev) =>
      prev.includes(colorName) ? prev.filter((c) => c !== colorName) : [...prev, colorName]
    );
  };

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSelectedSizes([]);
    setSelectedColors([]);
    setPriceRange(25000);
    setSpecialFilter('all');
    setSortBy('featured');
  };

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    searchQuery !== '' ||
    selectedSizes.length > 0 ||
    selectedColors.length > 0 ||
    priceRange < 25000 ||
    specialFilter !== 'all';

  return (
    <div className="bg-white min-h-screen">
      {/* Header Banner */}
      <div className="bg-neutral-900 text-white py-12 px-4 sm:px-6 lg:px-8 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red block mb-1">
              B2B MENS WEAR CATALOGUE
            </span>
            <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-display">
              {selectedCategory === 'all'
                ? 'All Men\'s Collections'
                : categories.find((c) => c.slug === selectedCategory)?.name || 'Collection'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-xl">
              Elevate your personal aesthetic with our precision-tailored garments and everyday luxury essentials.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400">
            <span>Showing <strong className="text-white">{filteredProducts.length}</strong> of {products.length} Products</span>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Quick Filter Tabs & Mobile Filter Button */}
        <div className="flex flex-col gap-4 pb-6 border-b border-neutral-200 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          {/* Quick Pill Tabs */}
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSpecialFilter('all');
              }}
              className={`px-3.5 py-1.5 uppercase font-bold tracking-wider transition-colors ${
                selectedCategory === 'all' && specialFilter === 'all'
                  ? 'bg-brand-black text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              All Items
            </button>
            <button
              onClick={() => setSpecialFilter(specialFilter === 'new' ? 'all' : 'new')}
              className={`px-3.5 py-1.5 uppercase font-bold tracking-wider transition-colors ${
                specialFilter === 'new'
                  ? 'bg-brand-red text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              New Arrivals
            </button>
            <button
              onClick={() => setSpecialFilter(specialFilter === 'bestseller' ? 'all' : 'bestseller')}
              className={`px-3.5 py-1.5 uppercase font-bold tracking-wider transition-colors ${
                specialFilter === 'bestseller'
                  ? 'bg-brand-red text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Best Sellers
            </button>
            <button
              onClick={() => setSpecialFilter(specialFilter === 'sale' ? 'all' : 'sale')}
              className={`px-3.5 py-1.5 uppercase font-bold tracking-wider transition-colors ${
                specialFilter === 'sale'
                  ? 'bg-brand-red text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Special Offers %
            </button>
          </div>

          {/* Right: Mobile Filter button & Sort dropdown */}
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden flex items-center justify-center gap-2 border border-neutral-300 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-brand-black hover:bg-neutral-50 sm:justify-start"
            >
              <SlidersHorizontal className="w-4 h-4 text-brand-red" />
              <span>Filters {hasActiveFilters && '(Active)'}</span>
            </button>

            {/* Sort Dropdown */}
            <div className="flex w-full min-w-0 items-center gap-2 text-xs sm:w-auto">
              <span className="text-neutral-500 font-semibold uppercase tracking-wider hidden sm:inline">
                Sort:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full min-w-0 border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold uppercase tracking-wider text-brand-black focus:outline-none focus:border-brand-black sm:w-auto"
              >
                <option value="featured">Featured / Curated</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="newest">Newest Drops</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Badges */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 py-4 text-xs">
            <span className="font-bold uppercase tracking-wider text-neutral-400 mr-1">
              Active Filters:
            </span>
            {selectedCategory !== 'all' && (
              <span className="bg-neutral-100 border border-neutral-300 px-2.5 py-1 flex items-center gap-1.5 font-medium">
                Category: {selectedCategory}
                <X className="w-3.5 h-3.5 cursor-pointer text-brand-red" onClick={() => setSelectedCategory('all')} />
              </span>
            )}
            {specialFilter !== 'all' && (
              <span className="bg-neutral-100 border border-neutral-300 px-2.5 py-1 flex items-center gap-1.5 font-medium">
                Badge: {specialFilter}
                <X className="w-3.5 h-3.5 cursor-pointer text-brand-red" onClick={() => setSpecialFilter('all')} />
              </span>
            )}
            {selectedSizes.map((s) => (
              <span key={s} className="bg-neutral-100 border border-neutral-300 px-2.5 py-1 flex items-center gap-1.5 font-medium">
                Size: {s}
                <X className="w-3.5 h-3.5 cursor-pointer text-brand-red" onClick={() => handleToggleSize(s)} />
              </span>
            ))}
            {selectedColors.map((c) => (
              <span key={c} className="bg-neutral-100 border border-neutral-300 px-2.5 py-1 flex items-center gap-1.5 font-medium">
                Color: {c}
                <X className="w-3.5 h-3.5 cursor-pointer text-brand-red" onClick={() => handleToggleColor(c)} />
              </span>
            ))}
            {priceRange < 25000 && (
              <span className="bg-neutral-100 border border-neutral-300 px-2.5 py-1 flex items-center gap-1.5 font-medium">
                Under {formatPrice(priceRange)}
                <X className="w-3.5 h-3.5 cursor-pointer text-brand-red" onClick={() => setPriceRange(25000)} />
              </span>
            )}

            <button
              onClick={resetAllFilters}
              className="text-brand-red hover:underline font-bold uppercase tracking-wider ml-2 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Clear All
            </button>
          </div>
        )}

        {/* 2-Column Grid: Filter Sidebar & Product Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mt-6">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block space-y-8 pr-6 border-r border-neutral-200">
            {/* Search within shop */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-brand-black mb-3 border-l-2 border-brand-red pl-2">
                Search Products
              </h3>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="E.g. Blazer, Linen, Selvedge..."
                  className="w-full bg-neutral-50 border border-neutral-300 px-3 py-2 text-xs focus:outline-none focus:border-brand-black"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-2.5 text-neutral-400 hover:text-black"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Categories */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-brand-black mb-3 border-l-2 border-brand-red pl-2">
                Categories
              </h3>
              <div className="space-y-1.5 text-xs">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`w-full text-left py-1 px-2 flex justify-between transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-brand-black text-white font-bold'
                      : 'text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <span>All Categories</span>
                  <span>{products.length}</span>
                </button>
                {categories
                  .filter((cat) => cat.isActive !== false)
                  .map((cat) => {
                    const count = products.filter((p) => p.category === cat.slug).length;
                  const isSelected = selectedCategory === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.slug)}
                      className={`w-full text-left py-1 px-2 flex justify-between transition-colors ${
                        isSelected
                          ? 'bg-brand-black text-white font-bold'
                          : 'text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="text-neutral-400 font-normal">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price Filter Slider */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-xs font-bold uppercase tracking-widest text-brand-black border-l-2 border-brand-red pl-2">
                  Max Price
                </h3>
                <span className="text-xs font-bold text-brand-red">
                  {formatPrice(priceRange)}
                </span>
              </div>
              <input
                type="range"
                min="1000"
                max="25000"
                step="500"
                value={priceRange}
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="w-full accent-brand-red cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-neutral-400 mt-1 font-semibold">
                <span>₹1,000</span>
                <span>₹25,000</span>
              </div>
            </div>

            {/* Sizes Filter */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-brand-black mb-3 border-l-2 border-brand-red pl-2">
                Sizes
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {availableSizes.map((size) => {
                  const isSelected = selectedSizes.includes(size);
                  return (
                    <button
                      key={size}
                      onClick={() => handleToggleSize(size)}
                      className={`py-1.5 text-xs font-bold uppercase border transition-colors ${
                        isSelected
                          ? 'border-brand-black bg-brand-black text-white'
                          : 'border-neutral-200 text-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Colors Filter */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-brand-black mb-3 border-l-2 border-brand-red pl-2">
                Colors
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {availableColors.map((color) => {
                  const isSelected = selectedColors.includes(color.name);
                  return (
                    <button
                      key={color.name}
                      onClick={() => handleToggleColor(color.name)}
                      title={color.name}
                      style={{ backgroundColor: color.hex }}
                      className={`w-7 h-7 rounded-full border-2 transition-transform relative ${
                        isSelected
                          ? 'ring-2 ring-brand-red ring-offset-2 scale-110 border-white'
                          : 'border-neutral-300 hover:scale-105'
                      }`}
                    >
                      {isSelected && (
                        <Check className={`w-3.5 h-3.5 absolute inset-0 m-auto ${color.hex === '#FFFFFF' ? 'text-black' : 'text-white'}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Product Grid Area */}
          <main className="lg:col-span-3">
            {filteredProducts.length === 0 ? (
              <div className="text-center py-20 px-4 bg-neutral-50 border border-neutral-200">
                <div className="w-16 h-16 bg-neutral-200 text-neutral-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold uppercase tracking-wide text-brand-black">
                  No products found
                </h3>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto mt-1 mb-6">
                  We couldn&apos;t find any items matching your current filters. Try resetting the filters or searching for something else.
                </p>
                <button
                  onClick={resetAllFilters}
                  className="btn-red py-2.5 px-6 text-xs"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileFilterOpen(false)} />
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-sm bg-white p-6 overflow-y-auto space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                <h2 className="text-base font-bold uppercase tracking-wider text-brand-black">
                  Filter Catalog
                </h2>
                <button onClick={() => setMobileFilterOpen(false)}>
                  <X className="w-6 h-6 text-neutral-500" />
                </button>
              </div>

              {/* Categories */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider mb-2">Category</h4>
                <div className="space-y-1 text-xs">
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className={`w-full text-left py-1.5 px-2 ${selectedCategory === 'all' ? 'bg-black text-white font-bold' : 'text-neutral-700'}`}
                  >
                    All Categories
                  </button>
                  {categories
                    .filter((cat) => cat.isActive !== false)
                    .map((cat) => (
                      <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.slug)}
                      className={`w-full text-left py-1.5 px-2 ${selectedCategory === cat.slug ? 'bg-black text-white font-bold' : 'text-neutral-700'}`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price */}
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Max Price</span>
                  <span className="text-brand-red">{formatPrice(priceRange)}</span>
                </div>
                <input
                  type="range"
                  min="1000"
                  max="25000"
                  step="500"
                  value={priceRange}
                  onChange={(e) => setPriceRange(Number(e.target.value))}
                  className="w-full accent-brand-red"
                />
              </div>

              <div className="pt-4 border-t border-neutral-200 flex gap-2">
                <button
                  onClick={() => {
                    resetAllFilters();
                    setMobileFilterOpen(false);
                  }}
                  className="flex-1 btn-outline py-2.5 text-xs text-center"
                >
                  Reset
                </button>
                <button
                  onClick={() => setMobileFilterOpen(false)}
                  className="flex-1 btn-red py-2.5 text-xs text-center"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen py-24 flex items-center justify-center">
        <span className="text-xs uppercase font-bold tracking-widest text-neutral-400 animate-pulse">
          Loading Garment Catalog...
        </span>
      </div>
    }>
      <ShopContent />
    </Suspense>
  );
}
