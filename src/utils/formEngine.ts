import {
  AutoMapSource,
  Category,
  FormDesignConfig,
  FormFieldConfig,
  FormFieldOption,
  FormPricingConfig,
  Order,
  OrderFormTemplate,
  OrderPriceBreakdown,
  Product,
  ProductInfoDisplayConfig,
  SubmittedCustomFieldValue,
} from '../types';
import {
  DEFAULT_ORDER_FORMS,
  inferFallbackTemplateForProduct,
} from '../data/defaultOrderForms';

export interface ResolvedFormSchema {
  formId: string;
  formName: string;
  assignmentLevel: 'product' | 'subcategory' | 'category' | 'fallback';
  fields: FormFieldConfig[];
  pricing: FormPricingConfig;
  productDisplay: ProductInfoDisplayConfig;
  design: FormDesignConfig;
}

export function inferProductSubCategoryId(product: Product): string | undefined {
  if (product.subCategoryId) return product.subCategoryId;
  if (product.physicalData?.subCategory) return product.physicalData.subCategory;
  if (product.digitalData?.subCategory) return product.digitalData.subCategory;
  if (product.artData?.subCategory) return product.artData.subCategory;
  return undefined;
}

/**
 * Priority Rules:
 * 1. Individual Product-level published form
 * 2. Subcategory-level published form
 * 3. Category-level published form
 * 4. Built-in smart fallback template
 *
 * Crucially reads `publishedSnapshot` on customer storefront so draft edits never disturb live forms.
 */
export function resolveOrderFormForProduct(
  product: Product,
  forms: OrderFormTemplate[],
  options?: { useDraft?: boolean; preferredFormId?: string }
): ResolvedFormSchema {
  const useDraft = options?.useDraft ?? false;
  const subCatId = inferProductSubCategoryId(product);

  const pickActive = (list: OrderFormTemplate[]): OrderFormTemplate | undefined =>
    useDraft ? list[0] : list.find((f) => f.status === 'published' && f.publishedSnapshot);

  let matched: OrderFormTemplate | undefined;
  let assignmentLevel: ResolvedFormSchema['assignmentLevel'] = 'fallback';

  if (options?.preferredFormId) {
    const exact = forms.find((f) => f.id === options.preferredFormId);
    if (exact && (useDraft || (exact.status === 'published' && exact.publishedSnapshot))) {
      matched = exact;
      assignmentLevel =
        exact.assignment.level === 'product' ||
        exact.assignment.level === 'subcategory' ||
        exact.assignment.level === 'category'
          ? exact.assignment.level
          : 'fallback';
    }
  }

  if (!matched) {
    const productForms = forms.filter(
      (f) => f.assignment.level === 'product' && f.assignment.productId === product.id
    );
    const prodMatch = pickActive(productForms);
    if (prodMatch) {
      matched = prodMatch;
      assignmentLevel = 'product';
    }
  }

  if (!matched && subCatId) {
    const subForms = forms.filter(
      (f) =>
        f.assignment.level === 'subcategory' &&
        f.assignment.categoryId === product.categoryId &&
        f.assignment.subCategoryId === subCatId
    );
    const subMatch = pickActive(subForms);
    if (subMatch) {
      matched = subMatch;
      assignmentLevel = 'subcategory';
    }
  }

  if (!matched) {
    const catForms = forms.filter(
      (f) => f.assignment.level === 'category' && f.assignment.categoryId === product.categoryId
    );
    const catMatch = pickActive(catForms);
    if (catMatch) {
      matched = catMatch;
      assignmentLevel = 'category';
    }
  }

  if (!matched) {
    matched = inferFallbackTemplateForProduct(product);
    assignmentLevel = 'fallback';
  }

  const source =
    !useDraft && matched.publishedSnapshot
      ? matched.publishedSnapshot
      : {
          fields: matched.fields,
          pricing: matched.pricing,
          productDisplay: matched.productDisplay,
          design: matched.design,
        };

  return {
    formId: matched.id,
    formName: matched.name,
    assignmentLevel,
    fields: source.fields,
    pricing: source.pricing,
    productDisplay: source.productDisplay,
    design: source.design,
  };
}

/**
 * Automatic Product Information Mapping -> syncs field values & options from live Product
 * unless `field.manualOverride` is enabled by Admin.
 */
export function getAutoMappedData(
  autoMap: AutoMapSource | undefined,
  product: Product,
  categories?: Category[]
): {
  defaultValue?: string | number | boolean;
  options?: FormFieldOption[];
  minValue?: number;
  maxValue?: number;
  description?: string;
} | null {
  if (!autoMap || autoMap === 'none') return null;

  switch (autoMap) {
    case 'product.title':
      return { defaultValue: product.title };
    case 'product.englishTitle':
      return { defaultValue: product.englishTitle };
    case 'product.image':
      return { defaultValue: product.image };
    case 'product.categoryName':
      return { defaultValue: product.categoryName };
    case 'product.subCategoryName': {
      const cat = categories?.find((c) => c.id === product.categoryId);
      const subId = inferProductSubCategoryId(product);
      const sub = cat?.subCategories.find((s) => s.id === subId);
      return { defaultValue: product.subCategoryName || sub?.name || '' };
    }
    case 'product.description':
      return { defaultValue: product.description };
    case 'product.price':
      return { defaultValue: product.price };
    case 'product.packageDetails':
      return {
        defaultValue:
          product.packageDetails ||
          product.digitalData?.subscriptionPlans[0]?.name ||
          product.features.join(' · '),
      };
    case 'product.subscriptionDuration':
      return {
        defaultValue:
          product.subscriptionDuration ||
          product.digitalData?.subscriptionPlans[0]?.duration ||
          '',
      };
    case 'product.inStock':
      return { defaultValue: product.inStock ? 'ইন স্টক (Available)' : 'স্টক আউট (Out of Stock)' };
    case 'product.variants': {
      if (product.digitalData?.subscriptionPlans?.length) {
        return {
          options: product.digitalData.subscriptionPlans.map((p) => ({
            id: p.id,
            label: `${p.name} — ৳${p.price.toLocaleString()} (${p.duration})`,
            value: p.name,
            priceAdjustment: p.price - product.price,
          })),
          defaultValue: product.digitalData.subscriptionPlans[0].name,
        };
      }
      if (product.availableVariants?.length) {
        return {
          options: product.availableVariants.map((v, idx) => ({
            id: `var-${idx}`,
            label: v,
            value: v,
          })),
          defaultValue: product.availableVariants[0],
        };
      }
      return null;
    }
    case 'product.physical.sizes':
      if (!product.physicalData?.availableSizes?.length) return null;
      return {
        options: product.physicalData.availableSizes.map((s, idx) => ({
          id: `sz-${idx}`,
          label: s,
          value: s,
        })),
        defaultValue: product.physicalData.availableSizes[0],
      };
    case 'product.physical.colors':
      if (!product.physicalData?.availableColors?.length) return null;
      return {
        options: product.physicalData.availableColors.map((c, idx) => ({
          id: `col-${idx}`,
          label: c.name,
          value: c.name,
        })),
        defaultValue: product.physicalData.availableColors[0].name,
      };
    case 'product.physical.models':
      if (!product.physicalData?.availableModels?.length) return null;
      return {
        options: product.physicalData.availableModels.map((m, idx) => ({
          id: `mdl-${idx}`,
          label: m,
          value: m,
        })),
        defaultValue: product.physicalData.availableModels[0],
      };
    case 'product.digital.plans':
      if (!product.digitalData?.subscriptionPlans?.length) return null;
      return {
        options: product.digitalData.subscriptionPlans.map((p) => ({
          id: p.id,
          label: `${p.name} — ৳${p.price.toLocaleString()} (${p.duration})`,
          value: p.name,
          priceAdjustment: p.price - product.price,
        })),
        defaultValue: product.digitalData.subscriptionPlans[0].name,
      };
    case 'product.digital.accountTypes':
      if (!product.digitalData?.accountTypes?.length) return null;
      return {
        options: product.digitalData.accountTypes.map((a, idx) => ({
          id: `acct-${idx}`,
          label: a,
          value: a,
        })),
        defaultValue: product.digitalData.accountTypes[0],
      };
    case 'product.smm.serviceName':
      return product.smmData?.serviceName ? { defaultValue: product.smmData.serviceName } : null;
    case 'product.smm.platform':
      return product.smmData?.platform ? { defaultValue: product.smmData.platform } : null;
    case 'product.smm.serviceType':
      return product.smmData?.serviceType ? { defaultValue: product.smmData.serviceType } : null;
    case 'product.smm.ratePer1000':
      return product.smmData?.ratePer1000 !== undefined
        ? { defaultValue: product.smmData.ratePer1000 }
        : null;
    case 'product.smm.minQuantity':
      if (!product.smmData) return null;
      return {
        defaultValue: product.smmData.minQuantity,
        minValue: product.smmData.minQuantity,
        maxValue: product.smmData.maxQuantity,
        description: `সর্বনিম্ন ${product.smmData.minQuantity.toLocaleString()} এবং সর্বোচ্চ ${product.smmData.maxQuantity.toLocaleString()} ইউনিট অর্ডার করা যাবে।`,
      };
    case 'product.smm.maxQuantity':
      return product.smmData?.maxQuantity !== undefined
        ? { defaultValue: product.smmData.maxQuantity, maxValue: product.smmData.maxQuantity }
        : null;
    case 'product.smm.serviceDescription':
      return product.smmData?.serviceDescription
        ? { defaultValue: product.smmData.serviceDescription }
        : null;
    case 'product.recharge.operator':
      if (!product.rechargeData?.operator) return null;
      return {
        defaultValue: product.rechargeData.operator,
      };
    case 'product.recharge.rechargeType':
      if (!product.rechargeData?.rechargeType) return null;
      return {
        defaultValue: product.rechargeData.rechargeType,
      };
    case 'product.recharge.amountOptions':
      if (!product.rechargeData?.amountOptions?.length) return null;
      return {
        options: product.rechargeData.amountOptions.map((amt) => ({
          id: `rec-${amt}`,
          label: `৳${amt} রিচার্জ`,
          value: String(amt),
          priceAdjustment: amt - product.price,
        })),
        defaultValue: String(product.rechargeData.amountOptions[0]),
      };
    default:
      return null;
  }
}

export function hydrateFormFieldsWithProduct(
  fields: FormFieldConfig[],
  product: Product,
  categories?: Category[]
): FormFieldConfig[] {
  return fields.map((field) => {
    if (field.manualOverride || !field.autoMap || field.autoMap === 'none') {
      return field;
    }

    const mapped = getAutoMappedData(field.autoMap, product, categories);
    if (!mapped) return field;

    return {
      ...field,
      defaultValue: mapped.defaultValue !== undefined ? mapped.defaultValue : field.defaultValue,
      options: mapped.options && mapped.options.length > 0 ? mapped.options : field.options,
      minValue: mapped.minValue !== undefined ? mapped.minValue : field.minValue,
      maxValue: mapped.maxValue !== undefined ? mapped.maxValue : field.maxValue,
      description: mapped.description !== undefined ? mapped.description : field.description,
    };
  });
}

export function evaluateFieldCondition(
  field: FormFieldConfig,
  values: Record<string, any>
): boolean {
  if (!field.visible) return false;
  if (!field.conditionalLogic || !field.conditionalLogic.enabled) return true;
  if (!field.conditionalLogic.targetFieldId) return true;

  const rawTarget = values[field.conditionalLogic.targetFieldId];
  const targetStr = Array.isArray(rawTarget)
    ? rawTarget.join(',')
    : rawTarget !== undefined && rawTarget !== null
    ? String(rawTarget)
    : '';
  const compareVal = field.conditionalLogic.value || '';

  switch (field.conditionalLogic.operator) {
    case 'equals':
      return targetStr === compareVal;
    case 'not_equals':
      return targetStr !== compareVal;
    case 'contains':
      return targetStr.toLowerCase().includes(compareVal.toLowerCase());
    case 'not_empty':
      return targetStr.trim().length > 0;
    default:
      return true;
  }
}

export function getInitialFieldValues(
  fields: FormFieldConfig[],
  product: Product,
  initialOptions?: Record<string, any> | null
): Record<string, any> {
  const safeOpts = initialOptions ?? {};
  const vals: Record<string, any> = {};

  for (const f of fields) {
    if (f.key === 'size' && safeOpts.selectedSize) {
      vals[f.id] = safeOpts.selectedSize;
    } else if (f.key === 'color' && safeOpts.selectedColor) {
      vals[f.id] = safeOpts.selectedColor;
    } else if (f.key === 'subscriptionPlan' && safeOpts.selectedPlan) {
      vals[f.id] = safeOpts.selectedPlan;
    } else if (f.key === 'accountType' && safeOpts.selectedAccountType) {
      vals[f.id] = safeOpts.selectedAccountType;
    } else if (f.key === 'printFormat' && safeOpts.selectedPrintFormat) {
      vals[f.id] = safeOpts.selectedPrintFormat;
    } else if (f.key === 'frameSize' && safeOpts.selectedFrameSize) {
      vals[f.id] = safeOpts.selectedFrameSize;
    } else if (f.key === 'frameColor' && safeOpts.selectedFrameColor) {
      vals[f.id] = safeOpts.selectedFrameColor;
    } else if (f.key === 'customTypographyText' && safeOpts.customQuoteText) {
      vals[f.id] = safeOpts.customQuoteText;
    } else if (f.key === 'quantity' && safeOpts.quantity) {
      vals[f.id] = Number(safeOpts.quantity) || 1;
    } else if (f.defaultValue !== undefined) {
      vals[f.id] = f.defaultValue;
    } else if (f.type === 'multiselect' || f.type === 'checkbox') {
      vals[f.id] = [];
    } else if (f.type === 'toggle') {
      vals[f.id] = false;
    } else if (f.type === 'quantity') {
      vals[f.id] =
        product.productType === 'smm' && product.smmData?.minQuantity
          ? product.smmData.minQuantity
          : f.minValue ?? 1;
    } else if ((f.type === 'select' || f.type === 'radio') && f.options?.length) {
      vals[f.id] = f.options[0].value;
    } else {
      vals[f.id] = '';
    }
  }

  return vals;
}

export function calculateFormPricing(
  pricing: FormPricingConfig,
  product: Product,
  hydratedFields: FormFieldConfig[],
  values: Record<string, any>,
  options?: {
    deliveryArea?: 'Inside Dhaka' | 'Outside Dhaka';
    couponCode?: string;
    initialActivePrice?: number;
  }
): OrderPriceBreakdown {
  // Determine Quantity
  const qtyField = hydratedFields.find((f) => f.type === 'quantity' || f.key === 'quantity');
  let quantity = 1;
  if (qtyField) {
    const rawQty = Number(values[qtyField.id]);
    quantity = Number.isFinite(rawQty) && rawQty > 0 ? Math.floor(rawQty) : 1;
  }

  // Option price adjustments from visible, active fields
  let optionsTotal = 0;
  for (const field of hydratedFields) {
    if (!evaluateFieldCondition(field, values)) continue;
    const val = values[field.id];
    if (!field.options || field.options.length === 0) continue;

    if (field.type === 'toggle') {
      if (val === true || val === 'true') {
        optionsTotal += Number(field.options[0]?.priceAdjustment || 0);
      }
    } else if (field.type === 'multiselect' || field.type === 'checkbox') {
      const selectedArr = Array.isArray(val) ? val : [];
      for (const opt of field.options) {
        if (selectedArr.includes(opt.value) && opt.priceAdjustment) {
          optionsTotal += Number(opt.priceAdjustment);
        }
      }
    } else if (field.type === 'select' || field.type === 'radio') {
      const chosen = field.options.find((o) => o.value === String(val));
      if (chosen?.priceAdjustment) {
        optionsTotal += Number(chosen.priceAdjustment);
      }
    }
  }

  // Check digital subscription plan direct price match from original trusted product data
  let trustedBasePrice = product.price;
  const planField = hydratedFields.find((f) => f.key === 'subscriptionPlan');
  if (product.digitalData?.subscriptionPlans?.length && planField) {
    const matchedPlan = product.digitalData.subscriptionPlans.find(
      (p) => p.name === String(values[planField.id])
    );
    if (matchedPlan) {
      trustedBasePrice = matchedPlan.price;
    }
  }

  // Override if pricingMode === 'custom'
  if (pricing.pricingMode === 'custom' && pricing.customBasePrice !== undefined && pricing.customBasePrice >= 0) {
    trustedBasePrice = pricing.customBasePrice;
  } else if (pricing.pricingMode === 'variant_based' && options?.initialActivePrice && !planField) {
    trustedBasePrice = product.price;
  }

  // Calculate Subtotal according to pricingMode
  let unitPrice = trustedBasePrice;
  let subtotal = trustedBasePrice;

  switch (pricing.pricingMode) {
    case 'fixed':
      subtotal = trustedBasePrice;
      quantity = 1;
      break;
    case 'per_1000': {
      const ratePer1000 = product.smmData?.ratePer1000 ?? pricing.unitRate ?? trustedBasePrice;
      unitPrice = ratePer1000;
      subtotal = Math.round((ratePer1000 / 1000) * quantity + optionsTotal);
      break;
    }
    case 'option_based':
    case 'variant_based': {
      // Avoid double counting if planField already adjusted optionsTotal AND updated trustedBasePrice
      const adjustedOptions =
        product.digitalData?.subscriptionPlans?.length && planField && planField.autoMap === 'product.digital.plans'
          ? optionsTotal - (trustedBasePrice - product.price)
          : optionsTotal;
      unitPrice = Math.max(0, trustedBasePrice + adjustedOptions);
      subtotal = unitPrice * (qtyField ? quantity : 1);
      break;
    }
    case 'custom': {
      unitPrice = Math.max(0, trustedBasePrice + optionsTotal);
      subtotal = unitPrice * (qtyField ? quantity : 1);
      break;
    }
    case 'quantity':
    default: {
      unitPrice = Math.max(0, trustedBasePrice + optionsTotal);
      subtotal = unitPrice * quantity;
      break;
    }
  }

  subtotal = Math.max(0, Math.round(subtotal));
  const serviceCharge = Math.max(0, Math.round(pricing.additionalServiceCharge || 0));

  // Form-level discount
  let discountAmount = 0;
  if (pricing.discountType === 'fixed' && pricing.discountValue > 0) {
    discountAmount += Math.round(pricing.discountValue);
  } else if (pricing.discountType === 'percentage' && pricing.discountValue > 0) {
    discountAmount += Math.round((subtotal * Math.min(100, pricing.discountValue)) / 100);
  }

  // Authoritative Coupon validation
  let appliedCoupon: string | undefined;
  if (pricing.enableCoupon && options?.couponCode?.trim()) {
    const cleanCode = options.couponCode.trim().toUpperCase();
    const matchedCoupon = pricing.coupons.find(
      (c) => c.active && c.code.trim().toUpperCase() === cleanCode
    );
    if (matchedCoupon) {
      appliedCoupon = matchedCoupon.code.trim().toUpperCase();
      if (matchedCoupon.discountType === 'fixed') {
        discountAmount += Math.round(matchedCoupon.discountValue);
      } else {
        discountAmount += Math.round((subtotal * Math.min(100, matchedCoupon.discountValue)) / 100);
      }
    }
  }

  discountAmount = Math.min(subtotal + serviceCharge, Math.max(0, discountAmount));

  // Delivery Fee
  let deliveryFee = 0;
  if (pricing.enableDeliveryCharge) {
    const printField = hydratedFields.find((f) => f.key === 'printFormat');
    const isDigitalPrint =
      printField && String(values[printField.id] || '').includes('ডিজিটাল');
    if (!isDigitalPrint) {
      deliveryFee =
        options?.deliveryArea === 'Outside Dhaka'
          ? Math.max(0, Math.round(pricing.deliveryOutsideDhaka ?? 130))
          : Math.max(0, Math.round(pricing.deliveryInsideDhaka ?? 70));
    }
  }

  const finalTotal = Math.max(0, subtotal + serviceCharge - discountAmount + deliveryFee);

  return {
    unitPrice,
    quantity,
    pricingMode: pricing.pricingMode,
    optionsTotal: Math.round(optionsTotal),
    subtotal,
    serviceCharge,
    discountAmount,
    couponCode: appliedCoupon,
    deliveryFee,
    finalTotal,
  };
}

// Security Guard for File & Image Uploads
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
  'text/plain',
]);
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
const BLOCKED_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.sh', '.js', '.mjs', '.cjs', '.ts', '.html', '.htm',
  '.svg', '.php', '.py', '.rb', '.pl', '.dll', '.msi', '.vbs', '.ps1', '.scr', '.jar',
];
const MAX_UPLOAD_BYTES = 1.5 * 1024 * 1024; // 1.5 MB ceiling

export function validateUploadedFile(
  file: File,
  kind: 'file' | 'image'
): { valid: boolean; error?: string } {
  const lowerName = file.name.toLowerCase().trim();
  if (BLOCKED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
    return {
      valid: false,
      error: `নিরাপত্তার কারণে এই ফাইল ফরম্যাট (${file.name}) অনুমোদিত নয়।`,
    };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: `ফাইলের আকার সর্বোচ্চ ১.৫ মেগাবাইট হতে পারবে।`,
    };
  }
  if (kind === 'image' && !ALLOWED_IMAGE_MIMES.has(file.type)) {
    return {
      valid: false,
      error: 'শুধুমাত্র PNG, JPG বা WEBP ছবি আপলোড করা যাবে।',
    };
  }
  if (kind === 'file' && !ALLOWED_MIME_TYPES.has(file.type)) {
    return {
      valid: false,
      error: 'শুধুমাত্র PNG, JPG, WEBP, PDF বা TXT ফাইল অনুমোদিত।',
    };
  }
  return { valid: true };
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getValidationErrorForField(
  field: FormFieldConfig,
  rawValue: any
): string | null {
  if (!field.enabled) return null;

  const isArray = Array.isArray(rawValue);
  const strVal = isArray
    ? rawValue.join(', ')
    : rawValue !== undefined && rawValue !== null
    ? String(rawValue).trim()
    : '';

  if (field.required) {
    if (field.type === 'toggle' && rawValue !== true && rawValue !== 'true') {
      return field.customErrorMessage || `"${field.label}" নির্বাচন করা আবশ্যক।`;
    }
    if (field.type === 'file' || field.type === 'image') {
      if (!rawValue || (typeof rawValue === 'object' && !rawValue.fileName)) {
        return field.customErrorMessage || `"${field.label}" ফাইল আপলোড করা আবশ্যক।`;
      }
    } else if (isArray ? rawValue.length === 0 : strVal.length === 0) {
      return field.customErrorMessage || `"${field.label}" ঘরটি পূরণ করা আবশ্যক।`;
    }
  }

  if (!strVal) return null;

  if (field.minLength && strVal.length < field.minLength) {
    return (
      field.customErrorMessage ||
      `"${field.label}" কমপক্ষে ${field.minLength} অক্ষরের হতে হবে।`
    );
  }

  if (field.maxLength && strVal.length > field.maxLength) {
    return (
      field.customErrorMessage ||
      `"${field.label}" সর্বোচ্চ ${field.maxLength} অক্ষরের মধ্যে হতে হবে।`
    );
  }

  if (field.type === 'number' || field.type === 'quantity') {
    const num = Number(strVal);
    if (!Number.isFinite(num)) {
      return field.customErrorMessage || `"${field.label}" অবশ্যই সঠিক সংখ্যা হতে হবে।`;
    }
    if (field.minValue !== undefined && num < field.minValue) {
      return (
        field.customErrorMessage ||
        `"${field.label}" কমপক্ষে ${field.minValue} হতে হবে।`
      );
    }
    if (field.maxValue !== undefined && num > field.maxValue) {
      return (
        field.customErrorMessage ||
        `"${field.label}" সর্বোচ্চ ${field.maxValue} হতে পারবে।`
      );
    }
  }

  const rule =
    field.validationRule && field.validationRule !== 'none'
      ? field.validationRule
      : field.type === 'email'
      ? 'email'
      : field.type === 'url'
      ? 'url'
      : 'none';

  if (rule === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) {
    return field.customErrorMessage || `সঠিক ইমেইল ঠিকানা লিখুন (${field.label})।`;
  }
  if (rule === 'phone_bd' && !/^(\+?88)?01[3-9]\d{8}$/.test(strVal.replace(/[\s-]/g, ''))) {
    return (
      field.customErrorMessage ||
      `সঠিক ১১ ডিজিটের বাংলাদেশী মোবাইল নম্বর লিখুন (${field.label})।`
    );
  }
  if (rule === 'url' && !isSafeHttpUrl(strVal)) {
    return (
      field.customErrorMessage ||
      `সঠিক http:// বা https:// লিংক প্রদান করুন (${field.label})।`
    );
  }
  if (rule === 'numeric' && !/^\d+(\.\d+)?$/.test(strVal)) {
    return field.customErrorMessage || `শুধুমাত্র সংখ্যা লিখুন (${field.label})।`;
  }
  if (rule === 'alphanumeric' && !/^[a-zA-Z0-9_\-\s]+$/.test(strVal)) {
    return (
      field.customErrorMessage ||
      `শুধুমাত্র ইংরেজি অক্ষর ও সংখ্যা ব্যবহার করুন (${field.label})।`
    );
  }
  if (rule === 'custom_regex' && field.customRegex) {
    try {
      const rx = new RegExp(field.customRegex);
      if (!rx.test(strVal)) {
        return field.customErrorMessage || `"${field.label}" এর ফরম্যাট সঠিক নয়।`;
      }
    } catch {
      // Ignore malformed admin regex safely
    }
  }

  return null;
}

const recentSubmissionSignatures = new Map<string, number>();

export function buildAndVerifyOrderSubmission(params: {
  product: Product;
  resolvedForm: ResolvedFormSchema;
  hydratedFields: FormFieldConfig[];
  values: Record<string, any>;
  customerName: string;
  mobileNumber: string;
  paymentMethod: Order['paymentMethod'];
  transactionId: string;
  additionalNote: string;
  deliveryArea: 'Inside Dhaka' | 'Outside Dhaka';
  couponCode?: string;
  submissionToken: string;
  categories?: Category[];
}): { ok: true; order: Order } | { ok: false; error: string } {
  const {
    product,
    resolvedForm,
    hydratedFields,
    values,
    customerName,
    mobileNumber,
    paymentMethod,
    transactionId,
    additionalNote,
    deliveryArea,
    couponCode,
    submissionToken,
  } = params;

  const cleanName = customerName.trim();
  const cleanPhone = mobileNumber.trim();
  if (!cleanName) {
    return { ok: false, error: 'অনুগ্রহ করে আপনার নাম প্রদান করুন।' };
  }
  if (!cleanPhone || cleanPhone.replace(/[\s-]/g, '').length < 10) {
    return { ok: false, error: 'অনুগ্রহ করে সঠিক মোবাইল নম্বর প্রদান করুন (১১ ডিজিট)।' };
  }

  // Validate all visible custom fields
  const nonInputTypes = new Set(['heading', 'description', 'divider', 'price_calculator']);
  const submittedCustomFields: SubmittedCustomFieldValue[] = [];

  for (const field of hydratedFields) {
    if (!evaluateFieldCondition(field, values)) continue;
    if (nonInputTypes.has(field.type)) continue;

    const rawVal = values[field.id];
    const fieldErr = getValidationErrorForField(field, rawVal);
    if (fieldErr) {
      return { ok: false, error: fieldErr };
    }

    if (field.type === 'file' || field.type === 'image') {
      const fileObj = rawVal as { fileName?: string; fileSize?: number; fileMime?: string } | undefined;
      if (fileObj?.fileName) {
        submittedCustomFields.push({
          fieldId: field.id,
          key: field.key,
          label: field.label,
          type: field.type,
          value: `ফাইল: ${fileObj.fileName} (${Math.max(1, Math.round((fileObj.fileSize || 0) / 1024))} KB)`,
          isFile: true,
          fileName: fileObj.fileName,
          fileSize: fileObj.fileSize,
          fileMime: fileObj.fileMime,
        });
      }
      continue;
    }

    const formattedValue = Array.isArray(rawVal)
      ? rawVal.join(', ')
      : field.type === 'toggle'
      ? rawVal
        ? 'হ্যাঁ (Selected)'
        : 'না'
      : field.type === 'password'
      ? rawVal
        ? '•••••••• (Protected)'
        : ''
      : rawVal !== undefined && rawVal !== null
      ? String(rawVal).trim()
      : '';

    if (formattedValue !== '') {
      submittedCustomFields.push({
        fieldId: field.id,
        key: field.key,
        label: field.label,
        type: field.type,
        value: formattedValue.slice(0, 600),
      });
    }
  }

  if (paymentMethod !== 'Cash on Delivery' && !transactionId.trim()) {
    return {
      ok: false,
      error: 'অনুগ্রহ করে পেমেন্ট সম্পন্ন করে Transaction ID (TrxID) ইনপুট দিন।',
    };
  }

  // Authoritative server-style price calculation against trusted catalog data
  const breakdown = calculateFormPricing(
    resolvedForm.pricing,
    product,
    hydratedFields,
    values,
    { deliveryArea, couponCode }
  );

  // Duplicate Submission Protection
  const dedupeKey = `${submissionToken}:${product.id}:${cleanPhone}`;
  const now = Date.now();
  const prevTs = recentSubmissionSignatures.get(dedupeKey);
  if (prevTs && now - prevTs < 30_000) {
    return {
      ok: false,
      error: 'এই অর্ডারটি ইতোমধ্যে সাবমিট করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করুন।',
    };
  }
  recentSubmissionSignatures.set(dedupeKey, now);

  // Extract standard Order fields cleanly for backward compatibility with existing Orders table & PDF generator
  const byKey = (k: string): string | undefined => {
    const match = submittedCustomFields.find((f) => f.key === k);
    return match?.value || undefined;
  };

  const randomNum = Math.floor(10000 + Math.random() * 90000);
  const order: Order = {
    id: `EXP-${randomNum}`,
    orderDate: new Date().toLocaleDateString('bn-BD'),
    categoryType: product.categoryId,
    productTitle: product.title,
    productId: product.id,
    totalAmount: breakdown.finalTotal,
    status: 'Pending',
    customerName: cleanName,
    mobileNumber: cleanPhone,
    paymentMethod,
    transactionId: transactionId.trim() || undefined,
    additionalNote: additionalNote.trim() || undefined,

    subscriptionPlan: byKey('subscriptionPlan'),
    gmailAddress: byKey('gmailAddress'),
    accountType: byKey('accountType'),
    size: byKey('size'),
    color: byKey('color'),
    quantity: breakdown.quantity,
    deliveryArea: breakdown.deliveryFee > 0 ? deliveryArea : undefined,
    deliveryFee: breakdown.deliveryFee > 0 ? breakdown.deliveryFee : undefined,
    deliveryAddress: byKey('deliveryAddress'),
    printFormat: byKey('printFormat'),
    frameSize: byKey('frameSize'),
    frameColor: byKey('frameColor'),
    customTypographyText: byKey('customTypographyText'),
    deliveryEmail: byKey('deliveryEmail'),

    // Dynamic Order Form metadata
    formId: resolvedForm.formId,
    formName: resolvedForm.formName,
    selectedVariant:
      byKey('selectedVariant') ||
      byKey('subscriptionPlan') ||
      byKey('topupType') ||
      byKey('smmPlatform') ||
      byKey('operator'),
    selectedPackage:
      byKey('subscriptionPlan') ||
      byKey('diamondPackage') ||
      byKey('rechargeAmount') ||
      product.packageDetails,
    customFields: submittedCustomFields,
    priceBreakdown: breakdown,
    submissionToken,
  };

  return { ok: true, order };
}

export { DEFAULT_ORDER_FORMS };
