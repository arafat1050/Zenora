import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { CategorySlider } from './components/CategorySlider';
import { CategoryPageView } from './components/CategoryPageView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { OrderFormModal } from './components/OrderFormModal';
import { OrderSuccessModal } from './components/OrderSuccessModal';
import { OrderTrackerView } from './components/OrderTrackerView';
import { AdminManagerModal } from './components/AdminManagerModal';
import { GoogleAdminAuthModal } from './components/GoogleAdminAuthModal';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { NoticeBox } from './components/NoticeBox';
import { FeaturedTransparentSlider } from './components/FeaturedTransparentSlider';
import { CategorySquareGrid } from './components/CategorySquareGrid';
import { PWAInstallPopup, OfflineIndicator } from './components/PWAInstallModal';
import { useAntiScreenshot } from './hooks/useAntiScreenshot';
import { extractSharedProductIdFromUrl } from './utils/productLink';

import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_SETTINGS,
  normalizeProductImages,
  normalizeCategoryImages,
  normalizeSettingsImages,
  REMOVED_CATEGORY_IDS,
  REMOVED_FORM_IDS,
} from './data/initialData';
import { DEFAULT_ORDER_FORMS } from './data/defaultOrderForms';
import {
  saveOrderToFirestore,
  updateOrderStatusInFirestore,
  saveCategoryToFirestore,
  deleteCategoryFromFirestore,
  saveProductToFirestore,
  saveProductsBatchToFirestore,
  deleteProductFromFirestore,
  saveOrderFormToFirestore,
  deleteOrderFormFromFirestore,
  saveOrderFormsBatchToFirestore,
  saveSettingsToFirestore,
  importMarketplaceDataToFirestore,
  seedCatalogIfEmpty,
  subscribeToOrders,
  subscribeToProducts,
  subscribeToCategories,
  subscribeToOrderForms,
  subscribeToSettings,
} from './services/firestoreService';
import type { ImportApplyPayload, ImportApplyResult } from './components/AdminDataMigrationPanel';
import {
  auth,
  onAuthStateChanged,
  signOut,
  testConnection,
  AUTHORIZED_ADMIN_EMAIL,
} from './lib/firebase';
import {
  Category,
  Product,
  Order,
  CartItem,
  CategoryId,
  OrderStatus,
  StoreSettings,
  OrderFormTemplate,
} from './types';
import { ShieldAlert } from 'lucide-react';

function readLocalStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Anti-screenshot & Anti-download protection
  const { warningMessage } = useAntiScreenshot();

  // Persistence via localStorage or defaults
  const [categories, setCategories] = useState<Category[]>(() =>
    readLocalStorage<Category[]>('explore_categories', INITIAL_CATEGORIES)
      .filter((c) => !REMOVED_CATEGORY_IDS.has(c.id.toLowerCase()))
      .map(normalizeCategoryImages)
  );

  const [products, setProducts] = useState<Product[]>(() =>
    readLocalStorage<Product[]>('explore_products', INITIAL_PRODUCTS)
      .filter((p) => !REMOVED_CATEGORY_IDS.has(p.categoryId.toLowerCase()))
      .map(normalizeProductImages)
  );

  const [orders, setOrders] = useState<Order[]>(() =>
    readLocalStorage<Order[]>('explore_orders', INITIAL_ORDERS)
  );

  const [settings, setSettings] = useState<StoreSettings>(() =>
    normalizeSettingsImages(
      readLocalStorage<StoreSettings>('explore_settings', INITIAL_SETTINGS)
    )
  );

  const [orderForms, setOrderForms] = useState<OrderFormTemplate[]>(() =>
    readLocalStorage<OrderFormTemplate[]>('explore_order_forms', DEFAULT_ORDER_FORMS).filter(
      (f) => !REMOVED_FORM_IDS.has(f.id)
    )
  );

  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readLocalStorage<CartItem[]>('explore_cart', [])
  );

  // Enforce Light Mode (Dark Mode toggle hidden per store settings)
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    try {
      localStorage.setItem('explore_theme', 'light');
    } catch {
      // ignore storage errors
    }
  }, []);

  // Real Firebase Admin authentication state
  const [authReady, setAuthReady] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [isGoogleAuthOpen, setIsGoogleAuthOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const showTemporarySyncError = (msg: string) => {
    setSyncError(msg);
    setTimeout(() => setSyncError(null), 5000);
  };

  // Track real Firebase Auth session
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      setAdminEmail(null);
      return;
    }

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      const email = user?.email?.toLowerCase().trim() || '';
      if (user && user.emailVerified && email === AUTHORIZED_ADMIN_EMAIL.toLowerCase()) {
        setAdminEmail(user.email || AUTHORIZED_ADMIN_EMAIL);
      } else {
        setAdminEmail(null);
      }
      setAuthReady(true);
    });

    return () => unsubscribeAuth();
  }, []);

  // Initial connection test & public Firestore subscriptions
  useEffect(() => {
    testConnection();

    const unsubProducts = subscribeToProducts((liveProducts) => {
      if (liveProducts && liveProducts.length > 0) {
        const filtered = liveProducts
          .filter((p) => !REMOVED_CATEGORY_IDS.has(p.categoryId.toLowerCase()))
          .map(normalizeProductImages);
        setProducts(filtered);
      }
    });

    const unsubCategories = subscribeToCategories((liveCategories) => {
      if (liveCategories && liveCategories.length > 0) {
        const filtered = liveCategories
          .filter((c) => !REMOVED_CATEGORY_IDS.has(c.id.toLowerCase()))
          .map(normalizeCategoryImages);
        setCategories(filtered);
      }
    });

    const unsubSettings = subscribeToSettings((liveSettings) => {
      if (liveSettings) {
        setSettings(normalizeSettingsImages(liveSettings));
      }
    });

    return () => {
      unsubProducts();
      unsubCategories();
      unsubSettings();
    };
  }, []);

  // Admin-only orders subscription & initial catalog seed
  useEffect(() => {
    if (!authReady || adminEmail?.toLowerCase() !== AUTHORIZED_ADMIN_EMAIL.toLowerCase()) {
      return;
    }

    const runSeed = () => {
      seedCatalogIfEmpty().catch(() => {
        // Seed errors are logged via handleFirestoreError
      });
    };

    runSeed();
    window.addEventListener('online', runSeed);

    const unsubOrders = subscribeToOrders((liveOrders) => {
      if (liveOrders && liveOrders.length > 0) {
        setOrders(liveOrders);
      }
    });

    return () => {
      window.removeEventListener('online', runSeed);
      unsubOrders();
    };
  }, [authReady, adminEmail]);

  // Dynamic Order Forms subscription (admin gets all drafts + published; customers get published only)
  useEffect(() => {
    if (!authReady) return;
    const isAdminUser = adminEmail?.toLowerCase() === AUTHORIZED_ADMIN_EMAIL.toLowerCase();
    const unsubForms = subscribeToOrderForms((liveForms) => {
      if (liveForms && liveForms.length > 0) {
        setOrderForms(liveForms.filter((f) => !REMOVED_FORM_IDS.has(f.id)));
      }
    }, isAdminUser);

    return () => {
      unsubForms();
    };
  }, [authReady, adminEmail]);

  // Save changes to localStorage for local fast fallback
  useEffect(() => {
    localStorage.setItem('explore_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('explore_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('explore_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('explore_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('explore_order_forms', JSON.stringify(orderForms));
  }, [orderForms]);

  useEffect(() => {
    localStorage.setItem('explore_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Views & Navigation State
  const [currentView, setCurrentView] = useState<'home' | 'category' | 'track'>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('physical');

  // Modals state
  const [activeDetailProduct, setActiveDetailProduct] = useState<Product | null>(null);
  const [pendingSharedProductId, setPendingSharedProductId] = useState<string | null>(() =>
    extractSharedProductIdFromUrl()
  );
  const [orderModalProduct, setOrderModalProduct] = useState<Product | null>(null);
  const [orderModalOptions, setOrderModalOptions] = useState<any>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isInstallPopupOpen, setIsInstallPopupOpen] = useState(false);
  const [trackTargetId, setTrackTargetId] = useState<string>('');

  // Resolve shared product deep-link (?product=<id>) as soon as products load (including Firestore live updates)
  useEffect(() => {
    if (!pendingSharedProductId) return;
    const matched = products.find((p) => p.id === pendingSharedProductId);
    if (matched) {
      setActiveDetailProduct(matched);
      setPendingSharedProductId(null);
    }
  }, [pendingSharedProductId, products]);

  // Keep browser URL synchronized with active product modal for easy sharing
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const basePath = window.location.pathname.replace(/\/product\/[^/?#]+.*$/i, '/');
      if (activeDetailProduct) {
        const nextSearch = `?product=${encodeURIComponent(activeDetailProduct.id)}`;
        if (window.location.search !== nextSearch) {
          window.history.replaceState(null, '', `${basePath}${nextSearch}`);
        }
      } else if (!pendingSharedProductId && window.location.search.includes('product=')) {
        window.history.replaceState(null, '', basePath);
      }
    } catch {
      // ignore history errors
    }
  }, [activeDetailProduct, pendingSharedProductId]);

  // Navigation handler
  const handleNavigate = (view: 'home' | 'category' | 'track' | 'admin', catId?: CategoryId) => {
    if (view === 'home') {
      setCurrentView('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'category' && catId) {
      setSelectedCategoryId(catId);
      setCurrentView('category');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'track') {
      setCurrentView('track');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenAdminTrigger = () => {
    if (adminEmail?.toLowerCase() === AUTHORIZED_ADMIN_EMAIL.toLowerCase()) {
      setIsAdminOpen(true);
    } else {
      setIsGoogleAuthOpen(true);
    }
  };

  const handleGoogleAuthSuccess = (email: string) => {
    setAdminEmail(email);
    setIsGoogleAuthOpen(false);
    setIsAdminOpen(true);
  };

  const handleAdminLogout = async () => {
    try {
      if (auth) {
        await signOut(auth);
      }
    } finally {
      setAdminEmail(null);
      setIsAdminOpen(false);
    }
  };

  // Cart operations
  const handleAddToCart = (item: CartItem) => {
    setCartItems((prev) => [item, ...prev]);
    setActiveDetailProduct(null);
    setIsCartOpen(true);
  };

  const handleRemoveCartItem = (itemId: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  const handleUpdateCartQuantity = (itemId: string, newQty: number) => {
    setCartItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, quantity: newQty } : i))
    );
  };

  const handleCheckoutFromCart = (item: CartItem) => {
    setIsCartOpen(false);
    setOrderModalProduct(item.product);
    setOrderModalOptions({
      activePrice: item.selectedPrice,
      quantity: item.quantity,
      selectedSize: item.selectedSize,
      selectedColor: item.selectedColor,
      selectedPlan: item.selectedPlan,
      selectedAccountType: item.selectedAccountType,
      selectedPrintFormat: item.selectedPrintFormat,
      selectedFrameSize: item.selectedFrameSize,
      selectedFrameColor: item.selectedFrameColor,
      customQuoteText: item.customQuoteText,
    });
  };

  // Direct quick order
  const handleQuickOrder = (product: Product) => {
    setOrderModalProduct(product);
    setOrderModalOptions(null);
  };

  // Proceed to order from PDP modal
  const handleProceedToOrderFromDetail = (product: Product, options: any) => {
    setActiveDetailProduct(null);
    setOrderModalProduct(product);
    setOrderModalOptions(options);
  };

  // Final Order Submission (Saves to Firestore and local state)
  const handleSubmitOrder = async (newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);
    setOrderModalProduct(null);
    setOrderModalOptions(null);
    setConfirmedOrder(newOrder);
    setCartItems((prev) => prev.filter((i) => i.productId !== newOrder.productId));

    try {
      await saveOrderToFirestore(newOrder);
    } catch {
      showTemporarySyncError('অর্ডার ক্লাউড ডাটাবেসে সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে অর্ডার আইডি সংরক্ষণ করুন।');
    }
  };

  // Track order redirect
  const handleTrackCreatedOrder = (orderId: string) => {
    setConfirmedOrder(null);
    setTrackTargetId(orderId);
    setCurrentView('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Admin Actions with Firestore persistence
  const handleAddCategory = async (newCat: Category) => {
    setCategories((prev) => [...prev, newCat]);
    try {
      await saveCategoryToFirestore(newCat);
    } catch {
      showTemporarySyncError('ক্যাটাগরি Firebase-এ সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const handleUpdateCategory = async (updatedCat: Category) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === updatedCat.id ? updatedCat : c))
    );

    const subMap = new Map(updatedCat.subCategories.map((s) => [s.id, s.name]));
    const modifiedProducts: Product[] = [];
    setProducts((prev) =>
      prev.map((p) => {
        if (p.categoryId !== updatedCat.id) return p;
        const nextSubName = p.subCategoryId ? subMap.get(p.subCategoryId) : undefined;
        const categoryNameChanged = p.categoryName !== updatedCat.name;
        const subNameChanged = Boolean(nextSubName && nextSubName !== p.subCategoryName);
        if (!categoryNameChanged && !subNameChanged) return p;
        const updatedProd: Product = {
          ...p,
          categoryName: updatedCat.name,
          ...(nextSubName ? { subCategoryName: nextSubName } : {}),
        };
        modifiedProducts.push(updatedProd);
        return updatedProd;
      })
    );

    try {
      await saveCategoryToFirestore(updatedCat);
      if (modifiedProducts.length > 0) {
        await saveProductsBatchToFirestore(modifiedProducts);
      }
    } catch {
      showTemporarySyncError('ক্যাটাগরি আপডেট Firebase-এ সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== catId));
    try {
      await deleteCategoryFromFirestore(catId);
    } catch {
      showTemporarySyncError('ক্যাটাগরি Firebase থেকে মুছতে সমস্যা হয়েছে।');
    }
  };

  const handleAddProduct = async (newProd: Product) => {
    setProducts((prev) => [newProd, ...prev]);
    try {
      await saveProductToFirestore(newProd);
    } catch {
      showTemporarySyncError('পণ্য Firebase-এ সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const handleUpdateProduct = async (updatedProd: Product) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === updatedProd.id ? updatedProd : p))
    );
    try {
      await saveProductToFirestore(updatedProd);
    } catch {
      showTemporarySyncError('পণ্য আপডেট Firebase-এ সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const handleReorderProducts = async (updatedSubset: Product[]) => {
    const updatedMap = new Map(updatedSubset.map((p) => [p.id, p]));
    setProducts((prev) =>
      prev
        .map((p) => updatedMap.get(p.id) || p)
        .sort((a, b) => (a.sortOrder ?? 99999) - (b.sortOrder ?? 99999))
    );
    try {
      await saveProductsBatchToFirestore(updatedSubset);
    } catch {
      showTemporarySyncError('স্লাইডার ক্রম Firebase-এ সংরক্ষণ করতে সমস্যা হয়েছে।');
    }
  };

  const handleDeleteProduct = async (prodId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== prodId));
    try {
      await deleteProductFromFirestore(prodId);
    } catch {
      showTemporarySyncError('পণ্য Firebase থেকে মুছতে সমস্যা হয়েছে।');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    try {
      await updateOrderStatusInFirestore(orderId, newStatus);
    } catch {
      showTemporarySyncError('অর্ডার স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।');
    }
  };

  const handleUpdateSettings = async (newSettings: StoreSettings) => {
    setSettings(newSettings);
    try {
      await saveSettingsToFirestore(newSettings);
    } catch {
      showTemporarySyncError('সেটিংস Firebase-এ সংরক্ষণ করতে সমস্যা হয়েছে।');
    }
  };

  const handleSaveOrderForm = async (form: OrderFormTemplate) => {
    setOrderForms((prev) => {
      const exists = prev.some((f) => f.id === form.id);
      return exists ? prev.map((f) => (f.id === form.id ? form : f)) : [...prev, form];
    });
    try {
      await saveOrderFormToFirestore(form);
    } catch {
      showTemporarySyncError('অর্ডার ফর্ম Firebase-এ সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const handleDeleteOrderForm = async (formId: string) => {
    setOrderForms((prev) => prev.filter((f) => f.id !== formId));
    try {
      await deleteOrderFormFromFirestore(formId);
    } catch {
      showTemporarySyncError('অর্ডার ফর্ম Firebase থেকে মুছতে সমস্যা হয়েছে।');
    }
  };

  const handleResetOrderFormsToDefault = async () => {
    setOrderForms(DEFAULT_ORDER_FORMS);
    try {
      await saveOrderFormsBatchToFirestore(DEFAULT_ORDER_FORMS);
    } catch {
      showTemporarySyncError('ডিফল্ট অর্ডার ফর্ম সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const handleResetData = () => {
    localStorage.removeItem('explore_categories');
    localStorage.removeItem('explore_products');
    localStorage.removeItem('explore_orders');
    localStorage.removeItem('explore_settings');
    localStorage.removeItem('explore_order_forms');
    localStorage.removeItem('explore_cart');
    setCategories(INITIAL_CATEGORIES);
    setProducts(INITIAL_PRODUCTS);
    setOrders(INITIAL_ORDERS);
    setSettings(INITIAL_SETTINGS);
    setOrderForms(DEFAULT_ORDER_FORMS);
    setCartItems([]);
    showTemporarySyncError('ডিফল্ট ডেমো ডেটা সফলভাবে রিসেট হয়েছে!');
  };

  const handleImportMarketplaceData = async (
    payload: ImportApplyPayload
  ): Promise<ImportApplyResult> => {
    const normalizedCategories = payload.nextCategories
      .filter((c) => !REMOVED_CATEGORY_IDS.has(c.id.toLowerCase()))
      .map(normalizeCategoryImages);
    const normalizedProducts = payload.nextProducts
      .filter((p) => !REMOVED_CATEGORY_IDS.has(p.categoryId.toLowerCase()))
      .map(normalizeProductImages);
    const normalizedSettings = normalizeSettingsImages(payload.nextSettings);
    const normalizedForms = payload.nextOrderForms.filter((f) => !REMOVED_FORM_IDS.has(f.id));

    setCategories(normalizedCategories);
    setProducts(normalizedProducts);
    setSettings(normalizedSettings);
    setOrderForms(normalizedForms);

    try {
      localStorage.setItem('explore_categories', JSON.stringify(normalizedCategories));
      localStorage.setItem('explore_products', JSON.stringify(normalizedProducts));
      localStorage.setItem('explore_settings', JSON.stringify(normalizedSettings));
      localStorage.setItem('explore_order_forms', JSON.stringify(normalizedForms));
    } catch {
      // ignore storage quota errors
    }

    try {
      await importMarketplaceDataToFirestore({
        categories: payload.categoriesToWrite,
        products: payload.productsToWrite,
        orderForms: payload.orderFormsToWrite,
        settings: payload.settingsToWrite,
      });
      return { firestoreSynced: true };
    } catch (error) {
      showTemporarySyncError('ডেটা লোকালি ইমপোর্ট হয়েছে, তবে Firebase-এ সিঙ্ক করতে সমস্যা হয়েছে।');
      return {
        firestoreSynced: false,
        error: error instanceof Error ? error.message : 'Firebase sync failed',
      };
    }
  };

  // Active category object for CategoryPageView
  const activeCategory =
    categories.find((c) => c.id === selectedCategoryId) || categories[0];

  const activeWarning = warningMessage || syncError;

  return (
    <div className="min-h-screen bg-[#f5f6fb] text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 flex flex-col font-sans selection:bg-purple-500 selection:text-white transition-colors duration-200">
      {/* Anti-screenshot & Sync Warning Banner */}
      {activeWarning && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 rounded-2xl border border-red-300 bg-red-50/95 text-red-900 dark:border-red-700 dark:bg-red-950/95 dark:text-red-200 px-5 py-3 text-xs font-bold shadow-2xl backdrop-blur-xl animate-in slide-in-from-top duration-200">
          <ShieldAlert className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0" />
          <span>{activeWarning}</span>
        </div>
      )}

      {/* Top Navigation */}
      <Navbar
        activeView={
          currentView === 'category'
            ? `category-${selectedCategoryId}`
            : currentView
        }
        onNavigate={handleNavigate}
        cartCount={cartItems.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenInstallPopup={() => setIsInstallPopupOpen(true)}
      />

      {/* Main View Router */}
      <main className="flex-1">
        {currentView === 'home' && (
          <div>
            {/* 16:9 Five-Slide Banner Showcase */}
            <Hero
              heroImage={settings.heroBackgroundImage}
              heroSlides={settings.heroSlides}
            />

            {/* In-Website Notice Box (Editable via Admin Panel) */}
            <NoticeBox
              title={settings.noticeBoxTitle}
              message={settings.noticeBoxMessage}
              visible={settings.showNoticeBox}
            />

            {/* Ultra-Transparent Highlights Auto-Slider */}
            <FeaturedTransparentSlider
              products={products}
              featuredProductIds={settings.featuredProductIds}
              onSelectProduct={(product) => setActiveDetailProduct(product)}
              onQuickOrder={handleQuickOrder}
            />

            {/* All Categories 1:1 Square Grid */}
            <CategorySquareGrid
              categories={categories}
              products={products}
              onSelectCategory={(categoryId) => handleNavigate('category', categoryId as CategoryId)}
            />

            {/* Category Sliders Container (Auto-sliding 3s each) */}
            <div id="category-sliders-container" className="py-6">
              {categories.map((cat, index) => {
                const catProducts = products.filter((p) => p.categoryId === cat.id);
                return (
                  <CategorySlider
                    key={cat.id}
                    category={cat}
                    products={catProducts}
                    index={index}
                    onViewAll={(categoryId) => handleNavigate('category', categoryId)}
                    onSelectProduct={(product) => setActiveDetailProduct(product)}
                    onQuickOrder={handleQuickOrder}
                  />
                );
              })}
            </div>
          </div>
        )}

        {currentView === 'category' && activeCategory && (
          <CategoryPageView
            category={activeCategory}
            allProducts={products}
            onBack={() => handleNavigate('home')}
            onSelectProduct={(product) => setActiveDetailProduct(product)}
            onQuickOrder={handleQuickOrder}
          />
        )}

        {currentView === 'track' && (
          <OrderTrackerView
            orders={orders}
            defaultOrderId={trackTargetId}
            onBack={() => handleNavigate('home')}
          />
        )}
      </main>

      {/* Footer with Discreet Admin Trigger at bottom */}
      <Footer
        onNavigate={handleNavigate}
        onOpenAdminLogin={handleOpenAdminTrigger}
        settings={settings}
      />

      {/* Modals & Drawers */}

      {/* 1. Product Detail Modal */}
      {activeDetailProduct && (
        <ProductDetailModal
          key={activeDetailProduct.id}
          product={activeDetailProduct}
          onClose={() => setActiveDetailProduct(null)}
          onAddToCart={handleAddToCart}
          onProceedToOrder={handleProceedToOrderFromDetail}
        />
      )}

      {/* 2. Tailored Order Form Modal (Category/Subcategory/Product Dynamic Form) */}
      {orderModalProduct && (
        <OrderFormModal
          product={orderModalProduct}
          categories={categories}
          orderForms={orderForms}
          initialOptions={orderModalOptions}
          settings={settings}
          onClose={() => {
            setOrderModalProduct(null);
            setOrderModalOptions(null);
          }}
          onSubmitOrder={handleSubmitOrder}
        />
      )}

      {/* 3. Order Success & Invoice Modal */}
      {confirmedOrder && (
        <OrderSuccessModal
          order={confirmedOrder}
          onClose={() => setConfirmedOrder(null)}
          onTrackOrder={handleTrackCreatedOrder}
        />
      )}

      {/* 4. Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        cartItems={cartItems}
        onClose={() => setIsCartOpen(false)}
        onRemoveItem={handleRemoveCartItem}
        onUpdateQuantity={handleUpdateCartQuantity}
        onCheckoutItem={handleCheckoutFromCart}
      />

      {/* 5. Google Admin Authentication Modal (Strict for bdhecker34@gmail.com) */}
      <GoogleAdminAuthModal
        isOpen={isGoogleAuthOpen}
        onClose={() => setIsGoogleAuthOpen(false)}
        onAuthSuccess={handleGoogleAuthSuccess}
      />

      {/* 6. Admin Manager Modal (Protected by Real Firebase Google Auth) */}
      {isAdminOpen && adminEmail?.toLowerCase() === AUTHORIZED_ADMIN_EMAIL.toLowerCase() && (
        <AdminManagerModal
          categories={categories}
          products={products}
          orders={orders}
          settings={settings}
          orderForms={orderForms}
          adminEmail={adminEmail}
          onClose={() => setIsAdminOpen(false)}
          onLogout={handleAdminLogout}
          onAddCategory={handleAddCategory}
          onUpdateCategory={handleUpdateCategory}
          onDeleteCategory={handleDeleteCategory}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onReorderProducts={handleReorderProducts}
          onDeleteProduct={handleDeleteProduct}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onUpdateSettings={handleUpdateSettings}
          onSaveOrderForm={handleSaveOrderForm}
          onDeleteOrderForm={handleDeleteOrderForm}
          onResetOrderFormsToDefault={handleResetOrderFormsToDefault}
          onResetData={handleResetData}
          onImportData={handleImportMarketplaceData}
        />
      )}

      {/* 7. PWA Auto-Open Install Popup & Offline Indicator */}
      <PWAInstallPopup
        forceOpen={isInstallPopupOpen}
        onCloseForce={() => setIsInstallPopupOpen(false)}
      />
      <OfflineIndicator />
    </div>
  );
}
