import {
  OrderFormTemplate,
  FormFieldConfig,
  FormPricingConfig,
  ProductInfoDisplayConfig,
  FormDesignConfig,
  Product,
} from '../types';

const nowIso = '2026-11-22T00:00:00.000Z';

export const DEFAULT_PRODUCT_DISPLAY: ProductInfoDisplayConfig = {
  showProductCard: true,
  showName: true,
  showImage: true,
  showCategory: true,
  showDescription: true,
  showPrice: true,
  showVariants: true,
};

export const DEFAULT_DESIGN: FormDesignConfig = {
  formTitle: 'অর্ডার নিশ্চিতকরণ ও পেমেন্ট',
  formDescription: 'সঠিক তথ্য দিয়ে নিচের ফর্মটি পূরণ করে আপনার অর্ডার সম্পন্ন করুন।',
  backgroundColor: '#ffffff',
  primaryColor: '#6d28d9',
  buttonColor: '#f59e0b',
  borderRadius: 'xl',
  inputSize: 'md',
  fieldSpacing: 'normal',
  labelPlacement: 'top',
  layoutColumns: 1,
  submitButtonText: 'অর্ডার চূড়ান্তভাবে নিশ্চিত করুন',
  successMessage:
    'ZENORA-এ অর্ডার করার জন্য আপনাকে আন্তরিক ধন্যবাদ! ❤️\nআপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে এবং আমাদের টিমের কাছে পাঠানো হয়েছে।',
};

export const DEFAULT_PRICING: FormPricingConfig = {
  pricingMode: 'quantity',
  additionalServiceCharge: 0,
  additionalServiceChargeLabel: 'সার্ভিস চার্জ',
  discountType: 'none',
  discountValue: 0,
  enableCoupon: true,
  coupons: [
    {
      code: 'ZENORA10',
      discountType: 'percentage',
      discountValue: 10,
      active: true,
    },
  ],
  enableDeliveryCharge: true,
  deliveryInsideDhaka: 70,
  deliveryOutsideDhaka: 130,
};

function makeTemplate(
  id: string,
  name: string,
  assignment: OrderFormTemplate['assignment'],
  fields: FormFieldConfig[],
  pricing: Partial<FormPricingConfig>,
  design: Partial<FormDesignConfig>,
  productDisplay?: Partial<ProductInfoDisplayConfig>,
  status: 'draft' | 'published' = 'published'
): OrderFormTemplate {
  const mergedPricing: FormPricingConfig = { ...DEFAULT_PRICING, ...pricing };
  const mergedDesign: FormDesignConfig = { ...DEFAULT_DESIGN, ...design };
  const mergedDisplay: ProductInfoDisplayConfig = {
    ...DEFAULT_PRODUCT_DISPLAY,
    ...productDisplay,
  };

  return {
    id,
    name,
    status,
    isDefaultTemplate: true,
    assignment,
    fields,
    pricing: mergedPricing,
    productDisplay: mergedDisplay,
    design: mergedDesign,
    publishedSnapshot:
      status === 'published'
        ? {
            fields,
            pricing: mergedPricing,
            productDisplay: mergedDisplay,
            design: mergedDesign,
            publishedAt: nowIso,
          }
        : undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

// 1. Physical / Fashion Template
const physicalFields: FormFieldConfig[] = [
  {
    id: 'fld-phys-heading',
    key: 'spec_heading',
    type: 'heading',
    label: 'সাধারণ পণ্যের স্পেসিফিকেশন ও সাইজ',
    description: 'পণ্যের সঠিক সাইজ, কালার এবং পরিমাণ নির্বাচন করুন।',
    required: false,
    enabled: true,
    visible: true,
    columnSpan: 2,
  },
  {
    id: 'fld-phys-size',
    key: 'size',
    type: 'select',
    label: 'নির্বাচিত সাইজ',
    required: true,
    enabled: true,
    visible: true,
    autoMap: 'product.physical.sizes',
    manualOverride: false,
    columnSpan: 1,
    options: [
      { id: 'opt-s', label: 'S', value: 'S' },
      { id: 'opt-m', label: 'M', value: 'M' },
      { id: 'opt-l', label: 'L', value: 'L' },
      { id: 'opt-xl', label: 'XL', value: 'XL' },
    ],
  },
  {
    id: 'fld-phys-color',
    key: 'color',
    type: 'select',
    label: 'নির্বাচিত কালার',
    required: true,
    enabled: true,
    visible: true,
    autoMap: 'product.physical.colors',
    manualOverride: false,
    columnSpan: 1,
    options: [
      { id: 'opt-blk', label: 'ব্ল্যাক', value: 'ব্ল্যাক' },
      { id: 'opt-wht', label: 'হোয়াইট', value: 'হোয়াইট' },
    ],
  },
  {
    id: 'fld-phys-qty',
    key: 'quantity',
    type: 'quantity',
    label: 'অর্ডার পরিমাণ (Quantity)',
    defaultValue: 1,
    minValue: 1,
    maxValue: 50,
    required: true,
    enabled: true,
    visible: true,
    columnSpan: 2,
  },
  {
    id: 'fld-phys-addr',
    key: 'deliveryAddress',
    type: 'textarea',
    label: 'সম্পূর্ণ ডেলিভারি ঠিকানা',
    placeholder: 'বাড়ি/ফ্ল্যাট নম্বর, রোড, থানা, জেলা ও ল্যান্ডমার্ক',
    required: true,
    enabled: true,
    visible: true,
    minLength: 6,
    maxLength: 400,
    customErrorMessage: 'পণ্য ডেলিভারির জন্য অনুগ্রহ করে সম্পূর্ণ ঠিকানা লিখুন।',
    columnSpan: 2,
  },
];

// Art & Typography Template
const artFields: FormFieldConfig[] = [
  {
    id: 'fld-art-heading',
    key: 'art_heading',
    type: 'heading',
    label: 'ছবি ও টাইপোগ্রাফি আর্ট কাস্টমাইজেশন',
    required: false,
    enabled: true,
    visible: true,
    columnSpan: 2,
  },
  {
    id: 'fld-art-format',
    key: 'printFormat',
    type: 'select',
    label: 'প্রিন্ট ফরম্যাট',
    required: true,
    enabled: true,
    visible: true,
    columnSpan: 1,
    options: [
      { id: 'pf1', label: 'প্রিমিয়াম ফ্রেমড ক্যানভাস আর্ট', value: 'প্রিমিয়াম ফ্রেমড ক্যানভাস আর্ট', priceAdjustment: 0 },
      { id: 'pf2', label: 'হাই-রেজোলিউশন ডিজিটাল ফাইল (PNG/PDF)', value: 'ডিজিটাল প্রিন্ট ফাইল', priceAdjustment: -300 },
    ],
  },
  {
    id: 'fld-art-frame-size',
    key: 'frameSize',
    type: 'select',
    label: 'ফ্রেম সাইজ',
    required: true,
    enabled: true,
    visible: true,
    columnSpan: 1,
    conditionalLogic: {
      enabled: true,
      targetFieldId: 'fld-art-format',
      operator: 'not_equals',
      value: 'ডিজিটাল প্রিন্ট ফাইল',
    },
    options: [
      { id: 'fs1', label: 'A4 সাইজ (8.3" x 11.7")', value: 'A4 সাইজ', priceAdjustment: 0 },
      { id: 'fs2', label: 'A3 সাইজ (11.7" x 16.5")', value: 'A3 সাইজ', priceAdjustment: 450 },
    ],
  },
  {
    id: 'fld-art-frame-color',
    key: 'frameColor',
    type: 'select',
    label: 'ফ্রেম বর্ডার কালার',
    required: true,
    enabled: true,
    visible: true,
    columnSpan: 1,
    conditionalLogic: {
      enabled: true,
      targetFieldId: 'fld-art-format',
      operator: 'not_equals',
      value: 'ডিজিটাল প্রিন্ট ফাইল',
    },
    options: [
      { id: 'fc1', label: 'ম্যাট ব্ল্যাক ফ্রেম', value: 'ম্যাট ব্ল্যাক ফ্রেম' },
      { id: 'fc2', label: 'ন্যাচারাল ওক উড', value: 'ন্যাচারাল ওক উড' },
    ],
  },
  {
    id: 'fld-art-email',
    key: 'deliveryEmail',
    type: 'email',
    label: 'ফাইল প্রেরণের ইমেইল অ্যাড্রেস',
    placeholder: 'yourmail@example.com',
    required: true,
    enabled: true,
    visible: true,
    validationRule: 'email',
    conditionalLogic: {
      enabled: true,
      targetFieldId: 'fld-art-format',
      operator: 'contains',
      value: 'ডিজিটাল',
    },
    columnSpan: 2,
  },
  {
    id: 'fld-art-addr',
    key: 'deliveryAddress',
    type: 'text',
    label: 'ফ্রেম ডেলিভারি ঠিকানা',
    placeholder: 'পুরো ঠিকানা ও এলাকা',
    required: true,
    enabled: true,
    visible: true,
    conditionalLogic: {
      enabled: true,
      targetFieldId: 'fld-art-format',
      operator: 'not_equals',
      value: 'ডিজিটাল প্রিন্ট ফাইল',
    },
    columnSpan: 2,
  },
  {
    id: 'fld-art-quote',
    key: 'customTypographyText',
    type: 'textarea',
    label: 'কাস্টম বাংলা উক্তি / নাম / বার্তা (ঐচ্ছিক)',
    placeholder: 'আপনি যদি ফ্রেমে নিজস্ব কোনো কবিতা, নাম বা বার্তা চান তবে এখানে লিখুন।',
    required: false,
    enabled: true,
    visible: true,
    maxLength: 400,
    columnSpan: 2,
  },
];

// Technology & Varieties Template
const techVarietiesFields: FormFieldConfig[] = [
  {
    id: 'fld-tech-heading',
    key: 'tech_heading',
    type: 'heading',
    label: 'টেকনোলজি / ভ্যারাইটিজ পণ্যের অর্ডার তথ্য',
    required: false,
    enabled: true,
    visible: true,
    columnSpan: 2,
  },
  {
    id: 'fld-tech-variant',
    key: 'selectedVariant',
    type: 'select',
    label: 'ভ্যারিয়েন্ট / মডেল নির্বাচন করুন',
    required: false,
    enabled: true,
    visible: true,
    autoMap: 'product.variants',
    manualOverride: false,
    columnSpan: 1,
    options: [
      { id: 'tv-1', label: 'স্ট্যান্ডার্ড এডিশন', value: 'স্ট্যান্ডার্ড এডিশন', priceAdjustment: 0 },
      { id: 'tv-2', label: 'প্রো / আপগ্রেডেড ভার্সন', value: 'প্রো / আপগ্রেডেড ভার্সন', priceAdjustment: 300 },
    ],
  },
  {
    id: 'fld-tech-qty',
    key: 'quantity',
    type: 'quantity',
    label: 'অর্ডার পরিমাণ',
    defaultValue: 1,
    minValue: 1,
    maxValue: 50,
    required: true,
    enabled: true,
    visible: true,
    columnSpan: 1,
  },
  {
    id: 'fld-tech-warranty',
    key: 'expressSetup',
    type: 'toggle',
    label: 'অতিরিক্ত প্রোটেকশন / এক্সপ্রেস প্যাকেজিং যুক্ত করুন (+৳১০০)',
    defaultValue: false,
    required: false,
    enabled: true,
    visible: true,
    options: [{ id: 'toggle-yes', label: 'হ্যাঁ, যুক্ত করুন', value: 'true', priceAdjustment: 100 }],
    columnSpan: 2,
  },
  {
    id: 'fld-tech-addr',
    key: 'deliveryAddress',
    type: 'textarea',
    label: 'সম্পূর্ণ ডেলিভারি ঠিকানা',
    placeholder: 'বাড়ি/ফ্ল্যাট নম্বর, রোড, থানা, জেলা',
    required: true,
    enabled: true,
    visible: true,
    minLength: 6,
    maxLength: 400,
    columnSpan: 2,
  },
];


export const DEFAULT_ORDER_FORMS: OrderFormTemplate[] = [
  makeTemplate(
    'form-default-physical',
    'ফ্যাশন ও সাধারণ পণ্য ফর্ম (Fashion / Physical)',
    { level: 'category', categoryId: 'physical' },
    physicalFields,
    {
      pricingMode: 'quantity',
      enableDeliveryCharge: true,
      deliveryInsideDhaka: 70,
      deliveryOutsideDhaka: 130,
    },
    {
      formTitle: 'অর্ডার নিশ্চিতকরণ ও পেমেন্ট',
      primaryColor: '#0284c7',
      buttonColor: '#f59e0b',
      layoutColumns: 2,
    }
  ),
  makeTemplate(
    'form-default-art',
    'ছবি ও টাইপোগ্রাফি ফর্ম (Art & Typography)',
    { level: 'category', categoryId: 'art' },
    artFields,
    {
      pricingMode: 'option_based',
      enableDeliveryCharge: true,
      deliveryInsideDhaka: 80,
      deliveryOutsideDhaka: 140,
    },
    {
      formTitle: 'আর্ট ও কাস্টম টাইপোগ্রাফি অর্ডার',
      primaryColor: '#d97706',
      buttonColor: '#f59e0b',
      layoutColumns: 2,
    }
  ),
  makeTemplate(
    'form-template-varieties',
    'টেকনোলজি ও ভ্যারাইটিজ ফর্ম (Technology & Varieties)',
    { level: 'unassigned' },
    techVarietiesFields,
    {
      pricingMode: 'option_based',
      enableDeliveryCharge: true,
      deliveryInsideDhaka: 70,
      deliveryOutsideDhaka: 130,
    },
    {
      formTitle: 'টেক ও ভ্যারাইটিজ অর্ডার ফর্ম',
      primaryColor: '#6d28d9',
      buttonColor: '#f59e0b',
      layoutColumns: 2,
    },
    undefined,
    'draft'
  ),
];

export function createBlankFormTemplate(name: string, categoryId?: string): OrderFormTemplate {
  const ts = new Date().toISOString();
  const baseFields: FormFieldConfig[] = [
    {
      id: `fld-${Date.now()}-1`,
      key: 'selectedVariant',
      type: 'select',
      label: 'প্যাকেজ / ভ্যারিয়েন্ট নির্বাচন',
      required: false,
      enabled: true,
      visible: true,
      autoMap: 'product.variants',
      manualOverride: false,
      columnSpan: 1,
      options: [{ id: 'opt-default', label: 'স্ট্যান্ডার্ড প্যাকেজ', value: 'স্ট্যান্ডার্ড প্যাকেজ' }],
    },
    {
      id: `fld-${Date.now()}-2`,
      key: 'quantity',
      type: 'quantity',
      label: 'পরিমাণ (Quantity)',
      defaultValue: 1,
      minValue: 1,
      maxValue: 100,
      required: true,
      enabled: true,
      visible: true,
      columnSpan: 1,
    },
    {
      id: `fld-${Date.now()}-3`,
      key: 'deliveryAddress',
      type: 'textarea',
      label: 'ডেলিভারি ঠিকানা / বিবরণ',
      placeholder: 'আপনার ঠিকানা বা ডেলিভারি সংক্রান্ত তথ্য লিখুন...',
      required: true,
      enabled: true,
      visible: true,
      columnSpan: 2,
    },
  ];

  return {
    id: `form-${Date.now()}`,
    name,
    status: 'draft',
    isDefaultTemplate: false,
    assignment: categoryId
      ? { level: 'category', categoryId }
      : { level: 'unassigned' },
    fields: baseFields,
    pricing: { ...DEFAULT_PRICING },
    productDisplay: { ...DEFAULT_PRODUCT_DISPLAY },
    design: { ...DEFAULT_DESIGN, formTitle: name },
    createdAt: ts,
    updatedAt: ts,
  };
}

export function inferFallbackTemplateForProduct(product: Product): OrderFormTemplate {
  if (product.categoryId === 'art' || product.productType === 'art') {
    return DEFAULT_ORDER_FORMS.find((f) => f.id === 'form-default-art')!;
  }
  if (product.categoryId === 'physical' || product.productType === 'physical') {
    return DEFAULT_ORDER_FORMS.find((f) => f.id === 'form-default-physical')!;
  }
  return DEFAULT_ORDER_FORMS.find((f) => f.id === 'form-template-varieties')!;
}
