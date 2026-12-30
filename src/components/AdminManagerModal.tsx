import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  FolderPlus,
  PackagePlus,
  ListOrdered,
  CheckCircle2,
  Trash2,
  ExternalLink,
  Settings,
  Image as ImageIcon,
  Save,
  LogOut,
  ShieldCheck,
  Sliders,
  ArrowUp,
  ArrowDown,
  Pencil,
  RotateCcw,
  Download,
  Loader2,
  Wand2,
  Link2,
  Copy,
  Check,
  RefreshCw,
  Database,
} from 'lucide-react';
import { Category, Product, Order, OrderStatus, StoreSettings, OrderFormTemplate, ProductType } from '../types';
import { APPAREL_IMAGE, DEFAULT_HERO_SLIDES, HERO_IMAGE } from '../data/initialData';
import { generateOrderInvoicePdf } from '../utils/orderPdfGenerator';
import { AdminOrderFormBuilder } from './AdminOrderFormBuilder';
import { AdminDataMigrationPanel, ImportApplyPayload, ImportApplyResult } from './AdminDataMigrationPanel';
import { generateUniqueProductId, getProductShareUrl, copyTextToClipboard } from '../utils/productLink';

interface AdminManagerModalProps {
  categories: Category[];
  products: Product[];
  orders: Order[];
  settings: StoreSettings;
  orderForms: OrderFormTemplate[];
  adminEmail: string;
  onClose: () => void;
  onLogout: () => void;
  onAddCategory: (category: Category) => void;
  onUpdateCategory: (category: Category) => void;
  onDeleteCategory: (categoryId: string) => void;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onReorderProducts: (updatedProducts: Product[]) => void;
  onDeleteProduct: (productId: string) => void;
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  onUpdateSettings: (newSettings: StoreSettings) => void;
  onSaveOrderForm: (form: OrderFormTemplate) => void;
  onDeleteOrderForm: (formId: string) => void;
  onResetOrderFormsToDefault: () => void;
  onResetData: () => void;
  onImportData: (payload: ImportApplyPayload) => Promise<ImportApplyResult>;
}

export const AdminManagerModal: React.FC<AdminManagerModalProps> = ({
  categories,
  products,
  orders,
  settings,
  orderForms,
  adminEmail,
  onClose,
  onLogout,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onAddProduct,
  onUpdateProduct,
  onReorderProducts,
  onDeleteProduct,
  onUpdateOrderStatus,
  onUpdateSettings,
  onSaveOrderForm,
  onDeleteOrderForm,
  onResetOrderFormsToDefault,
  onResetData,
  onImportData,
}) => {
  const [activeTab, setActiveTab] = useState<'settings' | 'slider-hero' | 'categories' | 'products' | 'form-builder' | 'orders' | 'migration'>('settings');

  // Store Settings Form State
  const [showNotice, setShowNotice] = useState(settings.showNoticeBox ?? true);
  const [noticeTitle, setNoticeTitle] = useState(settings.noticeBoxTitle || 'অফিসিয়াল আপডেট ও জরুরি নোটিশ');
  const [noticeMsg, setNoticeMsg] = useState(settings.noticeBoxMessage || '');
  const [bkashNum, setBkashNum] = useState(settings.bkashNumber);
  const [nagadNum, setNagadNum] = useState(settings.nagadNumber);
  const [rocketNum, setRocketNum] = useState(settings.rocketNumber);
  const [phone, setPhone] = useState(settings.supportPhone);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // 16:9 Top Slider (5 Slides) & Featured Carousel Customization State
  const [heroSlideUrls, setHeroSlideUrls] = useState<string[]>(() =>
    DEFAULT_HERO_SLIDES.map((_, idx) => {
      const saved = settings.heroSlides?.[idx];
      if (saved) return saved;
      if (idx === 0 && settings.heroBackgroundImage) return settings.heroBackgroundImage;
      return '';
    })
  );
  const [heroSlideErrors, setHeroSlideErrors] = useState<Record<number, boolean>>({});
  const [heroSaved, setHeroSaved] = useState(false);
  const [draftFeaturedIds, setDraftFeaturedIds] = useState<string[]>(() =>
    settings.featuredProductIds && settings.featuredProductIds.length > 0
      ? settings.featuredProductIds
      : products.slice(0, 6).map((p) => p.id)
  );
  const [selectedAddSliderProdId, setSelectedAddSliderProdId] = useState('');
  const [sliderSaved, setSliderSaved] = useState(false);
  const [sliderCatFilterId, setSliderCatFilterId] = useState(categories[0]?.id || 'physical');
  const [catSliderSaved, setCatSliderSaved] = useState(false);

  // Category Create / Edit Form State (including Subcategories & Category Image)
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catSubtitle, setCatSubtitle] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImageUrl, setCatImageUrl] = useState('');
  const [catImageError, setCatImageError] = useState(false);
  const [catSubItems, setCatSubItems] = useState<{ id: string; name: string }[]>([
    { id: 'all', name: 'সকল প্রোডাক্ট' },
    { id: 'sub-1', name: 'সাব ১' },
    { id: 'sub-2', name: 'সাব ২' },
  ]);
  const [newSubCatName, setNewSubCatName] = useState('');
  const [catSuccess, setCatSuccess] = useState<string | null>(null);

  // Product Create / Edit Form State (Strictly using PostImages.org direct link + Rich Auto-Map Specs)
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [draftProductId, setDraftProductId] = useState<string>(() =>
    generateUniqueProductId(products.map((p) => p.id))
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lastCreatedShare, setLastCreatedShare] = useState<{ id: string; title: string; url: string } | null>(null);
  const [prodTitle, setProdTitle] = useState('');
  const [prodEnglishTitle, setProdEnglishTitle] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState(categories[0]?.id || 'physical');
  const [prodSubCategoryId, setProdSubCategoryId] = useState('');
  const [prodType, setProdType] = useState<ProductType>('physical');
  const [prodPrice, setProdPrice] = useState<number>(1200);
  const [prodOriginalPrice, setProdOriginalPrice] = useState<number>(1500);
  const [prodDesc, setProdDesc] = useState('');
  const [prodBadge, setProdBadge] = useState('নতুন কালেকশন');
  const [prodInStock, setProdInStock] = useState(true);
  const [postImageUrl, setPostImageUrl] = useState('');
  const [prodPackageDetails, setProdPackageDetails] = useState('');
  const [prodDuration, setProdDuration] = useState('');
  const [prodVariantsCsv, setProdVariantsCsv] = useState('');

  // Physical spec inputs
  const [physSizesCsv, setPhysSizesCsv] = useState('M, L, XL, XXL');
  const [physColorsCsv, setPhysColorsCsv] = useState('জেট ব্ল্যাক, নেভি ব্লু, অফ হোয়াইট');
  const [physModelsCsv, setPhysModelsCsv] = useState('');

  // Digital / Subscription spec inputs
  const [digPlanName, setDigPlanName] = useState('১ মাস প্রিমিয়াম');
  const [digPlanDuration, setDigPlanDuration] = useState('৩০ দিন');
  const [digAccountTypesCsv, setDigAccountTypesCsv] = useState('পার্সোনাল প্রাইভেট, শেয়ার্ড অ্যাক্সেস');

  // SMM spec inputs
  const [smmServiceName, setSmmServiceName] = useState('');
  const [smmPlatform, setSmmPlatform] = useState('Facebook');
  const [smmServiceType, setSmmServiceType] = useState('Followers / Likes');
  const [smmRatePer1000, setSmmRatePer1000] = useState<number>(120);
  const [smmMinQty, setSmmMinQty] = useState<number>(100);
  const [smmMaxQty, setSmmMaxQty] = useState<number>(50000);
  const [smmDesc, setSmmDesc] = useState('');

  // Mobile Recharge spec inputs
  const [rechOperator, setRechOperator] = useState('Grameenphone');
  const [rechType, setRechType] = useState('Prepaid');
  const [rechAmountsCsv, setRechAmountsCsv] = useState('20, 50, 100, 200, 500');
  const [rechNote, setRechNote] = useState('');

  const [prodSuccess, setProdSuccess] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);
  const [pendingDeleteCatId, setPendingDeleteCatId] = useState<string | null>(null);
  const [pendingDeleteProdId, setPendingDeleteProdId] = useState<string | null>(null);
  const [pendingReset, setPendingReset] = useState(false);
  const [downloadingOrderId, setDownloadingOrderId] = useState<string | null>(null);

  useEffect(() => {
    setShowNotice(settings.showNoticeBox ?? true);
    setNoticeTitle(settings.noticeBoxTitle || 'অফিসিয়াল আপডেট ও জরুরি নোটিশ');
    setNoticeMsg(settings.noticeBoxMessage || '');
    setBkashNum(settings.bkashNumber);
    setNagadNum(settings.nagadNumber);
    setRocketNum(settings.rocketNumber);
    setPhone(settings.supportPhone);
    setHeroSlideUrls(
      DEFAULT_HERO_SLIDES.map((_, idx) => {
        const saved = settings.heroSlides?.[idx];
        if (saved) return saved;
        if (idx === 0 && settings.heroBackgroundImage) return settings.heroBackgroundImage;
        return '';
      })
    );
    setHeroSlideErrors({});
    if (settings.featuredProductIds && settings.featuredProductIds.length > 0) {
      setDraftFeaturedIds(settings.featuredProductIds);
    }
  }, [settings]);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === prodCategoryId)) {
      setProdCategoryId(categories[0].id);
    }
    if (categories.length > 0 && !categories.some((c) => c.id === sliderCatFilterId)) {
      setSliderCatFilterId(categories[0].id);
    }
  }, [categories, prodCategoryId, sliderCatFilterId]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...settings,
      showNoticeBox: showNotice,
      noticeBoxTitle: noticeTitle,
      noticeBoxMessage: noticeMsg,
      bkashNumber: bkashNum,
      nagadNumber: nagadNum,
      rocketNumber: rocketNum,
      supportPhone: phone,
      supportWhatsApp: `https://wa.me/${phone.replace(/[^0-9]/g, '')}`,
    });
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 3000);
  };

  const handleSaveHeroBackground = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedSlides = heroSlideUrls.map((u) => u.trim());
    onUpdateSettings({
      ...settings,
      heroBackgroundImage: normalizedSlides[0] || '',
      heroSlides: normalizedSlides,
    });
    setHeroSaved(true);
    setTimeout(() => setHeroSaved(false), 3000);
  };

  const handleResetHeroBackground = () => {
    setHeroSlideUrls(['', '', '', '', '']);
    setHeroSlideErrors({});
    onUpdateSettings({
      ...settings,
      heroBackgroundImage: '',
      heroSlides: [],
    });
    setHeroSaved(true);
    setTimeout(() => setHeroSaved(false), 3000);
  };

  const handleMoveFeaturedItem = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= draftFeaturedIds.length) return;
    const copy = [...draftFeaturedIds];
    [copy[index], copy[targetIdx]] = [copy[targetIdx], copy[index]];
    setDraftFeaturedIds(copy);
  };

  const handleRemoveFeaturedItem = (id: string) => {
    setDraftFeaturedIds((prev) => prev.filter((item) => item !== id));
  };

  const handleAddFeaturedItem = () => {
    if (!selectedAddSliderProdId || draftFeaturedIds.includes(selectedAddSliderProdId)) return;
    setDraftFeaturedIds((prev) => [...prev, selectedAddSliderProdId]);
    setSelectedAddSliderProdId('');
  };

  const handleSaveFeaturedSlider = () => {
    const validIds = draftFeaturedIds.filter((id) => products.some((p) => p.id === id));
    onUpdateSettings({
      ...settings,
      featuredProductIds: validIds,
    });
    setSliderSaved(true);
    setTimeout(() => setSliderSaved(false), 3000);
  };

  const handleResetFeaturedSlider = () => {
    const defaultIds = products.slice(0, 6).map((p) => p.id);
    setDraftFeaturedIds(defaultIds);
    onUpdateSettings({
      ...settings,
      featuredProductIds: [],
    });
    setSliderSaved(true);
    setTimeout(() => setSliderSaved(false), 3000);
  };

  const handleMoveCategoryProduct = (catId: string, index: number, direction: 'up' | 'down') => {
    const catList = products.filter((p) => p.categoryId === catId);
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= catList.length) return;

    const reordered = [...catList];
    [reordered[index], reordered[targetIdx]] = [reordered[targetIdx], reordered[index]];

    const updatedWithOrder = reordered.map((prod, idx) => ({
      ...prod,
      sortOrder: idx + 1,
    }));

    onReorderProducts(updatedWithOrder);
    setCatSliderSaved(true);
    setTimeout(() => setCatSliderSaved(false), 2500);
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCatName('');
    setCatNameEn('');
    setCatSubtitle('');
    setCatDesc('');
    setCatImageUrl('');
    setCatImageError(false);
    setCatSubItems([
      { id: 'all', name: 'সকল প্রোডাক্ট' },
      { id: 'sub-1', name: 'সাব ১' },
      { id: 'sub-2', name: 'সাব ২' },
    ]);
    setNewSubCatName('');
  };

  const handleStartEditCategory = (category: Category) => {
    setEditingCategoryId(category.id);
    setCatName(category.name);
    setCatNameEn(category.nameEn);
    setCatSubtitle(category.subtitle);
    setCatDesc(category.description);
    setCatImageUrl(category.image || '');
    setCatImageError(false);
    const existingSubs = (category.subCategories || []).map((s) => ({ ...s }));
    if (!existingSubs.some((s) => s.id === 'all')) {
      existingSubs.unshift({ id: 'all', name: 'সকল প্রোডাক্ট' });
    }
    setCatSubItems(existingSubs);
    setNewSubCatName('');
    setActiveTab('categories');
    setTimeout(() => {
      document.getElementById('admin-category-form-box')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleAddSubCatItem = () => {
    const trimmed = newSubCatName.trim();
    if (!trimmed) return;
    const rawSlug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    let candidateId = rawSlug && /^[a-z0-9_-]+$/.test(rawSlug) ? rawSlug : `sub_${Date.now().toString(36)}`;
    if (catSubItems.some((s) => s.id === candidateId)) {
      candidateId = `${candidateId}_${Math.floor(100 + Math.random() * 900)}`;
    }
    setCatSubItems((prev) => [...prev, { id: candidateId, name: trimmed }]);
    setNewSubCatName('');
  };

  const handleUpdateSubCatName = (subId: string, nextName: string) => {
    setCatSubItems((prev) =>
      prev.map((s) => (s.id === subId ? { ...s, name: nextName } : s))
    );
  };

  const handleMoveSubCatItem = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (index <= 0 || targetIdx <= 0 || targetIdx >= catSubItems.length) return;
    setCatSubItems((prev) => {
      const next = [...prev];
      [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
      return next;
    });
  };

  const handleRemoveSubCatItem = (subId: string) => {
    if (subId === 'all') return;
    setCatSubItems((prev) => prev.filter((s) => s.id !== subId));
  };

  const handleSubmitCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;

    const cleanedSubs = catSubItems
      .map((s) => ({ id: s.id.trim(), name: s.name.trim() }))
      .filter((s) => s.id && s.name);

    if (!cleanedSubs.some((s) => s.id === 'all')) {
      cleanedSubs.unshift({ id: 'all', name: 'সকল প্রোডাক্ট' });
    }

    const cleanImage = catImageUrl.trim();

    if (editingCategoryId) {
      const existing = categories.find((c) => c.id === editingCategoryId);
      if (existing) {
        const updatedCat: Category = {
          ...existing,
          name: catName.trim(),
          nameEn: catNameEn.trim() || catName.trim(),
          subtitle: catSubtitle.trim() || existing.subtitle,
          description: catDesc.trim() || existing.description,
          image: cleanImage || undefined,
          subCategories: cleanedSubs,
        };
        onUpdateCategory(updatedCat);
        setCatSuccess(`"${updatedCat.name}" ক্যাটাগরি, সাব-ক্যাটাগরি ও ইমেজ সফলভাবে আপডেট হয়েছে!`);
        resetCategoryForm();
        setTimeout(() => setCatSuccess(null), 4000);
        return;
      }
    }

    const newId = `cat-${Date.now()}`;
    const newCat: Category = {
      id: newId,
      name: catName.trim(),
      nameEn: catNameEn.trim() || catName.trim(),
      subtitle: catSubtitle.trim() || 'এক্সক্লুসিভ কালেকশন',
      description: catDesc.trim() || `${catName.trim()} এর প্রিমিয়াম পণ্যের সমাহার।`,
      iconName: 'Package',
      accentColor: '#a855f7',
      image: cleanImage || undefined,
      subCategories: cleanedSubs,
    };

    onAddCategory(newCat);
    setCatSuccess('নতুন ক্যাটাগরি সফলভাবে তৈরি হয়েছে এবং স্লাইডার যুক্ত হয়েছে!');
    resetCategoryForm();
    setTimeout(() => setCatSuccess(null), 4000);
  };

  const handleCopyWithFeedback = async (value: string, key: string) => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setDraftProductId(generateUniqueProductId(products.map((p) => p.id)));
    setProdTitle('');
    setProdEnglishTitle('');
    setProdCategoryId(categories[0]?.id || 'physical');
    setProdSubCategoryId('');
    setProdType('physical');
    setProdPrice(1200);
    setProdOriginalPrice(1500);
    setProdDesc('');
    setProdBadge('নতুন কালেকশন');
    setProdInStock(true);
    setPostImageUrl('');
    setProdPackageDetails('');
    setProdDuration('');
    setProdVariantsCsv('');
    setPhysSizesCsv('M, L, XL, XXL');
    setPhysColorsCsv('জেট ব্ল্যাক, নেভি ব্লু, অফ হোয়াইট');
    setPhysModelsCsv('');
    setDigPlanName('১ মাস প্রিমিয়াম');
    setDigPlanDuration('৩০ দিন');
    setDigAccountTypesCsv('পার্সোনাল প্রাইভেট, শেয়ার্ড অ্যাক্সেস');
    setSmmServiceName('');
    setSmmPlatform('Facebook');
    setSmmServiceType('Followers / Likes');
    setSmmRatePer1000(120);
    setSmmMinQty(100);
    setSmmMaxQty(50000);
    setSmmDesc('');
    setRechOperator('Grameenphone');
    setRechType('Prepaid');
    setRechAmountsCsv('20, 50, 100, 200, 500');
    setRechNote('');
    setImageError(false);
  };

  const handleStartEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setProdTitle(product.title);
    setProdEnglishTitle(product.englishTitle);
    setProdCategoryId(product.categoryId);
    setProdSubCategoryId(product.subCategoryId || '');
    const inferredType: ProductType =
      product.productType ||
      (product.smmData
        ? 'smm'
        : product.rechargeData
        ? 'recharge'
        : product.digitalData
        ? 'digital'
        : product.artData
        ? 'art'
        : product.categoryId === 'digital'
        ? 'digital'
        : product.categoryId === 'art'
        ? 'art'
        : 'physical');
    setProdType(inferredType);
    setProdPrice(product.price);
    setProdOriginalPrice(product.originalPrice || product.price);
    setProdDesc(product.description);
    setProdBadge(product.badge || '');
    setProdInStock(product.inStock);
    setPostImageUrl(product.image.startsWith('http') ? product.image : '');
    setProdPackageDetails(product.packageDetails || '');
    setProdDuration(product.subscriptionDuration || '');
    setProdVariantsCsv((product.availableVariants || []).join(', '));

    setPhysSizesCsv((product.physicalData?.availableSizes || []).join(', '));
    setPhysColorsCsv((product.physicalData?.availableColors || []).map((c) => c.name).join(', '));
    setPhysModelsCsv((product.physicalData?.availableModels || []).join(', '));

    const firstPlan = product.digitalData?.subscriptionPlans?.[0];
    setDigPlanName(firstPlan?.name || '১ মাস প্রিমিয়াম');
    setDigPlanDuration(firstPlan?.duration || product.subscriptionDuration || '৩০ দিন');
    setDigAccountTypesCsv((product.digitalData?.accountTypes || []).join(', '));

    setSmmServiceName(product.smmData?.serviceName || '');
    setSmmPlatform(product.smmData?.platform || 'Facebook');
    setSmmServiceType(product.smmData?.serviceType || 'Followers / Likes');
    setSmmRatePer1000(product.smmData?.ratePer1000 ?? product.price);
    setSmmMinQty(product.smmData?.minQuantity ?? 100);
    setSmmMaxQty(product.smmData?.maxQuantity ?? 50000);
    setSmmDesc(product.smmData?.serviceDescription || '');

    setRechOperator(product.rechargeData?.operator || 'Grameenphone');
    setRechType(product.rechargeData?.rechargeType || 'Prepaid');
    setRechAmountsCsv((product.rechargeData?.amountOptions || [20, 50, 100, 200, 500]).join(', '));
    setRechNote(product.rechargeData?.pricingNote || '');

    setImageError(false);
    setActiveTab('products');
  };

  const handleSubmitProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodTitle.trim()) return;

    const targetCat = categories.find((c) => c.id === prodCategoryId);
    const targetSub = targetCat?.subCategories.find((s) => s.id === prodSubCategoryId);
    const parseCsv = (str: string) =>
      str
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const variantsList = parseCsv(prodVariantsCsv);
    const existing = editingProductId ? products.find((p) => p.id === editingProductId) : undefined;

    const colorPalette = ['#111827', '#1e3a8a', '#f8fafc', '#7c3aed', '#065f46', '#991b1b'];
    const physicalDataPayload =
      prodType === 'physical'
        ? {
            availableSizes: parseCsv(physSizesCsv).length > 0 ? parseCsv(physSizesCsv) : ['Regular'],
            availableColors: (parseCsv(physColorsCsv).length > 0
              ? parseCsv(physColorsCsv)
              : ['Standard']
            ).map((name, i) => ({
              name,
              hex: existing?.physicalData?.availableColors?.[i]?.hex || colorPalette[i % colorPalette.length],
            })),
            availableModels: parseCsv(physModelsCsv),
            subCategory: prodSubCategoryId || existing?.physicalData?.subCategory || 'accessories',
          }
        : existing?.physicalData;

    const digitalDataPayload =
      prodType === 'digital' || prodType === 'subscription'
        ? {
            subscriptionPlans:
              existing?.digitalData?.subscriptionPlans && existing.digitalData.subscriptionPlans.length > 1
                ? existing.digitalData.subscriptionPlans
                : [
                    {
                      id: `plan-${Date.now()}`,
                      name: digPlanName.trim() || 'স্ট্যান্ডার্ড প্ল্যান',
                      duration: digPlanDuration.trim() || prodDuration.trim() || '৩০ দিন',
                      price: Number(prodPrice),
                      billingCycle: digPlanDuration.trim() || 'মাসিক',
                      features: ['১০০% অফিসিয়াল অ্যাক্সেস', 'সাপোর্ট গ্যারান্টি'],
                      isPopular: true,
                    },
                  ],
            accountTypes:
              parseCsv(digAccountTypesCsv).length > 0
                ? parseCsv(digAccountTypesCsv)
                : ['পার্সোনাল প্রাইভেট'],
            subCategory: prodSubCategoryId || existing?.digitalData?.subCategory || 'ai',
            instantDelivery: true,
          }
        : existing?.digitalData;

    const smmDataPayload =
      prodType === 'smm'
        ? {
            serviceName: smmServiceName.trim() || prodTitle.trim(),
            platform: smmPlatform.trim() || 'Social Media',
            serviceType: smmServiceType.trim() || 'Engagement',
            ratePer1000: Number(smmRatePer1000) || Number(prodPrice),
            minQuantity: Math.max(1, Number(smmMinQty) || 100),
            maxQuantity: Math.max(10, Number(smmMaxQty) || 50000),
            serviceDescription: smmDesc.trim() || prodDesc.trim(),
          }
        : existing?.smmData;

    const rechargeAmounts = parseCsv(rechAmountsCsv)
      .map((n) => Number(n))
      .filter((n) => Number.isFinite(n) && n > 0);
    const rechargeDataPayload =
      prodType === 'recharge'
        ? {
            operator: rechOperator.trim() || 'Grameenphone',
            rechargeType: rechType.trim() || 'Prepaid',
            amountOptions: rechargeAmounts.length > 0 ? rechargeAmounts : [20, 50, 100, 200],
            pricingNote: rechNote.trim() || undefined,
          }
        : existing?.rechargeData;

    if (editingProductId && existing) {
      const updatedProd: Product = {
        ...existing,
        title: prodTitle.trim(),
        englishTitle: prodEnglishTitle.trim() || prodTitle.trim(),
        categoryId: prodCategoryId,
        categoryName: targetCat ? targetCat.name : existing.categoryName,
        subCategoryId: prodSubCategoryId || undefined,
        subCategoryName: targetSub?.name || undefined,
        productType: prodType,
        price: Number(prodPrice),
        originalPrice: Number(prodOriginalPrice) > 0 ? Number(prodOriginalPrice) : undefined,
        image: postImageUrl.trim() ? postImageUrl.trim() : existing.image,
        badge: prodBadge.trim() || undefined,
        description: prodDesc.trim() || existing.description,
        inStock: prodInStock,
        packageDetails: prodPackageDetails.trim() || undefined,
        subscriptionDuration: prodDuration.trim() || undefined,
        availableVariants: variantsList.length > 0 ? variantsList : undefined,
        physicalData: physicalDataPayload,
        digitalData: digitalDataPayload,
        smmData: smmDataPayload,
        rechargeData: rechargeDataPayload,
      };

      onUpdateProduct(updatedProd);
      setProdSuccess('পণ্যের তথ্য সফলভাবে আপডেট হয়েছে (অর্ডার ফর্মে স্বয়ংক্রিয়ভাবে সিঙ্ক হয়েছে)!');
      resetProductForm();
      setTimeout(() => setProdSuccess(null), 3000);
      return;
    }

    // Must use valid image URL (PostImages.org direct link or bundled fallback)
    const finalImage = postImageUrl.trim()
      ? postImageUrl.trim()
      : APPAREL_IMAGE;

    const assignedProductId =
      draftProductId && !products.some((p) => p.id === draftProductId)
        ? draftProductId
        : generateUniqueProductId(products.map((p) => p.id));

    const newProd: Product = {
      id: assignedProductId,
      title: prodTitle.trim(),
      englishTitle: prodEnglishTitle.trim() || prodTitle.trim(),
      categoryId: prodCategoryId,
      categoryName: targetCat ? targetCat.name : 'ক্যাটাগরি',
      subCategoryId: prodSubCategoryId || undefined,
      subCategoryName: targetSub?.name || undefined,
      productType: prodType,
      price: Number(prodPrice),
      originalPrice: Number(prodOriginalPrice) || undefined,
      image: finalImage,
      badge: prodBadge.trim() || undefined,
      description: prodDesc.trim() || `${prodTitle} - ১০০% আসল প্রিমিয়াম কোয়ালিটি পণ্য।`,
      features: ['অরিজিনাল কোয়ালিটি', 'ফাস্ট ডেলিভারি', 'ওয়ারেন্টি গ্যারান্টি'],
      inStock: prodInStock,
      rating: 5.0,
      reviewsCount: 1,
      packageDetails: prodPackageDetails.trim() || undefined,
      subscriptionDuration: prodDuration.trim() || undefined,
      availableVariants: variantsList.length > 0 ? variantsList : undefined,
      physicalData: physicalDataPayload,
      digitalData: digitalDataPayload,
      smmData: smmDataPayload,
      rechargeData: rechargeDataPayload,
    };

    onAddProduct(newProd);
    setLastCreatedShare({
      id: assignedProductId,
      title: newProd.title,
      url: getProductShareUrl(assignedProductId),
    });
    setProdSuccess(`নতুন প্রোডাক্ট সফলভাবে পোস্ট হয়েছে! প্রোডাক্ট আইডি: ${assignedProductId}`);
    resetProductForm();
    setTimeout(() => setProdSuccess(null), 5000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto bg-black/60 dark:bg-black/85 backdrop-blur-md">
      <div
        className={`relative w-full ${
          activeTab === 'form-builder' ? 'max-w-[96vw] xl:max-w-7xl' : 'max-w-5xl'
        } max-h-[94vh] overflow-y-auto rounded-3xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 sm:p-8 shadow-2xl text-slate-900 dark:text-zinc-100 transition-all duration-200`}
      >
        {/* Top Header with Authenticated Email & Logout */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-indigo-100 dark:border-zinc-800 pb-5 mb-6 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-purple-700 dark:text-purple-400">
              <ShieldCheck className="h-4 w-4" />
              <span>ZENORA Super Admin Console</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-600 dark:text-emerald-400">ভেরিফাইড অ্যাকাউন্ট</span>
            </div>
            <h2 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
              ওয়েবসাইট কাস্টমাইজেশন ও ম্যানেজমেন্ট
            </h2>
            <div className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              লগইনকৃত এডমিন: <span className="font-mono text-purple-700 dark:text-purple-300 font-bold">{adminEmail}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs font-bold text-red-700 dark:text-red-300 hover:bg-red-600 dark:hover:bg-red-900/50 hover:text-white transition-all tap-effect"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>লগআউট</span>
            </button>

            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-zinc-900 border border-indigo-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-all tap-effect"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-indigo-100 dark:border-zinc-800 mb-6 gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 -mb-px whitespace-nowrap tap-effect ${
              activeTab === 'settings'
                ? 'border-purple-600 dark:border-purple-400 text-purple-700 dark:text-purple-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>ওয়েবসাইট সেটিংস ও পেমেন্ট</span>
          </button>

          <button
            onClick={() => setActiveTab('slider-hero')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 -mb-px whitespace-nowrap tap-effect ${
              activeTab === 'slider-hero'
                ? 'border-purple-600 dark:border-purple-400 text-purple-700 dark:text-purple-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sliders className="h-4 w-4" />
            <span>স্লাইডার ও হিরো ব্যাকগ্রাউন্ড</span>
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 -mb-px whitespace-nowrap tap-effect ${
              activeTab === 'categories'
                ? 'border-purple-600 dark:border-purple-400 text-purple-700 dark:text-purple-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FolderPlus className="h-4 w-4" />
            <span>ক্যাটাগরি, সাব-ক্যাটাগরি ও ইমেজ</span>
          </button>

          <button
            onClick={() => setActiveTab('products')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 -mb-px whitespace-nowrap tap-effect ${
              activeTab === 'products'
                ? 'border-purple-600 dark:border-purple-400 text-purple-700 dark:text-purple-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <PackagePlus className="h-4 w-4" />
            <span>প্রোডাক্ট যোগ ও এডিট</span>
          </button>

          <button
            onClick={() => setActiveTab('form-builder')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 -mb-px whitespace-nowrap tap-effect ${
              activeTab === 'form-builder'
                ? 'border-purple-600 dark:border-purple-400 text-purple-700 dark:text-purple-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wand2 className="h-4 w-4" />
            <span>অর্ডার ফর্ম বিল্ডার ({orderForms.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 -mb-px whitespace-nowrap tap-effect ${
              activeTab === 'orders'
                ? 'border-purple-600 dark:border-purple-400 text-purple-700 dark:text-purple-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ListOrdered className="h-4 w-4" />
            <span>অর্ডার তালিকা ({orders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('migration')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 -mb-px whitespace-nowrap tap-effect ${
              activeTab === 'migration'
                ? 'border-purple-600 dark:border-purple-400 text-purple-700 dark:text-purple-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Database className="h-4 w-4" />
            <span>ডেটা ব্যাকআপ ও মাইগ্রেশন</span>
          </button>
        </div>

        {/* TAB 1: SITE SETTINGS & PAYMENT NUMBERS */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/55 dark:bg-zinc-900/60 p-5 sm:p-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
                <Settings className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                <span>ওয়েবসাইটের মূল কনফিগারেশন পরিবর্তন করুন</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mb-5">
                হেডার নোটিশ ব্যানার, বিকাশ, নগদ ও রকেট পেমেন্ট নম্বর এবং সাপোর্ট ফোন নম্বর এখান থেকে সরাসরি আপডেট করতে পারবেন।
              </p>

              {settingsSaved && (
                <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>সেটিংস সফলভাবে সংরক্ষিত হয়েছে!</span>
                </div>
              )}

              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="rounded-xl border border-purple-200 dark:border-purple-900/40 bg-purple-50/75 dark:bg-purple-950/20 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white block">ওয়েবসাইটের অভ্যন্তরীণ নোটিশ বক্স</span>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400">ওয়েবসাইটের ভেতরে দৃশ্যমান নোটিশ বক্স নিয়ন্ত্রণ করুন</span>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-bold text-purple-700 dark:text-purple-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showNotice}
                        onChange={(e) => setShowNotice(e.target.checked)}
                        className="rounded border-indigo-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-purple-600 focus:ring-purple-500 h-4 w-4"
                      />
                      <span>নোটিশ বক্স চালু রাখুন</span>
                    </label>
                  </div>

                  {showNotice && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                          নোটিশ শিরোনাম:
                        </label>
                        <input
                          type="text"
                          value={noticeTitle}
                          onChange={(e) => setNoticeTitle(e.target.value)}
                          placeholder="যেমন: অফিসিয়াল আপডেট ও নোটিশ"
                          className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                          নোটিশ বার্তা:
                        </label>
                        <textarea
                          rows={2}
                          value={noticeMsg}
                          onChange={(e) => setNoticeMsg(e.target.value)}
                          placeholder="ওয়েবসাইটে প্রদর্শনের জন্য প্রয়োজনীয় বার্তা লিখুন..."
                          className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-pink-600 dark:text-pink-400 mb-1.5">
                      বিকাশ নম্বর (bKash Number):
                    </label>
                    <input
                      type="text"
                      value={bkashNum}
                      onChange={(e) => setBkashNum(e.target.value)}
                      className="w-full font-mono rounded-xl border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-pink-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-orange-600 dark:text-orange-400 mb-1.5">
                      নগদ নম্বর (Nagad Number):
                    </label>
                    <input
                      type="text"
                      value={nagadNum}
                      onChange={(e) => setNagadNum(e.target.value)}
                      className="w-full font-mono rounded-xl border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-purple-700 dark:text-purple-400 mb-1.5">
                      রকেট নম্বর (Rocket Number):
                    </label>
                    <input
                      type="text"
                      value={rocketNum}
                      onChange={(e) => setRocketNum(e.target.value)}
                      className="w-full font-mono rounded-xl border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                    সাপোর্ট ফোন ও হোয়াটসঅ্যাপ নম্বর:
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full font-mono rounded-xl border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-2.5 text-xs font-extrabold text-white hover:brightness-110 transition-all shadow-md tap-effect"
                >
                  <Save className="h-4 w-4" />
                  <span>সেটিংস সেভ করুন</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2: SLIDER & HERO BACKGROUND CUSTOMIZATION */}
        {activeTab === 'slider-hero' && (
          <div className="space-y-6">
            {/* Section A: Top 5-Slide 16:9 Image Slider via PostImages.org */}
            <div className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/55 dark:bg-zinc-900/60 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                    <span>শুরুর ৫টি ১৬:৯ স্লাইডার ছবি পরিবর্তন (16:9 Top Slider)</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                    হোমপেজের শুরুর ৫টি ১৬:৯ স্লাইডারের ছবি PostImages.org থেকে Direct link দিয়ে নিজের মতো পরিবর্তন করুন (খালি রাখলে ডিফল্ট ছবি দেখাবে)।
                  </p>
                </div>
                <a
                  href="https://postimages.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="self-start sm:self-auto flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-purple-500 tap-effect shrink-0"
                >
                  <span>postimages.org খুলুন</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {heroSaved && (
                <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>৫টি ১৬:৯ স্লাইডার ছবি সফলভাবে আপডেট হয়েছে!</span>
                </div>
              )}

              <form onSubmit={handleSaveHeroBackground} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {DEFAULT_HERO_SLIDES.map((defaultImg, idx) => {
                    const customUrl = heroSlideUrls[idx] || '';
                    const previewSrc = customUrl.trim() ? customUrl.trim() : defaultImg;
                    const hasError = heroSlideErrors[idx];

                    return (
                      <div
                        key={`admin-hero-slide-${idx}`}
                        className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-purple-700 dark:text-purple-300">
                            স্লাইড #{idx + 1} (১৬:৯)
                          </span>
                          {hasError ? (
                            <span className="text-[11px] text-red-600 dark:text-red-400">
                              লিঙ্ক লোড হয়নি
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                              {customUrl.trim() ? 'কাস্টম ছবি' : 'ডিফল্ট ছবি'}
                            </span>
                          )}
                        </div>

                        <div className="aspect-video w-full overflow-hidden rounded-xl border border-indigo-100 dark:border-zinc-800 bg-zinc-900">
                          <img
                            src={previewSrc}
                            alt={`Slide ${idx + 1} Preview`}
                            onError={() =>
                              setHeroSlideErrors((prev) => ({
                                ...prev,
                                [idx]: true,
                              }))
                            }
                            className="h-full w-full object-cover object-center"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        <input
                          type="url"
                          placeholder={`স্লাইড ${idx + 1} এর Direct link (https://i.postimg.cc/...)`}
                          value={customUrl}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHeroSlideUrls((prev) => {
                              const next = [...prev];
                              next[idx] = val;
                              return next;
                            });
                            setHeroSlideErrors((prev) => ({
                              ...prev,
                              [idx]: false,
                            }));
                          }}
                          className="w-full font-mono rounded-lg border border-indigo-200 dark:border-zinc-750 bg-indigo-50/40 dark:bg-zinc-900 py-2 px-3 text-[11px] text-purple-700 dark:text-purple-300 placeholder-slate-400 dark:placeholder-zinc-500 focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white hover:brightness-110 transition-all shadow-md tap-effect"
                  >
                    <Save className="h-4 w-4" />
                    <span>১৬:৯ স্লাইডার ছবি সেভ করুন</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetHeroBackground}
                    className="flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-zinc-800 tap-effect"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>সব ডিফল্ট ছবিতে ফিরুন</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Section B: Top Featured Transparent Slider Customization */}
            <div className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/55 dark:bg-zinc-900/60 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                    <span>Trending Products স্লাইডার কাস্টমাইজ করুন</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                    হোমপেজের শুরুর বড় স্লাইডারে কোন পণ্যগুলো থাকবে এবং কোন ক্রমে দেখাবে তা এখান থেকে ঠিক করুন।
                  </p>
                </div>
                <span className="rounded-lg bg-purple-100 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 px-2.5 py-1 text-[11px] font-bold text-purple-700 dark:text-purple-300 self-start sm:self-auto">
                  {draftFeaturedIds.length} টি পণ্য নির্বাচিত
                </span>
              </div>

              {sliderSaved && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>স্লাইডারের পণ্যের তালিকা ও ক্রম সফলভাবে সংরক্ষিত হয়েছে!</span>
                </div>
              )}

              {/* Current Featured Slider Items */}
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {draftFeaturedIds.map((id, idx) => {
                  const prod = products.find((p) => p.id === id);
                  if (!prod) return null;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950/70 p-2.5 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 dark:bg-zinc-800 font-mono text-[11px] font-bold text-indigo-700 dark:text-purple-300">
                          {idx + 1}
                        </span>
                        <img
                          src={prod.image}
                          alt={prod.title}
                          className="h-10 w-10 rounded-lg object-cover shrink-0 border border-indigo-100 dark:border-zinc-800"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 dark:text-white block truncate">
                            {prod.title}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                            {prod.categoryName} · ৳{prod.price.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveFeaturedItem(idx, 'up')}
                          className="p-1.5 rounded-lg border border-indigo-100 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-zinc-800 disabled:opacity-35"
                          title="আগে নিন"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draftFeaturedIds.length - 1}
                          onClick={() => handleMoveFeaturedItem(idx, 'down')}
                          className="p-1.5 rounded-lg border border-indigo-100 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-zinc-800 disabled:opacity-35"
                          title="পরে নিন"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditProduct(prod)}
                          className="p-1.5 rounded-lg border border-indigo-100 dark:border-zinc-800 text-indigo-600 dark:text-amber-400 hover:bg-indigo-50 dark:hover:bg-zinc-800"
                          title="পণ্য এডিট করুন"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveFeaturedItem(id)}
                          className="p-1.5 rounded-lg border border-red-100 dark:border-red-900/40 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                          title="স্লাইডার থেকে সরান"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Product to Featured Slider */}
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <select
                  value={selectedAddSliderProdId}
                  onChange={(e) => setSelectedAddSliderProdId(e.target.value)}
                  className="flex-1 rounded-xl border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 focus:outline-none"
                >
                  <option value="">+ স্লাইডারে যোগ করার জন্য একটি পণ্য বাছাই করুন...</option>
                  {products
                    .filter((p) => !draftFeaturedIds.includes(p.id))
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.categoryName} - ৳{p.price})
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddFeaturedItem}
                  disabled={!selectedAddSliderProdId}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-40 tap-effect"
                >
                  <Plus className="h-4 w-4" />
                  <span>স্লাইডারে যোগ করুন</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleSaveFeaturedSlider}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white hover:brightness-110 transition-all shadow-md tap-effect"
                >
                  <Save className="h-4 w-4" />
                  <span>স্লাইডার তালিকা সেভ করুন</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetFeaturedSlider}
                  className="flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-zinc-800 tap-effect"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>ডিফল্ট প্রথম ৬টি</span>
                </button>
              </div>
            </div>

            {/* Section C: Category Slider Order & Quick-Edit */}
            <div className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/55 dark:bg-zinc-900/60 p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FolderPlus className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  <span>ক্যাটাগরি স্লাইডারের পণ্যের ক্রম ও তথ্য পরিবর্তন</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                  যেকোনো ক্যাটাগরির স্লাইডারে পণ্যগুলোর সিরিয়াল উপরে-নিচে সাজান অথবা পেন্সিল আইকনে চাপ দিয়ে নাম, দাম ও ছবি পরিবর্তন করুন।
                </p>
              </div>

              {catSliderSaved && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>ক্যাটাগরি স্লাইডারের ক্রম আপডেট ও সেভ হয়েছে!</span>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSliderCatFilterId(cat.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${
                      sliderCatFilterId === cat.id
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-300 border border-indigo-200 dark:border-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {products
                  .filter((p) => p.categoryId === sliderCatFilterId)
                  .map((prod, idx, arr) => (
                    <div
                      key={prod.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950/70 p-2.5 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 dark:bg-zinc-800 font-mono text-[11px] font-bold text-indigo-700 dark:text-purple-300">
                          {idx + 1}
                        </span>
                        <img
                          src={prod.image}
                          alt={prod.title}
                          className="h-10 w-10 rounded-lg object-cover shrink-0 border border-indigo-100 dark:border-zinc-800"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 dark:text-white block truncate">
                            {prod.title}
                          </span>
                          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold tabular-nums">
                            ৳{prod.price.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveCategoryProduct(sliderCatFilterId, idx, 'up')}
                          className="p-1.5 rounded-lg border border-indigo-100 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-zinc-800 disabled:opacity-35"
                          title="আগে নিন"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === arr.length - 1}
                          onClick={() => handleMoveCategoryProduct(sliderCatFilterId, idx, 'down')}
                          className="p-1.5 rounded-lg border border-indigo-100 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-zinc-800 disabled:opacity-35"
                          title="পরে নিন"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditProduct(prod)}
                          className="flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-zinc-800 border border-indigo-200 dark:border-zinc-700 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 dark:text-amber-400 hover:bg-indigo-100 dark:hover:bg-zinc-700"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>এডিট</span>
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CATEGORY, SUBCATEGORY & IMAGE MANAGEMENT */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            <div
              id="admin-category-form-box"
              className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/55 dark:bg-zinc-900/60 p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  {editingCategoryId ? (
                    <Pencil className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <FolderPlus className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  )}
                  <span>
                    {editingCategoryId
                      ? 'ক্যাটাগরি, সাব-ক্যাটাগরি ও ইমেজ এডিট করুন'
                      : 'নতুন ক্যাটাগরি তৈরি করুন'}
                  </span>
                </h3>

                {editingCategoryId && (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="self-start sm:self-auto rounded-lg border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1 text-[11px] font-bold text-slate-700 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-zinc-800"
                  >
                    বাতিল করে নতুন ক্যাটাগরি তৈরি করুন
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4">
                ক্যাটাগরির নাম, বিবরণ, সাব-ক্যাটাগরি তালিকা এবং হোমপেজ ও ক্যাটাগরি পেজের নিজস্ব ইমেজ এখান থেকে তৈরি ও পরিবর্তন করতে পারবেন।
              </p>

              {catSuccess && (
                <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{catSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSubmitCategory} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      ক্যাটাগরির নাম (বাংলায়): *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="যেমন: বই ও স্টেশনারি / গেমিং গিয়ার"
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      ক্যাটাগরির নাম (ইংরেজিতে):
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Books & Stationery"
                      value={catNameEn}
                      onChange={(e) => setCatNameEn(e.target.value)}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                    সাবটাইটেল:
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: এক্সক্লুসিভ কালেকশন"
                    value={catSubtitle}
                    onChange={(e) => setCatSubtitle(e.target.value)}
                    className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                  />
                </div>

                {/* Category Image Editor (Direct Link + Live Preview + Quick Product Picker) */}
                <div className="rounded-xl border border-indigo-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <label className="text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                      <ImageIcon className="h-4 w-4" />
                      <span>ক্যাটাগরি ইমেজ (Category Image Direct Link):</span>
                    </label>
                    {catImageUrl.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setCatImageUrl('');
                          setCatImageError(false);
                        }}
                        className="self-start sm:self-auto inline-flex items-center gap-1 rounded-lg border border-indigo-200 dark:border-zinc-700 bg-indigo-50/70 dark:bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-zinc-300 hover:bg-indigo-100 dark:hover:bg-zinc-800"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>অটো ইমেজ ব্যবহার করুন</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-indigo-200 dark:border-zinc-800 bg-indigo-50 dark:bg-zinc-900">
                      <img
                        src={
                          catImageUrl.trim() ||
                          (editingCategoryId
                            ? products.find((p) => p.categoryId === editingCategoryId)?.image
                            : undefined) ||
                          HERO_IMAGE
                        }
                        alt="Category Preview"
                        onError={() => {
                          if (catImageUrl.trim()) setCatImageError(true);
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex-1 w-full space-y-1.5">
                      <input
                        type="url"
                        placeholder="https://i.postimg.cc/XXXXXX/category-cover.jpg (ঐচ্ছিক)"
                        value={catImageUrl}
                        onChange={(e) => {
                          setCatImageUrl(e.target.value);
                          setCatImageError(false);
                        }}
                        className="w-full font-mono rounded-lg border border-indigo-200 dark:border-zinc-750 bg-indigo-50/40 dark:bg-zinc-900 py-2 px-3 text-xs text-purple-700 dark:text-purple-300 placeholder-slate-400 dark:placeholder-zinc-500 focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                      />
                      {catImageError && catImageUrl.trim() ? (
                        <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                          ⚠️ ছবির লিংকটি লোড করা যাচ্ছে না। দয়া করে সঠিক Direct image link (.jpg / .png / .webp) দিন।
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                          {catImageUrl.trim()
                            ? 'কাস্টম ক্যাটাগরি ইমেজ হোমপেজ ও ক্যাটাগরি পেজে দেখানো হবে।'
                            : 'ফাঁকা রাখলে এই ক্যাটাগরির প্রথম প্রোডাক্টের ছবি অটোমেটিকলি দেখাবে।'}
                        </p>
                      )}
                    </div>
                  </div>

                  {editingCategoryId && products.some((p) => p.categoryId === editingCategoryId) && (
                    <div className="pt-2 border-t border-indigo-100 dark:border-zinc-800">
                      <span className="block text-[11px] font-semibold text-slate-500 dark:text-zinc-400 mb-2">
                        অথবা এই ক্যাটাগরির পণ্যের ছবি থেকে ১ ক্লিকে সিলেক্ট করুন:
                      </span>
                      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                        {products
                          .filter((p) => p.categoryId === editingCategoryId)
                          .slice(0, 8)
                          .map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setCatImageUrl(p.image);
                                setCatImageError(false);
                              }}
                              className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                                catImageUrl.trim() === p.image
                                  ? 'border-purple-600 ring-2 ring-purple-500/30'
                                  : 'border-indigo-100 dark:border-zinc-800 hover:border-purple-400'
                              }`}
                              title={p.title}
                            >
                              <img src={p.image} alt={p.title} className="h-full w-full object-cover" />
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Interactive Subcategory Editor */}
                <div className="rounded-xl border border-indigo-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                      সাব-ক্যাটাগরি সমূহ (Subcategories):
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      নাম এডিট করুন, ক্রম বদলান, মুছুন অথবা নতুন সাব-ক্যাটাগরি যোগ করুন
                    </span>
                  </div>

                  <div className="space-y-2">
                    {catSubItems.map((sub, idx) => (
                      <div
                        key={sub.id}
                        className="flex items-center gap-2 rounded-lg border border-indigo-100 dark:border-zinc-800 bg-indigo-50/40 dark:bg-zinc-900/60 p-2"
                      >
                        <input
                          type="text"
                          value={sub.name}
                          onChange={(e) => handleUpdateSubCatName(sub.id, e.target.value)}
                          placeholder="সাব-ক্যাটাগরির নাম"
                          className="flex-1 rounded-md border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 py-1.5 px-2.5 text-xs font-semibold text-slate-900 dark:text-white focus:border-purple-500 focus:outline-none"
                        />
                        <span className="hidden sm:inline-block rounded bg-white dark:bg-zinc-800 border border-indigo-100 dark:border-zinc-700 px-2 py-1 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                          {sub.id === 'all' ? 'all (সব)' : sub.id}
                        </span>

                        {sub.id !== 'all' ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx <= 1}
                              onClick={() => handleMoveSubCatItem(idx, 'up')}
                              className="p-1.5 rounded-md border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-600 dark:text-zinc-300 hover:bg-indigo-100 disabled:opacity-35"
                              title="উপরে নিন"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === catSubItems.length - 1}
                              onClick={() => handleMoveSubCatItem(idx, 'down')}
                              className="p-1.5 rounded-md border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-600 dark:text-zinc-300 hover:bg-indigo-100 disabled:opacity-35"
                              title="নিচে নিন"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveSubCatItem(sub.id)}
                              className="p-1.5 rounded-md border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-100"
                              title="সাব-ক্যাটাগরি মুছুন"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="rounded bg-purple-100 dark:bg-purple-950/60 px-2 py-1 text-[10px] font-bold text-purple-700 dark:text-purple-300 shrink-0">
                            ডিফল্ট ট্যাব
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Add New Subcategory Row */}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={newSubCatName}
                      onChange={(e) => setNewSubCatName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSubCatItem();
                        }
                      }}
                      placeholder="নতুন সাব-ক্যাটাগরির নাম লিখুন (যেমন: ওয়াচ / গেমিং কার্ড)"
                      className="flex-1 rounded-lg border border-indigo-200 dark:border-zinc-750 bg-indigo-50/40 dark:bg-zinc-900 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddSubCatItem}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition-colors shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>সাব-ক্যাটাগরি যোগ</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                    ক্যাটাগরি বিবরণ:
                  </label>
                  <textarea
                    rows={2}
                    placeholder="ক্যাটাগরি সম্পর্কিত কিছু বর্ণনা..."
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-purple-500 transition-all shadow-md tap-effect"
                >
                  {editingCategoryId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  <span>
                    {editingCategoryId
                      ? 'ক্যাটাগরি পরিবর্তন সেভ করুন'
                      : 'ক্যাটাগরি যোগ করুন ও স্লাইডার তৈরি করুন'}
                  </span>
                </button>
              </form>
            </div>

            {/* List of current categories */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-3">
                বর্তমান ক্যাটাগরি তালিকা ({categories.length} টি)
              </h4>
              <div className="space-y-2.5">
                {categories.map((c, idx) => {
                  const catProductCount = products.filter((p) => p.categoryId === c.id).length;
                  const thumb =
                    c.image?.trim() ||
                    products.find((p) => p.categoryId === c.id)?.image ||
                    HERO_IMAGE;
                  const subCount = (c.subCategories || []).filter((s) => s.id !== 'all').length;

                  return (
                    <div
                      key={c.id}
                      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border p-3.5 text-xs transition-colors ${
                        editingCategoryId === c.id
                          ? 'border-purple-500 bg-purple-50/70 dark:border-purple-500/70 dark:bg-purple-950/30'
                          : 'border-indigo-100 dark:border-zinc-800 bg-indigo-50/40 dark:bg-zinc-900/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={thumb}
                          alt={c.name}
                          className="h-12 w-12 rounded-xl object-cover border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {idx + 1}. {c.name} ({c.nameEn})
                            </span>
                            {c.image?.trim() && (
                              <span className="rounded bg-purple-100 dark:bg-purple-950/60 px-1.5 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                                কাস্টম ইমেজ
                              </span>
                            )}
                          </div>
                          <span className="text-slate-500 dark:text-zinc-500 block text-[11px] truncate">
                            {c.subtitle}
                          </span>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            {(c.subCategories || [])
                              .filter((s) => s.id !== 'all')
                              .slice(0, 5)
                              .map((s) => (
                                <span
                                  key={s.id}
                                  className="rounded bg-white dark:bg-zinc-800 border border-indigo-100 dark:border-zinc-700 px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-zinc-300"
                                >
                                  {s.name}
                                </span>
                              ))}
                            {subCount > 5 && (
                              <span className="text-[10px] text-slate-500">+{subCount - 5} আরও</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <span className="rounded bg-white dark:bg-zinc-800 border border-indigo-100 dark:border-transparent px-2 py-1 text-[11px] text-slate-700 dark:text-zinc-300">
                          {catProductCount} টি পণ্য
                        </span>

                        <button
                          type="button"
                          onClick={() => handleStartEditCategory(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 dark:text-amber-400 hover:bg-indigo-100 dark:hover:bg-zinc-800 transition-colors"
                          title="ক্যাটাগরি, সাব-ক্যাটাগরি ও ইমেজ এডিট করুন"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>এডিট ও ইমেজ</span>
                        </button>

                        {categories.length > 1 && (
                          pendingDeleteCatId === c.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  onDeleteCategory(c.id);
                                  if (editingCategoryId === c.id) resetCategoryForm();
                                  setPendingDeleteCatId(null);
                                }}
                                className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-500"
                              >
                                নিশ্চিত মুছুন
                              </button>
                              <button
                                onClick={() => setPendingDeleteCatId(null)}
                                className="rounded-lg bg-indigo-100 dark:bg-zinc-800 px-2 py-1 text-[11px] text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white"
                              >
                                বাতিল
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setPendingDeleteCatId(c.id)}
                              className="p-1.5 rounded-lg text-slate-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-indigo-100 dark:hover:bg-zinc-800 transition-colors"
                              title="ক্যাটাগরি ডিলিট"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PRODUCT CREATION & EDIT WITH POSTIMAGES.ORG DIRECT LINK */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/55 dark:bg-zinc-900/60 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  {editingProductId ? (
                    <Pencil className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <PackagePlus className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  )}
                  <span>
                    {editingProductId
                      ? 'বিদ্যমান পণ্য এডিট ও কাস্টমাইজ করুন'
                      : 'নতুন পণ্য যোগ করুন (PostImages.org ডিরেক্ট লিঙ্ক)'}
                  </span>
                </h3>

                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="self-start sm:self-auto rounded-lg border border-indigo-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1 text-[11px] font-bold text-slate-700 dark:text-zinc-300 hover:bg-indigo-50 dark:hover:bg-zinc-800"
                  >
                    বাতিল করে নতুন পণ্য যোগ করুন
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4">
                সরাসরি লোকাল আপলোড না করে postimages.org এ ছবি হোস্ট করে ডিরেক্ট লিঙ্ক দিতে হবে।
              </p>

              {/* Explicit PostImages.org Guide Callout as requested */}
              <div className="rounded-2xl border border-purple-200 dark:border-purple-800/60 bg-purple-50 dark:bg-purple-950/30 p-4 mb-5 text-xs">
                <div className="flex items-center justify-between font-bold text-purple-800 dark:text-purple-300 mb-2">
                  <span className="flex items-center gap-1.5">
                    <ImageIcon className="h-4 w-4" />
                    <span>PostImages.org ছবি হোস্টিং নির্দেশিকা</span>
                  </span>
                  <a
                    href="https://postimages.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-purple-500 tap-effect"
                  >
                    <span>postimages.org খুলুন</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-slate-700 dark:text-zinc-300 text-[11px]">
                  <li>উপরের বাটনে চাপ দিয়ে <strong>postimages.org</strong> ওয়েবসাইটে যান।</li>
                  <li>আপনার পণ্যের ছবি আপলোড করুন।</li>
                  <li>আপলোড শেষে <strong>"Direct link"</strong> (যেমন: <code className="text-amber-700 dark:text-amber-400 font-semibold">https://i.postimg.cc/...</code>) অপশনটি কপি করুন।</li>
                  <li>নিচের ঘরে সেই লিঙ্কটি পেস্ট করুন। প্রিভিউতে ছবি দেখা যাবে।</li>
                </ol>
              </div>

              {prodSuccess && (
                <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{prodSuccess}</span>
                  </div>
                  {lastCreatedShare && (
                    <button
                      type="button"
                      onClick={() => handleCopyWithFeedback(lastCreatedShare.url, `last-${lastCreatedShare.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 shrink-0"
                    >
                      {copiedKey === `last-${lastCreatedShare.id}` ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>লিংক কপি হয়েছে</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3.5 w-3.5" />
                          <span>শেয়ার লিংক কপি করুন</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              {/* Auto-generated Product ID & Unique Shareable Link Preview */}
              {(() => {
                const activeFormId = editingProductId || draftProductId;
                const activeShareUrl = getProductShareUrl(activeFormId);
                return (
                  <div className="mb-4 rounded-xl border border-indigo-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-700 dark:text-zinc-300">
                          {editingProductId ? 'প্রোডাক্ট আইডি (Product ID):' : 'অটো-জেনারেটেড প্রোডাক্ট আইডি:'}
                        </span>
                        {!editingProductId && (
                          <button
                            type="button"
                            onClick={() => setDraftProductId(generateUniqueProductId(products.map((p) => p.id)))}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>নতুন আইডি</span>
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={activeFormId}
                          className="w-full rounded-lg border border-indigo-200 dark:border-zinc-800 bg-indigo-50/50 dark:bg-zinc-900 py-1.5 px-2.5 font-mono text-xs font-bold text-purple-700 dark:text-purple-300 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleCopyWithFeedback(activeFormId, 'draft-id')}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 dark:border-zinc-700 bg-indigo-50 dark:bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 dark:text-zinc-200 hover:bg-indigo-100 dark:hover:bg-zinc-800 shrink-0"
                        >
                          {copiedKey === 'draft-id' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedKey === 'draft-id' ? 'কপি হয়েছে' : 'কপি'}</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="block font-bold text-slate-700 dark:text-zinc-300 mb-1">
                        শেয়ারযোগ্য ইউনিক প্রোডাক্ট লিংক (Shareable Link):
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={activeShareUrl}
                          className="w-full rounded-lg border border-indigo-200 dark:border-zinc-800 bg-indigo-50/50 dark:bg-zinc-900 py-1.5 px-2.5 font-mono text-[11px] text-indigo-700 dark:text-indigo-300 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleCopyWithFeedback(activeShareUrl, 'draft-url')}
                          className="inline-flex items-center gap-1 rounded-lg bg-purple-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-purple-500 shrink-0"
                        >
                          {copiedKey === 'draft-url' ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                          <span>{copiedKey === 'draft-url' ? 'কপি হয়েছে' : 'লিংক কপি'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <form onSubmit={handleSubmitProduct} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      পণ্যের নাম (বাংলায়): *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="যেমন: প্রিমিয়াম জিপার হুডি"
                      value={prodTitle}
                      onChange={(e) => setProdTitle(e.target.value)}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      পণ্যের নাম (ইংরেজিতে):
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Premium Zipper Hoodie"
                      value={prodEnglishTitle}
                      onChange={(e) => setProdEnglishTitle(e.target.value)}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      ক্যাটাগরি নির্বাচন করুন: *
                    </label>
                    <select
                      value={prodCategoryId}
                      onChange={(e) => {
                        setProdCategoryId(e.target.value);
                        setProdSubCategoryId('');
                      }}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      সাব-ক্যাটাগরি (ঐচ্ছিক):
                    </label>
                    <select
                      value={prodSubCategoryId}
                      onChange={(e) => setProdSubCategoryId(e.target.value)}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                    >
                      <option value="">সাধারণ (Default)</option>
                      {(categories.find((c) => c.id === prodCategoryId)?.subCategories || [])
                        .filter((s) => s.id !== 'all')
                        .map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      পণ্যের ধরন (Auto-Map): *
                    </label>
                    <select
                      value={prodType}
                      onChange={(e) => setProdType(e.target.value as ProductType)}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                    >
                      <option value="physical">ফিজিক্যাল পণ্য (Physical)</option>
                      <option value="art">ছবি ও আর্ট (Art/Varieties)</option>
                      <option value="custom">কাস্টম পণ্য (Custom)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      বিক্রয় মূল্য (টাকা ৳): *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={prodPrice}
                      onChange={(e) => setProdPrice(Number(e.target.value))}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white tabular-nums focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      পূর্বমূল্য / স্ট্রাইক মূল্য (৳):
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={prodOriginalPrice}
                      onChange={(e) => setProdOriginalPrice(Number(e.target.value))}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white tabular-nums focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      প্যাকেজ বিবরণ / মেয়াদ:
                    </label>
                    <input
                      type="text"
                      placeholder="যেমন: ১ মাস মেয়াদ / প্রিমিয়াম প্যাক"
                      value={prodPackageDetails}
                      onChange={(e) => setProdPackageDetails(e.target.value)}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      ভ্যারিয়েন্ট সমূহ (কমা দিয়ে):
                    </label>
                    <input
                      type="text"
                      placeholder="যেমন: স্ট্যান্ডার্ড, প্রো, আল্টিমেট"
                      value={prodVariantsCsv}
                      onChange={(e) => setProdVariantsCsv(e.target.value)}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Type-Specific Auto-Populate Metadata Section */}
                <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3.5 space-y-3">
                  <div className="text-[11px] font-black text-purple-800 uppercase tracking-wider">
                    অর্ডার ফর্ম অটো-পপুলেশন স্পেসিফিকেশন ({prodType.toUpperCase()})
                  </div>

                  {prodType === 'physical' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">সাইজ সমূহ (কমা দিয়ে)</label>
                        <input
                          type="text"
                          value={physSizesCsv}
                          onChange={(e) => setPhysSizesCsv(e.target.value)}
                          placeholder="S, M, L, XL, XXL"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">কালার সমূহ (কমা দিয়ে)</label>
                        <input
                          type="text"
                          value={physColorsCsv}
                          onChange={(e) => setPhysColorsCsv(e.target.value)}
                          placeholder="ব্ল্যাক, ব্লু, হোয়াইট"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">মডেল সমূহ (ঐচ্ছিক, কমা দিয়ে)</label>
                        <input
                          type="text"
                          value={physModelsCsv}
                          onChange={(e) => setPhysModelsCsv(e.target.value)}
                          placeholder="Model A, Model B"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {(prodType === 'digital' || prodType === 'subscription') && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">প্ল্যান নাম</label>
                        <input
                          type="text"
                          value={digPlanName}
                          onChange={(e) => setDigPlanName(e.target.value)}
                          placeholder="১ মাস প্রিমিয়াম"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">সাবস্ক্রিপশন মেয়াদ / Validity</label>
                        <input
                          type="text"
                          value={digPlanDuration}
                          onChange={(e) => {
                            setDigPlanDuration(e.target.value);
                            setProdDuration(e.target.value);
                          }}
                          placeholder="৩০ দিন / ১ বছর"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">অ্যাকাউন্ট ধরন (কমা দিয়ে)</label>
                        <input
                          type="text"
                          value={digAccountTypesCsv}
                          onChange={(e) => setDigAccountTypesCsv(e.target.value)}
                          placeholder="পার্সোনাল প্রাইভেট, শেয়ার্ড"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {prodType === 'smm' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">SMM Service Name</label>
                        <input
                          type="text"
                          value={smmServiceName}
                          onChange={(e) => setSmmServiceName(e.target.value)}
                          placeholder="যেমন: Instagram Real Followers"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">প্ল্যাটফর্ম</label>
                        <input
                          type="text"
                          value={smmPlatform}
                          onChange={(e) => setSmmPlatform(e.target.value)}
                          placeholder="Facebook / Instagram / TikTok / YouTube"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">সার্ভিস টাইপ</label>
                        <input
                          type="text"
                          value={smmServiceType}
                          onChange={(e) => setSmmServiceType(e.target.value)}
                          placeholder="Followers / Likes / Views"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Rate per 1000 (৳)</label>
                        <input
                          type="number"
                          min="1"
                          value={smmRatePer1000}
                          onChange={(e) => setSmmRatePer1000(Number(e.target.value))}
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Min Quantity</label>
                        <input
                          type="number"
                          min="1"
                          value={smmMinQty}
                          onChange={(e) => setSmmMinQty(Number(e.target.value))}
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Max Quantity</label>
                        <input
                          type="number"
                          min="1"
                          value={smmMaxQty}
                          onChange={(e) => setSmmMaxQty(Number(e.target.value))}
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">SMM Service Description</label>
                        <input
                          type="text"
                          value={smmDesc}
                          onChange={(e) => setSmmDesc(e.target.value)}
                          placeholder="রিফিল গ্যারান্টি ও ডেলিভারি স্পিড বিবরণ..."
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {prodType === 'recharge' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">অপারেটর (Operator)</label>
                        <input
                          type="text"
                          value={rechOperator}
                          onChange={(e) => setRechOperator(e.target.value)}
                          placeholder="Grameenphone / Robi / Banglalink / Airtel / Teletalk"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">রিচার্জ টাইপ</label>
                        <input
                          type="text"
                          value={rechType}
                          onChange={(e) => setRechType(e.target.value)}
                          placeholder="Prepaid / Postpaid / Skitto"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">উপলব্ধ অ্যামাউন্ট (কমা দিয়ে)</label>
                        <input
                          type="text"
                          value={rechAmountsCsv}
                          onChange={(e) => setRechAmountsCsv(e.target.value)}
                          placeholder="20, 50, 100, 200, 500"
                          className="w-full rounded-lg border border-indigo-200 bg-white py-1.5 px-2.5 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {(prodType === 'art' || prodType === 'custom') && (
                    <div className="text-[11px] text-slate-600">
                      এই পণ্যের সাধারণ নাম, ছবি, দাম, প্যাকেজ ও ভ্যারিয়েন্ট স্বয়ংক্রিয়ভাবে অর্ডার ফর্মে যুক্ত হবে।
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                      ব্যাজ টেক্সট (যেমন: বেস্টসেলার / নতুন):
                    </label>
                    <input
                      type="text"
                      placeholder="নতুন কালেকশন"
                      value={prodBadge}
                      onChange={(e) => setProdBadge(e.target.value)}
                      className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                    />
                  </div>

                  <div className="pt-4 sm:pt-5">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={prodInStock}
                        onChange={(e) => setProdInStock(e.target.checked)}
                        className="rounded border-indigo-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-purple-600 focus:ring-purple-500 h-4 w-4"
                      />
                      <span>পণ্যটি বর্তমানে ইন-স্টক রয়েছে</span>
                    </label>
                  </div>
                </div>

                {/* PostImages.org Direct Image Link Input */}
                <div>
                  <label className="block text-xs font-bold text-purple-700 dark:text-purple-300 mb-1">
                    PostImages.org Direct Link (ছবির লিঙ্ক): {editingProductId ? '(পরিবর্তন করতে চাইলে দিন)' : '*'}
                  </label>
                  <input
                    type="url"
                    placeholder="https://i.postimg.cc/XXXXXX/my-image.jpg"
                    value={postImageUrl}
                    onChange={(e) => {
                      setPostImageUrl(e.target.value);
                      setImageError(false);
                    }}
                    className="w-full font-mono rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-purple-700 dark:text-purple-300 placeholder-slate-400 dark:placeholder-zinc-500 focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 block">
                    সতর্কতা: সরাসরি লিঙ্ক দিন যার শেষে .jpg / .png / .webp থাকবে।
                  </span>

                  {/* Image Live Preview */}
                  {postImageUrl.trim() && (
                    <div className="mt-3 p-3 rounded-xl border border-indigo-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 flex items-center gap-4">
                      <div className="h-16 w-16 rounded-lg bg-indigo-50 dark:bg-zinc-950 border border-indigo-100 dark:border-zinc-800 overflow-hidden shrink-0">
                        <img
                          src={postImageUrl}
                          alt="PostImage Preview"
                          className="h-full w-full object-cover"
                          onError={() => setImageError(true)}
                        />
                      </div>
                      <div className="text-xs">
                        {imageError ? (
                          <span className="text-red-600 dark:text-red-400 font-semibold">
                            ⚠️ ছবির লিঙ্কটি লোড করা যাচ্ছে না। দয়া করে postimages এর 'Direct link' নিশ্চিত করুন।
                          </span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>ছবি সঠিকভাবে পাওয়া গেছে!</span>
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                    পণ্যের বিবরণ:
                  </label>
                  <textarea
                    rows={2}
                    placeholder="পণ্যের গুণাগুণ ও বিস্তারিত বর্ণনা..."
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    className="w-full rounded-lg border border-indigo-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 py-2 px-3 text-xs text-slate-900 dark:text-white focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-purple-500 transition-all shadow-md tap-effect"
                >
                  {editingProductId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  <span>{editingProductId ? 'পরিবর্তন সেভ করুন' : 'পণ্য প্রকাশ করুন'}</span>
                </button>
              </form>
            </div>

            {/* List of existing products with edit & delete capability */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-3">
                বর্তমান প্রোডাক্ট তালিকা ({products.length} টি)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-xl border p-3 text-xs transition-colors ${
                      editingProductId === p.id
                        ? 'border-purple-500 bg-purple-50/70 dark:border-purple-500/70 dark:bg-purple-950/30'
                        : 'border-indigo-100 dark:border-zinc-800 bg-indigo-50/40 dark:bg-zinc-900/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.image}
                        alt={p.title}
                        className="h-10 w-10 rounded-lg object-cover bg-white dark:bg-zinc-900 border border-indigo-100 dark:border-transparent shrink-0"
                      />
                      <div className="max-w-[170px] min-w-0">
                        <span className="font-bold text-slate-900 dark:text-white block truncate">{p.title}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-purple-700 dark:text-purple-400 font-bold tabular-nums">৳{p.price.toLocaleString()}</span>
                          <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400 truncate">#{p.id}</span>
                        </div>
                      </div>
                    </div>

                    {pendingDeleteProdId === p.id ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => {
                            onDeleteProduct(p.id);
                            setPendingDeleteProdId(null);
                          }}
                          className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-500"
                        >
                          মুছুন
                        </button>
                        <button
                          onClick={() => setPendingDeleteProdId(null)}
                          className="rounded-lg bg-indigo-100 dark:bg-zinc-800 px-2 py-1 text-[11px] text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white"
                        >
                          বাতিল
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyWithFeedback(getProductShareUrl(p.id), `prod-link-${p.id}`)}
                          className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                            copiedKey === `prod-link-${p.id}`
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'text-purple-700 dark:text-purple-300 hover:bg-indigo-100 dark:hover:bg-zinc-800'
                          }`}
                          title="শেয়ারযোগ্য লিংক কপি করুন"
                        >
                          {copiedKey === `prod-link-${p.id}` ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>কপি হয়েছে</span>
                            </>
                          ) : (
                            <>
                              <Link2 className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">লিংক</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditProduct(p)}
                          className="p-1.5 rounded-lg text-indigo-600 dark:text-amber-400 hover:bg-indigo-100 dark:hover:bg-zinc-800 transition-colors"
                          title="এডিট / কাস্টমাইজ করুন"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteProdId(p.id)}
                          className="p-1.5 rounded-lg text-slate-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-indigo-100 dark:hover:bg-zinc-800 transition-colors"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SMART DYNAMIC ORDER FORM BUILDER */}
        {activeTab === 'form-builder' && (
          <AdminOrderFormBuilder
            forms={orderForms}
            categories={categories}
            products={products}
            settings={settings}
            onSaveForm={onSaveOrderForm}
            onDeleteForm={onDeleteOrderForm}
            onResetFormsToDefault={onResetOrderFormsToDefault}
          />
        )}

        {/* TAB 6: ORDERS MANAGEMENT */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ListOrdered className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                <span>সকল কাস্টমার অর্ডার ({orders.length})</span>
              </h3>
              <span className="text-xs text-slate-500 dark:text-zinc-400">
                প্রতিটি অর্ডারের পাশে <strong className="text-purple-700 dark:text-purple-300">PDF ডাউনলোড</strong> বাটনে ক্লিক করে বাংলা সোলাইমানলিপি ইনভয়েস সংরক্ষণ করুন
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-indigo-100 dark:border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-indigo-50/90 dark:bg-zinc-900 border-b border-indigo-100 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 font-bold">
                  <tr>
                    <th className="p-3">অর্ডার আইডি</th>
                    <th className="p-3">তারিখ</th>
                    <th className="p-3">পণ্য ও বিবরণ</th>
                    <th className="p-3">গ্রাহক ও ঠিকানা</th>
                    <th className="p-3">পেমেন্ট ও TrxID</th>
                    <th className="p-3">মূল্য</th>
                    <th className="p-3">স্ট্যাটাস পরিবর্তন</th>
                    <th className="p-3 text-right">ইনভয়েস PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-100 dark:divide-zinc-850 bg-white dark:bg-zinc-950">
                  {orders.map((o) => {
                    const isDownloading = downloadingOrderId === o.id;
                    return (
                      <tr key={o.id} className="hover:bg-indigo-50/50 dark:hover:bg-zinc-900/50 align-top">
                        <td className="p-3 font-mono font-bold text-purple-700 dark:text-purple-400 whitespace-nowrap">
                          {o.id}
                          {o.formName && (
                            <span className="block text-[9px] font-sans font-semibold text-indigo-600 mt-0.5">
                              {o.formName}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-slate-500 dark:text-zinc-400 whitespace-nowrap">{o.orderDate}</td>
                        <td className="p-3 min-w-[210px]">
                          <span className="font-bold text-slate-900 dark:text-white block">{o.productTitle}</span>
                          {o.subscriptionPlan && (
                            <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">প্ল্যান: {o.subscriptionPlan}</span>
                          )}
                          {o.accountType && (
                            <span className="text-[10px] text-slate-500 dark:text-zinc-400 block">{o.accountType}</span>
                          )}
                          {(o.size || o.color || o.quantity) && (
                            <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                              {[
                                o.size ? `সাইজ: ${o.size}` : '',
                                o.color ? `কালার: ${o.color}` : '',
                                o.quantity ? `পরিমাণ: ${o.quantity}` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          )}
                          {o.printFormat && (
                            <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">{o.printFormat}</span>
                          )}
                          {o.gmailAddress && (
                            <span className="text-[10px] font-mono text-purple-700 dark:text-purple-400 block">{o.gmailAddress}</span>
                          )}
                          {o.customFields && o.customFields.length > 0 && (
                            <div className="mt-1.5 rounded-lg border border-indigo-100 bg-indigo-50/50 p-2 space-y-0.5">
                              {o.customFields.map((cf) => (
                                <div key={`${o.id}-${cf.fieldId}`} className="text-[10px] text-slate-700">
                                  <span className="font-bold text-slate-600">{cf.label}:</span>{' '}
                                  <span className="break-all">{cf.value}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {o.additionalNote && (
                            <span className="text-[10px] text-amber-700 dark:text-amber-400 block mt-0.5 italic">
                              নোট: {o.additionalNote}
                            </span>
                          )}
                        </td>
                        <td className="p-3 min-w-[160px]">
                          <span className="font-semibold text-slate-900 dark:text-white block">{o.customerName}</span>
                          <span className="font-mono text-slate-500 dark:text-zinc-400 block">{o.mobileNumber}</span>
                          {o.deliveryAddress && (
                            <span className="text-[11px] text-slate-500 dark:text-zinc-400 block mt-0.5 leading-snug">
                              {o.deliveryAddress}
                            </span>
                          )}
                          {o.deliveryEmail && (
                            <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 block">
                              {o.deliveryEmail}
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className="text-slate-700 dark:text-zinc-300 block whitespace-nowrap">{o.paymentMethod}</span>
                          {o.transactionId && (
                            <span className="font-mono text-amber-700 dark:text-amber-400 text-[10px] block">{o.transactionId}</span>
                          )}
                        </td>
                        <td className="p-3 font-bold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                          <span>৳{o.totalAmount.toLocaleString()}</span>
                          {o.priceBreakdown && (
                            <div className="text-[10px] font-normal text-slate-500 mt-0.5 space-y-0.5">
                              {o.priceBreakdown.serviceCharge > 0 && (
                                <span className="block">+৳{o.priceBreakdown.serviceCharge} চার্জ</span>
                              )}
                              {o.priceBreakdown.discountAmount > 0 && (
                                <span className="block text-emerald-600">
                                  -৳{o.priceBreakdown.discountAmount} ছাড় {o.priceBreakdown.couponCode ? `(${o.priceBreakdown.couponCode})` : ''}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <select
                            value={o.status}
                            onChange={(e) => onUpdateOrderStatus(o.id, e.target.value as OrderStatus)}
                            className={`rounded-lg px-2 py-1.5 text-[11px] font-bold border focus:outline-none ${
                              o.status === 'Completed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800'
                                : o.status === 'Shipped'
                                ? 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-800'
                                : o.status === 'Processing'
                                ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800'
                                : 'bg-indigo-50 text-slate-700 border-indigo-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700'
                            }`}
                          >
                            <option value="Pending">Pending (অপেক্ষমাণ)</option>
                            <option value="Processing">Processing (প্রক্রিয়াধীন)</option>
                            <option value="Shipped">Shipped (ডেলিভারিতে)</option>
                            <option value="Completed">Completed (সম্পন্ন)</option>
                            <option value="Cancelled">Cancelled (বাতিল)</option>
                          </select>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={isDownloading}
                            onClick={async () => {
                              setDownloadingOrderId(o.id);
                              try {
                                await generateOrderInvoicePdf(o, settings);
                              } finally {
                                setDownloadingOrderId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm shadow-purple-600/20 transition-all tap-effect"
                            title="বাংলা সোলাইমানলিপি PDF ডাউনলোড করুন"
                          >
                            {isDownloading ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>তৈরি হচ্ছে...</span>
                              </>
                            ) : (
                              <>
                                <Download className="h-3.5 w-3.5" />
                                <span>PDF ডাউনলোড</span>
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 7: SAFE DATA BACKUP & DOMAIN MIGRATION */}
        {activeTab === 'migration' && (
          <AdminDataMigrationPanel
            categories={categories}
            products={products}
            settings={settings}
            orderForms={orderForms}
            onImportData={onImportData}
          />
        )}

        {/* Bottom Safety / Reset */}
        <div className="mt-8 pt-4 border-t border-indigo-100 dark:border-zinc-800 flex items-center justify-between text-xs text-slate-500 dark:text-zinc-500">
          <span>ZENORA Store Admin Portal (Authorized: {adminEmail})</span>
          {pendingReset ? (
            <div className="flex items-center gap-2">
              <span className="text-amber-700 dark:text-amber-400 font-semibold">রিসেট করবেন?</span>
              <button
                onClick={() => {
                  onResetData();
                  setPendingReset(false);
                }}
                className="rounded-lg bg-red-600 px-3 py-1 text-white font-bold hover:bg-red-500"
              >
                হ্যাঁ, রিসেট করুন
              </button>
              <button
                onClick={() => setPendingReset(false)}
                className="rounded-lg bg-indigo-100 dark:bg-zinc-800 px-2.5 py-1 text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white"
              >
                না
              </button>
            </div>
          ) : (
            <button
              onClick={() => setPendingReset(true)}
              className="text-slate-500 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 underline transition-colors"
            >
              ডিফল্ট ডেমো ডেটা রিসেট করুন
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
