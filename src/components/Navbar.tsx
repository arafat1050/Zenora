import React, { useState } from 'react';
import { ShoppingBag, PackageCheck, Menu, X } from 'lucide-react';
import { CategoryId } from '../types';
import { PWAInstallButton } from './PWAInstallModal';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  activeView: string;
  onNavigate: (view: 'home' | 'category' | 'track' | 'admin', categoryId?: CategoryId) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenInstallPopup?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  cartCount,
  onOpenCart,
  onOpenInstallPopup,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{
    key: string;
    label: string;
    view: 'home' | 'category' | 'track';
    categoryId?: CategoryId;
    icon?: React.ReactNode;
  }> = [
    { key: 'home', label: 'হোম', view: 'home' },
    { key: 'category-physical', label: 'সাধারণ পণ্য', view: 'category', categoryId: 'physical' },
    { key: 'category-art', label: 'ছবি ও টাইপোগ্রাফি', view: 'category', categoryId: 'art' },
    {
      key: 'track',
      label: 'অর্ডার ট্র্যাকিং',
      view: 'track',
      icon: <PackageCheck className="h-3.5 w-3.5 shrink-0" />,
    },
  ];

  const handleNavClick = (view: 'home' | 'category' | 'track', categoryId?: CategoryId) => {
    onNavigate(view, categoryId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-purple-100/90 bg-white/92 backdrop-blur-xl transition-colors duration-200">
      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-4 lg:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: ZENORA Brand Logo */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="group flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-lg tap-effect"
          title="ZENORA"
        >
          <BrandLogo variant="header" />
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-bold text-slate-600"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.view, item.categoryId)}
                className={`relative flex items-center gap-1.5 py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded tap-effect ${
                  isActive
                    ? 'text-purple-700'
                    : 'hover:text-purple-700'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-purple-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: App Install + Shopping Bag + Mobile Menu */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {onOpenInstallPopup && <PWAInstallButton onOpenPopup={onOpenInstallPopup} />}

          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 px-3.5 py-2 text-xs sm:text-sm font-bold text-white transition-all active:scale-95 shadow-sm shadow-purple-600/25 tap-effect whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">ব্যাগ</span>
            {cartCount > 0 && (
              <span className="flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-white text-[11px] font-black text-purple-700 tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex md:hidden items-center justify-center rounded-lg p-1.5 text-slate-700 hover:bg-purple-50 hover:text-purple-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 tap-effect"
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-purple-100 bg-white px-4 py-4 md:hidden animate-in slide-in-from-top-2 duration-150">
          <nav className="flex flex-col gap-1 text-sm font-bold text-slate-700">
            {navItems.map((item) => {
              const isActive = activeView === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.view, item.categoryId)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-left transition-colors tap-effect ${
                    isActive
                      ? 'bg-purple-50 text-purple-700'
                      : 'hover:bg-slate-50 hover:text-purple-700'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
};
