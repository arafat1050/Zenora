export type FormFieldType =
  | 'text'
  | 'number'
  | 'email'
  | 'phone'
  | 'password'
  | 'url'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'radio'
  | 'checkbox'
  | 'toggle'
  | 'date'
  | 'time'
  | 'file'
  | 'image'
  | 'quantity'
  | 'price_calculator'
  | 'heading'
  | 'description'
  | 'divider'
  | 'hidden';

export type AutoMapSource =
  | 'none'
  | 'product.title'
  | 'product.englishTitle'
  | 'product.image'
  | 'product.categoryName'
  | 'product.subCategoryName'
  | 'product.description'
  | 'product.price'
  | 'product.packageDetails'
  | 'product.subscriptionDuration'
  | 'product.variants'
  | 'product.inStock'
  | 'product.physical.sizes'
  | 'product.physical.colors'
  | 'product.physical.models'
  | 'product.digital.plans'
  | 'product.digital.accountTypes'
  | 'product.smm.serviceName'
  | 'product.smm.platform'
  | 'product.smm.serviceType'
  | 'product.smm.ratePer1000'
  | 'product.smm.minQuantity'
  | 'product.smm.maxQuantity'
  | 'product.smm.serviceDescription'
  | 'product.recharge.operator'
  | 'product.recharge.rechargeType'
  | 'product.recharge.amountOptions';

export type ValidationRuleType =
  | 'none'
  | 'email'
  | 'phone_bd'
  | 'url'
  | 'numeric'
  | 'alphanumeric'
  | 'custom_regex';

export interface FormFieldOption {
  id: string;
  label: string;
  value: string;
  priceAdjustment?: number;
}

export interface ConditionalRule {
  enabled: boolean;
  targetFieldId: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'not_empty';
  value: string;
}

export interface FormFieldConfig {
  id: string;
  key: string;
  type: FormFieldType;
  label: string;
  placeholder?: string;
  description?: string;
  defaultValue?: string | number | boolean | string[];
  required: boolean;
  enabled: boolean;
  visible: boolean;
  minValue?: number;
  maxValue?: number;
  minLength?: number;
  maxLength?: number;
  validationRule?: ValidationRuleType;
  customRegex?: string;
  customErrorMessage?: string;
  options?: FormFieldOption[];
  columnSpan?: 1 | 2;
  autoMap?: AutoMapSource;
  manualOverride?: boolean;
  conditionalLogic?: ConditionalRule;
}

export type PricingMode =
  | 'fixed'
  | 'quantity'
  | 'per_1000'
  | 'option_based'
  | 'variant_based'
  | 'custom';

export interface FormCouponCode {
  code: string;
  discountType: 'fixed' | 'percentage';
  discountValue: number;
  active: boolean;
}

export interface FormPricingConfig {
  pricingMode: PricingMode;
  customBasePrice?: number;
  unitRate?: number;
  additionalServiceCharge: number;
  additionalServiceChargeLabel?: string;
  discountType: 'none' | 'fixed' | 'percentage';
  discountValue: number;
  enableCoupon: boolean;
  coupons: FormCouponCode[];
  enableDeliveryCharge: boolean;
  deliveryInsideDhaka: number;
  deliveryOutsideDhaka: number;
}

export interface ProductInfoDisplayConfig {
  showProductCard: boolean;
  showName: boolean;
  showImage: boolean;
  showCategory: boolean;
  showDescription: boolean;
  showPrice: boolean;
  showVariants: boolean;
  customNameOverride?: string;
  customDescriptionOverride?: string;
  customPriceOverride?: number;
}

export interface FormDesignConfig {
  formTitle: string;
  formDescription: string;
  backgroundColor: string;
  primaryColor: string;
  buttonColor: string;
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  inputSize: 'sm' | 'md' | 'lg';
  fieldSpacing: 'compact' | 'normal' | 'relaxed';
  labelPlacement: 'top' | 'left' | 'floating';
  layoutColumns: 1 | 2;
  submitButtonText: string;
  successMessage: string;
}

export interface FormAssignmentConfig {
  level: 'unassigned' | 'category' | 'subcategory' | 'product';
  categoryId?: string;
  subCategoryId?: string;
  productId?: string;
}

export interface FormSchemaSnapshot {
  fields: FormFieldConfig[];
  pricing: FormPricingConfig;
  productDisplay: ProductInfoDisplayConfig;
  design: FormDesignConfig;
  publishedAt?: string;
}

export interface OrderFormTemplate {
  id: string;
  name: string;
  status: 'draft' | 'published';
  isDefaultTemplate?: boolean;
  assignment: FormAssignmentConfig;
  fields: FormFieldConfig[];
  pricing: FormPricingConfig;
  productDisplay: ProductInfoDisplayConfig;
  design: FormDesignConfig;
  publishedSnapshot?: FormSchemaSnapshot;
  createdAt: string;
  updatedAt: string;
}

export interface SubmittedCustomFieldValue {
  fieldId: string;
  key: string;
  label: string;
  type: FormFieldType;
  value: string;
  isFile?: boolean;
  fileName?: string;
  fileSize?: number;
  fileMime?: string;
}

export interface OrderPriceBreakdown {
  unitPrice: number;
  quantity: number;
  pricingMode: PricingMode;
  optionsTotal: number;
  subtotal: number;
  serviceCharge: number;
  discountAmount: number;
  couponCode?: string;
  deliveryFee: number;
  finalTotal: number;
}
