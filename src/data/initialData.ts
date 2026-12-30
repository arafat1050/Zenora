import { Category, Product, Order, StoreSettings } from '../types';
import heroSlide1 from '../assets/images/hero_slide_signature_1795338803383.jpg';
import heroSlide2 from '../assets/images/hero_slide_apparel_1795338788926.jpg';
import heroSlide3 from '../assets/images/hero_slide_digital_1795338788893.jpg';
import heroSlide4 from '../assets/images/hero_slide_art_1795338789231.jpg';
import heroSlide5 from '../assets/images/hero_slide_lifestyle_1795338788921.jpg';
import apparelImg from '../assets/images/product_apparel_collection_1794492793627.jpg';
import digitalImg from '../assets/images/product_digital_tools_1794492794609.jpg';
import artImg from '../assets/images/product_art_typography_1794492794763.jpg';

export const EXPLORE_LOGO = `${import.meta.env.BASE_URL}assets/aistudio/file_00000000716882119adf4004f3b63022_55d452ea.png`;
export const ZENORA_LOGO = `${import.meta.env.BASE_URL}assets/aistudio/file_00000000f58091f9ab189496a05bfaf2_f6fc2881.png`;
export const DEFAULT_HERO_SLIDES: string[] = [
  heroSlide1,
  heroSlide2,
  heroSlide3,
  heroSlide4,
  heroSlide5,
];
export const HERO_IMAGE = heroSlide1;
export const APPAREL_IMAGE = apparelImg;
export const DIGITAL_IMAGE = digitalImg;
export const ART_IMAGE = artImg;

const BUNDLED_IMAGE_MAP: Record<string, string> = {
  'hero_slide_signature_1795338803383.jpg': heroSlide1,
  'hero_slide_apparel_1795338788926.jpg': heroSlide2,
  'hero_slide_digital_1795338788893.jpg': heroSlide3,
  'hero_slide_art_1795338789231.jpg': heroSlide4,
  'hero_slide_lifestyle_1795338788921.jpg': heroSlide5,
  'product_apparel_collection_1794492793627.jpg': apparelImg,
  'product_digital_tools_1794492794609.jpg': digitalImg,
  'product_art_typography_1794492794763.jpg': artImg,
};

/**
 * Resolves legacy Vite dev-mode asset paths (e.g. /src/assets/images/...) saved in Firestore
 * or localStorage backups to their real bundled URLs so images never 404 in production builds.
 */
export function resolveBundledImageUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  const match = trimmed.match(/^(?:\.\/|\/)?src\/assets\/images\/([^/?#]+)$/i);
  if (match?.[1] && BUNDLED_IMAGE_MAP[match[1]]) {
    return BUNDLED_IMAGE_MAP[match[1]];
  }
  return url;
}

export function normalizeProductImages(product: Product): Product {
  const resolved = resolveBundledImageUrl(product.image);
  return resolved === product.image ? product : { ...product, image: resolved };
}

export function normalizeCategoryImages(category: Category): Category {
  if (!category.image) return category;
  const resolved = resolveBundledImageUrl(category.image);
  return resolved === category.image ? category : { ...category, image: resolved };
}

export function normalizeSettingsImages(settings: StoreSettings): StoreSettings {
  const nextHeroBg = settings.heroBackgroundImage
    ? resolveBundledImageUrl(settings.heroBackgroundImage)
    : settings.heroBackgroundImage;
  const nextSlides = settings.heroSlides
    ? settings.heroSlides.map((s) => resolveBundledImageUrl(s))
    : settings.heroSlides;
  const bgChanged = nextHeroBg !== settings.heroBackgroundImage;
  const slidesChanged =
    Boolean(nextSlides && settings.heroSlides) &&
    nextSlides!.some((s, idx) => s !== settings.heroSlides![idx]);
  if (!bgChanged && !slidesChanged) return settings;
  return {
    ...settings,
    ...(bgChanged ? { heroBackgroundImage: nextHeroBg } : {}),
    ...(slidesChanged ? { heroSlides: nextSlides } : {}),
  };
}

export const REMOVED_CATEGORY_IDS = new Set([
  'digital',
  'recharge',
  'mobile-recharge',
  'smm',
  'subscription',
  'topup',
  'freefire',
  'gaming',
]);

export const REMOVED_FORM_IDS = new Set([
  'form-default-digital',
  'form-template-smm',
  'form-template-recharge',
  'form-template-freefire',
]);

export const INITIAL_SETTINGS: StoreSettings = {
  showNoticeBox: true,
  noticeBoxTitle: 'অফিসিয়াল আপডেট ও জরুরি নোটিশ',
  noticeBoxMessage: 'ZENORA-এ আপনাকে স্বাগতম! আমাদের সকল পণ্য ১০০% মানসম্মত ও জেনুইন। সারা বাংলাদেশে হোম ডেলিভারি ক্যাশ অন ডেলিভারিতে উপলব্ধ।',
  bkashNumber: '01799-882244',
  nagadNumber: '01899-773311',
  rocketNumber: '01799-882244-8',
  supportPhone: '+880 1799-882244',
  supportWhatsApp: 'https://wa.me/8801799882244',
};

export const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'physical',
    name: 'সাধারণ প্রোডাক্ট',
    nameEn: 'General & Apparel',
    subtitle: 'প্রিমিয়াম টি-শার্ট, জুতা ও এক্সেসরিজ',
    description: 'উচ্চমানের কটন টি-শার্ট, আরামদায়ক ফ্যাশনেবল স্নিকার্স এবং আধুনিক লাইফস্টাইল এক্সেসরিজ।',
    iconName: 'ShoppingBag',
    accentColor: '#38bdf8',
    subCategories: [
      { id: 'all', name: 'সকল প্রোডাক্ট' },
      { id: 'tshirt', name: 'টি-শার্ট' },
      { id: 'shoes', name: 'জুতা ও স্নিকার্স' },
      { id: 'accessories', name: 'এক্সেসরিজ' },
    ],
  },
  {
    id: 'art',
    name: 'ছবি ও টাইপোগ্রাফি',
    nameEn: 'Art & Typography',
    subtitle: 'ফ্রেমড বাংলা ক্যালিগ্রাফি ও কাস্টম ওয়াল আর্ট',
    description: 'হস্তশিল্পীর শৈল্পিক ছোঁয়ায় তৈরি বাংলা উক্তি, মিনিমালিস্ট ফটোগ্রাফি এবং কাস্টম ওয়াল ডেকোর।',
    iconName: 'Palette',
    accentColor: '#fbbf24',
    subCategories: [
      { id: 'all', name: 'সকল আর্ট' },
      { id: 'bangla_quote', name: 'বাংলা ক্যালিগ্রাফি ও উক্তি' },
      { id: 'minimalist', name: 'মিনিমালিস্ট ও জ্যামিতিক' },
      { id: 'nature', name: 'ফটোগ্রাফি ও প্রকৃতি' },
    ],
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  // --- Physical Products ---
  {
    id: 'prod-p1',
    title: 'প্রিমিয়াম হেভিওয়েট ড্রপ-শোল্ডার টি-শার্ট',
    englishTitle: 'Heavyweight Minimal Drop-Shoulder Tee',
    categoryId: 'physical',
    categoryName: 'সাধারণ প্রোডাক্ট',
    price: 1150,
    originalPrice: 1450,
    image: APPAREL_IMAGE,
    badge: 'বেস্টসেলার',
    description: '২৪০ জিএসএম ১০০% কম্বড কটন দিয়ে তৈরি ওভারসাইজড রিল্যাক্সড ফিট ব্ল্যাক টি-শার্ট। যেকোনো ক্যাজুয়াল আউটিংয়ে অতুলনীয় আরাম ও দীর্ঘস্থায়ী ফেব্রিক।',
    features: ['২৪০ GSM প্রিমিয়াম কটন', 'প্রি-শ্রাঙ্ক ফেব্রিক (ধোয়ায় ছোট হবে না)', 'ডাবল স্টিচ নেকলাইন', 'বায়ো-ওয়াশ ফিনিশ'],
    inStock: true,
    rating: 4.9,
    reviewsCount: 84,
    physicalData: {
      availableSizes: ['S (চেস্ট ৩৮")', 'M (চেস্ট ৪০")', 'L (চেস্ট ৪২")', 'XL (চেস্ট ৪৪")', 'XXL (চেস্ট ৪৬")'],
      availableColors: [
        { name: 'জেট ব্ল্যাক', hex: '#111111' },
        { name: 'অফ হোয়াইট', hex: '#f4f4f5' },
        { name: 'অলিভ গ্রিন', hex: '#3f4f3c' },
        { name: 'চারকোল গ্রে', hex: '#27272a' },
      ],
      subCategory: 'tshirt',
    },
  },
  {
    id: 'prod-p2',
    title: 'মিনিমালিস্ট আরবান লেদার স্নিকার্স',
    englishTitle: 'Urban Monochrome Minimal Sneakers',
    categoryId: 'physical',
    categoryName: 'সাধারণ প্রোডাক্ট',
    price: 3450,
    originalPrice: 4200,
    image: APPAREL_IMAGE,
    badge: 'এক্সক্লুসিভ',
    description: 'প্রিমিয়াম সিন্থেটিক মাইক্রোফাইবার লেদার ও কুশনড অর্থোলাইট ইনসোলের স্নিকার্স। সারাদিন হাঁটাচলাতেও আরাম নিশ্চিত করে।',
    features: ['অ্যান্টি-স্লিপ রাবার সোল', 'অর্থোপেডিক কুশনিং ইনসোল', 'ওয়াটার-রেসিস্ট্যান্ট ফিনিশ', 'লাইটওয়েট আর্কিটেকচার'],
    inStock: true,
    rating: 4.8,
    reviewsCount: 42,
    physicalData: {
      availableSizes: ['সাইজ ৪০ (ইউকে ৬)', 'সাইজ ৪১ (ইউকে ৭)', 'সাইজ ৪২ (ইউকে ৮)', 'সাইজ ৪৩ (ইউকে ৯)', 'সাইজ ৪৪ (ইউকে ১০)'],
      availableColors: [
        { name: 'পিওর ক্রিস্প হোয়াইট', hex: '#fdfdfd' },
        { name: 'ম্যাট ব্ল্যাক মোনোকিত', hex: '#18181b' },
      ],
      subCategory: 'shoes',
    },
  },
  {
    id: 'prod-p3',
    title: 'জেনুইন লেদার স্লিম মিনিমাল ওয়ালেট',
    englishTitle: 'Handcrafted Slim Bifold Leather Wallet',
    categoryId: 'physical',
    categoryName: 'সাধারণ প্রোডাক্ট',
    price: 1250,
    originalPrice: 1600,
    image: APPAREL_IMAGE,
    badge: 'হ্যান্ডক্রাফটেড',
    description: '১০০% জেনুইন ক্রাফট লেদারে তৈরি স্লিম কার্ডহোল্ডার ও মানিব্যাগ। পকেটে কোনো ভারী ভাব তৈরি করে না এবং আরএফআইডি প্রোটেকশন যুক্ত।',
    features: ['৮টি কার্ড স্লট ও ক্যাশ কম্পার্টমেন্ট', 'RFID ব্লকিং সিকিউরিটি', 'হাতে বোনা সুতা ও টেকসই ফিনিশ', 'কমপ্যাক্ট ৭ মিমি স্লিম প্রোফাইল'],
    inStock: true,
    rating: 4.9,
    reviewsCount: 63,
    physicalData: {
      availableSizes: ['স্ট্যান্ডার্ড স্লিম (১০.৫ x ৭.৫ সেমি)'],
      availableColors: [
        { name: 'ট্যান ব্রাউন', hex: '#854d0e' },
        { name: 'ক্লাসিক ব্ল্যাক', hex: '#09090b' },
        { name: 'ডার্ক কফি', hex: '#451a03' },
      ],
      subCategory: 'accessories',
    },
  },
  {
    id: 'prod-p4',
    title: 'মিনিমালিস্ট ওয়েকফিল্ড ক্রোনো ওয়াচ',
    englishTitle: 'Wakefield Matte Chrono Watch',
    categoryId: 'physical',
    categoryName: 'সাধারণ প্রোডাক্ট',
    price: 2850,
    originalPrice: 3500,
    image: APPAREL_IMAGE,
    badge: 'নিউ অ্যারাইভাল',
    description: 'স্যাফায়ার কোটেড গ্লাস এবং জাপানিজ কোয়ার্টজ মুভমেন্ট যুক্ত লাক্সারি মিনিমালিস্ট ব্ল্যাক রিস্টওয়াচ।',
    features: ['৩ ATM ওয়াটার রেজিস্ট্যান্স', 'জাপানিজ মিয়োটা মুভমেন্ট', 'প্রিমিয়াম মেশ স্ট্র্যাপ', 'স্ক্র্যাচ-রেজিস্ট্যান্ট গ্লাস'],
    inStock: true,
    rating: 4.7,
    reviewsCount: 29,
    physicalData: {
      availableSizes: ['৪০ মিমি ডায়াল (ইউনিসেক্স)'],
      availableColors: [
        { name: 'অল ব্ল্যাক স্টিল', hex: '#18181b' },
        { name: 'সিলভার মেশ', hex: '#e4e4e7' },
      ],
      subCategory: 'accessories',
    },
  },
  {
    id: 'prod-p5',
    title: 'সিগনেচার আর্ট এমব্রয়ডারিড হুডি',
    englishTitle: 'Signature Heavyweight Minimal Hoodie',
    categoryId: 'physical',
    categoryName: 'সাধারণ প্রোডাক্ট',
    price: 2150,
    originalPrice: 2600,
    image: APPAREL_IMAGE,
    badge: 'উইন্টার ড্রপ',
    description: '৩২০ জিএসএম ফ্লিস কটনে তৈরি অত্যন্ত নরম ও উষ্ণ হুডি। মিনিমালিস্ট এমব্রয়ডারিড ডিজাইন যা প্রতিদিনের ব্যবহারের জন্য নিখুঁত।',
    features: ['৩২০ GSM হেভিওয়েট ফ্লিস কটন', 'ক্যাঙ্গারু পকেট', 'ডাবল লেয়ার হুড ক্যাপ', 'প্রিমিয়াম ড্রস্ট্রিং'],
    inStock: true,
    rating: 4.8,
    reviewsCount: 51,
    physicalData: {
      availableSizes: ['M (চেস্ট ৪২")', 'L (চেস্ট ৪৪")', 'XL (চেস্ট ৪৬")', 'XXL (চেস্ট ৪৮")'],
      availableColors: [
        { name: 'চারকোল গ্রে', hex: '#27272a' },
        { name: 'সফট বেইজ', hex: '#d4d4d8' },
        { name: 'মিডনাইট ব্ল্যাক', hex: '#09090b' },
      ],
      subCategory: 'tshirt',
    },
  },

  // --- Art & Typography Products ---
  {
    id: 'prod-a1',
    title: 'মিনিমালিস্ট বাংলা টাইপোগ্রাফি: "আলোর পথে"',
    englishTitle: '"Alor Pothe" Handcrafted Bangla Typography Print',
    categoryId: 'art',
    categoryName: 'ছবি ও টাইপোগ্রাফি',
    price: 850,
    originalPrice: 1200,
    image: ART_IMAGE,
    badge: 'মাস্টারপিস',
    description: '"আলোর পথে - স্বপ্নের দেশে, শান্তির বাতাসে, হৃদয় যেখানে শান্ত থাকে।" মার্জিত বাংলা টাইপোগ্রাফি ও ফাইন আর্ট পেপার ফ্রেম। বসার ঘর বা স্টাডি টেবিলের নান্দনিকতা বহুগুণ বাড়িয়ে তোলে।',
    features: [
      '৩০০ GSM মিউজিয়াম-গ্রেড আর্ট পেপার প্রিন্ট',
      'ম্যাট ফিনিশ গ্লাস ও টেকসই ফাইবার উড ফ্রেম',
      'হাই-রেজুলিউশন অরিজিনাল ভেক্টর ড্রাফট',
      'দেয়ালে ঝুলানোর জন্য প্রি-ইনস্টলড ক্লিপ্স',
    ],
    inStock: true,
    rating: 4.9,
    reviewsCount: 38,
    artData: {
      subCategory: 'bangla_quote',
      allowCustomQuote: true,
      printFormats: [
        { id: 'framed', name: 'প্রিমিয়াম ফ্রেমড ক্যানভাস আর্ট', priceAdd: 0, description: 'গ্লাস ও ফাইবারউড ফ্রেমসহ সম্পূর্ণ দেয়াল আর্ট' },
        { id: 'matte_poster', name: 'রোলড ম্যাট পেপার পোস্টার (ফ্রেম ছাড়া)', priceAdd: -250, description: 'উচ্চমানের ৩০০ GSM ম্যাট আর্ট পেপার' },
        { id: 'acrylic_glass', name: 'লাক্সারি অ্যাক্রিলিক গ্লাস প্রিন্ট', priceAdd: 650, description: '৪ মিমি আল্ট্রা-ক্লিয়ার অ্যাক্রিলিক গ্লোসি ফিনিশ' },
        { id: 'digital_file', name: 'ডিজিটাল হাই-রেস ফাইল ডাউনলোড (PDF/TIFF)', priceAdd: -450, description: 'তাত্ক্ষণিক ইমেইল ডেলিভারি, নিজেই প্রিন্ট করতে পারবেন' },
      ],
      frameSizes: [
        { id: 'a4', name: 'A4 সাইজ', dimensions: '৮.৩ x ১১.৭ ইঞ্চি', priceAdd: 0 },
        { id: 'a3', name: 'A3 সাইজ (জনপ্রিয়)', dimensions: '১১.৭ x ১৬.৫ ইঞ্চি', priceAdd: 400 },
        { id: 'poster_large', name: 'লার্জ ডাইমেনশন', dimensions: '১২ x ১৮ ইঞ্চি', priceAdd: 650 },
        { id: 'gallery_size', name: 'গ্যালারি সাইজ', dimensions: '১৮ x ২৪ ইঞ্চি', priceAdd: 1200 },
      ],
      frameColors: [
        { name: 'ম্যাট ব্ল্যাক ফ্রেম', hex: '#18181b' },
        { name: 'ন্যাচারাল ওক উড কাঠ', hex: '#b45309' },
        { name: 'স্নো হোয়াইট বর্ডার', hex: '#f4f4f5' },
        { name: 'লাক্সারি মেটালিক গোল্ড', hex: '#d97706' },
      ],
    },
  },
  {
    id: 'prod-a2',
    title: 'আধুনিক ক্যালিগ্রাফি আর্ট: "শান্তির নীড়"',
    englishTitle: '"Shantir Neer" Minimal Modern Typography',
    categoryId: 'art',
    categoryName: 'ছবি ও টাইপোগ্রাফি',
    price: 950,
    originalPrice: 1350,
    image: ART_IMAGE,
    badge: 'স্পেশাল এডিশন',
    description: 'শান্ত ও স্নিগ্ধ কালার প্যালেটে বাংলা ক্যালিগ্রাফি ফ্রেম। আপনার ঘরের দেয়ালে আনবে এক শান্তিময় আভিজাত্য।',
    features: [
      'অরিজিনাল আর্টিস্ট ক্যালিগ্রাফি স্ট্রোক',
      'আল্ট্রা-এইচডি পিগমেন্ট কালার প্রিন্ট (৫০ বছরেও রঙ নষ্ট হবে না)',
      'সহজে দেয়ালে ঝুলানো যায়',
      'উপহার দেওয়ার জন্য প্রিমিয়াম গিফট বক্স প্যাকিং',
    ],
    inStock: true,
    rating: 5.0,
    reviewsCount: 27,
    artData: {
      subCategory: 'bangla_quote',
      allowCustomQuote: true,
      printFormats: [
        { id: 'framed', name: 'প্রিমিয়াম ফ্রেমড ক্যানভাস আর্ট', priceAdd: 0, description: 'গ্লাস ও ফাইবারউড ফ্রেমসহ সম্পূর্ণ দেয়াল আর্ট' },
        { id: 'matte_poster', name: 'রোলড ম্যাট পেপার পোস্টার', priceAdd: -250, description: '৩০০ GSM আর্ট পেপার' },
        { id: 'acrylic_glass', name: 'লাক্সারি অ্যাক্রিলিক গ্লাস প্রিন্ট', priceAdd: 650, description: 'গ্লসি লাক্সারি লুক' },
        { id: 'digital_file', name: 'ডিজিটাল হাই-রেস ফাইল ডাউনলোড', priceAdd: -450, description: 'তাত্ক্ষণিক ইমেইল ডেলিভারি' },
      ],
      frameSizes: [
        { id: 'a4', name: 'A4 সাইজ', dimensions: '৮.৩ x ১১.৭ ইঞ্চি', priceAdd: 0 },
        { id: 'a3', name: 'A3 সাইজ (জনপ্রিয়)', dimensions: '১১.৭ x ১৬.৫ ইঞ্চি', priceAdd: 400 },
        { id: 'poster_large', name: 'লার্জ ডাইমেনশন', dimensions: '১২ x ১৮ ইঞ্চি', priceAdd: 650 },
      ],
      frameColors: [
        { name: 'ম্যাট ব্ল্যাক ফ্রেম', hex: '#18181b' },
        { name: 'ন্যাচারাল ওক উড কাঠ', hex: '#b45309' },
        { name: 'লাক্সারি গোল্ড বর্ডার', hex: '#d97706' },
      ],
    },
  },
  {
    id: 'prod-a3',
    title: 'কাস্টম নেম ও কোট টাইপোগ্রাফি ফ্রেম (আপনার পছন্দের লেখা)',
    englishTitle: 'Custom Personalized Name & Quote Framed Artwork',
    categoryId: 'art',
    categoryName: 'ছবি ও টাইপোগ্রাফি',
    price: 1100,
    originalPrice: 1500,
    image: ART_IMAGE,
    badge: 'কাস্টমাইজড',
    description: 'আপনার নিজের প্রিয় কোনো কবিতা, প্রিয়জনের নাম, শুভকামনা বা পছন্দের বাংলা উক্তি দিয়ে তৈরি করে নিন নিজস্ব অনন্য ফ্রেমড আর্ট। আমাদের শিল্পী আপনার লেখার অনুপাতে সুন্দর কম্পোজিশন সাজিয়ে তৈরি করবেন।',
    features: [
      'আপনার পছন্দসই বাংলা/ইংরেজি টেক্সট কাস্টমাইজেশন',
      'প্রিন্ট করার আগে হোয়াটসঅ্যাপে ড্রাফট প্রিভিউ দেখানো হয়',
      'প্রিমিয়াম মিউজিয়াম কোয়ালিটি প্রিন্ট ও ফ্রেম',
      'বিয়ে, জন্মদিন বা বার্ষিকীর জন্য শ্রেষ্ঠ উপহার',
    ],
    inStock: true,
    rating: 4.9,
    reviewsCount: 56,
    artData: {
      subCategory: 'bangla_quote',
      allowCustomQuote: true,
      printFormats: [
        { id: 'framed', name: 'প্রিমিয়াম ফ্রেমড ক্যানভাস আর্ট', priceAdd: 0, description: 'সম্পূর্ণ ফ্রেমযুক্ত রেডি-টু-হ্যাং দেয়াল আর্ট' },
        { id: 'matte_poster', name: 'রোলড ম্যাট পেপার পোস্টার', priceAdd: -300, description: 'আর্ট পেপার প্রিন্ট' },
        { id: 'digital_file', name: 'কাস্টম ডিজিটাল ভেক্টর ও পিডিএফ', priceAdd: -500, description: 'ইমেইলে প্রিন্ট-রেডি ফাইল' },
      ],
      frameSizes: [
        { id: 'a4', name: 'A4 সাইজ', dimensions: '৮.৩ x ১১.৭ ইঞ্চি', priceAdd: 0 },
        { id: 'a3', name: 'A3 সাইজ (বেস্টসেলার)', dimensions: '১১.৭ x ১৬.৫ ইঞ্চি', priceAdd: 450 },
        { id: 'poster_large', name: '১২ x ১৮ ইঞ্চি স্পেশাল', dimensions: '১২ x ১৮ ইঞ্চি', priceAdd: 750 },
      ],
      frameColors: [
        { name: 'ম্যাট ব্ল্যাক ফ্রেম', hex: '#18181b' },
        { name: 'স্নো হোয়াইট বর্ডার', hex: '#f4f4f5' },
        { name: 'লাক্সারি গোল্ড', hex: '#d97706' },
      ],
    },
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'EXP-89018',
    orderDate: '২০২৬-১১-১১',
    categoryType: 'physical',
    productTitle: 'প্রিমিয়াম হেভিওয়েট ড্রপ-শোল্ডার টি-শার্ট',
    productId: 'prod-p1',
    totalAmount: 1220,
    status: 'Shipped',
    customerName: 'রাফিদ হাসান',
    mobileNumber: '01898765432',
    paymentMethod: 'Cash on Delivery',
    size: 'L (চেস্ট ৪২")',
    color: 'জেট ব্ল্যাক',
    quantity: 1,
    deliveryArea: 'Inside Dhaka',
    deliveryFee: 70,
    deliveryAddress: 'বাড়ি #২৪, রোড #৭, সেক্টর #৩, উত্তরা, ঢাকা-১২৩০',
    additionalNote: 'বিকাল ৫টার পর ডেলিভারি দিলে ভালো হয়।',
  },
  {
    id: 'EXP-88994',
    orderDate: '২০২৬-১১-১০',
    categoryType: 'art',
    productTitle: 'মিনিমালিস্ট বাংলা টাইপোগ্রাফি: "আলোর পথে"',
    productId: 'prod-a1',
    totalAmount: 1250,
    status: 'Completed',
    customerName: 'নুসরাত জাহান',
    mobileNumber: '01911223344',
    paymentMethod: 'Nagad',
    transactionId: 'NAG78643291',
    printFormat: 'প্রিমিয়াম ফ্রেমড ক্যানভাস আর্ট',
    frameSize: 'A3 সাইজ (জনপ্রিয়)',
    frameColor: 'ম্যাট ব্ল্যাক ফ্রেম',
    customTypographyText: 'স্বপ্নের সীমানা পেরিয়ে আলো আসুক নতুন ভোরে।',
    deliveryAddress: 'ধানমন্ডি ২৭, ঢাকা',
  },
];
