import React, { useState, useEffect, useMemo } from 'react';
import { Sparkles, ShoppingBag, Eye, Star, ChevronLeft, ChevronRight, Link2, Check } from 'lucide-react';
import { Product } from '../types';
import { getProductShareUrl, copyTextToClipboard } from '../utils/productLink';

interface FeaturedTransparentSliderProps {
  products: Product[];
  featuredProductIds?: string[];
  onSelectProduct: (product: Product) => void;
  onQuickOrder: (product: Product) => void;
}

export const FeaturedTransparentSlider: React.FC<FeaturedTransparentSliderProps> = ({
  products,
  featuredProductIds,
  onSelectProduct,
  onQuickOrder,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyProductLink = async (productId: string) => {
    const ok = await copyTextToClipboard(getProductShareUrl(productId));
    if (ok) {
      setCopiedId(productId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === productId ? null : prev));
      }, 2000);
    }
  };

  const featuredList = useMemo(() => {
    if (featuredProductIds && featuredProductIds.length > 0) {
      const selected = featuredProductIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p));
      if (selected.length > 0) return selected;
    }
    return products.slice(0, 6);
  }, [products, featuredProductIds]);

  // 3-second transparent auto-slide
  useEffect(() => {
    if (featuredList.length <= 1) return;

    const interval = setInterval(() => {
      if (!isPaused) {
        setCurrentIndex((prev) => (prev + 1) % featuredList.length);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isPaused, featuredList.length]);

  useEffect(() => {
    if (currentIndex >= featuredList.length && featuredList.length > 0) {
      setCurrentIndex(0);
    }
  }, [currentIndex, featuredList.length]);

  if (featuredList.length === 0) return null;

  const safeIndex = currentIndex % featuredList.length;
  const current = featuredList[safeIndex];

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-4">
      {/* Outer Transparent Glass Container */}
      <div
        className="relative overflow-hidden rounded-3xl border border-indigo-200/80 dark:border-white/10 bg-gradient-to-r from-white/95 via-indigo-50/55 to-purple-50/75 dark:from-purple-900/10 dark:via-white/[0.02] dark:to-purple-900/10 p-5 sm:p-8 backdrop-blur-2xl shadow-xl shadow-indigo-500/10 dark:shadow-2xl transition-all"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        {/* Ambient background light spheres showing through transparency */}
        <div className="absolute -top-20 -left-20 h-56 w-56 rounded-full bg-indigo-300/20 dark:bg-purple-600/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-purple-300/20 dark:bg-indigo-600/15 blur-3xl pointer-events-none" />

        {/* Top bar of transparent slider */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-indigo-100 dark:border-white/10 pb-4 mb-6 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 dark:bg-purple-500/20 text-indigo-600 dark:text-purple-400 border border-indigo-200 dark:border-purple-500/30">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black uppercase tracking-widest text-indigo-700 dark:text-purple-400">
                Trending Products
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* Dots */}
            <div className="flex items-center gap-1.5 mr-2">
              {featuredList.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    currentIndex === idx ? 'w-6 bg-indigo-600 dark:bg-purple-400' : 'w-2 bg-indigo-200 dark:bg-white/20'
                  }`}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>

            {/* Prev/Next buttons */}
            <button
              onClick={() =>
                setCurrentIndex((prev) => (prev - 1 + featuredList.length) % featuredList.length)
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-700 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-white/10 hover:text-indigo-700 dark:hover:text-white tap-effect"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCurrentIndex((prev) => (prev + 1) % featuredList.length)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-700 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-white/10 hover:text-indigo-700 dark:hover:text-white tap-effect"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Transparent Main Showcase Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Left: 1:1 Square Product Image with Transparent Glass Ring */}
          <div className="md:col-span-4 relative group">
            <div
              onClick={() => onSelectProduct(current)}
              className="relative aspect-square w-full overflow-hidden rounded-2xl bg-indigo-50 dark:bg-zinc-950/60 border border-indigo-200/80 dark:border-white/15 backdrop-blur-xl cursor-pointer select-none"
              onContextMenu={(e) => e.preventDefault()}
            >
              <img
                src={current.image}
                alt={current.title}
                draggable={false}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 pointer-events-none select-none"
                referrerPolicy="no-referrer"
              />

              {/* Anti-download security shield */}
              <div
                className="absolute inset-0 select-none pointer-events-auto bg-transparent"
                onContextMenu={(e) => e.preventDefault()}
                draggable={false}
              />

              {current.badge && (
                <span className="absolute top-3 left-3 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 px-2.5 py-1 text-xs font-black text-white shadow-lg pointer-events-none">
                  {current.badge}
                </span>
              )}
            </div>
          </div>

          {/* Right: Product Info & Quick Buy */}
          <div className="md:col-span-8 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400 mb-1">
                <span className="text-indigo-700 dark:text-purple-400 font-bold">{current.categoryName}</span>
                <span>·</span>
                <div className="flex items-center gap-1 text-amber-500 dark:text-amber-400">
                  <Star className="h-3.5 w-3.5 fill-amber-500 dark:fill-amber-400" />
                  <span className="font-bold text-slate-900 dark:text-white">{current.rating}</span>
                </div>
              </div>

              <h3
                onClick={() => onSelectProduct(current)}
                className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-purple-400 transition-colors cursor-pointer leading-tight"
              >
                {current.title}
              </h3>

              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
                {current.englishTitle}
              </p>

              <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed line-clamp-3">
                {current.description}
              </p>
            </div>

            <div className="pt-4 border-t border-indigo-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-500 dark:text-zinc-400 block">বর্তমান অফার মূল্য:</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
                    ৳{current.price.toLocaleString()}
                  </span>
                  {current.originalPrice && (
                    <span className="text-sm text-slate-400 dark:text-zinc-500 line-through tabular-nums">
                      ৳{current.originalPrice.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopyProductLink(current.id)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all tap-effect ${
                    copiedId === current.id
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-indigo-200 dark:border-white/15 bg-white dark:bg-white/5 text-indigo-700 dark:text-purple-300 hover:bg-indigo-50 dark:hover:bg-white/10'
                  }`}
                  title="শেয়ারযোগ্য লিংক কপি করুন"
                >
                  {copiedId === current.id ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                  <span className="hidden sm:inline">{copiedId === current.id ? 'কপি হয়েছে' : 'লিংক'}</span>
                </button>

                <button
                  onClick={() => onSelectProduct(current)}
                  className="flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-white/15 bg-white dark:bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-800 dark:text-zinc-200 hover:bg-indigo-50 dark:hover:bg-white/10 hover:text-indigo-700 dark:hover:text-white tap-effect"
                >
                  <Eye className="h-4 w-4 text-indigo-600 dark:text-purple-400" />
                  <span>বিস্তারিত</span>
                </button>

                <button
                  onClick={() => onQuickOrder(current)}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:brightness-110 shadow-lg shadow-purple-600/30 tap-effect"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>এখনই অর্ডার করুন</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
