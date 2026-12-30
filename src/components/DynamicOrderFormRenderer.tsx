import React, { useMemo, useState, useEffect } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  Tag,
  UploadCloud,
  Calculator,
  Sparkles,
} from 'lucide-react';
import {
  Category,
  FormFieldConfig,
  Order,
  Product,
} from '../types';
import {
  buildAndVerifyOrderSubmission,
  calculateFormPricing,
  evaluateFieldCondition,
  getInitialFieldValues,
  hydrateFormFieldsWithProduct,
  ResolvedFormSchema,
  validateUploadedFile,
} from '../utils/formEngine';

interface DynamicOrderFormRendererProps {
  product: Product;
  categories?: Category[];
  schema: ResolvedFormSchema;
  initialOptions?: Record<string, any> | null;
  settings?: {
    bkashNumber?: string;
    nagadNumber?: string;
    rocketNumber?: string;
  };
  isPreviewMode?: boolean;
  previewDevice?: 'desktop' | 'mobile';
  onSubmitOrder?: (order: Order) => void;
}

const RADIUS_CLASS_MAP: Record<string, string> = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
};

const INPUT_SIZE_CLASS_MAP: Record<string, string> = {
  sm: 'py-1.5 px-2.5 text-xs',
  md: 'py-2.5 px-3 text-xs sm:text-sm',
  lg: 'py-3 px-4 text-sm',
};

const SPACING_CLASS_MAP: Record<string, string> = {
  compact: 'gap-3',
  normal: 'gap-4',
  relaxed: 'gap-6',
};

export const DynamicOrderFormRenderer: React.FC<DynamicOrderFormRendererProps> = ({
  product,
  categories,
  schema,
  initialOptions,
  settings,
  isPreviewMode = false,
  previewDevice = 'desktop',
  onSubmitOrder,
}) => {
  const hydratedFields = useMemo(
    () => hydrateFormFieldsWithProduct(schema.fields, product, categories),
    [schema.fields, product, categories]
  );

  const [values, setValues] = useState<Record<string, any>>(() =>
    getInitialFieldValues(hydratedFields, product, initialOptions)
  );

  // Sync new/auto-mapped fields when product or schema changes dynamically
  useEffect(() => {
    setValues((prev) => {
      const defaults = getInitialFieldValues(hydratedFields, product, initialOptions);
      const next: Record<string, any> = {};
      for (const f of hydratedFields) {
        if (!f.manualOverride && f.autoMap && f.autoMap !== 'none' && !f.enabled) {
          next[f.id] = defaults[f.id];
        } else if (prev[f.id] !== undefined && prev[f.id] !== '') {
          next[f.id] = prev[f.id];
        } else {
          next[f.id] = defaults[f.id];
        }
      }
      return next;
    });
  }, [hydratedFields, product, initialOptions]);

  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [additionalNote, setAdditionalNote] = useState('');
  const [deliveryArea, setDeliveryArea] = useState<'Inside Dhaka' | 'Outside Dhaka'>('Inside Dhaka');

  const supportsCod = schema.pricing.enableDeliveryCharge && product.categoryId !== 'digital';
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>(
    supportsCod ? 'Cash on Delivery' : 'bKash'
  );
  const [transactionId, setTransactionId] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewSuccessMsg, setPreviewSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Unique token per checkout form mount to guard against duplicate double-submits
  const [submissionToken] = useState(() => `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    if (!supportsCod && paymentMethod === 'Cash on Delivery') {
      setPaymentMethod('bKash');
    }
  }, [supportsCod, paymentMethod]);

  const BKASH_NUMBER = settings?.bkashNumber || '01799-882244';
  const NAGAD_NUMBER = settings?.nagadNumber || '01899-773311';
  const ROCKET_NUMBER = settings?.rocketNumber || '01799-882244-8';

  const breakdown = useMemo(
    () =>
      calculateFormPricing(schema.pricing, product, hydratedFields, values, {
        deliveryArea,
        couponCode: appliedCoupon,
        initialActivePrice: initialOptions?.activePrice,
      }),
    [schema.pricing, product, hydratedFields, values, deliveryArea, appliedCoupon, initialOptions?.activePrice]
  );

  const radiusClass = RADIUS_CLASS_MAP[schema.design.borderRadius] || 'rounded-xl';
  const inputSizeClass = INPUT_SIZE_CLASS_MAP[schema.design.inputSize] || 'py-2.5 px-3 text-xs sm:text-sm';
  const spacingClass = SPACING_CLASS_MAP[schema.design.fieldSpacing] || 'gap-4';
  const isTwoCol = schema.design.layoutColumns === 2 && previewDevice !== 'mobile';

  const setFieldValue = (fieldId: string, val: any) => {
    setValues((prev) => ({ ...prev, [fieldId]: val }));
    setErrorMsg('');
  };

  const handleApplyCoupon = () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) {
      setAppliedCoupon('');
      setCouponFeedback(null);
      return;
    }
    const found = schema.pricing.coupons.find(
      (c) => c.active && c.code.trim().toUpperCase() === clean
    );
    if (!found) {
      setAppliedCoupon('');
      setCouponFeedback({ ok: false, msg: 'কুপন কোডটি সঠিক নয় বা মেয়াদ শেষ হয়েছে।' });
      return;
    }
    setAppliedCoupon(clean);
    setCouponFeedback({
      ok: true,
      msg: `কুপন "${clean}" যুক্ত হয়েছে (${
        found.discountType === 'percentage' ? `${found.discountValue}% ছাড়` : `৳${found.discountValue} ছাড়`
      })`,
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAccount('num');
    setTimeout(() => setCopiedAccount(null), 2000);
  };

  const handleFileChange = (field: FormFieldConfig, file: File | null) => {
    if (!file) {
      setFieldValue(field.id, null);
      return;
    }
    const check = validateUploadedFile(file, field.type === 'image' ? 'image' : 'file');
    if (!check.valid) {
      setErrorMsg(check.error || 'অবৈধ ফাইল!');
      return;
    }

    if (field.type === 'image') {
      const reader = new FileReader();
      reader.onload = () => {
        setFieldValue(field.id, {
          fileName: file.name,
          fileSize: file.size,
          fileMime: file.type,
          previewDataUrl: typeof reader.result === 'string' ? reader.result : undefined,
        });
      };
      reader.readAsDataURL(file);
    } else {
      setFieldValue(field.id, {
        fileName: file.name,
        fileSize: file.size,
        fileMime: file.type,
      });
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');
    setPreviewSuccessMsg('');

    const res = buildAndVerifyOrderSubmission({
      product,
      resolvedForm: schema,
      hydratedFields,
      values,
      customerName: isPreviewMode ? customerName || 'নমুনা গ্রাহক' : customerName,
      mobileNumber: isPreviewMode ? mobileNumber || '01700000000' : mobileNumber,
      paymentMethod,
      transactionId:
        isPreviewMode && paymentMethod !== 'Cash on Delivery'
          ? transactionId || 'PREVIEW123'
          : transactionId,
      additionalNote,
      deliveryArea,
      couponCode: appliedCoupon,
      submissionToken: isPreviewMode ? `preview-${Date.now()}` : submissionToken,
      categories,
    });

    if (res.ok === false) {
      setErrorMsg(res.error);
      return;
    }

    if (isPreviewMode) {
      setPreviewSuccessMsg(
        schema.design.successMessage ||
          'প্রিভিউ সফল! সব ফিল্ড ভ্যালিডেশন ও মূল্য হিসাব সঠিকভাবে কাজ করছে।'
      );
      return;
    }

    if (onSubmitOrder) {
      setIsSubmitting(true);
      try {
        onSubmitOrder(res.order);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const renderFieldInput = (field: FormFieldConfig) => {
    const val = values[field.id];
    const commonInputClass = `w-full border border-indigo-200 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${radiusClass} ${inputSizeClass} ${
      !field.enabled ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''
    }`;
    const focusStyle: React.CSSProperties = {
      ['--tw-ring-color' as any]: `${schema.design.primaryColor}33`,
      borderColor: undefined,
    };

    switch (field.type) {
      case 'hidden':
        return null;

      case 'divider':
        return <hr className="border-t border-indigo-100 my-1" />;

      case 'heading':
        return (
          <div className="pt-1 pb-1 border-b border-indigo-100">
            <h4
              className="text-sm font-black"
              style={{ color: schema.design.primaryColor }}
            >
              {field.label}
            </h4>
            {field.description && (
              <p className="text-[11px] text-slate-500 mt-0.5">{field.description}</p>
            )}
          </div>
        );

      case 'description':
        return (
          <div className={`border border-indigo-100 bg-indigo-50/60 p-3 text-xs text-slate-700 leading-relaxed ${radiusClass}`}>
            <span className="font-bold block text-slate-900 mb-0.5">{field.label}</span>
            {field.description || field.placeholder}
          </div>
        );

      case 'price_calculator':
        return (
          <div
            className={`border p-3 flex items-center justify-between bg-indigo-50/70 ${radiusClass}`}
            style={{ borderColor: `${schema.design.primaryColor}40` }}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Calculator className="h-4 w-4 shrink-0" style={{ color: schema.design.primaryColor }} />
              <div>
                <span>{field.label}</span>
                {field.description && (
                  <span className="block text-[10px] font-normal text-slate-500">{field.description}</span>
                )}
              </div>
            </div>
            <div className="text-right">
              <span className="text-base font-black tabular-nums" style={{ color: schema.design.primaryColor }}>
                ৳{breakdown.subtotal.toLocaleString()}
              </span>
              {schema.pricing.pricingMode === 'per_1000' && (
                <span className="block text-[10px] text-slate-500 tabular-nums">
                  রেট: ৳{breakdown.unitPrice}/১০০০
                </span>
              )}
            </div>
          </div>
        );

      case 'quantity': {
        const minQ = field.minValue ?? 1;
        const maxQ = field.maxValue ?? 100000;
        const step = schema.pricing.pricingMode === 'per_1000' && maxQ >= 500 ? 100 : 1;
        const numVal = Number(val) || minQ;
        return (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!field.enabled}
              onClick={() => setFieldValue(field.id, Math.max(minQ, numVal - step))}
              className={`h-9 w-9 flex items-center justify-center border border-indigo-200 bg-white text-slate-700 hover:bg-indigo-50 disabled:opacity-50 ${radiusClass}`}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              type="number"
              min={minQ}
              max={maxQ}
              disabled={!field.enabled}
              value={numVal}
              onChange={(e) => setFieldValue(field.id, Number(e.target.value))}
              className={`${commonInputClass} text-center font-bold tabular-nums`}
              style={focusStyle}
            />
            <button
              type="button"
              disabled={!field.enabled}
              onClick={() => setFieldValue(field.id, Math.min(maxQ, numVal + step))}
              className={`h-9 w-9 flex items-center justify-center border border-indigo-200 bg-white text-slate-700 hover:bg-indigo-50 disabled:opacity-50 ${radiusClass}`}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      }

      case 'textarea':
        return (
          <textarea
            rows={2}
            disabled={!field.enabled}
            required={field.required}
            placeholder={field.placeholder}
            value={val ?? ''}
            onChange={(e) => setFieldValue(field.id, e.target.value)}
            className={commonInputClass}
            style={focusStyle}
          />
        );

      case 'select':
        return (
          <select
            disabled={!field.enabled}
            required={field.required}
            value={val ?? ''}
            onChange={(e) => setFieldValue(field.id, e.target.value)}
            className={commonInputClass}
            style={focusStyle}
          >
            {field.placeholder && <option value="">{field.placeholder}</option>}
            {(field.options || []).map((opt) => (
              <option key={opt.id} value={opt.value}>
                {opt.label}
                {opt.priceAdjustment && opt.priceAdjustment !== 0
                  ? ` (${opt.priceAdjustment > 0 ? '+' : ''}৳${opt.priceAdjustment})`
                  : ''}
              </option>
            ))}
          </select>
        );

      case 'radio':
        return (
          <div className="flex flex-wrap gap-2">
            {(field.options || []).map((opt) => {
              const checked = String(val) === opt.value;
              return (
                <label
                  key={opt.id}
                  className={`flex items-center gap-2 border px-3 py-2 text-xs cursor-pointer transition-all ${radiusClass} ${
                    checked
                      ? 'font-bold bg-indigo-50 text-slate-900 shadow-xs'
                      : 'border-indigo-200 bg-white text-slate-700 hover:bg-indigo-50/40'
                  }`}
                  style={checked ? { borderColor: schema.design.primaryColor } : undefined}
                >
                  <input
                    type="radio"
                    name={field.id}
                    disabled={!field.enabled}
                    checked={checked}
                    onChange={() => setFieldValue(field.id, opt.value)}
                    style={{ accentColor: schema.design.primaryColor }}
                  />
                  <span>{opt.label}</span>
                  {opt.priceAdjustment ? (
                    <span className="text-[10px] font-bold text-amber-700">
                      ({opt.priceAdjustment > 0 ? '+' : ''}৳{opt.priceAdjustment})
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
        );

      case 'multiselect':
      case 'checkbox': {
        const selectedArr: string[] = Array.isArray(val) ? val : [];
        return (
          <div className="flex flex-wrap gap-2">
            {(field.options || []).map((opt) => {
              const checked = selectedArr.includes(opt.value);
              return (
                <label
                  key={opt.id}
                  className={`flex items-center gap-2 border px-3 py-2 text-xs cursor-pointer transition-all ${radiusClass} ${
                    checked
                      ? 'font-bold bg-indigo-50 text-slate-900'
                      : 'border-indigo-200 bg-white text-slate-700'
                  }`}
                  style={checked ? { borderColor: schema.design.primaryColor } : undefined}
                >
                  <input
                    type="checkbox"
                    disabled={!field.enabled}
                    checked={checked}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...selectedArr, opt.value]
                        : selectedArr.filter((v) => v !== opt.value);
                      setFieldValue(field.id, next);
                    }}
                    style={{ accentColor: schema.design.primaryColor }}
                  />
                  <span>{opt.label}</span>
                  {opt.priceAdjustment ? (
                    <span className="text-[10px] font-bold text-amber-700">
                      ({opt.priceAdjustment > 0 ? '+' : ''}৳{opt.priceAdjustment})
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
        );
      }

      case 'toggle': {
        const checked = val === true || val === 'true';
        return (
          <button
            type="button"
            disabled={!field.enabled}
            onClick={() => setFieldValue(field.id, !checked)}
            className={`w-full flex items-center justify-between border px-3.5 py-2.5 text-xs font-bold transition-all ${radiusClass} ${
              checked
                ? 'bg-indigo-50 text-slate-900'
                : 'border-indigo-200 bg-white text-slate-600'
            }`}
            style={checked ? { borderColor: schema.design.primaryColor } : undefined}
          >
            <span>{field.options?.[0]?.label || 'সক্রিয় করুন'}</span>
            <span
              className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                checked ? 'justify-end' : 'justify-start bg-slate-300'
              }`}
              style={checked ? { backgroundColor: schema.design.primaryColor } : undefined}
            >
              <span className="h-4 w-4 rounded-full bg-white shadow" />
            </span>
          </button>
        );
      }

      case 'file':
      case 'image': {
        const fileObj = val as { fileName?: string; fileSize?: number; previewDataUrl?: string } | null;
        return (
          <div className="space-y-2">
            <label
              className={`flex items-center justify-between gap-3 border border-dashed border-indigo-300 bg-indigo-50/40 px-3.5 py-3 text-xs cursor-pointer hover:bg-indigo-50 transition-colors ${radiusClass}`}
            >
              <div className="flex items-center gap-2 text-slate-700 min-w-0">
                <UploadCloud className="h-4 w-4 shrink-0" style={{ color: schema.design.primaryColor }} />
                <span className="truncate font-semibold">
                  {fileObj?.fileName
                    ? `${fileObj.fileName} (${Math.max(1, Math.round((fileObj.fileSize || 0) / 1024))} KB)`
                    : field.placeholder ||
                      (field.type === 'image' ? 'ছবি আপলোড করুন (PNG/JPG/WEBP, সর্বোচ্চ 1.5MB)' : 'ফাইল আপলোড করুন (সর্বোচ্চ 1.5MB)')}
                </span>
              </div>
              <input
                type="file"
                disabled={!field.enabled}
                accept={field.type === 'image' ? 'image/png,image/jpeg,image/webp' : '.png,.jpg,.jpeg,.webp,.pdf,.txt'}
                className="hidden"
                onChange={(e) => handleFileChange(field, e.target.files?.[0] || null)}
              />
              <span className="shrink-0 rounded-md bg-white border border-indigo-200 px-2 py-1 text-[10px] font-bold text-slate-700">
                বাছাই করুন
              </span>
            </label>
            {fileObj?.previewDataUrl && (
              <img
                src={fileObj.previewDataUrl}
                alt="Uploaded Preview"
                className="h-20 w-20 rounded-lg object-cover border border-indigo-200"
              />
            )}
          </div>
        );
      }

      default: {
        const htmlType =
          field.type === 'phone'
            ? 'tel'
            : field.type === 'number'
            ? 'number'
            : field.type === 'email'
            ? 'email'
            : field.type === 'password'
            ? 'password'
            : field.type === 'url'
            ? 'url'
            : field.type === 'date'
            ? 'date'
            : field.type === 'time'
            ? 'time'
            : 'text';
        return (
          <input
            type={htmlType}
            disabled={!field.enabled}
            required={field.required}
            min={field.minValue}
            max={field.maxValue}
            minLength={field.minLength}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
            value={val ?? ''}
            onChange={(e) => setFieldValue(field.id, e.target.value)}
            className={commonInputClass}
            style={focusStyle}
          />
        );
      }
    }
  };

  const displayName = schema.productDisplay.customNameOverride?.trim() || product.title;
  const displayDesc = schema.productDisplay.customDescriptionOverride?.trim() || product.description;
  const displayPrice =
    schema.productDisplay.customPriceOverride !== undefined &&
    schema.productDisplay.customPriceOverride > 0
      ? schema.productDisplay.customPriceOverride
      : breakdown.unitPrice;

  const isFloatingLabel = schema.design.labelPlacement === 'floating';
  const isLeftLabel = schema.design.labelPlacement === 'left' && previewDevice !== 'mobile';

  return (
    <div
      className={`text-slate-900 transition-colors ${radiusClass}`}
      style={{ backgroundColor: schema.design.backgroundColor || '#ffffff' }}
    >
      {/* Form Title & Description */}
      <div className="mb-5 border-b border-indigo-100 pb-4">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <Sparkles className="h-3.5 w-3.5" style={{ color: schema.design.primaryColor }} />
          <span>{product.categoryName}</span>
          {product.subCategoryName && (
            <>
              <span aria-hidden="true">·</span>
              <span>{product.subCategoryName}</span>
            </>
          )}
        </div>
        <h2 className="mt-1 text-xl sm:text-2xl font-black text-slate-900">
          {schema.design.formTitle || 'অর্ডার নিশ্চিতকরণ ও পেমেন্ট'}
        </h2>
        {schema.design.formDescription && (
          <p className="mt-1 text-xs text-slate-500">{schema.design.formDescription}</p>
        )}
      </div>

      {/* Automatic Connected Product Info Card */}
      {schema.productDisplay.showProductCard && (
        <div className={`mb-5 flex flex-col sm:flex-row items-start sm:items-center gap-3.5 border border-indigo-100 bg-indigo-50/55 p-3.5 ${radiusClass}`}>
          {schema.productDisplay.showImage && (
            <img
              src={product.image}
              alt={displayName}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              className={`h-16 w-16 shrink-0 object-cover border border-indigo-100 bg-white ${radiusClass}`}
              referrerPolicy="no-referrer"
            />
          )}
          <div className="flex-1 min-w-0">
            {schema.productDisplay.showName && (
              <h3 className="text-sm font-black text-slate-900 truncate">{displayName}</h3>
            )}
            {schema.productDisplay.showCategory && (
              <div className="text-[11px] text-slate-500 mt-0.5">
                {product.categoryName}
                {product.subscriptionDuration ? ` · মেয়াদ: ${product.subscriptionDuration}` : ''}
                {product.packageDetails ? ` · ${product.packageDetails}` : ''}
              </div>
            )}
            {schema.productDisplay.showDescription && displayDesc && (
              <p className="text-[11px] text-slate-600 line-clamp-2 mt-1">{displayDesc}</p>
            )}
            {schema.productDisplay.showVariants && product.smmData && (
              <div className="mt-1 text-[11px] font-semibold text-indigo-700">
                {product.smmData.platform} · {product.smmData.serviceType} · সর্বনিম্ন {product.smmData.minQuantity} / সর্বোচ্চ {product.smmData.maxQuantity}
              </div>
            )}
            {schema.productDisplay.showVariants && product.rechargeData && (
              <div className="mt-1 text-[11px] font-semibold text-emerald-700">
                {product.rechargeData.operator} · {product.rechargeData.rechargeType}
              </div>
            )}
          </div>
          {schema.productDisplay.showPrice && (
            <div className="shrink-0 text-left sm:text-right">
              <span className="text-[10px] text-slate-500 block">বেস মূল্য</span>
              <span
                className="text-lg font-black tabular-nums"
                style={{ color: schema.design.primaryColor }}
              >
                ৳{displayPrice.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Validation Error Banner */}
      {errorMsg && (
        <div className={`mb-4 flex items-center gap-2 border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700 ${radiusClass}`}>
          <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Preview Success Banner */}
      {previewSuccessMsg && (
        <div className={`mb-4 flex items-start gap-2 border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 whitespace-pre-line ${radiusClass}`}>
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
          <span>{previewSuccessMsg}</span>
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="space-y-5">
        {/* Dynamic Form Fields Grid */}
        {hydratedFields.length > 0 && (
          <div
            className={`grid grid-cols-1 ${
              isTwoCol ? 'md:grid-cols-2' : ''
            } ${spacingClass} border border-indigo-100 bg-indigo-50/35 p-4 ${radiusClass}`}
          >
            {hydratedFields.map((field) => {
              if (!evaluateFieldCondition(field, values)) return null;
              if (field.type === 'hidden') return null;

              const isFullSpan =
                field.columnSpan === 2 ||
                field.type === 'heading' ||
                field.type === 'description' ||
                field.type === 'divider' ||
                field.type === 'textarea' ||
                field.type === 'price_calculator' ||
                !isTwoCol;

              if (
                field.type === 'heading' ||
                field.type === 'description' ||
                field.type === 'divider' ||
                field.type === 'price_calculator'
              ) {
                return (
                  <div key={field.id} className={isFullSpan ? 'md:col-span-2' : ''}>
                    {renderFieldInput(field)}
                  </div>
                );
              }

              return (
                <div
                  key={field.id}
                  className={`${isFullSpan ? 'md:col-span-2' : ''} ${
                    isLeftLabel ? 'flex items-start gap-3' : 'relative'
                  }`}
                >
                  <label
                    className={`block text-xs font-bold text-slate-700 ${
                      isLeftLabel
                        ? 'w-36 shrink-0 pt-2.5'
                        : isFloatingLabel
                        ? 'text-[11px] uppercase tracking-wide mb-1 text-indigo-700'
                        : 'mb-1.5'
                    }`}
                  >
                    <span>{field.label}</span>
                    {field.required && <span className="text-red-500 ml-0.5">*</span>}
                  </label>
                  <div className="flex-1">
                    {renderFieldInput(field)}
                    {field.description && (
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        {field.description}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Delivery Area Selector if Delivery Fee Enabled */}
        {schema.pricing.enableDeliveryCharge && (
          <div className={`border border-indigo-100 bg-sky-50/45 p-4 ${radiusClass}`}>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              ডেলিভারি লোকেশন নির্বাচন করুন:
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryArea('Inside Dhaka')}
                className={`border p-2.5 text-xs text-left transition-all ${radiusClass} ${
                  deliveryArea === 'Inside Dhaka'
                    ? 'bg-amber-50 border-amber-500 font-bold text-slate-900'
                    : 'bg-white border-indigo-200 text-slate-600'
                }`}
              >
                <span className="block">ঢাকা সিটির ভেতরে</span>
                <span className="text-amber-700 font-bold tabular-nums">
                  ডেলিভারি ফি: ৳{schema.pricing.deliveryInsideDhaka}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryArea('Outside Dhaka')}
                className={`border p-2.5 text-xs text-left transition-all ${radiusClass} ${
                  deliveryArea === 'Outside Dhaka'
                    ? 'bg-amber-50 border-amber-500 font-bold text-slate-900'
                    : 'bg-white border-indigo-200 text-slate-600'
                }`}
              >
                <span className="block">ঢাকা সিটির বাইরে</span>
                <span className="text-amber-700 font-bold tabular-nums">
                  ডেলিভারি ফি: ৳{schema.pricing.deliveryOutsideDhaka}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Customer Contact Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              গ্রাহকের নাম: {!isPreviewMode && <span className="text-red-500">*</span>}
            </label>
            <input
              type="text"
              required={!isPreviewMode}
              placeholder="যেমন: সাকিব হাসান"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className={`w-full border border-indigo-200 bg-indigo-50/40 text-slate-900 placeholder-slate-400 focus:outline-none ${radiusClass} ${inputSizeClass}`}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              মোবাইল নম্বর: {!isPreviewMode && <span className="text-red-500">*</span>}
            </label>
            <input
              type="tel"
              required={!isPreviewMode}
              placeholder="017XXXXXXXX"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              className={`w-full border border-indigo-200 bg-indigo-50/40 text-slate-900 placeholder-slate-400 focus:outline-none ${radiusClass} ${inputSizeClass}`}
            />
          </div>
        </div>

        {/* Coupon Code Bar */}
        {schema.pricing.enableCoupon && (
          <div className={`border border-indigo-100 bg-indigo-50/40 p-3.5 ${radiusClass}`}>
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2">
              <Tag className="h-3.5 w-3.5" style={{ color: schema.design.primaryColor }} />
              <span>কুপন কোড (যদি থাকে):</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="যেমন: ZENORA10"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                className={`flex-1 font-mono uppercase border border-indigo-200 bg-white py-2 px-3 text-xs text-slate-900 focus:outline-none ${radiusClass}`}
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className={`px-4 py-2 text-xs font-bold text-white transition-all hover:brightness-110 ${radiusClass}`}
                style={{ backgroundColor: schema.design.primaryColor }}
              >
                প্রয়োগ করুন
              </button>
            </div>
            {couponFeedback && (
              <p
                className={`mt-1.5 text-[11px] font-semibold ${
                  couponFeedback.ok ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {couponFeedback.msg}
              </p>
            )}
          </div>
        )}

        {/* Payment Method Section */}
        <div className={`border border-indigo-100 bg-indigo-50/60 p-4 ${radiusClass}`}>
          <label className="block text-xs font-bold text-slate-800 mb-2.5">
            পেমেন্ট পদ্ধতি:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
            {supportsCod && (
              <button
                type="button"
                onClick={() => setPaymentMethod('Cash on Delivery')}
                className={`border p-2 text-xs font-bold transition-all ${radiusClass} ${
                  paymentMethod === 'Cash on Delivery'
                    ? 'border-amber-400 bg-amber-400 text-zinc-950'
                    : 'border-indigo-200 bg-white text-slate-700'
                }`}
              >
                ক্যাশ অন ডেলিভারি
              </button>
            )}
            <button
              type="button"
              onClick={() => setPaymentMethod('bKash')}
              className={`border p-2 text-xs font-bold transition-all ${radiusClass} ${
                paymentMethod === 'bKash'
                  ? 'border-pink-600 bg-pink-600 text-white'
                  : 'border-indigo-200 bg-white text-slate-700'
              }`}
            >
              বিকাশ (bKash)
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('Nagad')}
              className={`border p-2 text-xs font-bold transition-all ${radiusClass} ${
                paymentMethod === 'Nagad'
                  ? 'border-orange-600 bg-orange-600 text-white'
                  : 'border-indigo-200 bg-white text-slate-700'
              }`}
            >
              নগদ (Nagad)
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('Rocket')}
              className={`border p-2 text-xs font-bold transition-all ${radiusClass} ${
                paymentMethod === 'Rocket'
                  ? 'border-purple-600 bg-purple-600 text-white'
                  : 'border-indigo-200 bg-white text-slate-700'
              }`}
            >
              রকেট (Rocket)
            </button>
          </div>

          {paymentMethod !== 'Cash on Delivery' && (
            <div className={`border border-indigo-200 bg-white p-3.5 space-y-2.5 ${radiusClass}`}>
              <div className="flex items-center justify-between rounded-lg bg-indigo-50/70 p-2.5 border border-indigo-100">
                <div>
                  <span className="text-[10px] text-slate-500 block">
                    {paymentMethod === 'Nagad'
                      ? 'নগদ পার্সোনাল নম্বর'
                      : paymentMethod === 'Rocket'
                      ? 'রকেট পার্সোনাল নম্বর'
                      : 'বিকাশ পার্সোনাল নম্বর'}
                  </span>
                  <span className="text-sm font-mono font-bold text-slate-900">
                    {paymentMethod === 'Nagad'
                      ? NAGAD_NUMBER
                      : paymentMethod === 'Rocket'
                      ? ROCKET_NUMBER
                      : BKASH_NUMBER}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(
                      paymentMethod === 'Nagad'
                        ? NAGAD_NUMBER
                        : paymentMethod === 'Rocket'
                        ? ROCKET_NUMBER
                        : BKASH_NUMBER
                    )
                  }
                  className="flex items-center gap-1 rounded bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-800"
                >
                  {copiedAccount === 'num' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedAccount === 'num' ? 'কপি হয়েছে' : 'কপি'}</span>
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Transaction ID (TrxID): {!isPreviewMode && <span className="text-red-500">*</span>}
                </label>
                <input
                  type="text"
                  required={!isPreviewMode}
                  placeholder="যেমন: 9K2M4P7L8Q"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                  className={`w-full font-mono uppercase border border-indigo-200 bg-white py-2 px-3 text-xs text-slate-900 focus:outline-none ${radiusClass}`}
                />
              </div>
            </div>
          )}
        </div>

        {/* Additional Note */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            অতিরিক্ত নির্দেশনা (ঐচ্ছিক):
          </label>
          <textarea
            rows={2}
            placeholder="বিশেষ কোনো অনুরোধ থাকলে এখানে লিখুন..."
            value={additionalNote}
            onChange={(e) => setAdditionalNote(e.target.value)}
            className={`w-full border border-indigo-200 bg-indigo-50/35 py-2 px-3 text-xs text-slate-900 focus:outline-none ${radiusClass}`}
          />
        </div>

        {/* Order Summary & Authoritative Price Breakdown */}
        <div className={`border border-indigo-200 bg-indigo-50/75 p-4 space-y-2 text-xs ${radiusClass}`}>
          <div className="flex justify-between text-slate-600">
            <span>
              সাবটোটাল ({breakdown.quantity} {schema.pricing.pricingMode === 'per_1000' ? 'ইউনিট' : 'টি'}):
            </span>
            <span className="font-bold text-slate-900 tabular-nums">৳{breakdown.subtotal.toLocaleString()}</span>
          </div>
          {breakdown.serviceCharge > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>{schema.pricing.additionalServiceChargeLabel || 'সার্ভিস চার্জ'}:</span>
              <span className="font-bold text-slate-900 tabular-nums">+৳{breakdown.serviceCharge.toLocaleString()}</span>
            </div>
          )}
          {breakdown.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>ছাড় {breakdown.couponCode ? `(${breakdown.couponCode})` : ''}:</span>
              <span className="tabular-nums">-৳{breakdown.discountAmount.toLocaleString()}</span>
            </div>
          )}
          {breakdown.deliveryFee > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>ডেলিভারি চার্জ ({deliveryArea === 'Inside Dhaka' ? 'ঢাকা সিটি' : 'ঢাকার বাইরে'}):</span>
              <span className="font-bold text-slate-900 tabular-nums">+৳{breakdown.deliveryFee.toLocaleString()}</span>
            </div>
          )}
          <div className="pt-2 border-t border-indigo-200 flex items-center justify-between">
            <span className="font-black text-slate-900">সর্বমোট প্রদেয়:</span>
            <span
              className="text-2xl font-black tabular-nums"
              style={{ color: schema.design.primaryColor }}
            >
              ৳{breakdown.finalTotal.toLocaleString()}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className={`w-full flex items-center justify-center gap-2 py-3.5 text-sm font-black text-zinc-950 transition-all hover:brightness-105 active:scale-[0.98] shadow-lg ${radiusClass}`}
          style={{
            backgroundColor: schema.design.buttonColor || '#f59e0b',
            color: '#09090b',
          }}
        >
          <Send className="h-4 w-4" />
          <span>{schema.design.submitButtonText || 'অর্ডার চূড়ান্তভাবে নিশ্চিত করুন'}</span>
        </button>

        <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>ZENORA Verified Order Engine · নিরাপদ অর্ডার ও মূল্য যাচাইকরণ</span>
        </div>
      </form>
    </div>
  );
};
