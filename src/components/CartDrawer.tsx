import React from 'react';
import { X, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { CartItem } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  cartItems: CartItem[];
  onClose: () => void;
  onRemoveItem: (cartItemId: string) => void;
  onUpdateQuantity: (cartItemId: string, newQty: number) => void;
  onCheckoutItem: (item: CartItem) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  cartItems,
  onClose,
  onRemoveItem,
  onUpdateQuantity,
  onCheckoutItem,
}) => {
  if (!isOpen) return null;

  const subtotal = cartItems.reduce((acc, item) => acc + item.selectedPrice * item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 dark:bg-black/75 backdrop-blur-sm transition-opacity">
      <div className="absolute inset-y-0 right-0 flex max-w-full pl-10">
        <div className="w-screen max-w-md border-l border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-2xl flex flex-col justify-between text-slate-900 dark:text-zinc-100 transition-colors duration-200">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between border-b border-indigo-100 dark:border-zinc-850 pb-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">আপনার শপিং ব্যাগ</h2>
                <span className="rounded-full bg-indigo-50 dark:bg-zinc-850 border border-indigo-200 dark:border-transparent px-2 py-0.5 text-xs text-amber-700 dark:text-amber-400 font-bold">
                  {cartItems.length}
                </span>
              </div>
              <button
                onClick={onClose}
                className="rounded-full p-2 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-indigo-50 dark:hover:bg-zinc-900 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="mt-6 space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              {cartItems.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="mx-auto h-12 w-12 text-indigo-200 dark:text-zinc-700 mb-3" />
                  <p className="text-sm font-bold text-slate-600 dark:text-zinc-400">আপনার ব্যাগটি এখন খালি</p>
                  <p className="text-xs text-slate-400 dark:text-zinc-600 mt-1">পছন্দের পণ্য ব্যাগে যোগ করুন।</p>
                </div>
              ) : (
                cartItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/50 dark:bg-zinc-900/40 p-3.5 transition-all"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.title}
                      className="h-20 w-20 rounded-xl object-cover bg-white dark:bg-zinc-900 shrink-0 border border-indigo-100 dark:border-transparent"
                      referrerPolicy="no-referrer"
                    />

                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                            {item.product.title}
                          </h4>
                          <button
                            onClick={() => onRemoveItem(item.id)}
                            className="text-slate-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 p-1"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Variants info */}
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 space-y-0.5">
                          {item.selectedPlan && <div>প্ল্যান: {item.selectedPlan}</div>}
                          {item.selectedSize && <div>সাইজ: {item.selectedSize}</div>}
                          {item.selectedPrintFormat && <div>ফরম্যাট: {item.selectedPrintFormat}</div>}
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-indigo-100 dark:border-zinc-850">
                        <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                          ৳{(item.selectedPrice * item.quantity).toLocaleString()}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onCheckoutItem(item)}
                            className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-zinc-950 hover:bg-amber-300"
                          >
                            অর্ডার করুন
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Bottom Total & Bulk Checkout */}
          {cartItems.length > 0 && (
            <div className="border-t border-indigo-100 dark:border-zinc-850 pt-4">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-semibold text-slate-600 dark:text-zinc-400">সাবটোটাল:</span>
                <span className="text-xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
                  ৳{subtotal.toLocaleString()}
                </span>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-zinc-500 mb-3 text-center">
                * প্রতিটি ক্যাটাগরির নিজস্ব বিশেষ অর্ডার ফর্ম প্রদর্শিত হবে।
              </p>

              <button
                onClick={() => {
                  if (cartItems[0]) onCheckoutItem(cartItems[0]);
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-zinc-950 hover:bg-amber-300 transition-all shadow-lg"
              >
                <span>প্রথম পণ্যের অর্ডার সম্পন্ন করুন</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
