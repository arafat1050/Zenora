export * from './formBuilder';
import type { SubmittedCustomFieldValue, OrderPriceBreakdown } from './formBuilder';

export type CategoryId = 'physical' | 'digital' | 'art' | string;
export type ProductType = 'physical' | 'digital' | 'subscription' | 'smm' | 'recharge' | 'art' | 'custom';

export interface Category {
  id: CategoryId;
  name: string;
  nameEn: string;
  subtitle: string;
  description: string;
  iconName: string;
  accentColor: string;
  image?: string;
  subCategories: { id: string; name: string }[];
}

export interface PhysicalVariant {
  availableSizes: string[];
  availableColors: { name: string; hex: string }[];
  availableModels?: string[];
  subCategory: 'tshirt' | 'shoes' | 'accessories' | string;
}

export interface DigitalVariant {
  subscriptionPlans: {
    id: string;
    name: string;
    duration: string;
    price: number;
    billingCycle: string;
    features: string[];
    isPopular?: boolean;
  }[];
  accountTypes: string[];
  subCategory: 'ai' | 'streaming' | 'productivity' | 'design' | string;
  instantDelivery: boolean;
}

export interface ArtVariant {
  printFormats: {
    id: string;
    name: string;
    priceAdd: number;
    description: string;
  }[];
  frameSizes: {
    id: string;
    name: string;
    dimensions: string;
    priceAdd: number;
  }[];
  frameColors: {
    id?: string;
    name: string;
    hex: string;
  }[];
  allowCustomQuote: boolean;
  subCategory: 'bangla_quote' | 'minimalist' | 'nature' | 'abstract' | string;
}

export interface SmmVariant {
  serviceName: string;
  platform: string;
  serviceType: string;
  ratePer1000: number;
  minQuantity: number;
  maxQuantity: number;
  serviceDescription?: string;
}

export interface RechargeVariant {
  operator: string;
  rechargeType: string;
  amountOptions: number[];
  pricingNote?: string;
}

export interface Product {
  id: string;
  title: string;
  englishTitle: string;
  categoryId: CategoryId;
  categoryName: string;
  subCategoryId?: string;
  subCategoryName?: string;
  productType?: ProductType;
  price: number;
  originalPrice?: number;
  image: string;
  badge?: string;
  description: string;
  features: string[];
  inStock: boolean;
  rating: number;
  reviewsCount: number;
  sortOrder?: number;
  packageDetails?: string;
  subscriptionDuration?: string;
  availableVariants?: string[];
  // Specific category metadata
  physicalData?: PhysicalVariant;
  digitalData?: DigitalVariant;
  artData?: ArtVariant;
  smmData?: SmmVariant;
  rechargeData?: RechargeVariant;
}

export interface CartItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  selectedPrice: number;
  // Options
  selectedSize?: string;
  selectedColor?: string;
  selectedPlan?: string;
  selectedAccountType?: string;
  selectedPrintFormat?: string;
  selectedFrameSize?: string;
  selectedFrameColor?: string;
  customQuoteText?: string;
}

export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Completed' | 'Cancelled';

export interface Order {
  id: string;
  orderDate: string;
  categoryType: CategoryId;
  productTitle: string;
  productId: string;
  totalAmount: number;
  status: OrderStatus;
  customerName: string;
  mobileNumber: string;
  paymentMethod: 'bKash' | 'Nagad' | 'Rocket' | 'Bank Transfer' | 'Cash on Delivery';
  transactionId?: string;
  additionalNote?: string;
  
  // Digital specific
  subscriptionPlan?: string;
  gmailAddress?: string;
  accountType?: string;
  
  // Physical specific
  size?: string;
  color?: string;
  quantity?: number;
  deliveryAddress?: string;
  deliveryArea?: 'Inside Dhaka' | 'Outside Dhaka';
  deliveryFee?: number;
  
  // Art specific
  printFormat?: string;
  frameSize?: string;
  frameColor?: string;
  customTypographyText?: string;
  deliveryEmail?: string;

  // Dynamic Order Form Builder extensions
  formId?: string;
  formName?: string;
  selectedVariant?: string;
  selectedPackage?: string;
  customFields?: SubmittedCustomFieldValue[];
  priceBreakdown?: OrderPriceBreakdown;
  submissionToken?: string;
}

export interface StoreSettings {
  showNoticeBox: boolean;
  noticeBoxTitle: string;
  noticeBoxMessage: string;
  bkashNumber: string;
  nagadNumber: string;
  rocketNumber: string;
  supportPhone: string;
  supportWhatsApp: string;
  heroBackgroundImage?: string;
  heroSlides?: string[];
  featuredProductIds?: string[];
}

