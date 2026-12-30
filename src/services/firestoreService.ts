import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  onSnapshot,
  deleteDoc,
  updateDoc,
  writeBatch,
  query,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Category, Product, Order, StoreSettings, OrderStatus, OrderFormTemplate } from '../types';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS, INITIAL_SETTINGS } from '../data/initialData';
import { DEFAULT_ORDER_FORMS } from '../data/defaultOrderForms';

// Strip undefined properties recursively (Firestore rejects undefined values)
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

// Save Order to Firestore
export async function saveOrderToFirestore(order: Order): Promise<void> {
  if (!db) return;
  try {
    const docRef = doc(db, 'orders', order.id);
    await setDoc(docRef, stripUndefined(order));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${order.id}`);
  }
}

// Get single Order by exact ID from Firestore (public tracking lookup)
export async function getOrderByIdFromFirestore(orderId: string): Promise<Order | null> {
  if (!db) return null;
  const cleanId = orderId.trim();
  if (!VALID_ID_REGEX.test(cleanId)) {
    return null;
  }

  const candidates = Array.from(new Set([cleanId, cleanId.toUpperCase()]));
  for (const candidate of candidates) {
    try {
      const snap = await getDoc(doc(db, 'orders', candidate));
      if (snap.exists()) {
        return snap.data() as Order;
      }
    } catch (error) {
      if (isTransientNetworkError(error)) {
        return null;
      }
      handleFirestoreError(error, OperationType.GET, `orders/${candidate}`);
    }
  }
  return null;
}

// Update Order status in Firestore
export async function updateOrderStatusInFirestore(orderId: string, status: OrderStatus): Promise<void> {
  if (!db) return;
  try {
    const docRef = doc(db, 'orders', orderId);
    await updateDoc(docRef, { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

// Save Category to Firestore
export async function saveCategoryToFirestore(category: Category): Promise<void> {
  if (!db) return;
  try {
    const docRef = doc(db, 'categories', category.id);
    await setDoc(docRef, stripUndefined(category));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `categories/${category.id}`);
  }
}

// Delete Category from Firestore
export async function deleteCategoryFromFirestore(categoryId: string): Promise<void> {
  if (!db) return;
  try {
    const docRef = doc(db, 'categories', categoryId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

// Save Product to Firestore
export async function saveProductToFirestore(product: Product): Promise<void> {
  if (!db) return;
  try {
    const docRef = doc(db, 'products', product.id);
    await setDoc(docRef, stripUndefined(product));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `products/${product.id}`);
  }
}

// Batch save Products (e.g. after slider reordering)
export async function saveProductsBatchToFirestore(productsList: Product[]): Promise<void> {
  if (!db || productsList.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const prod of productsList) {
      batch.set(doc(db, 'products', prod.id), stripUndefined(prod));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products_batch');
  }
}

// Delete Product from Firestore
export async function deleteProductFromFirestore(productId: string): Promise<void> {
  if (!db) return;
  try {
    const docRef = doc(db, 'products', productId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

// Save Dynamic Order Form Template to Firestore
export async function saveOrderFormToFirestore(form: OrderFormTemplate): Promise<void> {
  if (!db) return;
  try {
    const docRef = doc(db, 'orderForms', form.id);
    await setDoc(docRef, stripUndefined(form));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orderForms/${form.id}`);
  }
}

// Delete Dynamic Order Form Template from Firestore
export async function deleteOrderFormFromFirestore(formId: string): Promise<void> {
  if (!db) return;
  try {
    const docRef = doc(db, 'orderForms', formId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orderForms/${formId}`);
  }
}

// Batch save Dynamic Order Form Templates (e.g. Reset to Default or Initial Seed)
export async function saveOrderFormsBatchToFirestore(forms: OrderFormTemplate[]): Promise<void> {
  if (!db || forms.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const form of forms) {
      batch.set(doc(db, 'orderForms', form.id), stripUndefined(form));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'orderForms_batch');
  }
}

// Save Store Settings to Firestore
export async function saveSettingsToFirestore(settings: StoreSettings): Promise<void> {
  if (!db) return;
  try {
    const docRef = doc(db, 'settings', 'global');
    await setDoc(docRef, stripUndefined(settings));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/global');
  }
}

// Safely write validated imported marketplace catalog & settings in chunked Firestore batches
export async function importMarketplaceDataToFirestore(payload: {
  categories: Category[];
  products: Product[];
  orderForms: OrderFormTemplate[];
  settings: StoreSettings | null;
}): Promise<void> {
  if (!db) return;
  const firestore = db;

  const operations: { path: [string, string]; data: unknown }[] = [];
  for (const cat of payload.categories) {
    operations.push({ path: ['categories', cat.id], data: stripUndefined(cat) });
  }
  for (const prod of payload.products) {
    operations.push({ path: ['products', prod.id], data: stripUndefined(prod) });
  }
  for (const form of payload.orderForms) {
    operations.push({ path: ['orderForms', form.id], data: stripUndefined(form) });
  }
  if (payload.settings) {
    operations.push({ path: ['settings', 'global'], data: stripUndefined(payload.settings) });
  }

  if (operations.length === 0) return;

  const CHUNK_SIZE = 400; // Strictly below Firestore 500-write batch limit
  for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
    const chunk = operations.slice(i, i + CHUNK_SIZE);
    try {
      const batch = writeBatch(firestore);
      for (const op of chunk) {
        batch.set(doc(firestore, op.path[0], op.path[1]), op.data);
      }
      await batch.commit();
    } catch (error) {
      // Fallback per-record write so one oversized/invalid document doesn't block all remaining valid items
      let lastErr: unknown = error;
      let anySuccess = false;
      for (const op of chunk) {
        try {
          await setDoc(doc(firestore, op.path[0], op.path[1]), op.data);
          anySuccess = true;
        } catch (itemErr) {
          lastErr = itemErr;
        }
      }
      if (!anySuccess) {
        handleFirestoreError(lastErr, OperationType.WRITE, 'import_marketplace_batch');
      }
    }
  }
}

// Seed default categories, products, orderForms, and settings to Firestore if collections are empty (Admin only)
export async function seedCatalogIfEmpty(): Promise<void> {
  if (!db) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  try {
    const [catSnap, prodSnap, settingsSnap, orderFormsSnap] = await Promise.all([
      getDocs(collection(db, 'categories')),
      getDocs(collection(db, 'products')),
      getDoc(doc(db, 'settings', 'global')),
      getDocs(collection(db, 'orderForms')),
    ]);

    const batch = writeBatch(db);
    let hasWrites = false;

    if (catSnap.empty) {
      for (const cat of INITIAL_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), stripUndefined(cat));
        hasWrites = true;
      }
    }

    if (prodSnap.empty) {
      for (const prod of INITIAL_PRODUCTS) {
        batch.set(doc(db, 'products', prod.id), stripUndefined(prod));
        hasWrites = true;
      }
    }

    if (!settingsSnap.exists()) {
      batch.set(doc(db, 'settings', 'global'), stripUndefined(INITIAL_SETTINGS));
      hasWrites = true;
    }

    if (orderFormsSnap.empty) {
      for (const form of DEFAULT_ORDER_FORMS) {
        batch.set(doc(db, 'orderForms', form.id), stripUndefined(form));
        hasWrites = true;
      }
    }

    if (hasWrites) {
      await batch.commit();
    }
  } catch (error) {
    if (isTransientNetworkError(error)) return;
    handleFirestoreError(error, OperationType.WRITE, 'catalog_seed');
  }
}

function isTransientNetworkError(error: unknown): boolean {
  const code = (error as { code?: string })?.code;
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('network')
  );
}

// Subscribe to real-time collections
export function subscribeToOrders(onUpdate: (orders: Order[]) => void) {
  if (!db) return () => {};
  const colRef = collection(db, 'orders');
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: Order[] = [];
      snapshot.forEach((d) => list.push(d.data() as Order));
      if (list.length > 0) {
        onUpdate(list);
      }
    },
    (error) => {
      if (isTransientNetworkError(error)) return;
      handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  );
}

export function subscribeToProducts(onUpdate: (products: Product[]) => void) {
  if (!db) return () => {};
  const colRef = collection(db, 'products');
  return onSnapshot(
    colRef,
    (snapshot) => {
      if (!snapshot.empty) {
        const list: Product[] = [];
        snapshot.forEach((d) => list.push(d.data() as Product));
        list.sort((a, b) => (a.sortOrder ?? 99999) - (b.sortOrder ?? 99999));
        onUpdate(list);
      }
    },
    (error) => {
      if (isTransientNetworkError(error)) return;
      handleFirestoreError(error, OperationType.LIST, 'products');
    }
  );
}

export function subscribeToCategories(onUpdate: (categories: Category[]) => void) {
  if (!db) return () => {};
  const colRef = collection(db, 'categories');
  return onSnapshot(
    colRef,
    (snapshot) => {
      if (!snapshot.empty) {
        const list: Category[] = [];
        snapshot.forEach((d) => list.push(d.data() as Category));
        onUpdate(list);
      }
    },
    (error) => {
      if (isTransientNetworkError(error)) return;
      handleFirestoreError(error, OperationType.LIST, 'categories');
    }
  );
}

export function subscribeToOrderForms(
  onUpdate: (forms: OrderFormTemplate[]) => void,
  isAdminUser: boolean
) {
  if (!db) return () => {};
  const colRef = collection(db, 'orderForms');
  const q = isAdminUser ? colRef : query(colRef, where('status', '==', 'published'));

  return onSnapshot(
    q,
    (snapshot) => {
      if (!snapshot.empty) {
        const list: OrderFormTemplate[] = [];
        snapshot.forEach((d) => list.push(d.data() as OrderFormTemplate));
        list.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
        onUpdate(list);
      }
    },
    (error) => {
      if (isTransientNetworkError(error)) return;
      handleFirestoreError(error, OperationType.LIST, 'orderForms');
    }
  );
}

export function subscribeToSettings(onUpdate: (settings: StoreSettings) => void) {
  if (!db) return () => {};
  const docRef = doc(db, 'settings', 'global');
  return onSnapshot(
    docRef,
    (docSnap) => {
      if (docSnap.exists()) {
        onUpdate(docSnap.data() as StoreSettings);
      }
    },
    (error) => {
      if (isTransientNetworkError(error)) return;
      handleFirestoreError(error, OperationType.GET, 'settings/global');
    }
  );
}
