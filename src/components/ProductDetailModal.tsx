import React, { useState } from 'react';
import { X, Star, Check, Shield, Truck, Zap, ShoppingBag, Plus, Minus, Link2, Share2 } from 'lucide-react';
import { Product, CartItem } from '../types';
import { getProductShareUrl, copyTextToClipboard } from '../utils/productLink';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
  onProceedToOrder: (product: Product, options: any) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onAddToCart,
  onProceedToOrder,
}) => {
  // Physical options
  const [selectedSize, setSelectedSize] = useState<string>(
    product?.physicalData?.availableSizes[0] || ''
  );
  const [selectedColor, setSelectedColor] = useState<string>(
    product?.physicalData?.availableColors[0]?.name || ''
  );
  const [quantity, setQuantity] = useState<number>(1);

  // Digital options
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    product?.digitalData?.subscriptionPlans[0]?.id || ''
  );
  const [selectedAccountType, setSelectedAccountType] = useState<string>(
    product?.digitalData?.accountTypes[0] || ''
  );

  // Art options
  const [selectedFormatId, setSelectedFormatId] = useState<string>(
    product?.artData?.printFormats[0]?.id || ''
  );
  const [selectedFrameSizeId, setSelectedFrameSizeId] = useState<string>(
    product?.artData?.frameSizes[0]?.id || ''
  );
  const [selectedFrameColor, setSelectedFrameColor] = useState<string>(
    product?.artData?.frameColors[0]?.name || ''
  );
  const [customQuoteText, setCustomQuoteText] = useState<string>('');
  const [linkCopied, setLinkCopied] = useState(false);

  if (!product) return null;

  const shareUrl = getProductShareUrl(product.id);

  const handleCopyProductLink = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: product.title,
          text: `${product.title} - ৳${activePrice.toLocaleString()}`,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported; fallback to copy
      }
    }
    await handleCopyProductLink();
  };

  // Calculate dynamic price based on options
  const currentPlan = product.digitalData?.subscriptionPlans.find((p) => p.id === selectedPlanId);
  const currentFormat = product.artData?.printFormats.find((f) => f.id === selectedFormatId);
  const currentFrameSize = product.artData?.frameSizes.find((s) => s.id === selectedFrameSizeId);

  let activePrice = product.price;
  if (product.categoryId === 'digital' && currentPlan) {
    activePrice = currentPlan.price;
  } else if (product.categoryId === 'art') {
    activePrice = product.price + (currentFormat?.priceAdd || 0) + (currentFrameSize?.priceAdd || 0);
  }

  const handleAddToCart = () => {
    const item: CartItem = {
      id: `${product.id}-${Date.now()}`,
      productId: product.id,
      product,
      quantity,
      selectedPrice: activePrice,
      selectedSize: product.categoryId === 'physical' ? selectedSize : undefined,
      selectedColor: product.categoryId === 'physical' ? selectedColor : undefined,
      selectedPlan: product.categoryId === 'digital' ? currentPlan?.name : undefined,
      selectedAccountType: product.categoryId === 'digital' ? selectedAccountType : undefined,
      selectedPrintFormat: product.categoryId === 'art' ? currentFormat?.name : undefined,
      selectedFrameSize: product.categoryId === 'art' ? currentFrameSize?.name : undefined,
      selectedFrameColor: product.categoryId === 'art' ? selectedFrameColor : undefined,
      customQuoteText: product.categoryId === 'art' ? customQuoteText : undefined,
    };
    onAddToCart(item);
  };

  const handleOrderNow = () => {
    const options = {
      activePrice,
      quantity,
      selectedSize,
      selectedColor,
      selectedPlan: currentPlan?.name,
      selectedAccountType,
      selectedPrintFormat: currentFormat?.name,
      selectedFrameSize: currentFrameSize?.name,
      selectedFrameColor,
      customQuoteText,
    };
    onProceedToOrder(product, options);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/60 dark:bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 sm:p-8 shadow-2xl text-slate-900 dark:text-zinc-100 transition-colors duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 dark:bg-zinc-900 border border-indigo-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-indigo-100 dark:hover:bg-zinc-800 transition-all"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Gallery / Image Column */}
          <div>
            <div
              className="relative aspect-square w-full overflow-hidden rounded-2xl bg-indigo-50 dark:bg-zinc-900 border border-indigo-100 dark:border-zinc-800 select-none"
              onContextMenu={(e) => e.preventDefault()}
            >
              <img
                src={product.image}
                alt={product.title}
                draggable={false}
                className="h-full w-full object-cover pointer-events-none select-none"
                referrerPolicy="no-referrer"
              />
              {/* Transparent shield */}
              <div
                className="absolute inset-0 select-none pointer-events-auto bg-transparent"
                onContextMenu={(e) => e.preventDefault()}
                draggable={false}
              />
              {product.badge && (
                <span className="absolute top-4 left-4 rounded-md bg-purple-600 px-3 py-1 text-xs font-black text-white shadow-md pointer-events-none">
                  {product.badge}
                </span>
              )}
            </div>

            {/* Trust highlights */}
            <div className="mt-5 grid grid-cols-2 gap-3 text-xs text-slate-700 dark:text-zinc-300">
              <div className="rounded-xl border border-indigo-100 dark:border-zinc-850 bg-indigo-50/70 dark:bg-zinc-900/50 p-3 flex items-center gap-2">
                <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>১০০% আসল ও ওয়ারেন্টিযুক্ত</span>
              </div>
              <div className="rounded-xl border border-indigo-100 dark:border-zinc-850 bg-indigo-50/70 dark:bg-zinc-900/50 p-3 flex items-center gap-2">
                <Truck className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>দ্রুত ডেলিভারি ও সাপোর্ট</span>
              </div>
            </div>

            {/* Key Features */}
            <div className="mt-5 rounded-2xl border border-indigo-100 dark:border-zinc-850 bg-indigo-50/60 dark:bg-zinc-900/40 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-2">
                প্রধান বৈশিষ্ট্যসমূহ
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-zinc-300">
                {product.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Details & Customization Options Column */}
          <div className="flex flex-col justify-between">
            <div>
              {/* Category, Product ID & Rating */}
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="truncate">{product.categoryName}</span>
                  <span className="font-mono text-[10px] rounded bg-indigo-50 dark:bg-zinc-900 border border-indigo-200 dark:border-zinc-800 px-1.5 py-0.5 text-indigo-700 dark:text-purple-300 shrink-0">
                    ID: {product.id}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-amber-500 dark:text-amber-400 shrink-0">
                  <Star className="h-4 w-4 fill-amber-500 dark:fill-amber-400" />
                  <span className="font-bold text-slate-800 dark:text-zinc-200">{product.rating}</span>
                  <span className="text-slate-500 dark:text-zinc-500">({product.reviewsCount} রিভিউ)</span>
                </div>
              </div>

              {/* Title & English Title */}
              <h2 className="mt-2 text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight">
                {product.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                {product.englishTitle}
              </p>

              {/* Dynamic Price */}
              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-3xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
                  ৳{activePrice.toLocaleString()}
                </span>
                {product.originalPrice && (
                  <span className="text-sm text-slate-400 dark:text-zinc-500 line-through tabular-nums">
                    ৳{(product.originalPrice + (activePrice - product.price)).toLocaleString()}
                  </span>
                )}
                <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/40 px-2 py-0.5 rounded">
                  ইন স্টক
                </span>
              </div>

              <p className="mt-3 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                {product.description}
              </p>

              {/* ================= PHYSICAL OPTIONS ================= */}
              {product.categoryId === 'physical' && product.physicalData && (
                <div className="mt-5 space-y-4 border-t border-indigo-100 dark:border-zinc-850 pt-4">
                  {/* Sizes */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2">
                      সাইজ নির্বাচন করুন:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {product.physicalData.availableSizes.map((size) => (
                        <button
                          key={size}
                          onClick={() => setSelectedSize(size)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                            selectedSize === size
                              ? 'bg-amber-400 text-zinc-950 ring-2 ring-amber-400/30'
                              : 'bg-indigo-50/80 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border border-indigo-200 dark:border-zinc-750 hover:bg-indigo-100 dark:hover:bg-zinc-800'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Colors */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2">
                      কালার পছন্দ করুন: <span className="text-amber-700 dark:text-amber-400">{selectedColor}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {product.physicalData.availableColors.map((color) => (
                        <button
                          key={color.name}
                          onClick={() => setSelectedColor(color.name)}
                          className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                            selectedColor === color.name
                              ? 'bg-indigo-100 dark:bg-zinc-800 text-slate-900 dark:text-white ring-1 ring-amber-500 dark:ring-amber-400 border border-amber-500 dark:border-amber-400'
                              : 'bg-indigo-50/70 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 border border-indigo-200 dark:border-zinc-800 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-slate-300 dark:border-white/20"
                            style={{ backgroundColor: color.hex }}
                          />
                          <span>{color.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-bold text-slate-700 dark:text-zinc-300">পরিমাণ:</label>
                    <div className="flex items-center rounded-lg border border-indigo-200 dark:border-zinc-750 bg-indigo-50/60 dark:bg-zinc-900">
                      <button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="px-2.5 py-1 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-3 text-sm font-bold text-slate-900 dark:text-white tabular-nums">{quantity}</span>
                      <button
                        onClick={() => setQuantity(quantity + 1)}
                        className="px-2.5 py-1 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ================= DIGITAL OPTIONS ================= */}
              {product.categoryId === 'digital' && product.digitalData && (
                <div className="mt-5 space-y-4 border-t border-indigo-100 dark:border-zinc-850 pt-4">
                  {/* Subscription Plans */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2">
                      সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন:
                    </label>
                    <div className="grid grid-cols-1 gap-2.5">
                      {product.digitalData.subscriptionPlans.map((plan) => (
                        <div
                          key={plan.id}
                          onClick={() => setSelectedPlanId(plan.id)}
                          className={`cursor-pointer rounded-xl p-3 border transition-all flex items-center justify-between ${
                            selectedPlanId === plan.id
                              ? 'border-amber-500 dark:border-amber-400 bg-amber-50 dark:bg-amber-400/10'
                              : 'border-indigo-100 dark:border-zinc-800 bg-indigo-50/60 dark:bg-zinc-900/60 hover:border-indigo-300 dark:hover:border-zinc-700'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-white">{plan.name}</span>
                              {plan.isPopular && (
                                <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-zinc-950">
                                  বেস্ট ভ্যালু
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-slate-500 dark:text-zinc-400 block mt-0.5">
                              মেয়াদ: {plan.duration} · {plan.billingCycle}
                            </span>
                          </div>
                          <span className="text-base font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                            ৳{plan.price.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Account Types */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2">
                      অ্যাকাউন্ট টাইপ (Account Type):
                    </label>
                    <div className="space-y-1.5">
                      {product.digitalData.accountTypes.map((type) => (
                        <label
                          key={type}
                          onClick={() => setSelectedAccountType(type)}
                          className={`flex items-center gap-2.5 p-2 rounded-lg text-xs cursor-pointer border transition-all ${
                            selectedAccountType === type
                              ? 'border-amber-500 dark:border-amber-400/80 bg-amber-50 dark:bg-zinc-850 text-slate-900 dark:text-white font-semibold'
                              : 'border-indigo-100 dark:border-zinc-800/80 bg-indigo-50/50 dark:bg-zinc-900/40 text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <input
                            type="radio"
                            name="accountType"
                            checked={selectedAccountType === type}
                            onChange={() => setSelectedAccountType(type)}
                            className="text-amber-500 dark:text-amber-400 focus:ring-amber-400"
                          />
                          <span>{type}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ================= ART & TYPOGRAPHY OPTIONS ================= */}
              {product.categoryId === 'art' && product.artData && (
                <div className="mt-5 space-y-4 border-t border-indigo-100 dark:border-zinc-850 pt-4">
                  {/* Formats */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2">
                      প্রিন্ট ফরম্যাট নির্বাচন করুন:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {product.artData.printFormats.map((fmt) => (
                        <button
                          key={fmt.id}
                          onClick={() => setSelectedFormatId(fmt.id)}
                          className={`text-left p-2.5 rounded-xl border text-xs transition-all ${
                            selectedFormatId === fmt.id
                              ? 'border-amber-500 dark:border-amber-400 bg-amber-50 dark:bg-amber-400/10 text-slate-900 dark:text-white'
                              : 'border-indigo-100 dark:border-zinc-800 bg-indigo-50/60 dark:bg-zinc-900/60 text-slate-700 dark:text-zinc-300 hover:border-indigo-300 dark:hover:border-zinc-700'
                          }`}
                        >
                          <span className="font-bold block">{fmt.name}</span>
                          <span className="text-[11px] text-slate-500 dark:text-zinc-400">{fmt.description}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Frame Sizes */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2">
                      ফ্রেম সাইজ ও মাপ:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {product.artData.frameSizes.map((size) => (
                        <button
                          key={size.id}
                          onClick={() => setSelectedFrameSizeId(size.id)}
                          className={`p-2 rounded-lg border text-xs font-semibold transition-all ${
                            selectedFrameSizeId === size.id
                              ? 'border-amber-400 bg-amber-400 text-zinc-950 font-bold'
                              : 'border-indigo-200 dark:border-zinc-800 bg-indigo-50/70 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <span>{size.name}</span>
                          <span className="text-[10px] block opacity-80">{size.dimensions}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Frame Colors */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2">
                      ফ্রেম কালার: <span className="text-amber-700 dark:text-amber-400">{selectedFrameColor}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {product.artData.frameColors.map((col) => (
                        <button
                          key={col.name}
                          onClick={() => setSelectedFrameColor(col.name)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-all ${
                            selectedFrameColor === col.name
                              ? 'border-amber-500 dark:border-amber-400 bg-amber-50 dark:bg-zinc-850 text-slate-900 dark:text-white font-bold'
                              : 'border-indigo-200 dark:border-zinc-800 bg-indigo-50/70 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400'
                          }`}
                        >
                          <span className="h-3 w-3 rounded-full border border-slate-300 dark:border-white/20" style={{ backgroundColor: col.hex }} />
                          <span>{col.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Quote text box */}
                  {product.artData.allowCustomQuote && (
                    <div>
                      <label className="block text-xs font-bold text-amber-700 dark:text-amber-400 mb-1">
                        কাস্টম টেক্সট / উক্তি যোগ করুন (ঐচ্ছিক):
                      </label>
                      <input
                        type="text"
                        placeholder="উদাঃ প্রিয় বন্ধুকে জন্মদিনের শুভেচ্ছা / আপনার পছন্দের কোনো বাংলা উক্তি"
                        value={customQuoteText}
                        onChange={(e) => setCustomQuoteText(e.target.value)}
                        className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-indigo-50/40 dark:bg-zinc-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:border-amber-500 dark:focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Shareable Unique Product Link Bar */}
            <div className="mt-6 rounded-xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/55 dark:bg-zinc-900/50 p-3 flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                  এই পণ্যের শেয়ারযোগ্য লিংক
                </span>
                <span className="font-mono text-[11px] text-indigo-700 dark:text-purple-300 block truncate">
                  {shareUrl}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyProductLink}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-zinc-200 hover:bg-indigo-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  {linkCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-emerald-700 dark:text-emerald-400">কপি হয়েছে</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                      <span>লিংক কপি</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-500 transition-colors"
                  title="শেয়ার করুন"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>শেয়ার</span>
                </button>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-4 pt-4 border-t border-indigo-100 dark:border-zinc-850 flex items-center gap-3">
              <button
                onClick={handleAddToCart}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-indigo-200 dark:border-zinc-700 bg-indigo-50/80 dark:bg-zinc-900 px-4 py-3 text-sm font-bold text-slate-800 dark:text-zinc-200 hover:bg-indigo-100 dark:hover:bg-zinc-800 hover:text-slate-950 dark:hover:text-white transition-all active:scale-[0.98]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>ব্যাগে রাখুন</span>
              </button>

              <button
                onClick={handleOrderNow}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-zinc-950 hover:bg-amber-300 transition-all active:scale-[0.98] shadow-lg shadow-amber-500/20"
              >
                <Zap className="h-4 w-4" />
                <span>এখনই অর্ডার করুন</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
