import React, { useRef, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpRight, Star, ShoppingBag, Eye, Sparkles, Link2, Check } from 'lucide-react';
import { Category, Product } from '../types';
import { getProductShareUrl, copyTextToClipboard } from '../utils/productLink';

interface CategorySliderProps {
  category: Category;
  products: Product[];
  index: number;
  onViewAll: (categoryId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickOrder: (product: Product) => void;
}

export const CategorySlider: React.FC<CategorySliderProps> = ({
  category,
  products,
  index,
  onViewAll,
  onSelectProduct,
  onQuickOrder,
}) => {
  const sliderRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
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

  // Requirement 1: "ক্যাটাগরি গুলো আপনাআপনি স্লাইড করবে তিন সেকেন্ড পর পর"
  useEffect(() => {
    if (products.length <= 1) return;

    const interval = setInterval(() => {
      if (isHovered) return; // Pause on hover/interaction

      if (sliderRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = sliderRef.current;
        const scrollAmount = 350;

        // If near end, loop back smoothly to beginning
        if (scrollLeft + clientWidth >= scrollWidth - 20) {
          sliderRef.current.scrollTo({
            left: 0,
            behavior: 'smooth',
          });
        } else {
          sliderRef.current.scrollBy({
            left: scrollAmount,
            behavior: 'smooth',
          });
        }
      }
    }, 3000); // 3 seconds interval

    return () => clearInterval(interval);
  }, [isHovered, products.length]);

  const scroll = (direction: 'left' | 'right') => {
    if (sliderRef.current) {
      const scrollAmount = 350;
      sliderRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section className="py-12 border-b border-indigo-100/80 dark:border-zinc-900 last:border-b-0">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Control Bar: Title & "সবগুলো পণ্য দেখুন" option */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-indigo-100 dark:border-zinc-800/80 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-indigo-700 dark:text-purple-400">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-purple-400" />
              <span>{`০${index + 1}`}. ক্যাটাগরি কালেকশন</span>
              <span aria-hidden="true">·</span>
              <span>{products.length} টি পণ্য</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500 dark:text-zinc-500 font-normal">৩ সেকেন্ড অটো-স্লাইড</span>
            </div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
              <span>{category.name}</span>
              <span className="text-sm font-normal text-slate-500 dark:text-zinc-400 hidden sm:inline">
                ({category.nameEn})
              </span>
            </h2>
            <p className="mt-1 text-sm sm:text-base text-slate-600 dark:text-zinc-400">
              {category.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            {/* Primary requirement: Option above slider to see all products */}
            <button
              onClick={() => onViewAll(category.id)}
              className="group flex items-center gap-2 rounded-xl bg-white dark:bg-zinc-900 border border-indigo-200/80 dark:border-zinc-750 px-4 py-2 text-xs sm:text-sm font-bold text-indigo-700 dark:text-purple-300 transition-all hover:border-indigo-400 dark:hover:border-purple-400 hover:bg-indigo-50 dark:hover:bg-zinc-850 hover:text-indigo-900 dark:hover:text-white tap-effect shadow-sm"
              title={`${category.name} এর সমস্ত পণ্য দেখুন`}
            >
              <span>সবগুলো পণ্য দেখুন</span>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-indigo-600 dark:text-purple-400" />
            </button>

            {/* Slider navigation controls */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => scroll('left')}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 text-slate-700 dark:text-zinc-300 transition-all hover:border-indigo-400 dark:hover:border-zinc-600 hover:bg-indigo-50 dark:hover:bg-zinc-800 hover:text-indigo-700 dark:hover:text-white tap-effect"
                aria-label="Previous Slide"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => scroll('right')}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 text-slate-700 dark:text-zinc-300 transition-all hover:border-indigo-400 dark:hover:border-zinc-600 hover:bg-indigo-50 dark:hover:bg-zinc-800 hover:text-indigo-700 dark:hover:text-white tap-effect"
                aria-label="Next Slide"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Ultra-Transparent Glass Animated Slider Container */}
        <div
          className="relative group/track rounded-3xl bg-indigo-50/60 dark:bg-white/[0.015] border border-indigo-100 dark:border-white/5 backdrop-blur-sm p-2 sm:p-3"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={() => setIsHovered(true)}
          onTouchEnd={() => setIsHovered(false)}
        >
          <div
            ref={sliderRef}
            className="flex gap-5 overflow-x-auto pb-3 pt-1 no-scrollbar scroll-smooth snap-x snap-mandatory"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {products.map((product, cardIdx) => (
              <div
                key={product.id}
                className="relative overflow-hidden w-[290px] sm:w-[330px] md:w-[350px] shrink-0 snap-start rounded-2xl border border-indigo-100 dark:border-white/10 bg-white dark:bg-white/[0.03] backdrop-blur-xl p-4 transition-all duration-300 hover:border-indigo-400 dark:hover:border-purple-500/50 hover:bg-white dark:hover:bg-white/[0.08] shadow-sm shadow-indigo-500/5 dark:shadow-none hover:shadow-xl dark:hover:shadow-2xl dark:hover:shadow-purple-950/30 flex flex-col justify-between select-none card-hover-fx"
              >
                <div>
                  {/* Image container with anti-download protection shield */}
                  <div
                    onClick={() => onSelectProduct(product)}
                    className="relative aspect-square w-full overflow-hidden rounded-xl bg-indigo-50 dark:bg-zinc-950 cursor-pointer group select-none"
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <img
                      src={product.image}
                      alt={product.title}
                      draggable={false}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 pointer-events-none select-none"
                      referrerPolicy="no-referrer"
                    />

                    {/* Transparent anti-download security shield covering the image */}
                    <div
                      className="absolute inset-0 select-none pointer-events-auto bg-transparent"
                      onContextMenu={(e) => e.preventDefault()}
                      draggable={false}
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent opacity-60 pointer-events-none" />

                    {/* Badge */}
                    {product.badge && (
                      <span className="absolute top-3 left-3 rounded-md bg-purple-600 px-2 py-0.5 text-xs font-black text-white shadow-md pointer-events-none">
                        {product.badge}
                      </span>
                    )}

                    {/* In-stock tag */}
                    <span
                      className={`absolute top-3 right-3 rounded-md bg-zinc-950/80 backdrop-blur-sm border border-zinc-800 px-2 py-0.5 text-[11px] font-medium pointer-events-none ${
                        product.inStock ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {product.inStock ? 'ইন স্টক' : 'স্টক আউট'}
                    </span>

                    {/* Quick view floating overlay button */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100 bg-zinc-950/40 backdrop-blur-[2px]">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProduct(product);
                        }}
                        className="flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-bold text-zinc-950 shadow-lg hover:bg-white tap-effect"
                      >
                        <Eye className="h-3.5 w-3.5 text-purple-600" />
                        <span>বিস্তারিত দেখুন</span>
                      </button>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400 mb-1">
                      <span>{product.categoryName}</span>
                      <div className="flex items-center gap-1 text-amber-500 dark:text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-amber-500 dark:fill-amber-400" />
                        <span className="font-semibold text-slate-800 dark:text-zinc-200">{product.rating}</span>
                        <span className="text-slate-400 dark:text-zinc-500">({product.reviewsCount})</span>
                      </div>
                    </div>

                    <h3
                      onClick={() => onSelectProduct(product)}
                      className="text-lg font-bold text-slate-900 dark:text-white line-clamp-1 hover:text-indigo-600 dark:hover:text-purple-400 transition-colors cursor-pointer"
                      title={product.title}
                    >
                      {product.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                      {product.englishTitle}
                    </p>

                    <p className="mt-2 text-xs text-slate-600 dark:text-zinc-300 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                </div>

                {/* Footer with price and quick order */}
                <div className="mt-5 pt-3 border-t border-indigo-100/80 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
                        ৳{product.price.toLocaleString()}
                      </span>
                      {product.originalPrice && (
                        <span className="text-xs text-slate-400 dark:text-zinc-500 line-through tabular-nums">
                          ৳{product.originalPrice.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-zinc-400 block">
                      {product.categoryId === 'digital' ? 'সাবস্ক্রিপশন ফি' : 'ভ্যাট অন্তর্ভুক্ত'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => handleCopyProductLink(e, product.id)}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-all tap-effect ${
                        copiedId === product.id
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-indigo-200 dark:border-zinc-800 bg-indigo-50/70 dark:bg-zinc-900 text-indigo-700 dark:text-purple-300 hover:bg-indigo-100 dark:hover:bg-zinc-800'
                      }`}
                      title={copiedId === product.id ? 'লিংক কপি হয়েছে' : 'শেয়ার লিংক কপি করুন'}
                      aria-label="Copy product share link"
                    >
                      {copiedId === product.id ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      onClick={() => onQuickOrder(product)}
                      className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition-all hover:brightness-110 active:scale-95 shadow-md shadow-purple-600/20 tap-effect"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>অর্ডার করুন</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
