import React from 'react';
import { ArrowUpRight, Layers } from 'lucide-react';
import { Category, Product } from '../types';
import { HERO_IMAGE } from '../data/initialData';

interface CategorySquareGridProps {
  categories: Category[];
  products: Product[];
  onSelectCategory: (categoryId: string) => void;
}

export const CategorySquareGrid: React.FC<CategorySquareGridProps> = ({
  categories,
  products,
  onSelectCategory,
}) => {
  if (categories.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-4">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 border-b border-indigo-100 dark:border-zinc-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-indigo-700 dark:text-amber-400">
            <Layers className="h-3.5 w-3.5" />
            <span>ক্যাটাগরি ডিরেক্টরি</span>
            <span aria-hidden="true">·</span>
            <span>{categories.length} টি কালেকশন</span>
          </div>
          <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            সকল ক্যাটাগরি
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
          পছন্দের ক্যাটাগরিতে ক্লিক করে সব পণ্য দেখুন
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
        {categories.map((cat, catIdx) => {
          const catProducts = products.filter((p) => p.categoryId === cat.id);
          const previewImage = cat.image?.trim() || catProducts[0]?.image || HERO_IMAGE;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              onContextMenu={(e) => e.preventDefault()}
              className="group relative aspect-square w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-indigo-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-left shadow-md shadow-indigo-950/5 dark:shadow-none transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-400 dark:hover:border-amber-400/70 hover:shadow-xl select-none"
            >
              <img
                src={previewImage}
                alt={cat.name}
                draggable={false}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 pointer-events-none select-none"
                referrerPolicy="no-referrer"
              />

              {/* Anti-download security shield */}
              <div
                className="absolute inset-0 select-none pointer-events-auto bg-transparent"
                onContextMenu={(e) => e.preventDefault()}
                draggable={false}
              />

              {/* Measured contrast scrim for legible overlay text */}
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/35 to-transparent pointer-events-none" />

              {/* Top-right action icon */}
              <span className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-xl bg-white/90 dark:bg-zinc-950/80 text-slate-900 dark:text-white border border-white/40 dark:border-zinc-700/80 shadow-sm transition-transform duration-200 group-hover:scale-105 pointer-events-none">
                <ArrowUpRight className="h-4 w-4 text-indigo-600 dark:text-amber-400" />
              </span>

              {/* Bottom category title & count */}
              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-5 pointer-events-none">
                <span className="text-[11px] font-semibold text-amber-300 block">
                  {catProducts.length} টি পণ্য
                </span>
                <h3 className="mt-0.5 text-base sm:text-lg font-black text-white leading-snug line-clamp-1">
                  {cat.name}
                </h3>
                <p className="text-[11px] sm:text-xs text-zinc-300 line-clamp-1 mt-0.5">
                  {cat.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
