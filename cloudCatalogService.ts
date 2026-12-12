import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  limit,
  onSnapshot,
  QueryDocumentSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AdsterraConfig,
  AiPromptItem,
  AppNotification,
  BookItem,
  BrandLogoConfig,
  BroadcastConfig,
  DocAppItem,
  DramaItem,
  PaymentMethodItem,
  PhotoEditItem,
  PublicStorageSummary,
  ServicePlanItem,
  ShoppingItem,
  SiteCustomizationConfig,
  SupportConfig,
  ToolId,
} from '../types';

export type CatalogCollectionType =
  | 'drama'
  | 'docs'
  | 'servicePlans'
  | 'aiPrompts'
  | 'photoEdits'
  | 'shopping'
  | 'books'
  | 'notifications';

export interface CatalogEntityBase {
  id: string;
  enabled?: boolean;
  _cloudDocId?: string;
}

export interface GroupedCatalogData {
  dramas: DramaItem[];
  docsApps: DocAppItem[];
  servicePlans: ServicePlanItem[];
  aiPrompts: AiPromptItem[];
  photoEdits: PhotoEditItem[];
  shoppingItems: ShoppingItem[];
  books: BookItem[];
  notifications: AppNotification[];
}

export interface GlobalAppConfigPayload {
  adsterra?: AdsterraConfig;
  broadcast?: BroadcastConfig;
  enabledTools?: Record<ToolId, boolean>;
  supportConfig?: SupportConfig;
  paymentMethods?: PaymentMethodItem[];
  brandLogo?: BrandLogoConfig;
  siteConfig?: SiteCustomizationConfig;
  hijriOffsetDays?: number;
  storageSummary?: PublicStorageSummary;
}

const MAX_FIRESTORE_PAYLOAD_BYTES = 880_000;

export const LEGACY_CLOUD_LS_KEYS = [
  'hadi_dramas',
  'hadi_docs_apps',
  'hadi_service_plans',
  'hadi_ai_prompts',
  'hadi_photo_edits',
  'hadi_shopping',
  'hadi_books',
  'hadi_notifications',
  'hadi_broadcast',
  'hadi_site_config',
  'hadi_enabled_tools',
  'hadi_support',
  'hadi_payment_methods',
  'hadi_brand_logo',
  'hadi_adsterra',
] as const;

export function clearLegacyCloudLocalCache(): void {
  try {
    LEGACY_CLOUD_LS_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage access errors
  }
}

export function createEmptyCatalogData(): GroupedCatalogData {
  return {
    dramas: [],
    docsApps: [],
    servicePlans: [],
    aiPrompts: [],
    photoEdits: [],
    shoppingItems: [],
    books: [],
    notifications: [],
  };
}

export function sanitizeCatalogId(type: CatalogCollectionType, rawId: string): string {
  return `${type}_${rawId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

function stripUndefined<T>(value: T): Record<string, unknown> {
  const cloned = JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
  delete cloned._cloudDocId;
  return cloned;
}

function getPayloadSizeBytes(payload: Record<string, unknown>): number {
  return JSON.stringify(payload).length;
}

function sanitizeImageUrl(url?: string): string | undefined {
  if (!url) return url;
  // Never resurrect hardcoded legacy placeholder paths from earlier demo builds
  if (
    url.startsWith('/src/assets/') ||
    url.includes('photo_edit_cinematic') ||
    url.includes('photo_edit_architectural') ||
    url.includes('photo_edit_nightglow') ||
    url.includes('photo_edit_studio') ||
    url.includes('broadcast_banner_gold')
  ) {
    return undefined;
  }
  return url;
}

export function formatCloudErrorMessage(err: unknown, lang: 'bn' | 'en' = 'bn'): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return lang === 'bn'
      ? '⚠️ ক্লাউড অনুমতি পাওয়া যায়নি। উপরে "Google Sync চালু করুন" দিয়ে mdabhadi2@gmail.com-এ লগইন করুন।'
      : '⚠️ Permission denied. Sign in with mdabhadi2@gmail.com using Connect Google Sync.';
  }
  if (raw.includes('OVERSIZE_PAYLOAD')) {
    return lang === 'bn'
      ? '⚠️ ফাইলটি 880 KB-এর চেয়ে বড়! ক্লাউডে সরাসরি রাখতে 880 KB-এর ছোট ফাইল বা Google Drive/URL লিংক ব্যবহার করুন।'
      : '⚠️ Payload exceeds 880 KB Firestore limit. Use a smaller image or direct URL link.';
  }
  if (raw.includes('offline') || raw.includes('unavailable') || raw.includes('network')) {
    return lang === 'bn'
      ? '⚠️ ইন্টারনেট সংযোগ নেই বা সার্ভার সাময়িকভাবে অফলাইন। সংযোগ ঠিক করে আবার চেষ্টা করুন।'
      : '⚠️ Network offline or temporarily unavailable. Check connection and try again.';
  }
  return lang === 'bn' ? `⚠️ ক্লাউড এরর: ${raw.slice(0, 120)}` : `⚠️ Cloud error: ${raw.slice(0, 120)}`;
}

function mapDocsToGroupedCatalog(docs: QueryDocumentSnapshot[]): GroupedCatalogData {
  const grouped = createEmptyCatalogData();

  for (const docSnap of docs) {
    const data = docSnap.data();
    const type = data.collectionType as CatalogCollectionType | undefined;
    const payload = data.payload as Record<string, unknown> | undefined;
    if (!type || !payload) continue;

    switch (type) {
      case 'drama': {
        const item = payload as unknown as DramaItem;
        grouped.dramas.push({
          ...item,
          thumbnailUrl: sanitizeImageUrl(item.thumbnailUrl),
          _cloudDocId: docSnap.id,
        } as DramaItem);
        break;
      }
      case 'docs': {
        const item = payload as unknown as DocAppItem;
        grouped.docsApps.push({
          ...item,
          thumbnailUrl: sanitizeImageUrl(item.thumbnailUrl),
          _cloudDocId: docSnap.id,
        } as DocAppItem);
        break;
      }
      case 'servicePlans': {
        const item = payload as unknown as ServicePlanItem;
        grouped.servicePlans.push({
          ...item,
          thumbnailUrl: sanitizeImageUrl(item.thumbnailUrl),
          _cloudDocId: docSnap.id,
        } as ServicePlanItem);
        break;
      }
      case 'aiPrompts': {
        const item = payload as unknown as AiPromptItem;
        grouped.aiPrompts.push({
          ...item,
          _cloudDocId: docSnap.id,
        } as AiPromptItem);
        break;
      }
      case 'photoEdits': {
        const item = payload as unknown as PhotoEditItem;
        grouped.photoEdits.push({
          ...item,
          imageUrl: sanitizeImageUrl(item.imageUrl) || '',
          _cloudDocId: docSnap.id,
        } as PhotoEditItem);
        break;
      }
      case 'shopping': {
        const item = payload as unknown as ShoppingItem;
        grouped.shoppingItems.push({
          ...item,
          thumbnailUrl: sanitizeImageUrl(item.thumbnailUrl),
          _cloudDocId: docSnap.id,
        } as ShoppingItem);
        break;
      }
      case 'books': {
        const item = payload as unknown as BookItem;
        grouped.books.push({
          ...item,
          _cloudDocId: docSnap.id,
        } as BookItem);
        break;
      }
      case 'notifications': {
        const item = payload as unknown as AppNotification;
        grouped.notifications.push({
          ...item,
          _cloudDocId: docSnap.id,
        } as AppNotification);
        break;
      }
      default:
        break;
    }
  }

  // Keep newest created items first deterministically
  grouped.dramas.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  return grouped;
}

/**
 * Load all catalog items strictly from Firestore server (bypassing stale memory/cache),
 * falling back to standard getDocs only when offline.
 */
export async function loadCatalogFromServer(includeDisabled = false): Promise<GroupedCatalogData> {
  const q = includeDisabled
    ? query(collection(db, 'catalog'), limit(300))
    : query(collection(db, 'catalog'), where('enabled', '==', true), limit(300));
  try {
    const snap = await getDocsFromServer(q);
    return mapDocsToGroupedCatalog(snap.docs);
  } catch {
    try {
      const snap = await getDocs(q);
      return mapDocsToGroupedCatalog(snap.docs);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'catalog');
    }
  }
}

export async function loadCatalogOnce(includeDisabled = false): Promise<GroupedCatalogData> {
  return loadCatalogFromServer(includeDisabled);
}

/**
 * Subscribe to real-time catalog updates from Firestore.
 * Always emits the exact Firestore state — including empty arrays when all items are deleted.
 */
export function subscribeToCatalog(
  onData: (data: GroupedCatalogData, meta: { fromCache: boolean }) => void,
  onError?: (error: unknown) => void,
  includeDisabled = false
): Unsubscribe {
  const q = includeDisabled
    ? query(collection(db, 'catalog'), limit(300))
    : query(collection(db, 'catalog'), where('enabled', '==', true), limit(300));
  return onSnapshot(
    q,
    (snap) => {
      onData(mapDocsToGroupedCatalog(snap.docs), { fromCache: snap.metadata.fromCache });
    },
    (error) => {
      console.error('Firestore catalog listener error:', error);
      onError?.(error);
    }
  );
}

/**
 * Add or overwrite an item in Firestore `catalog` collection.
 */
export async function addCatalogItem<T extends CatalogEntityBase>(
  type: CatalogCollectionType,
  item: T
): Promise<void> {
  const cid = item._cloudDocId || sanitizeCatalogId(type, item.id);
  const cleanPayload = stripUndefined(item);
  if (getPayloadSizeBytes(cleanPayload) > MAX_FIRESTORE_PAYLOAD_BYTES) {
    throw new Error('OVERSIZE_PAYLOAD');
  }

  try {
    await setDoc(doc(db, 'catalog', cid), {
      id: cid,
      collectionType: type,
      enabled: item.enabled ?? true,
      payload: cleanPayload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `catalog/${cid}`);
  }
}

/**
 * Update an existing item in Firestore `catalog` collection.
 */
export async function updateCatalogItem<T extends CatalogEntityBase>(
  type: CatalogCollectionType,
  item: T
): Promise<void> {
  const cid = item._cloudDocId || sanitizeCatalogId(type, item.id);
  const cleanPayload = stripUndefined(item);
  if (getPayloadSizeBytes(cleanPayload) > MAX_FIRESTORE_PAYLOAD_BYTES) {
    throw new Error('OVERSIZE_PAYLOAD');
  }

  try {
    await setDoc(doc(db, 'catalog', cid), {
      id: cid,
      collectionType: type,
      enabled: item.enabled ?? true,
      payload: cleanPayload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `catalog/${cid}`);
  }
}

/**
 * Permanently delete an item from Firestore `catalog` collection.
 * Deletes both canonical sanitized doc ID and legacy `_cloudDocId` if different.
 */
export async function deleteCatalogItem(
  type: CatalogCollectionType,
  itemId: string,
  cloudDocId?: string
): Promise<void> {
  const canonicalId = sanitizeCatalogId(type, itemId);
  const targets = Array.from(new Set([canonicalId, cloudDocId].filter(Boolean) as string[]));
  try {
    await Promise.all(targets.map((docId) => deleteDoc(doc(db, 'catalog', docId))));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `catalog/${targets[0]}`);
  }
}

/**
 * Admin-only utility: permanently removes ALL documents in Firestore `catalog` collection.
 */
export async function purgeAllCloudCatalog(): Promise<number> {
  try {
    const snap = await getDocsFromServer(query(collection(db, 'catalog'), limit(300)));
    await Promise.all(snap.docs.map((d) => deleteDoc(doc(db, 'catalog', d.id))));
    return snap.docs.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'catalog');
  }
}

/**
 * Subscribe to global app configuration in Firestore (`app_config/global`).
 * Passes `null` when the document does not exist yet so callers know initialization finished.
 */
export function subscribeToGlobalConfig(
  onData: (data: GlobalAppConfigPayload | null, meta: { fromCache: boolean }) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const globalRef = doc(db, 'app_config', 'global');
  return onSnapshot(
    globalRef,
    (snap) => {
      onData(snap.exists() ? (snap.data() as GlobalAppConfigPayload) : null, {
        fromCache: snap.metadata.fromCache,
      });
    },
    (error) => {
      console.error('Firestore global config listener error:', error);
      onError?.(error);
    }
  );
}

/**
 * Load global app configuration directly from Firestore server (`app_config/global`).
 */
export async function loadGlobalConfigFromServer(): Promise<GlobalAppConfigPayload | null> {
  const ref = doc(db, 'app_config', 'global');
  try {
    const snap = await getDocFromServer(ref);
    if (!snap.exists()) return null;
    return snap.data() as GlobalAppConfigPayload;
  } catch {
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) return null;
      return snap.data() as GlobalAppConfigPayload;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'app_config/global');
    }
  }
}

export async function loadGlobalConfigOnce(): Promise<GlobalAppConfigPayload | null> {
  return loadGlobalConfigFromServer();
}

/**
 * Persist global app configuration to Firestore (`app_config/global`).
 */
export async function saveGlobalConfig(config: Required<GlobalAppConfigPayload>): Promise<void> {
  try {
    const cleanConfig = stripUndefined(config);
    if (getPayloadSizeBytes(cleanConfig) > MAX_FIRESTORE_PAYLOAD_BYTES) {
      throw new Error('OVERSIZE_PAYLOAD');
    }
    await setDoc(doc(db, 'app_config', 'global'), {
      ...cleanConfig,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'app_config/global');
  }
}
