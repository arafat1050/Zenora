import React, { useState } from 'react';
import { X, ShieldAlert, Lock } from 'lucide-react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signOut,
  AUTHORIZED_ADMIN_EMAIL,
} from '../lib/firebase';

interface GoogleAdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (email: string) => void;
}

export const GoogleAdminAuthModal: React.FC<GoogleAdminAuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    if (!auth) {
      setErrorMessage(
        'Firebase প্রজেক্ট এখনো কানেক্ট করা নেই। অনুগ্রহ করে নতুন Firebase প্রজেক্টের Project ID বা কনফিগ যুক্ত করুন।'
      );
      return;
    }

    setIsLoading(true);

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const email = user.email?.toLowerCase().trim() || '';

      if (email === AUTHORIZED_ADMIN_EMAIL.toLowerCase() && user.emailVerified) {
        onAuthSuccess(user.email || AUTHORIZED_ADMIN_EMAIL);
      } else {
        await signOut(auth);
        setErrorMessage(
          `অ্যাক্সেস ডিনাইড (Access Denied): শুধুমাত্র ভেরিফাইড ${AUTHORIZED_ADMIN_EMAIL} দিয়ে এডমিন প্যানেলে প্রবেশ করা যাবে। "${user.email || 'Unknown'}" অ্যাকাউন্টটি অনুমোদিত নয়।`
        );
      }
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMessage('গুগল সাইন-ইন পপআপ বন্ধ করা হয়েছে। পুনরায় চেষ্টা করুন।');
      } else if (code === 'auth/popup-blocked') {
        setErrorMessage('ব্রাউজার পপআপ ব্লক করেছে। অনুগ্রহ করে পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।');
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setErrorMessage(
          `এই ডোমেইনটি (${host}) Firebase Authentication-এ অনুমোদিত নয়। Firebase Console → Authentication → Settings → Authorized domains-এ "${host}" যোগ করুন।`
        );
      } else if (code === 'auth/network-request-failed') {
        setErrorMessage('ইন্টারনেট সংযোগ ব্যর্থ হয়েছে। নেটওয়ার্ক যাচাই করে আবার চেষ্টা করুন।');
      } else {
        setErrorMessage(
          error instanceof Error
            ? `সাইন-ইন ত্রুটি: ${error.message}`
            : 'গুগল সাইন-ইন সম্পন্ন করা যায়নি।'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setErrorMessage('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 sm:p-8 shadow-2xl text-slate-900 dark:text-zinc-100 animate-in zoom-in-95 duration-200 transition-colors">
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-5 right-5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 dark:bg-zinc-900 border border-indigo-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-all tap-effect"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-zinc-900 border border-indigo-100 dark:border-zinc-800 shadow-inner mb-4">
            <svg className="h-8 w-8" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          </div>

          <h2 className="text-xl font-black text-slate-900 dark:text-white">এডমিন ভেরিফিকেশন</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            ZENORA স্টোর এডমিন প্যানেলে প্রবেশের জন্য গুগল দিয়ে সাইন ইন করুন
          </p>
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 dark:border-red-800/80 bg-red-50 dark:bg-red-950/70 p-3.5 text-xs text-red-700 dark:text-red-200">
            <ShieldAlert className="h-5 w-5 shrink-0 text-red-500 dark:text-red-400 mt-0.5" />
            <div className="leading-relaxed">{errorMessage}</div>
          </div>
        )}

        {/* Loading Spinner or Sign in with Google button */}
        {isLoading ? (
          <div className="my-10 text-center py-4">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-purple-600 dark:border-purple-500 border-r-transparent align-[-0.125em]"></div>
            <p className="mt-3 text-xs font-bold text-slate-700 dark:text-zinc-300">
              Firebase-এ গুগল অ্যাকাউন্ট যাচাই করা হচ্ছে...
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            <button
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-3 rounded-2xl border border-indigo-200 dark:border-zinc-700 bg-white py-3.5 px-4 text-sm font-bold text-zinc-900 shadow-sm transition-all hover:bg-indigo-50/50 dark:hover:bg-zinc-100 hover:shadow-xl active:scale-[0.98] tap-effect"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Sign in with Google</span>
            </button>

            <div className="pt-2 text-center text-[11px] text-slate-500 dark:text-zinc-500 flex items-center justify-center gap-1.5">
              <Lock className="h-3 w-3 text-purple-600 dark:text-purple-400" />
              <span>নিরাপদ ও এনক্রিপ্টেড Firebase গুগল প্রমাণীকরণ</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
