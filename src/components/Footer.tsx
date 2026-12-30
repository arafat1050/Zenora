import React from 'react';
import { Phone, MessageCircle } from 'lucide-react';
import { CategoryId, StoreSettings } from '../types';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (view: 'home' | 'category' | 'track' | 'admin', categoryId?: CategoryId) => void;
  onOpenAdminLogin: () => void;
  settings?: StoreSettings;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenAdminLogin, settings }) => {
  const supportPhone = settings?.supportPhone || '+880 1799-882244';
  const supportWhatsApp = settings?.supportWhatsApp || 'https://wa.me/8801799882244';

  return (
    <footer className="border-t border-purple-100/90 bg-white text-slate-600 select-none">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="group inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-lg tap-effect"
              title="ZENORA"
            >
              <BrandLogo variant="footer" />
            </button>

            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              ZENORA হলো একটি আধুনিক প্রিমিয়াম স্টোর। মানসম্মত পোশাক, লাইফস্টাইল পণ্য এবং নান্দনিক ফ্রেমড বাংলা টাইপোগ্রাফির নির্ভরযোগ্য ঠিকানা।
            </p>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-purple-700 pt-1">
              <span>১০০% জেনুইন পণ্য</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>দ্রুত হোম ডেলিভারি</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>নিরাপদ পেমেন্ট</span>
            </div>
          </div>

          {/* Categories Column */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-bold text-slate-900 mb-3.5">ক্যাটাগরি</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-purple-700 transition-colors tap-effect"
                >
                  হোম
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('category', 'physical')}
                  className="hover:text-purple-700 transition-colors tap-effect"
                >
                  সাধারণ পণ্য
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('category', 'art')}
                  className="hover:text-purple-700 transition-colors tap-effect"
                >
                  ছবি ও টাইপোগ্রাফি
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Service Column */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-bold text-slate-900 mb-3.5">গ্রাহক সেবা</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="hover:text-purple-700 transition-colors tap-effect font-semibold text-purple-700"
                >
                  অর্ডার ট্র্যাকিং
                </button>
              </li>
              <li className="text-slate-500">ঢাকায় ২৪–৪৮ ঘণ্টায় ডেলিভারি</li>
              <li className="text-slate-500">সারাদেশে ৩–৪ দিনে ডেলিভারি</li>
              <li className="text-slate-500">সার্ভিস সময়: সকাল ১০টা – রাত ১১টা</li>
            </ul>
          </div>

          {/* Contact & Payment Column */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="text-sm font-bold text-slate-900">যোগাযোগ ও পেমেন্ট</h4>
            <div className="space-y-2 text-sm">
              <a
                href={`tel:${supportPhone.replace(/\s+/g, '')}`}
                className="flex items-center gap-2 font-semibold text-slate-800 hover:text-purple-700 transition-colors tabular-nums"
              >
                <Phone className="h-4 w-4 text-purple-600 shrink-0" />
                <span>{supportPhone}</span>
              </a>
              <a
                href={supportWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-purple-700 hover:text-purple-800 transition-colors"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>হোয়াটসঅ্যাপে যোগাযোগ করুন</span>
              </a>
            </div>

            <div className="pt-1">
              <p className="text-xs font-semibold text-slate-500 mb-1.5">গ্রহণযোগ্য পেমেন্ট মাধ্যম</p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-slate-700">
                <span className="text-pink-600">bKash</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-orange-600">Nagad</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-purple-600">Rocket</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-emerald-700">Cash on Delivery</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Discreet Admin Entry */}
        <div className="mt-10 border-t border-purple-100/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>© ২০২৬ ZENORA. সর্বস্বত্ব সংরক্ষিত।</div>

          <div className="flex items-center gap-4">
            <span>ZENORA Bangladesh</span>
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="text-slate-400 hover:text-slate-700 text-[11px] font-normal transition-colors cursor-pointer select-none focus:outline-none"
              title="Site Administration"
            >
              Admin
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
