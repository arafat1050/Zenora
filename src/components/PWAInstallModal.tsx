import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone, CheckCircle2, Zap, ShieldCheck, Share, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallPopupProps {
  forceOpen?: boolean;
  onCloseForce?: () => void;
}

const DISMISS_SESSION_KEY = 'explore_pwa_popup_dismissed';

export const PWAInstallPopup: React.FC<PWAInstallPopupProps> = ({
  forceOpen = false,
  onCloseForce,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [isOpen, setIsOpen] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  // Automatically display popup when any visitor enters the website (unless already installed or dismissed this session)
  useEffect(() => {
    if (isInstalled) {
      setIsOpen(false);
      return;
    }

    try {
      const dismissed = sessionStorage.getItem(DISMISS_SESSION_KEY);
      if (dismissed === '1') return;
    } catch {
      // ignore sessionStorage errors
    }

    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 900);

    return () => clearTimeout(timer);
  }, [isInstalled]);

  useEffect(() => {
    if (forceOpen && !isInstalled) {
      setShowManualGuide(false);
      setIsOpen(true);
    }
  }, [forceOpen, isInstalled]);

  const handleClose = () => {
    setIsOpen(false);
    setShowManualGuide(false);
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    onCloseForce?.();
  };

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowManualGuide(true);
      return;
    }

    const result = await install();
    if (result === 'accepted') {
      setInstallSuccess(true);
      setTimeout(() => {
        setIsOpen(false);
        setInstallSuccess(false);
        onCloseForce?.();
      }, 2000);
    } else if (result === 'unavailable') {
      // Fallback guidance if browser deferred prompt is not available (e.g. iframe preview or Firefox/Safari)
      setShowManualGuide(true);
    }
  };

  if (isInstalled || !isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/55 dark:bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-indigo-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-2xl shadow-indigo-950/20 dark:shadow-purple-950/40 text-slate-900 dark:text-zinc-100 animate-in slide-in-from-bottom-4 duration-300">
        {/* Decorative top accent */}
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-amber-400" />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 dark:bg-zinc-900 border border-indigo-100 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-all"
          aria-label="বন্ধ করুন"
        >
          <X className="h-4 w-4" />
        </button>

        {installSuccess ? (
          <div className="py-6 text-center space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              অ্যাপ ইনস্টল সম্পন্ন হয়েছে!
            </h3>
            <p className="text-xs text-slate-600 dark:text-zinc-400">
              ZENORA ওয়েব অ্যাপ এখন আপনার ডিভাইসের হোম স্ক্রিন থেকে সরাসরি ব্যবহার করতে পারবেন।
            </p>
          </div>
        ) : (
          <>
            {/* App Identity Header */}
            <div className="flex items-center gap-4 pr-6">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-indigo-200 dark:border-purple-500/40 bg-[#0c0b29] shadow-lg shadow-purple-600/20">
                <img
                  src="/pwa-192x192.png"
                  alt="ZENORA App Icon"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-md bg-purple-100 dark:bg-purple-950/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                  <Smartphone className="h-3 w-3" />
                  অফিশিয়াল ওয়েব অ্যাপ
                </span>
                <h3
                  id="pwa-install-title"
                  className="mt-1 text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-snug"
                >
                  ZENORA অ্যাপ ইনস্টল করুন
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  ব্রাউজার ছাড়াই সরাসরি অ্যাপের মতো ব্যবহার করুন
                </p>
              </div>
            </div>

            {/* Highlights */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs">
              <div className="flex items-center gap-2 rounded-xl border border-indigo-100 dark:border-zinc-800/80 bg-indigo-50/60 dark:bg-zinc-900/60 p-2.5">
                <Zap className="h-4 w-4 text-indigo-600 dark:text-amber-400 shrink-0" />
                <span className="font-semibold text-slate-700 dark:text-zinc-200">সুপারফাস্ট ওপেন</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-indigo-100 dark:border-zinc-800/80 bg-indigo-50/60 dark:bg-zinc-900/60 p-2.5">
                <ShieldCheck className="h-4 w-4 text-purple-600 dark:text-purple-400 shrink-0" />
                <span className="font-semibold text-slate-700 dark:text-zinc-200">হোম স্ক্রিন শর্টকাট</span>
              </div>
            </div>

            {/* Manual Install Guide (for iOS Safari or browsers where native prompt is unavailable) */}
            {(showManualGuide || isIOS) && (
              <div className="mt-4 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/25 p-3.5 text-xs text-slate-700 dark:text-zinc-300 space-y-1.5">
                <p className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <Share className="h-3.5 w-3.5" />
                  <span>{isIOS ? 'iPhone / iPad Safari-তে ইনস্টল নিয়ম:' : 'ব্রাউজার থেকে ইনস্টল করার নিয়ম:'}</span>
                </p>
                {isIOS ? (
                  <ol className="list-decimal list-inside space-y-1 text-[11px]">
                    <li>নিচের Safari টুলবার থেকে <strong>Share (শেয়ার)</strong> বাটনে ট্যাপ করুন।</li>
                    <li>নিচে স্ক্রল করে <strong>"Add to Home Screen"</strong> সিলেক্ট করে <strong>Add</strong> চাপুন।</li>
                  </ol>
                ) : (
                  <ol className="list-decimal list-inside space-y-1 text-[11px]">
                    <li>ব্রাউজারের উপরের ডানদিকের মেনু (<strong>⋮</strong>) অথবা অ্যাড্রেস বারের <strong>Install</strong> আইকনে ক্লিক করুন।</li>
                    <li><strong>"Install app"</strong> বা <strong>"Add to Home screen"</strong> বাটনে চাপ দিন।</li>
                  </ol>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              {(!isIOS || !showManualGuide) && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-3 text-sm font-extrabold text-white hover:brightness-110 active:scale-[0.98] transition-all shadow-lg shadow-purple-600/25 tap-effect"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {isInstallable
                      ? 'অ্যাপ ইনস্টল করুন'
                      : isIOS
                      ? 'iOS ইনস্টল গাইড দেখুন'
                      : 'অ্যাপ ইনস্টল করুন'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-indigo-200 dark:border-zinc-800 bg-indigo-50/70 dark:bg-zinc-900 px-4 py-3 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-indigo-100 dark:hover:bg-zinc-800 transition-all tap-effect"
              >
                {showManualGuide ? 'বুঝেছি, বন্ধ করুন' : 'পরে করব'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface PWAInstallButtonProps {
  onOpenPopup: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ onOpenPopup }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const res = await install();
      if (res === 'unavailable') {
        onOpenPopup();
      }
    } else {
      onOpenPopup();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="flex items-center gap-1.5 rounded-xl border border-indigo-200/90 dark:border-purple-500/40 bg-indigo-50/80 dark:bg-purple-950/40 px-3 py-2 text-xs font-extrabold text-indigo-700 dark:text-purple-300 hover:bg-indigo-100 dark:hover:bg-purple-900/50 transition-all tap-effect"
      title="ZENORA ওয়েব অ্যাপ ইনস্টল করুন"
    >
      <Download className="h-3.5 w-3.5 shrink-0" />
      <span className="hidden sm:inline">অ্যাপ ইনস্টল</span>
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-zinc-950 shadow-xl">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>অফলাইন মোড — ক্যাশ করা তথ্য দেখাচ্ছে</span>
    </div>
  );
};
