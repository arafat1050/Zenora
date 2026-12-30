import React from 'react';
import { Bell } from 'lucide-react';

interface NoticeBoxProps {
  title: string;
  message: string;
  visible: boolean;
}

export const NoticeBox: React.FC<NoticeBoxProps> = ({ title, message, visible }) => {
  if (!visible || !message?.trim()) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-2">
      <div className="relative overflow-hidden rounded-2xl border border-indigo-200/80 dark:border-purple-500/40 bg-gradient-to-r from-indigo-50/90 via-white to-purple-50/90 dark:from-purple-950/40 dark:via-zinc-900/60 dark:to-purple-950/30 p-4 sm:p-5 backdrop-blur-xl shadow-sm shadow-indigo-500/10 dark:shadow-lg dark:shadow-purple-950/30 transition-all hover:border-indigo-300 dark:hover:border-purple-400/60">
        {/* Ambient subtle glow background */}
        <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full bg-indigo-400/15 dark:bg-purple-600/20 blur-2xl pointer-events-none" />

        <div className="flex items-start sm:items-center gap-3.5">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-purple-600/20 text-indigo-700 dark:text-purple-300 border border-indigo-200 dark:border-purple-500/30">
            <Bell className="h-5 w-5 text-indigo-600 dark:text-purple-400 animate-pulse" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-purple-400">
                {title || 'অফিসিয়াল নোটিশ'}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
              <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold hidden sm:inline">
                সরাসরি আপডেট
              </span>
            </div>

            <p className="mt-1 text-sm sm:text-base font-semibold text-slate-800 dark:text-zinc-200 leading-relaxed">
              {message}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
