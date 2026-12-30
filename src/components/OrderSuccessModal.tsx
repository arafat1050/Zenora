import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, Printer, PackageCheck, X, PhoneCall } from 'lucide-react';
import { Order } from '../types';

interface OrderSuccessModalProps {
  order: Order;
  onClose: () => void;
  onTrackOrder: (orderId: string) => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({
  order,
  onClose,
  onTrackOrder,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyOrderId = () => {
    navigator.clipboard.writeText(order.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-black/60 dark:bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-success-title"
    >
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 sm:p-8 shadow-2xl text-slate-900 dark:text-zinc-100 print:bg-white print:text-black print:border-none print:max-h-none transition-colors duration-200 animate-in zoom-in-95 duration-200">
        {/* Decorative Accent Top Strip */}
        <div className="absolute inset-x-0 top-0 h-1.5 rounded-t-3xl bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-500 print:hidden" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 dark:bg-zinc-900 border border-indigo-100 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-all print:hidden"
          aria-label="বন্ধ করুন"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="text-center pt-1">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 shadow-sm">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <h2
            id="order-success-title"
            className="mt-4 text-xl sm:text-2xl font-black text-slate-900 dark:text-white print:text-black leading-snug"
          >
            ZENORA-এ অর্ডার করার জন্য আপনাকে আন্তরিক ধন্যবাদ! ❤️
          </h2>

          {/* Exact Confirmation & Verification Notice Card */}
          <div className="mt-4 rounded-2xl border border-purple-200/80 dark:border-purple-800/50 bg-purple-50/75 dark:bg-purple-950/25 p-4 text-left space-y-2.5 text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-zinc-200 print:border-zinc-300 print:bg-zinc-50 print:text-zinc-800">
            <p className="font-semibold text-slate-800 dark:text-zinc-100">
              আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে এবং আমাদের টিমের কাছে পাঠানো হয়েছে।
            </p>
            <p className="flex items-start gap-2 text-slate-600 dark:text-zinc-300">
              <PhoneCall className="h-4 w-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5 print:hidden" />
              <span>
                অর্ডারের তথ্য যাচাই সম্পন্ন হলে আমাদের টিমের পক্ষ থেকে আপনাকে SMS অথবা ফোন কলের মাধ্যমে যোগাযোগ করা হবে।
              </span>
            </p>
            <p className="pt-1 font-bold text-purple-700 dark:text-purple-300 print:text-zinc-900">
              আপনার আস্থাই আমাদের অনুপ্রেরণা। ZENORA-এর সঙ্গে থাকার জন্য ধন্যবাদ! 💜
            </p>
          </div>
        </div>

        {/* Order ID Box */}
        <div className="mt-6 rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/70 dark:bg-zinc-900/60 p-4 print:border-zinc-300 print:bg-zinc-100">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 block font-semibold">
                অর্ডার ট্র্যাকিং আইডি
              </span>
              <span className="text-xl font-mono font-black text-amber-600 dark:text-amber-400 print:text-zinc-900">
                {order.id}
              </span>
            </div>

            <button
              onClick={handleCopyOrderId}
              className="flex items-center gap-1.5 rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-zinc-200 hover:bg-indigo-100 dark:hover:bg-zinc-700 transition-all print:hidden"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>কপি হয়েছে</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>আইডি কপি</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Itemized Invoice details */}
        <div className="mt-6 space-y-2.5 text-xs text-slate-600 dark:text-zinc-300 border-t border-b border-indigo-100 dark:border-zinc-850 py-4 print:border-zinc-300 print:text-zinc-800">
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-zinc-400">অর্ডারের তারিখ:</span>
            <span className="font-semibold text-slate-900 dark:text-white print:text-black">{order.orderDate}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-zinc-400">পণ্য:</span>
            <span className="font-bold text-slate-900 dark:text-white print:text-black max-w-[65%] text-right truncate">
              {order.productTitle}
            </span>
          </div>

          {order.subscriptionPlan && (
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-zinc-400">সাবস্ক্রিপশন প্ল্যান:</span>
              <span className="text-slate-900 dark:text-white print:text-black">{order.subscriptionPlan}</span>
            </div>
          )}

          {order.selectedVariant && order.selectedVariant !== order.subscriptionPlan && (
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-zinc-400">ভ্যারিয়েন্ট:</span>
              <span className="text-slate-900 dark:text-white print:text-black">{order.selectedVariant}</span>
            </div>
          )}

          {order.gmailAddress && (
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-zinc-400">ডেলিভারি Gmail:</span>
              <span className="font-mono text-amber-700 dark:text-amber-400 print:text-black">{order.gmailAddress}</span>
            </div>
          )}

          {order.size && (
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-zinc-400">সাইজ ও কালার:</span>
              <span className="text-slate-900 dark:text-white print:text-black">{order.size} · {order.color}</span>
            </div>
          )}

          {order.deliveryAddress && (
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-zinc-400">ডেলিভারি ঠিকানা:</span>
              <span className="text-slate-900 dark:text-white print:text-black text-right max-w-[60%]">{order.deliveryAddress}</span>
            </div>
          )}

          {order.customTypographyText && (
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-zinc-400">কাস্টম উক্তি:</span>
              <span className="text-amber-700 dark:text-amber-400 print:text-black text-right max-w-[60%] italic">"{order.customTypographyText}"</span>
            </div>
          )}

          {order.customFields &&
            order.customFields
              .filter(
                (cf) =>
                  ![
                    'subscriptionPlan',
                    'gmailAddress',
                    'size',
                    'color',
                    'deliveryAddress',
                    'customTypographyText',
                  ].includes(cf.key)
              )
              .map((cf) => (
                <div key={cf.fieldId} className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-zinc-400">{cf.label}:</span>
                  <span className="text-slate-900 dark:text-white print:text-black text-right max-w-[60%] break-all">
                    {cf.value}
                  </span>
                </div>
              ))}

          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-zinc-400">পেমেন্ট মেথড:</span>
            <span className="text-slate-900 dark:text-white print:text-black">{order.paymentMethod}</span>
          </div>

          {order.transactionId && (
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-zinc-400">TrxID:</span>
              <span className="font-mono text-amber-700 dark:text-amber-400 print:text-black">{order.transactionId}</span>
            </div>
          )}

          {order.priceBreakdown && (
            <div className="pt-2 border-t border-indigo-100/70 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">সাবটোটাল ({order.priceBreakdown.quantity} টি):</span>
                <span className="font-semibold tabular-nums">৳{order.priceBreakdown.subtotal.toLocaleString()}</span>
              </div>
              {order.priceBreakdown.serviceCharge > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">সার্ভিস চার্জ:</span>
                  <span className="font-semibold tabular-nums">+৳{order.priceBreakdown.serviceCharge.toLocaleString()}</span>
                </div>
              )}
              {order.priceBreakdown.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>ছাড় {order.priceBreakdown.couponCode ? `(${order.priceBreakdown.couponCode})` : ''}:</span>
                  <span className="font-semibold tabular-nums">-৳{order.priceBreakdown.discountAmount.toLocaleString()}</span>
                </div>
              )}
              {order.priceBreakdown.deliveryFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">ডেলিভারি চার্জ:</span>
                  <span className="font-semibold tabular-nums">+৳{order.priceBreakdown.deliveryFee.toLocaleString()}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-between pt-2 border-t border-indigo-100 dark:border-zinc-800 text-sm font-bold">
            <span className="text-slate-800 dark:text-zinc-200 print:text-black">মোট পরিশোধিত / প্রদেয়:</span>
            <span className="text-amber-600 dark:text-amber-400 print:text-black text-base tabular-nums">
              ৳{order.totalAmount.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3 print:hidden">
          <button
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-indigo-200 dark:border-zinc-800 bg-indigo-50/70 dark:bg-zinc-900 py-3 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-indigo-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-white transition-all"
          >
            <Printer className="h-4 w-4" />
            <span>ইনভয়েস প্রিন্ট</span>
          </button>

          <button
            onClick={() => onTrackOrder(order.id)}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 text-xs font-black text-zinc-950 hover:bg-amber-300 transition-all shadow-md"
          >
            <PackageCheck className="h-4 w-4" />
            <span>অর্ডার ট্র্যাক করুন</span>
          </button>
        </div>

        <button
          onClick={onClose}
          className="mt-3 w-full text-center text-xs text-slate-500 dark:text-zinc-500 hover:text-slate-800 dark:hover:text-zinc-300 py-2 print:hidden"
        >
          উইন্ডো বন্ধ করুন
        </button>
      </div>
    </div>
  );
};
