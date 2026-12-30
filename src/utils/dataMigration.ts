import {
  Category,
  OrderFormTemplate,
  Product,
  ProductType,
  StoreSettings,
} from '../types';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
} from '../data/initialData';
import { DEFAULT_ORDER_FORMS } from '../data/defaultOrderForms';
import { stripUndefined } from '../services/firestoreService';

export const EXPORT_SCHEMA_VERSION = 1;
export const EXPORT_APP_IDENTIFIER = 'Explore-Marketplace-Backup';
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export type ImportConflictMode =
  | 'skip_duplicates'
  | 'update_demo_only'
  | 'update_matching';

export interface MarketplaceMigrationData {
  categories: Category[];
  products: Product[];
  settings: StoreSettings;
  orderForms: OrderFormTemplate[];
}

export interface ExportSummary {
  categoriesCount: number;
  subCategoriesCount: number;
  productsCount: number;
  customBannersCount: number;
  featuredProductsCount: number;
  orderFormsCount: number;
  noticeActive: boolean;
}

export interface MarketplaceExportBundle {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  sourceOrigin: string;
  integrityHash: string;
  summary: ExportSummary;
  data: MarketplaceMigrationData;
}

export interface RejectedImportRecord {
  section: 'category' | 'product' | 'orderForm' | 'settings';
  id: string;
  label: string;
  reason: string;
}

export interface ImportAnalysisResult {
  isValidFile: boolean;
  fatalError?: string;
  integrityStatus: 'verified' | 'mismatch' | 'missing';
  sourceOrigin: string;
  exportedAt: string;
  schemaVersion: number;
  warnings: string[];
  rejectedRecords: RejectedImportRecord[];
  validCategories: Category[];
  validProducts: Product[];
  validSettings: StoreSettings | null;
  validOrderForms: OrderFormTemplate[];
  duplicateBreakdown: {
    newCategoryIds: string[];
    matchingCategoryIds: string[];
    matchingDemoCategoryIds: string[];
    duplicateCategoryNames: { incomingId: string; incomingName: string; existingId: string }[];
    newProductIds: string[];
    matchingProductIds: string[];
    matchingDemoProductIds: string[];
    duplicateProductTitles: { incomingId: string; title: string; existingId: string }[];
    newOrderFormIds: string[];
    matchingOrderFormIds: string[];
    matchingDemoOrderFormIds: string[];
    isCurrentSettingsDemoDefault: boolean;
    incomingBannersCount: number;
  };
}

export interface ImportOptions {
  conflictMode: ImportConflictMode;
  includeCategories: boolean;
  includeProducts: boolean;
  includeSettings: boolean;
  includeOrderForms: boolean;
}

export interface ImportExecutionPlan {
  nextCategories: Category[];
  nextProducts: Product[];
  nextSettings: StoreSettings;
  nextOrderForms: OrderFormTemplate[];
  categoriesToWrite: Category[];
  productsToWrite: Product[];
  orderFormsToWrite: OrderFormTemplate[];
  settingsToWrite: StoreSettings | null;
  summary: {
    categoriesAdded: number;
    categoriesUpdated: number;
    categoriesSkipped: number;
    productsAdded: number;
    productsUpdated: number;
    productsSkipped: number;
    orderFormsAdded: number;
    orderFormsUpdated: number;
    orderFormsSkipped: number;
    settingsUpdated: boolean;
    rejectedCount: number;
  };
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
}

export async function computeIntegrityHash(data: MarketplaceMigrationData): Promise<string> {
  const canonical = stableStringify(data);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(canonical);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Deterministic fallback hash if SubtleCrypto is unavailable in non-secure test contexts
  let h1 = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    h1 ^= canonical.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fnv1a-${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function isSafeUrlOrAssetPath(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/')
  ) {
    return false;
  }
  return (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../') ||
    lower.startsWith('data:image/')
  );
}

function hasDangerousKeys(input: unknown): boolean {
  if (!input || typeof input !== 'object') return false;
  if (Array.isArray(input)) {
    return input.some((item) => hasDangerousKeys(item));
  }
  for (const key of Object.keys(input as Record<string, unknown>)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (hasDangerousKeys((input as Record<string, unknown>)[key])) {
      return true;
    }
  }
  return false;
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

function sanitizeCategory(raw: unknown): { ok: true; value: Category; warning?: string } | { ok: false; id: string; label: string; reason: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, id: 'unknown', label: 'Invalid category', reason: 'অবৈধ ক্যাটাগরি ফরম্যাট' };
  }
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim() : '';
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';

  if (!VALID_ID_REGEX.test(id)) {
    return { ok: false, id: id || 'missing-id', label: name || 'Unknown Category', reason: 'অবৈধ বা অনুপস্থিত ক্যাটাগরি ID' };
  }
  if (!name || name.length > 150) {
    return { ok: false, id, label: name || id, reason: 'ক্যাটাগরির নাম খালি বা ১৫০ অক্ষরের বেশি' };
  }

  const imageRaw = typeof obj.image === 'string' ? obj.image.trim() : undefined;
  if (imageRaw && !isSafeUrlOrAssetPath(imageRaw)) {
    return { ok: false, id, label: name, reason: 'ক্যাটাগরি ইমেজ URL-এ অনিরাপদ প্রোটোকল পাওয়া গেছে' };
  }

  let warning: string | undefined;
  if (imageRaw && imageRaw.length > 1000) {
    warning = `ক্যাটাগরি "${name}" (${id})-এর ইমেজ লিংক ১০০০ অক্ষরের বেশি — ক্লাউড সিঙ্কে সীমাবদ্ধতা থাকতে পারে।`;
  }

  const subCategoriesRaw = Array.isArray(obj.subCategories) ? obj.subCategories : [];
  const seenSubIds = new Set<string>();
  const subCategories: { id: string; name: string }[] = [];
  for (const sc of subCategoriesRaw.slice(0, 30)) {
    if (!sc || typeof sc !== 'object') continue;
    const scObj = sc as Record<string, unknown>;
    const scId = typeof scObj.id === 'string' ? scObj.id.trim() : '';
    const scName = typeof scObj.name === 'string' ? scObj.name.trim() : '';
    if (scId && scName && !seenSubIds.has(scId)) {
      seenSubIds.add(scId);
      subCategories.push({ id: scId.slice(0, 128), name: scName.slice(0, 150) });
    }
  }

  const sanitized: Category = stripUndefined({
    id,
    name,
    nameEn: clampString(obj.nameEn, 150) || name,
    subtitle: clampString(obj.subtitle, 250),
    description: clampString(obj.description, 1000),
    iconName: clampString(obj.iconName, 60) || 'ShoppingBag',
    accentColor: clampString(obj.accentColor, 40) || '#7c3aed',
    ...(imageRaw ? { image: imageRaw } : {}),
    subCategories,
  });

  return { ok: true, value: sanitized, warning };
}

const VALID_PRODUCT_TYPES = new Set<ProductType>([
  'physical',
  'digital',
  'subscription',
  'smm',
  'recharge',
  'art',
  'custom',
]);

function sanitizeProduct(raw: unknown): { ok: true; value: Product; warning?: string } | { ok: false; id: string; label: string; reason: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, id: 'unknown', label: 'Invalid product', reason: 'অবৈধ প্রোডাক্ট অবজেক্ট' };
  }
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim() : '';
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  const categoryId = typeof obj.categoryId === 'string' ? obj.categoryId.trim() : '';
  const price = typeof obj.price === 'number' ? obj.price : Number(obj.price);

  if (!VALID_ID_REGEX.test(id)) {
    return { ok: false, id: id || 'missing-id', label: title || 'Unknown Product', reason: 'অবৈধ বা অনুপস্থিত প্রোডাক্ট ID' };
  }
  if (!VALID_ID_REGEX.test(categoryId)) {
    return { ok: false, id, label: title || id, reason: 'অবৈধ ক্যাটাগরি রেফারেন্স (categoryId)' };
  }
  if (!title || title.length > 200) {
    return { ok: false, id, label: title || id, reason: 'প্রোডাক্টের নাম খালি বা ২০০ অক্ষরের বেশি' };
  }
  if (!Number.isFinite(price) || price < 0 || price > 10_000_000) {
    return { ok: false, id, label: title, reason: 'অবৈধ মূল্য (Price 0 থেকে ১ কোটির মধ্যে হতে হবে)' };
  }

  const image = typeof obj.image === 'string' ? obj.image.trim() : '';
  if (image && !isSafeUrlOrAssetPath(image)) {
    return { ok: false, id, label: title, reason: 'প্রোডাক্ট ইমেজ URL-এ অনিরাপদ প্রোটোকল পাওয়া গেছে' };
  }

  let warning: string | undefined;
  if (image.length > 1000) {
    warning = `প্রোডাক্ট "${title}" (${id})-এর ইমেজ লিংক ১০০০ অক্ষরের বেশি — তবে ব্রাউজার স্টোরেজে সংরক্ষিত হবে।`;
  }

  const originalPrice =
    obj.originalPrice !== undefined && obj.originalPrice !== null
      ? Number(obj.originalPrice)
      : undefined;
  const sortOrder =
    obj.sortOrder !== undefined && obj.sortOrder !== null
      ? Number(obj.sortOrder)
      : undefined;

  const features = Array.isArray(obj.features)
    ? obj.features.filter((f): f is string => typeof f === 'string').slice(0, 30)
    : [];

  const availableVariants = Array.isArray(obj.availableVariants)
    ? obj.availableVariants.filter((v): v is string => typeof v === 'string').slice(0, 50)
    : undefined;

  const productType =
    typeof obj.productType === 'string' && VALID_PRODUCT_TYPES.has(obj.productType as ProductType)
      ? (obj.productType as ProductType)
      : undefined;

  const sanitized: Product = stripUndefined({
    id,
    title,
    englishTitle: clampString(obj.englishTitle, 200) || title,
    categoryId,
    categoryName: clampString(obj.categoryName, 150) || categoryId,
    ...(typeof obj.subCategoryId === 'string' && obj.subCategoryId.trim()
      ? { subCategoryId: obj.subCategoryId.trim().slice(0, 128) }
      : {}),
    ...(typeof obj.subCategoryName === 'string' && obj.subCategoryName.trim()
      ? { subCategoryName: obj.subCategoryName.trim().slice(0, 150) }
      : {}),
    ...(productType ? { productType } : {}),
    price,
    ...(originalPrice !== undefined && Number.isFinite(originalPrice) && originalPrice >= 0
      ? { originalPrice }
      : {}),
    image,
    ...(typeof obj.badge === 'string' && obj.badge.trim()
      ? { badge: obj.badge.trim().slice(0, 80) }
      : {}),
    description: clampString(obj.description, 3000),
    features,
    inStock: typeof obj.inStock === 'boolean' ? obj.inStock : true,
    rating:
      typeof obj.rating === 'number' && Number.isFinite(obj.rating)
        ? Math.min(5, Math.max(0, obj.rating))
        : 5,
    reviewsCount:
      typeof obj.reviewsCount === 'number' && Number.isFinite(obj.reviewsCount) && obj.reviewsCount >= 0
        ? Math.floor(obj.reviewsCount)
        : 0,
    ...(sortOrder !== undefined && Number.isFinite(sortOrder) && sortOrder >= 0 && sortOrder <= 100000
      ? { sortOrder: Math.floor(sortOrder) }
      : {}),
    ...(typeof obj.packageDetails === 'string' && obj.packageDetails.trim()
      ? { packageDetails: obj.packageDetails.slice(0, 500) }
      : {}),
    ...(typeof obj.subscriptionDuration === 'string' && obj.subscriptionDuration.trim()
      ? { subscriptionDuration: obj.subscriptionDuration.slice(0, 120) }
      : {}),
    ...(availableVariants && availableVariants.length > 0 ? { availableVariants } : {}),
    ...(obj.physicalData && typeof obj.physicalData === 'object'
      ? { physicalData: obj.physicalData as Product['physicalData'] }
      : {}),
    ...(obj.digitalData && typeof obj.digitalData === 'object'
      ? { digitalData: obj.digitalData as Product['digitalData'] }
      : {}),
    ...(obj.artData && typeof obj.artData === 'object'
      ? { artData: obj.artData as Product['artData'] }
      : {}),
    ...(obj.smmData && typeof obj.smmData === 'object'
      ? { smmData: obj.smmData as Product['smmData'] }
      : {}),
    ...(obj.rechargeData && typeof obj.rechargeData === 'object'
      ? { rechargeData: obj.rechargeData as Product['rechargeData'] }
      : {}),
  });

  return { ok: true, value: sanitized, warning };
}

function sanitizeSettings(raw: unknown): { ok: true; value: StoreSettings } | { ok: false; reason: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, reason: 'স্টোর সেটিংস অবজেক্ট সঠিক নয়' };
  }
  const obj = raw as Record<string, unknown>;

  const heroBg = typeof obj.heroBackgroundImage === 'string' ? obj.heroBackgroundImage.trim() : undefined;
  if (heroBg && !isSafeUrlOrAssetPath(heroBg)) {
    return { ok: false, reason: 'হিরো ব্যাকগ্রাউন্ড URL-এ অনিরাপদ প্রোটোকল পাওয়া গেছে' };
  }

  const rawSlides = Array.isArray(obj.heroSlides)
    ? obj.heroSlides.filter((s): s is string => typeof s === 'string').slice(0, 5)
    : undefined;
  if (rawSlides && rawSlides.some((s) => !isSafeUrlOrAssetPath(s))) {
    return { ok: false, reason: 'হিরো স্লাইড ব্যানার URL-এ অনিরাপদ প্রোটোকল পাওয়া গেছে' };
  }

  const supportWhatsApp = typeof obj.supportWhatsApp === 'string' ? obj.supportWhatsApp.trim() : '';
  if (supportWhatsApp && !isSafeUrlOrAssetPath(supportWhatsApp)) {
    return { ok: false, reason: 'WhatsApp সাপোর্ট লিংকটি নিরাপদ নয়' };
  }

  const featuredIds = Array.isArray(obj.featuredProductIds)
    ? obj.featuredProductIds
        .filter((id): id is string => typeof id === 'string' && VALID_ID_REGEX.test(id))
        .slice(0, 30)
    : undefined;

  const sanitized: StoreSettings = stripUndefined({
    showNoticeBox: typeof obj.showNoticeBox === 'boolean' ? obj.showNoticeBox : true,
    noticeBoxTitle: clampString(obj.noticeBoxTitle, 200),
    noticeBoxMessage: clampString(obj.noticeBoxMessage, 1000),
    bkashNumber: clampString(obj.bkashNumber, 40),
    nagadNumber: clampString(obj.nagadNumber, 40),
    rocketNumber: clampString(obj.rocketNumber, 40),
    supportPhone: clampString(obj.supportPhone, 40),
    supportWhatsApp: clampString(supportWhatsApp, 200),
    ...(heroBg !== undefined ? { heroBackgroundImage: heroBg.slice(0, 1000) } : {}),
    ...(rawSlides !== undefined
      ? { heroSlides: rawSlides.map((s) => s.trim().slice(0, 1000)) }
      : {}),
    ...(featuredIds !== undefined ? { featuredProductIds: featuredIds } : {}),
  });

  return { ok: true, value: sanitized };
}

function sanitizeOrderForm(raw: unknown): { ok: true; value: OrderFormTemplate } | { ok: false; id: string; label: string; reason: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, id: 'unknown', label: 'Invalid form', reason: 'অবৈধ অর্ডার ফর্ম অবজেক্ট' };
  }
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim() : '';
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const status = obj.status === 'published' || obj.status === 'draft' ? obj.status : null;

  if (!VALID_ID_REGEX.test(id)) {
    return { ok: false, id: id || 'missing-id', label: name || 'Order Form', reason: 'অবৈধ ফর্ম ID' };
  }
  if (!name || name.length > 200 || !status) {
    return { ok: false, id, label: name || id, reason: 'ফর্মের নাম বা স্ট্যাটাস সঠিক নয়' };
  }
  if (
    !obj.assignment ||
    typeof obj.assignment !== 'object' ||
    !Array.isArray(obj.fields) ||
    !obj.pricing ||
    typeof obj.pricing !== 'object' ||
    !obj.productDisplay ||
    typeof obj.productDisplay !== 'object' ||
    !obj.design ||
    typeof obj.design !== 'object'
  ) {
    return { ok: false, id, label: name, reason: 'ফর্মের প্রয়োজনীয় কাঠামো (fields/pricing/design) অনুপস্থিত' };
  }

  const sanitized: OrderFormTemplate = stripUndefined({
    id,
    name,
    status,
    ...(typeof obj.isDefaultTemplate === 'boolean' ? { isDefaultTemplate: obj.isDefaultTemplate } : {}),
    assignment: obj.assignment as OrderFormTemplate['assignment'],
    fields: obj.fields.slice(0, 80) as OrderFormTemplate['fields'],
    pricing: obj.pricing as OrderFormTemplate['pricing'],
    productDisplay: obj.productDisplay as OrderFormTemplate['productDisplay'],
    design: obj.design as OrderFormTemplate['design'],
    ...(obj.publishedSnapshot && typeof obj.publishedSnapshot === 'object'
      ? { publishedSnapshot: obj.publishedSnapshot as OrderFormTemplate['publishedSnapshot'] }
      : {}),
    createdAt: clampString(obj.createdAt, 64) || new Date().toISOString(),
    updatedAt: clampString(obj.updatedAt, 64) || new Date().toISOString(),
  });

  return { ok: true, value: sanitized };
}

export async function buildMarketplaceExportBundle(
  input: MarketplaceMigrationData
): Promise<MarketplaceExportBundle> {
  const categories = input.categories
    .map((c) => sanitizeCategory(c))
    .filter((r): r is { ok: true; value: Category } => r.ok)
    .map((r) => r.value);

  const products = input.products
    .map((p) => sanitizeProduct(p))
    .filter((r): r is { ok: true; value: Product } => r.ok)
    .map((r) => r.value);

  const settingsRes = sanitizeSettings(input.settings);
  const settings = settingsRes.ok ? settingsRes.value : INITIAL_SETTINGS;

  const orderForms = input.orderForms
    .map((f) => sanitizeOrderForm(f))
    .filter((r): r is { ok: true; value: OrderFormTemplate } => r.ok)
    .map((r) => r.value);

  const data: MarketplaceMigrationData = stripUndefined({
    categories,
    products,
    settings,
    orderForms,
  });

  const integrityHash = await computeIntegrityHash(data);

  const subCategoriesCount = categories.reduce(
    (sum, cat) => sum + (cat.subCategories?.filter((s) => s.id !== 'all').length || 0),
    0
  );
  const customSlidesCount = (settings.heroSlides || []).filter((u) => Boolean(u?.trim())).length;
  const customBannersCount =
    customSlidesCount > 0 ? customSlidesCount : settings.heroBackgroundImage?.trim() ? 1 : 0;

  return {
    app: EXPORT_APP_IDENTIFIER,
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    sourceOrigin: typeof window !== 'undefined' ? window.location.origin : 'unknown',
    integrityHash,
    summary: {
      categoriesCount: categories.length,
      subCategoriesCount,
      productsCount: products.length,
      customBannersCount,
      featuredProductsCount: settings.featuredProductIds?.length || 0,
      orderFormsCount: orderForms.length,
      noticeActive: Boolean(settings.showNoticeBox && settings.noticeBoxMessage?.trim()),
    },
    data,
  };
}

export function downloadExportBundleAsJson(bundle: MarketplaceExportBundle): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(
    now.getHours()
  )}${pad(now.getMinutes())}`;
  const fileName = `ZENORA-Marketplace-Backup-${stamp}.json`;

  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}

function normalizeTitle(str: string): string {
  return str.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isSameAsDemoCategory(cat: Category): boolean {
  const demo = INITIAL_CATEGORIES.find((d) => d.id === cat.id);
  if (!demo) return false;
  return stableStringify(stripUndefined(cat)) === stableStringify(stripUndefined(demo));
}

function isSameAsDemoProduct(prod: Product): boolean {
  const demo = INITIAL_PRODUCTS.find((d) => d.id === prod.id);
  if (!demo) return false;
  // Ignore runtime-generated bundled asset URL differences across builds by comparing core content fields
  const cleanCurrent = { ...stripUndefined(prod), image: prod.image?.includes('/assets/') ? '' : prod.image };
  const cleanDemo = { ...stripUndefined(demo), image: demo.image?.includes('/assets/') ? '' : demo.image };
  return stableStringify(cleanCurrent) === stableStringify(cleanDemo);
}

function isSameAsDemoOrderForm(form: OrderFormTemplate): boolean {
  const demo = DEFAULT_ORDER_FORMS.find((d) => d.id === form.id);
  if (!demo) return false;
  return stableStringify(stripUndefined(form)) === stableStringify(stripUndefined(demo));
}

function isSameAsDemoSettings(settings: StoreSettings): boolean {
  return (
    stableStringify(stripUndefined(settings)) ===
    stableStringify(stripUndefined(INITIAL_SETTINGS))
  );
}

export async function validateAndAnalyzeImportJson(
  rawText: string,
  currentData: MarketplaceMigrationData
): Promise<ImportAnalysisResult> {
  const emptyBreakdown = {
    newCategoryIds: [],
    matchingCategoryIds: [],
    matchingDemoCategoryIds: [],
    duplicateCategoryNames: [],
    newProductIds: [],
    matchingProductIds: [],
    matchingDemoProductIds: [],
    duplicateProductTitles: [],
    newOrderFormIds: [],
    matchingOrderFormIds: [],
    matchingDemoOrderFormIds: [],
    isCurrentSettingsDemoDefault: isSameAsDemoSettings(currentData.settings),
    incomingBannersCount: 0,
  };

  if (!rawText || rawText.trim().length === 0) {
    return {
      isValidFile: false,
      fatalError: 'ফাইলটি খালি। অনুগ্রহ করে একটি সঠিক ZENORA ব্যাকআপ JSON ফাইল নির্বাচন করুন।',
      integrityStatus: 'missing',
      sourceOrigin: '-',
      exportedAt: '-',
      schemaVersion: 0,
      warnings: [],
      rejectedRecords: [],
      validCategories: [],
      validProducts: [],
      validSettings: null,
      validOrderForms: [],
      duplicateBreakdown: emptyBreakdown,
    };
  }

  if (rawText.length > MAX_IMPORT_FILE_BYTES) {
    return {
      isValidFile: false,
      fatalError: 'ফাইলের আকার ১০ মেগাবাইটের বেশি হওয়ায় নিরাপত্তার কারণে গ্রহণ করা হয়নি।',
      integrityStatus: 'missing',
      sourceOrigin: '-',
      exportedAt: '-',
      schemaVersion: 0,
      warnings: [],
      rejectedRecords: [],
      validCategories: [],
      validProducts: [],
      validSettings: null,
      validOrderForms: [],
      duplicateBreakdown: emptyBreakdown,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      isValidFile: false,
      fatalError: 'JSON ফরম্যাটটি সঠিক নয় বা ফাইলটি ক্ষতিগ্রস্ত (Corrupted JSON)।',
      integrityStatus: 'missing',
      sourceOrigin: '-',
      exportedAt: '-',
      schemaVersion: 0,
      warnings: [],
      rejectedRecords: [],
      validCategories: [],
      validProducts: [],
      validSettings: null,
      validOrderForms: [],
      duplicateBreakdown: emptyBreakdown,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || hasDangerousKeys(parsed)) {
    return {
      isValidFile: false,
      fatalError: 'ফাইলটিতে অনিরাপদ বা অবৈধ ডেটা কাঠামো পাওয়া গেছে।',
      integrityStatus: 'missing',
      sourceOrigin: '-',
      exportedAt: '-',
      schemaVersion: 0,
      warnings: [],
      rejectedRecords: [],
      validCategories: [],
      validProducts: [],
      validSettings: null,
      validOrderForms: [],
      duplicateBreakdown: emptyBreakdown,
    };
  }

  const root = parsed as Record<string, unknown>;
  if (root.app !== EXPORT_APP_IDENTIFIER) {
    return {
      isValidFile: false,
      fatalError: 'এটি ZENORA Marketplace-এর বৈধ ব্যাকআপ ফাইল নয়।',
      integrityStatus: 'missing',
      sourceOrigin: '-',
      exportedAt: '-',
      schemaVersion: 0,
      warnings: [],
      rejectedRecords: [],
      validCategories: [],
      validProducts: [],
      validSettings: null,
      validOrderForms: [],
      duplicateBreakdown: emptyBreakdown,
    };
  }

  const schemaVersion = typeof root.schemaVersion === 'number' ? root.schemaVersion : 0;
  if (schemaVersion !== EXPORT_SCHEMA_VERSION) {
    return {
      isValidFile: false,
      fatalError: `অসমর্থিত ব্যাকআপ সংস্করণ (Schema v${schemaVersion})।`,
      integrityStatus: 'missing',
      sourceOrigin: typeof root.sourceOrigin === 'string' ? root.sourceOrigin : '-',
      exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : '-',
      schemaVersion,
      warnings: [],
      rejectedRecords: [],
      validCategories: [],
      validProducts: [],
      validSettings: null,
      validOrderForms: [],
      duplicateBreakdown: emptyBreakdown,
    };
  }

  if (!root.data || typeof root.data !== 'object' || Array.isArray(root.data)) {
    return {
      isValidFile: false,
      fatalError: 'ব্যাকআপ ফাইলে `data` সেকশন অনুপস্থিত।',
      integrityStatus: 'missing',
      sourceOrigin: typeof root.sourceOrigin === 'string' ? root.sourceOrigin : '-',
      exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : '-',
      schemaVersion,
      warnings: [],
      rejectedRecords: [],
      validCategories: [],
      validProducts: [],
      validSettings: null,
      validOrderForms: [],
      duplicateBreakdown: emptyBreakdown,
    };
  }

  const rawData = root.data as Record<string, unknown>;
  const warnings: string[] = [];
  const rejectedRecords: RejectedImportRecord[] = [];

  // Sanitize Categories & deduplicate inside file
  const rawCats = Array.isArray(rawData.categories) ? rawData.categories : [];
  const validCategories: Category[] = [];
  const seenFileCatIds = new Set<string>();
  for (const rc of rawCats) {
    const res = sanitizeCategory(rc);
    if (!res.ok) {
      rejectedRecords.push({ section: 'category', id: res.id, label: res.label, reason: res.reason });
      continue;
    }
    if (seenFileCatIds.has(res.value.id)) {
      warnings.push(`ফাইলের ভেতরেই ডুপ্লিকেট ক্যাটাগরি ID (${res.value.id}) বাদ দেওয়া হয়েছে।`);
      continue;
    }
    seenFileCatIds.add(res.value.id);
    if (res.warning) warnings.push(res.warning);
    validCategories.push(res.value);
  }

  // Sanitize Products & deduplicate inside file
  const rawProds = Array.isArray(rawData.products) ? rawData.products : [];
  const validProducts: Product[] = [];
  const seenFileProdIds = new Set<string>();
  for (const rp of rawProds) {
    const res = sanitizeProduct(rp);
    if (!res.ok) {
      rejectedRecords.push({ section: 'product', id: res.id, label: res.label, reason: res.reason });
      continue;
    }
    if (seenFileProdIds.has(res.value.id)) {
      warnings.push(`ফাইলের ভেতরেই ডুপ্লিকেট প্রোডাক্ট ID (${res.value.id}) বাদ দেওয়া হয়েছে।`);
      continue;
    }
    seenFileProdIds.add(res.value.id);
    if (res.warning) warnings.push(res.warning);
    validProducts.push(res.value);
  }

  // Sanitize Settings
  let validSettings: StoreSettings | null = null;
  if (rawData.settings !== undefined) {
    const sRes = sanitizeSettings(rawData.settings);
    if (sRes.ok) {
      validSettings = sRes.value;
    } else {
      rejectedRecords.push({
        section: 'settings',
        id: 'global',
        label: 'Store Settings',
        reason: sRes.reason,
      });
    }
  }

  // Sanitize Order Forms
  const rawForms = Array.isArray(rawData.orderForms) ? rawData.orderForms : [];
  const validOrderForms: OrderFormTemplate[] = [];
  const seenFileFormIds = new Set<string>();
  for (const rf of rawForms) {
    const fRes = sanitizeOrderForm(rf);
    if (!fRes.ok) {
      rejectedRecords.push({ section: 'orderForm', id: fRes.id, label: fRes.label, reason: fRes.reason });
      continue;
    }
    if (seenFileFormIds.has(fRes.value.id)) {
      warnings.push(`ফাইলের ভেতরেই ডুপ্লিকেট ফর্ম ID (${fRes.value.id}) বাদ দেওয়া হয়েছে।`);
      continue;
    }
    seenFileFormIds.add(fRes.value.id);
    validOrderForms.push(fRes.value);
  }

  // Verify integrity hash against raw payload (if untouched since export)
  let integrityStatus: 'verified' | 'mismatch' | 'missing' = 'missing';
  if (typeof root.integrityHash === 'string' && root.integrityHash.trim()) {
    try {
      const expected = await computeIntegrityHash(
        stripUndefined({
          categories: rawData.categories as Category[],
          products: rawData.products as Product[],
          settings: rawData.settings as StoreSettings,
          orderForms: rawData.orderForms as OrderFormTemplate[],
        })
      );
      if (expected === root.integrityHash.trim()) {
        integrityStatus = 'verified';
      } else {
        integrityStatus = 'mismatch';
        return {
          isValidFile: false,
          fatalError:
            'ফাইলের Integrity Checksum মেলেনি (ফাইলটি এক্সপোর্টের পর পরিবর্তন বা ক্ষতিগ্রস্ত হয়েছে)। নিরাপত্তার কারণে ইমপোর্ট বাতিল করা হলো।',
          integrityStatus,
          sourceOrigin: typeof root.sourceOrigin === 'string' ? root.sourceOrigin : '-',
          exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : '-',
          schemaVersion,
          warnings,
          rejectedRecords,
          validCategories: [],
          validProducts: [],
          validSettings: null,
          validOrderForms: [],
          duplicateBreakdown: emptyBreakdown,
        };
      }
    } catch {
      integrityStatus = 'missing';
    }
  }

  if (
    validCategories.length === 0 &&
    validProducts.length === 0 &&
    !validSettings &&
    validOrderForms.length === 0
  ) {
    return {
      isValidFile: false,
      fatalError: 'ফাইলটিতে ইমপোর্ট করার মতো কোনো বৈধ ডেটা পাওয়া যায়নি।',
      integrityStatus,
      sourceOrigin: typeof root.sourceOrigin === 'string' ? root.sourceOrigin : '-',
      exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : '-',
      schemaVersion,
      warnings,
      rejectedRecords,
      validCategories: [],
      validProducts: [],
      validSettings: null,
      validOrderForms: [],
      duplicateBreakdown: emptyBreakdown,
    };
  }

  // Duplicate Detection vs Current Store Data
  const currentCatMap = new Map(currentData.categories.map((c) => [c.id, c]));
  const currentCatByName = new Map(
    currentData.categories.map((c) => [normalizeTitle(c.name), c.id])
  );

  const newCategoryIds: string[] = [];
  const matchingCategoryIds: string[] = [];
  const matchingDemoCategoryIds: string[] = [];
  const duplicateCategoryNames: { incomingId: string; incomingName: string; existingId: string }[] = [];

  for (const cat of validCategories) {
    const existing = currentCatMap.get(cat.id);
    if (existing) {
      matchingCategoryIds.push(cat.id);
      if (isSameAsDemoCategory(existing)) {
        matchingDemoCategoryIds.push(cat.id);
      }
    } else {
      newCategoryIds.push(cat.id);
      const nameMatchId = currentCatByName.get(normalizeTitle(cat.name));
      if (nameMatchId) {
        duplicateCategoryNames.push({
          incomingId: cat.id,
          incomingName: cat.name,
          existingId: nameMatchId,
        });
      }
    }
  }

  const currentProdMap = new Map(currentData.products.map((p) => [p.id, p]));
  const currentProdByTitleCat = new Map(
    currentData.products.map((p) => [`${p.categoryId}::${normalizeTitle(p.title)}`, p.id])
  );

  const newProductIds: string[] = [];
  const matchingProductIds: string[] = [];
  const matchingDemoProductIds: string[] = [];
  const duplicateProductTitles: { incomingId: string; title: string; existingId: string }[] = [];

  for (const prod of validProducts) {
    const existing = currentProdMap.get(prod.id);
    if (existing) {
      matchingProductIds.push(prod.id);
      if (isSameAsDemoProduct(existing)) {
        matchingDemoProductIds.push(prod.id);
      }
    } else {
      newProductIds.push(prod.id);
      const dupId = currentProdByTitleCat.get(`${prod.categoryId}::${normalizeTitle(prod.title)}`);
      if (dupId) {
        duplicateProductTitles.push({
          incomingId: prod.id,
          title: prod.title,
          existingId: dupId,
        });
      }
    }
  }

  const currentFormMap = new Map(currentData.orderForms.map((f) => [f.id, f]));
  const newOrderFormIds: string[] = [];
  const matchingOrderFormIds: string[] = [];
  const matchingDemoOrderFormIds: string[] = [];

  for (const form of validOrderForms) {
    const existing = currentFormMap.get(form.id);
    if (existing) {
      matchingOrderFormIds.push(form.id);
      if (isSameAsDemoOrderForm(existing)) {
        matchingDemoOrderFormIds.push(form.id);
      }
    } else {
      newOrderFormIds.push(form.id);
    }
  }

  const incomingSlidesCount = validSettings
    ? (validSettings.heroSlides || []).filter((s) => Boolean(s?.trim())).length ||
      (validSettings.heroBackgroundImage?.trim() ? 1 : 0)
    : 0;

  return {
    isValidFile: true,
    integrityStatus,
    sourceOrigin: typeof root.sourceOrigin === 'string' ? root.sourceOrigin : 'Unknown',
    exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : '-',
    schemaVersion,
    warnings,
    rejectedRecords,
    validCategories,
    validProducts,
    validSettings,
    validOrderForms,
    duplicateBreakdown: {
      newCategoryIds,
      matchingCategoryIds,
      matchingDemoCategoryIds,
      duplicateCategoryNames,
      newProductIds,
      matchingProductIds,
      matchingDemoProductIds,
      duplicateProductTitles,
      newOrderFormIds,
      matchingOrderFormIds,
      matchingDemoOrderFormIds,
      isCurrentSettingsDemoDefault: isSameAsDemoSettings(currentData.settings),
      incomingBannersCount: incomingSlidesCount,
    },
  };
}

export function computeMergedImportPlan(
  analysis: ImportAnalysisResult,
  currentData: MarketplaceMigrationData,
  options: ImportOptions
): ImportExecutionPlan {
  // Categories (NEVER delete any existing categories)
  const catMap = new Map(currentData.categories.map((c) => [c.id, c]));
  const nextCategories = [...currentData.categories];
  const categoriesToWrite: Category[] = [];
  let categoriesAdded = 0;
  let categoriesUpdated = 0;
  let categoriesSkipped = 0;

  if (options.includeCategories) {
    for (const incoming of analysis.validCategories) {
      const existing = catMap.get(incoming.id);
      if (!existing) {
        nextCategories.push(incoming);
        catMap.set(incoming.id, incoming);
        categoriesToWrite.push(incoming);
        categoriesAdded++;
      } else {
        const shouldUpdate =
          options.conflictMode === 'update_matching' ||
          (options.conflictMode === 'update_demo_only' && isSameAsDemoCategory(existing));
        if (shouldUpdate) {
          const idx = nextCategories.findIndex((c) => c.id === incoming.id);
          if (idx !== -1) nextCategories[idx] = incoming;
          catMap.set(incoming.id, incoming);
          categoriesToWrite.push(incoming);
          categoriesUpdated++;
        } else {
          categoriesSkipped++;
        }
      }
    }
  }

  // Products (NEVER delete any existing products)
  const prodMap = new Map(currentData.products.map((p) => [p.id, p]));
  const nextProducts = [...currentData.products];
  const productsToWrite: Product[] = [];
  let productsAdded = 0;
  let productsUpdated = 0;
  let productsSkipped = 0;

  if (options.includeProducts) {
    const newProductsToPrepend: Product[] = [];
    for (const incoming of analysis.validProducts) {
      const existing = prodMap.get(incoming.id);
      if (!existing) {
        newProductsToPrepend.push(incoming);
        prodMap.set(incoming.id, incoming);
        productsToWrite.push(incoming);
        productsAdded++;
      } else {
        const shouldUpdate =
          options.conflictMode === 'update_matching' ||
          (options.conflictMode === 'update_demo_only' && isSameAsDemoProduct(existing));
        if (shouldUpdate) {
          const idx = nextProducts.findIndex((p) => p.id === incoming.id);
          if (idx !== -1) nextProducts[idx] = incoming;
          prodMap.set(incoming.id, incoming);
          productsToWrite.push(incoming);
          productsUpdated++;
        } else {
          productsSkipped++;
        }
      }
    }
    if (newProductsToPrepend.length > 0) {
      nextProducts.push(...newProductsToPrepend);
    }
    nextProducts.sort((a, b) => (a.sortOrder ?? 99999) - (b.sortOrder ?? 99999));
  }

  // Order Forms (NEVER delete existing forms)
  const formMap = new Map(currentData.orderForms.map((f) => [f.id, f]));
  const nextOrderForms = [...currentData.orderForms];
  const orderFormsToWrite: OrderFormTemplate[] = [];
  let orderFormsAdded = 0;
  let orderFormsUpdated = 0;
  let orderFormsSkipped = 0;

  if (options.includeOrderForms) {
    for (const incoming of analysis.validOrderForms) {
      const existing = formMap.get(incoming.id);
      if (!existing) {
        nextOrderForms.push(incoming);
        formMap.set(incoming.id, incoming);
        orderFormsToWrite.push(incoming);
        orderFormsAdded++;
      } else {
        const shouldUpdate =
          options.conflictMode === 'update_matching' ||
          (options.conflictMode === 'update_demo_only' && isSameAsDemoOrderForm(existing));
        if (shouldUpdate) {
          const idx = nextOrderForms.findIndex((f) => f.id === incoming.id);
          if (idx !== -1) nextOrderForms[idx] = incoming;
          formMap.set(incoming.id, incoming);
          orderFormsToWrite.push(incoming);
          orderFormsUpdated++;
        } else {
          orderFormsSkipped++;
        }
      }
    }
  }

  // Store Settings (Notices, Banners, Payment Numbers, Featured IDs)
  let nextSettings = currentData.settings;
  let settingsToWrite: StoreSettings | null = null;
  let settingsUpdated = false;
  if (options.includeSettings && analysis.validSettings) {
    nextSettings = analysis.validSettings;
    settingsToWrite = analysis.validSettings;
    settingsUpdated = true;
  }

  return {
    nextCategories,
    nextProducts,
    nextSettings,
    nextOrderForms,
    categoriesToWrite,
    productsToWrite,
    orderFormsToWrite,
    settingsToWrite,
    summary: {
      categoriesAdded,
      categoriesUpdated,
      categoriesSkipped,
      productsAdded,
      productsUpdated,
      productsSkipped,
      orderFormsAdded,
      orderFormsUpdated,
      orderFormsSkipped,
      settingsUpdated,
      rejectedCount: analysis.rejectedRecords.length,
    },
  };
}
