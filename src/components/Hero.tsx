import React, { useState, useEffect, useRef } from 'react';
import { DEFAULT_HERO_SLIDES } from '../data/initialData';

interface HeroProps {
  heroImage?: string;
  heroSlides?: string[];
}

export const Hero: React.FC<HeroProps> = ({ heroImage, heroSlides }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const resolvedSlides = DEFAULT_HERO_SLIDES.map((fallback, idx) => {
    if (failedSlides[idx]) return fallback;
    const custom = heroSlides?.[idx]?.trim();
    if (custom) return custom;
    if (idx === 0 && heroImage?.trim()) return heroImage.trim();
    return fallback;
  });

  useEffect(() => {
    setFailedSlides({});
  }, [heroSlides, heroImage]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % resolvedSlides.length);
    }, 3500);

    return () => clearInterval(timer);
  }, [resolvedSlides.length]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 40) {
      setCurrentIndex((prev) =>
        diff > 0
          ? (prev + 1) % resolvedSlides.length
          : (prev - 1 + resolvedSlides.length) % resolvedSlides.length
      );
    }
    touchStartX.current = null;
  };

  return (
    <section
      className="bg-[#f5f6fb] dark:bg-zinc-950 transition-colors duration-200 pt-4 sm:pt-6 pb-2"
      aria-label="প্রোমোশনাল ১৬:৯ স্লাইডার"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className="relative w-full aspect-video overflow-hidden rounded-2xl sm:rounded-3xl border border-indigo-200/80 dark:border-zinc-800/80 bg-[#0d0a1f] shadow-xl shadow-indigo-950/10 dark:shadow-black/50 select-none"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="flex h-full w-full transition-transform duration-700 ease-out"
            style={{ transform: `translateX(-${currentIndex * 100}%)` }}
          >
            {resolvedSlides.map((src, idx) => (
              <div
                key={`hero-slide-${idx}`}
                className="w-full h-full shrink-0 aspect-video overflow-hidden"
              >
                <img
                  src={src}
                  alt={`ZENORA Showcase ${idx + 1}`}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onError={() =>
                    setFailedSlides((prev) => ({
                      ...prev,
                      [idx]: true,
                    }))
                  }
                  className="h-full w-full object-cover object-center select-none pointer-events-none"
                  referrerPolicy="no-referrer"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
