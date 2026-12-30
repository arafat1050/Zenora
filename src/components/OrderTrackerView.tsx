import React, { useState, useEffect } from 'react';
import { PackageCheck, Search, ArrowLeft, MessageSquare, AlertCircle, Loader2 } from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { getOrderByIdFromFirestore } from '../services/firestoreService';

interface OrderTrackerViewProps {
  orders: Order[];
  defaultOrderId?: string;
  onBack: () => void;
}

export const OrderTrackerView: React.FC<OrderTrackerViewProps> = ({
  orders,
  defaultOrderId = '',
  onBack,
}) => {
  const [searchInput, setSearchInput] = useState(defaultOrderId);
  const [searchedOrder, setSearchedOrder] = useState<Order | null>(
    orders.find((o) => o.id.toLowerCase() === defaultOrderId.toLowerCase()) || null
  );
  const [hasSearched, setHasSearched] = useState(Boolean(defaultOrderId));
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!defaultOrderId) return;
    const localFound = orders.find((o) => o.id.toLowerCase() === defaultOrderId.toLowerCase());
    if (localFound) {
      setSearchedOrder(localFound);
      setHasSearched(true);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    getOrderByIdFromFirestore(defaultOrderId)
      .then((remoteOrder) => {
        if (!cancelled) {
          setSearchedOrder(remoteOrder);
          setHasSearched(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSearchedOrder(null);
          setHasSearched(true);
        }
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [defaultOrderId, orders]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawTerm = searchInput.trim();
    if (!rawTerm) return;

    const term = rawTerm.toLowerCase();
    const localFound = orders.find(
      (o) => o.id.toLowerCase() === term || o.mobileNumber.includes(term)
    );

    if (localFound) {
      setSearchedOrder(localFound);
      setHasSearched(true);
      return;
    }

    setIsSearching(true);
    try {
      const remoteOrder = await getOrderByIdFromFirestore(rawTerm);
      setSearchedOrder(remoteOrder);
    } catch {
      setSearchedOrder(null);
    } finally {
      setHasSearched(true);
      setIsSearching(false);
    }
  };

  const getStatusStep = (status: OrderStatus) => {
    switch (status) {
      case 'Pending':
        return 1;
      case 'Processing':
        return 2;
      case 'Shipped':
        return 3;
      case 'Completed':
        return 4;
      default:
        return 1;
    }
  };

  const currentStep = searchedOrder ? getStatusStep(searchedOrder.status) : 0;

  return (
    <div className="min-h-screen bg-[#f5f6fb] dark:bg-zinc-950 pb-24 pt-8 text-slate-900 dark:text-zinc-100 transition-colors duration-200">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={onBack}
            className="group flex items-center gap-2 rounded-lg border border-indigo-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-zinc-300 transition-all hover:border-amber-500 dark:hover:border-amber-400 hover:text-slate-950 dark:hover:text-white shadow-sm"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            <span>← হোম পেজে ফিরে যান</span>
          </button>

          <span className="text-xs text-slate-500 dark:text-zinc-500 font-medium">
            ZENORA / অর্ডার ট্র্যাকিং পোর্টাল
          </span>
        </div>

        {/* Header */}
        <div className="mb-8 rounded-3xl border border-indigo-100 dark:border-zinc-800 bg-gradient-to-r from-white via-indigo-50/75 to-purple-50/75 dark:from-zinc-900 dark:via-zinc-900/80 dark:to-zinc-950 p-6 sm:p-10 text-center shadow-sm dark:shadow-none">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-400/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-400/20 mb-4">
            <PackageCheck className="h-8 w-8" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
            আপনার অর্ডার ট্র্যাক করুন
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-zinc-400 max-w-xl mx-auto">
            আপনার অর্ডারের বর্তমান অবস্থা এবং ডেলিভারি আপডেট জানতে নিচের বক্সে অর্ডার আইডি (যেমন: EXP-89018) লিখুন।
          </p>

          {/* Search Box */}
          <form onSubmit={handleSearch} className="mt-6 max-w-md mx-auto flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-400" />
              <input
                type="text"
                placeholder="যেমন: EXP-89018"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 py-3 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:border-amber-500 dark:focus:border-amber-400 focus:outline-none shadow-sm dark:shadow-none"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="rounded-xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-zinc-950 hover:bg-amber-300 transition-all active:scale-95 shadow-md disabled:opacity-60 flex items-center gap-1.5"
            >
              {isSearching && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>ট্র্যাক করুন</span>
            </button>
          </form>

          {/* Quick Demo Order IDs */}
          {orders.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
              <span>ক্লিক করে টেস্ট করুন:</span>
              {orders.slice(0, 3).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setSearchInput(o.id);
                    setSearchedOrder(o);
                    setHasSearched(true);
                  }}
                  className="rounded-md border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-900 px-2 py-1 font-mono text-amber-700 dark:text-amber-400 hover:border-amber-500 dark:hover:border-amber-400 transition-all"
                >
                  {o.id} ({o.status})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Search Results Display */}
        {hasSearched && !isSearching && (
          <div>
            {!searchedOrder ? (
              <div className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-10 text-center shadow-sm dark:shadow-none">
                <AlertCircle className="mx-auto h-10 w-10 text-amber-500 dark:text-amber-400 mb-2 opacity-80" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">কোনো অর্ডার পাওয়া যায়নি</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                  ইনপুটকৃত অর্ডার আইডিটি সঠিক কিনা যাচাই করুন অথবা আমাদের হেল্পলাইনে যোগাযোগ করুন।
                </p>
              </div>
            ) : (
              <div className="rounded-3xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 backdrop-blur-md shadow-xl shadow-indigo-950/5 dark:shadow-xl">
                {/* Order Top Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-indigo-100 dark:border-zinc-800 pb-5 gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      ভেরিফাইড অর্ডার
                    </span>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                      {searchedOrder.id}
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-zinc-400">
                      অর্ডার গ্রহণের তারিখ: {searchedOrder.orderDate}
                    </span>
                  </div>

                  <div className="self-start sm:self-auto flex items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-zinc-400">বর্তমান স্ট্যাটাস:</span>
                    <span className="rounded-lg bg-amber-100 dark:bg-amber-400/10 border border-amber-300 dark:border-amber-400/40 px-3 py-1 text-xs font-black text-amber-800 dark:text-amber-400">
                      {searchedOrder.status === 'Pending'
                        ? 'অপেক্ষমাণ (Pending)'
                        : searchedOrder.status === 'Processing'
                        ? 'প্রক্রিয়াধীন (Processing)'
                        : searchedOrder.status === 'Shipped'
                        ? 'ডেলিভারি ট্রানজিটে (Shipped)'
                        : searchedOrder.status === 'Cancelled'
                        ? 'বাতিল (Cancelled)'
                        : 'সম্পন্ন (Completed)'}
                    </span>
                  </div>
                </div>

                {/* Progress Steps Timeline */}
                <div className="my-8">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 relative">
                    {[
                      { step: 1, title: 'অর্ডার গৃহীত', desc: 'সফলভাবে নিবন্ধিত' },
                      { step: 2, title: 'পেমেন্ট ভেরিফাইড', desc: 'TrxID নিশ্চিতকৃত' },
                      { step: 3, title: 'প্রসেসিং / সক্রিয়করণ', desc: 'প্যাকিং বা এক্টিভেশন' },
                      { step: 4, title: 'ডেলিভারি সম্পন্ন', desc: 'গ্রাহকের নিকট প্রদান' },
                    ].map((item) => (
                      <div
                        key={item.step}
                        className={`rounded-2xl border p-4 text-center transition-all ${
                          currentStep >= item.step
                            ? 'border-amber-400/70 dark:border-amber-400/60 bg-amber-50 dark:bg-amber-400/10 text-slate-900 dark:text-white'
                            : 'border-indigo-100 dark:border-zinc-800 bg-indigo-50/50 dark:bg-zinc-950/60 text-slate-400 dark:text-zinc-500'
                        }`}
                      >
                        <div
                          className={`mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                            currentStep >= item.step
                              ? 'bg-amber-400 text-zinc-950'
                              : 'bg-indigo-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400'
                          }`}
                        >
                          {currentStep >= item.step ? '✓' : item.step}
                        </div>
                        <h4 className="text-xs font-bold">{item.title}</h4>
                        <span className="text-[10px] block opacity-75 mt-0.5">{item.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Order Details Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-indigo-100 dark:border-zinc-800 pt-6 text-xs text-slate-600 dark:text-zinc-300">
                  <div className="space-y-3">
                    <h4 className="font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider text-[11px]">
                      পণ্যের বিস্তারিত
                    </h4>
                    <div>
                      <span className="text-slate-500 dark:text-zinc-500 block">পণ্য নাম:</span>
                      <span className="text-slate-900 dark:text-white font-bold text-sm">{searchedOrder.productTitle}</span>
                    </div>

                    {searchedOrder.subscriptionPlan && (
                      <div>
                        <span className="text-slate-500 dark:text-zinc-500 block">সাবস্ক্রিপশন প্ল্যান:</span>
                        <span className="text-slate-900 dark:text-white">{searchedOrder.subscriptionPlan}</span>
                      </div>
                    )}

                    {searchedOrder.gmailAddress && (
                      <div>
                        <span className="text-slate-500 dark:text-zinc-500 block">ডেলিভারি Gmail:</span>
                        <span className="font-mono text-amber-700 dark:text-amber-400">{searchedOrder.gmailAddress}</span>
                      </div>
                    )}

                    {searchedOrder.size && (
                      <div>
                        <span className="text-slate-500 dark:text-zinc-500 block">সাইজ ও কালার:</span>
                        <span className="text-slate-900 dark:text-white">{searchedOrder.size} / {searchedOrder.color}</span>
                      </div>
                    )}

                    {searchedOrder.customTypographyText && (
                      <div>
                        <span className="text-slate-500 dark:text-zinc-500 block">কাস্টম টাইপোগ্রাফি টেক্সট:</span>
                        <span className="text-amber-700 dark:text-amber-400 italic font-medium">"{searchedOrder.customTypographyText}"</span>
                      </div>
                    )}

                    {searchedOrder.customFields &&
                      searchedOrder.customFields
                        .filter(
                          (cf) =>
                            ![
                              'subscriptionPlan',
                              'gmailAddress',
                              'size',
                              'color',
                              'customTypographyText',
                              'deliveryAddress',
                            ].includes(cf.key)
                        )
                        .map((cf) => (
                          <div key={cf.fieldId}>
                            <span className="text-slate-500 dark:text-zinc-500 block">{cf.label}:</span>
                            <span className="text-slate-900 dark:text-white font-medium break-all">
                              {cf.value}
                            </span>
                          </div>
                        ))}
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider text-[11px]">
                      গ্রাহক ও পেমেন্ট তথ্য
                    </h4>
                    <div>
                      <span className="text-slate-500 dark:text-zinc-500 block">গ্রাহকের নাম:</span>
                      <span className="text-slate-900 dark:text-white font-bold">{searchedOrder.customerName}</span>
                    </div>

                    <div>
                      <span className="text-slate-500 dark:text-zinc-500 block">মোবাইল নম্বর:</span>
                      <span className="text-slate-900 dark:text-white font-mono">{searchedOrder.mobileNumber}</span>
                    </div>

                    <div>
                      <span className="text-slate-500 dark:text-zinc-500 block">পেমেন্ট মেথড ও TrxID:</span>
                      <span className="text-slate-900 dark:text-white">
                        {searchedOrder.paymentMethod} {searchedOrder.transactionId ? `(${searchedOrder.transactionId})` : ''}
                      </span>
                    </div>

                    {searchedOrder.deliveryAddress && (
                      <div>
                        <span className="text-slate-500 dark:text-zinc-500 block">ডেলিভারি ঠিকানা:</span>
                        <span className="text-slate-900 dark:text-white">{searchedOrder.deliveryAddress}</span>
                      </div>
                    )}

                    {searchedOrder.priceBreakdown && (
                      <div className="pt-2 border-t border-indigo-100/70 space-y-1 text-[11px] text-slate-600">
                        <div>সাবটোটাল: ৳{searchedOrder.priceBreakdown.subtotal.toLocaleString()}</div>
                        {searchedOrder.priceBreakdown.serviceCharge > 0 && (
                          <div>সার্ভিস চার্জ: +৳{searchedOrder.priceBreakdown.serviceCharge.toLocaleString()}</div>
                        )}
                        {searchedOrder.priceBreakdown.discountAmount > 0 && (
                          <div className="text-emerald-700">
                            ছাড়: -৳{searchedOrder.priceBreakdown.discountAmount.toLocaleString()}
                          </div>
                        )}
                        {searchedOrder.priceBreakdown.deliveryFee > 0 && (
                          <div>ডেলিভারি চার্জ: +৳{searchedOrder.priceBreakdown.deliveryFee.toLocaleString()}</div>
                        )}
                      </div>
                    )}

                    <div className="pt-2 border-t border-indigo-100 dark:border-zinc-800">
                      <span className="text-slate-500 dark:text-zinc-500 block">সর্বমোট মূল্য:</span>
                      <span className="text-lg font-black text-amber-600 dark:text-amber-400 tabular-nums">
                        ৳{searchedOrder.totalAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Support Helpline Strip */}
                <div className="mt-8 rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/70 dark:bg-zinc-950 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="text-xs text-slate-600 dark:text-zinc-400">
                    <span className="font-bold text-slate-900 dark:text-white block">কোনো প্রশ্ন বা জরুরি সহায়তা প্রয়োজন?</span>
                    আমাদের সাপোর্ট টিম সকাল ১০টা থেকে রাত ১১টা পর্যন্ত সরাসরি সক্রিয় থাকে।
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href="https://wa.me/8801799882244"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-all"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>WhatsApp সাপোর্ট</span>
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
