import React, { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, Filter, SlidersHorizontal, Star, ShoppingBag, Eye, Search, Check, Link2 } from 'lucide-react';
import { Category, Product } from '../types';
import { getProductShareUrl, copyTextToClipboard } from '../utils/productLink';

interface CategoryPageViewProps {
  category: Category;
  allProducts: Product[];
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onQuickOrder: (product: Product) => void;
}

export const CategoryPageView: React.FC<CategoryPageViewProps> = ({
  category,
  allProducts,
  onBack,
  onSelectProduct,
  onQuickOrder,
}) => {
  // Products belonging to this category
  const categoryProducts = useMemo(() => {
    return allProducts.filter((p) => p.categoryId === category.id);
  }, [allProducts, category.id]);

  const sliderMax = useMemo(() => {
    const highest = categoryProducts.reduce((max, p) => Math.max(max, p.price), 10000);
    return Math.max(10000, Math.ceil(highest / 500) * 500);
  }, [categoryProducts]);

  const [selectedSubCat, setSelectedSubCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(sliderMax);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyProductLink = async (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    const ok = await copyTextToClipboard(getProductShareUrl(productId));
    if (ok) {
      setCopiedId(productId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === productId ? null : prev));
      }, 2000);
    }
  };

  useEffect(() => {
    setSelectedSubCat('all');
    setSearchQuery('');
    setMaxPrice(sliderMax);
  }, [category.id, sliderMax]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return categoryProducts
      .filter((p) => {
        // Subcategory filter (supports both built-in legacy fields and subCategoryId across all categories)
        if (selectedSubCat !== 'all') {
          const productSubCat =
            p.subCategoryId ||
            (category.id === 'physical' ? p.physicalData?.subCategory : undefined) ||
            (category.id === 'digital' ? p.digitalData?.subCategory : undefined) ||
            (category.id === 'art' ? p.artData?.subCategory : undefined);
          if (productSubCat !== selectedSubCat) return false;
        }

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = p.title.toLowerCase().includes(q) || p.englishTitle.toLowerCase().includes(q);
          const matchDesc = p.description.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc) return false;
        }

        // Price filter
        if (p.price > maxPrice) return false;

        // Stock filter
        if (onlyInStock && !p.inStock) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'rating') return b.rating - a.rating;
        return 0; // featured default order
      });
  }, [categoryProducts, selectedSubCat, searchQuery, maxPrice, onlyInStock, sortBy, category.id]);

  return (
    <div className="min-h-screen bg-[#f5f6fb] dark:bg-zinc-950 pb-24 pt-8 transition-colors duration-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Navigation Breadcrumb & Back button */}
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={onBack}
            className="group flex items-center gap-2 rounded-lg border border-indigo-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-zinc-300 transition-all hover:border-amber-500 dark:hover:border-amber-400 hover:text-slate-950 dark:hover:text-white shadow-sm"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span>← হোম পেজে ফিরে যান</span>
          </button>

          <span className="text-xs text-slate-500 dark:text-zinc-500 font-medium">
            ZENORA / {category.name}
          </span>
        </div>

        {/* Category Header */}
        <div className="mb-8 rounded-3xl border border-indigo-100 dark:border-zinc-800 bg-gradient-to-r from-white via-indigo-50/75 to-purple-50/75 dark:from-zinc-900 dark:via-zinc-900/80 dark:to-zinc-950 p-6 sm:p-10 backdrop-blur-xl shadow-sm dark:shadow-none">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {(category.image?.trim() || categoryProducts[0]?.image) && (
              <div
                className="relative h-28 w-28 sm:h-36 sm:w-36 shrink-0 aspect-square overflow-hidden rounded-2xl border border-indigo-200 dark:border-zinc-700/80 bg-indigo-50 dark:bg-zinc-900 shadow-md select-none"
                onContextMenu={(e) => e.preventDefault()}
              >
                <img
                  src={category.image?.trim() || categoryProducts[0]?.image}
                  alt={category.name}
                  draggable={false}
                  className="h-full w-full object-cover pointer-events-none select-none"
                  referrerPolicy="no-referrer"
                />
                <div
                  className="absolute inset-0 select-none pointer-events-auto bg-transparent"
                  onContextMenu={(e) => e.preventDefault()}
                  draggable={false}
                />
              </div>
            )}

            <div className="max-w-3xl">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
                ক্যাটাগরি গ্যালারি
              </span>
              <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-white">
                {category.name}
              </h1>
              <p className="mt-3 text-base sm:text-lg text-slate-600 dark:text-zinc-300 leading-relaxed">
                {category.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                <span className="text-amber-700 dark:text-amber-400 font-bold">{filteredProducts.length} টি পণ্য পাওয়া গেছে</span>
                <span aria-hidden="true">·</span>
                <span>প্রতি লাইনে ২টি করে পণ্য ডিসপ্লে হচ্ছে</span>
                <span aria-hidden="true">·</span>
                <span>তাত্ক্ষণিক ক্যাটাগরি-স্পেসিফিক অর্ডার ফর্ম</span>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="mb-8 rounded-2xl border border-indigo-100 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-900/60 p-5 backdrop-blur-md shadow-sm dark:shadow-none">
          {/* Subcategory selection pills */}
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 mr-2 flex items-center gap-1">
              <Filter className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              সাব-ক্যাটাগরি ফিল্টার:
            </span>
            {category.subCategories.map((sub) => (
              <button
                key={sub.id}
                onClick={() => setSelectedSubCat(sub.id)}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  selectedSubCat === sub.id
                    ? 'bg-amber-400 text-zinc-950 shadow-md'
                    : 'bg-indigo-50/80 dark:bg-zinc-800/80 text-slate-700 dark:text-zinc-300 hover:bg-indigo-100 dark:hover:bg-zinc-750 hover:text-slate-950 dark:hover:text-white border border-indigo-200/80 dark:border-zinc-700/60'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>

          {/* Search, Sort and In-stock filters */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 items-center">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-400" />
              <input
                type="text"
                placeholder="নাম বা বিবরণ দিয়ে খুঁজুন..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-indigo-50/40 dark:bg-zinc-950 py-2.5 pl-10 pr-4 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:border-amber-500 dark:focus:border-amber-400 focus:outline-none"
              />
            </div>

            {/* Sort by */}
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-slate-400 dark:text-zinc-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-indigo-50/40 dark:bg-zinc-950 py-2.5 px-3 text-xs text-slate-900 dark:text-white focus:border-amber-500 dark:focus:border-amber-400 focus:outline-none"
              >
                <option value="featured">ফিচার্ড / প্রস্তাবিত</option>
                <option value="price-asc">দাম: কম থেকে বেশি</option>
                <option value="price-desc">দাম: বেশি থেকে কম</option>
                <option value="rating">সর্বোচ্চ রেটিং ও রিভিউ</option>
              </select>
            </div>

            {/* Price Range */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs text-slate-500 dark:text-zinc-400">
                <span>সর্বোচ্চ বাজেট:</span>
                <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">৳{maxPrice.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="300"
                max={sliderMax}
                step="100"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="accent-amber-500 dark:accent-amber-400 cursor-pointer h-1.5 bg-indigo-200 dark:bg-zinc-700 rounded-lg"
              />
            </div>

            {/* Only In-stock toggle */}
            <div className="flex items-center justify-start sm:justify-end">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="rounded border-indigo-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-amber-500 dark:text-amber-400 focus:ring-amber-400"
                />
                <span>শুধুমাত্র স্টকে আছে</span>
              </label>
            </div>
          </div>
        </div>

        {/* 2-ITEMS-PER-ROW GRID LAYOUT (Strict User Requirement: "প্রতিটা লাইনে দুইটা করে প্রোডাক্ট থাকবে সেখানে") */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-12 text-center shadow-sm dark:shadow-none">
            <p className="text-lg font-bold text-slate-800 dark:text-zinc-300">কোনো পণ্য খুঁজে পাওয়া যায়নি</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-500">অনুগ্রহ করে ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।</p>
            <button
              onClick={() => {
                setSelectedSubCat('all');
                setSearchQuery('');
                setMaxPrice(sliderMax);
                setOnlyInStock(false);
              }}
              className="mt-4 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300"
            >
              ফিল্টার রিসেট করুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="group flex flex-col justify-between rounded-2xl sm:rounded-3xl border border-indigo-100 dark:border-zinc-850 bg-white dark:bg-zinc-900/60 p-3.5 sm:p-6 backdrop-blur-md transition-all duration-300 hover:border-indigo-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-zinc-900/90 shadow-md shadow-indigo-950/5 dark:shadow-md"
              >
                <div>
                  {/* Product Image with Anti-Download Shield */}
                  <div
                    onClick={() => onSelectProduct(product)}
                    className="relative aspect-square w-full overflow-hidden rounded-xl sm:rounded-2xl bg-indigo-50 dark:bg-zinc-950 cursor-pointer select-none"
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <img
                      src={product.image}
                      alt={product.title}
                      draggable={false}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 pointer-events-none select-none"
                      referrerPolicy="no-referrer"
                    />

                    {/* Transparent protection shield */}
                    <div
                      className="absolute inset-0 select-none pointer-events-auto bg-transparent"
                      onContextMenu={(e) => e.preventDefault()}
                      draggable={false}
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/60 dark:from-zinc-950/80 via-transparent to-transparent opacity-40 dark:opacity-50 pointer-events-none" />

                    {product.badge && (
                      <span className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 rounded-md bg-purple-600 px-2 py-0.5 text-[10px] sm:text-xs font-black text-white shadow-md pointer-events-none">
                        {product.badge}
                      </span>
                    )}

                    <span
                      className={`absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 rounded-md bg-zinc-950/80 backdrop-blur-sm border border-zinc-800 px-2 py-0.5 text-[10px] sm:text-xs font-medium pointer-events-none ${
                        product.inStock ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {product.inStock ? 'রেডি স্টক' : 'স্টক আউট'}
                    </span>
                  </div>

                  {/* Product Details */}
                  <div className="mt-3.5 sm:mt-5">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400 mb-1">
                      <span className="font-semibold text-slate-500 dark:text-zinc-400 truncate max-w-[65%]">
                        {product.categoryName}
                      </span>
                      <div className="flex items-center gap-1 text-amber-500 dark:text-amber-400 shrink-0">
                        <Star className="h-3 w-3 fill-amber-500 dark:fill-amber-400" />
                        <span className="font-bold text-slate-700 dark:text-zinc-200">{product.rating}</span>
                      </div>
                    </div>

                    <h3
                      onClick={() => onSelectProduct(product)}
                      className="text-base sm:text-xl lg:text-2xl font-black text-slate-900 dark:text-white hover:text-indigo-700 dark:hover:text-amber-400 transition-colors cursor-pointer line-clamp-1"
                      title={product.title}
                    >
                      {product.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium line-clamp-1 mt-0.5">
                      {product.englishTitle}
                    </p>

                    <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-zinc-300 line-clamp-2 leading-relaxed hidden sm:block">
                      {product.description}
                    </p>

                    {/* Features list */}
                    <div className="mt-3 hidden md:flex flex-col gap-1">
                      {product.features.slice(0, 2).map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400">
                          <Check className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span className="truncate">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Bar: Price and Actions */}
                <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-indigo-100 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg sm:text-2xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
                        ৳{product.price.toLocaleString()}
                      </span>
                      {product.originalPrice && (
                        <span className="text-xs text-slate-400 dark:text-zinc-500 line-through tabular-nums">
                          ৳{product.originalPrice.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] sm:text-xs text-slate-500 dark:text-zinc-400 block">
                      {product.categoryId === 'digital' ? 'সাবস্ক্রিপশন প্ল্যান' : 'ভ্যাট অন্তর্ভুক্ত'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleCopyProductLink(e, product.id)}
                      className={`flex items-center justify-center rounded-lg border px-2.5 py-2 sm:py-2.5 text-xs font-bold transition-all ${
                        copiedId === product.id
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-indigo-200 dark:border-zinc-750 bg-indigo-50/70 dark:bg-zinc-800/80 text-indigo-700 dark:text-purple-300 hover:bg-indigo-100 dark:hover:bg-zinc-750'
                      }`}
                      title={copiedId === product.id ? 'লিংক কপি হয়েছে' : 'শেয়ার লিংক কপি করুন'}
                      aria-label="Copy product share link"
                    >
                      {copiedId === product.id ? <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Link2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                    </button>

                    <button
                      onClick={() => onSelectProduct(product)}
                      className="hidden lg:flex items-center gap-1 rounded-lg border border-indigo-200 dark:border-zinc-750 bg-indigo-50/70 dark:bg-zinc-800/80 px-3 py-2 text-xs font-bold text-slate-700 dark:text-zinc-200 hover:bg-indigo-100 dark:hover:bg-zinc-750 hover:text-slate-950 dark:hover:text-white"
                      title="বিস্তারিত দেখুন"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>বিস্তারিত</span>
                    </button>

                    <button
                      onClick={() => onQuickOrder(product)}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-extrabold text-zinc-950 transition-all hover:bg-amber-300 active:scale-95 shadow-sm"
                    >
                      <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>অর্ডার করুন</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
