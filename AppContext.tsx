import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  DEFAULT_ADSTERRA,
  DEFAULT_AI_PROMPTS,
  DEFAULT_BOOKS,
  DEFAULT_BRAND_LOGO,
  DEFAULT_BROADCAST,
  DEFAULT_DOCS_APPS,
  DEFAULT_DRAMAS,
  DEFAULT_ENABLED_TOOLS,
  DEFAULT_NOTIFICATIONS,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_PHOTO_EDITS,
  DEFAULT_SERVICE_PLANS,
  DEFAULT_SHOPPING,
  DEFAULT_SITE_CONFIG,
  DEFAULT_SUPPORT,
} from '../data/defaults';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  addCatalogItem,
  CatalogCollectionType,
  CatalogEntityBase,
  clearLegacyCloudLocalCache,
  deleteCatalogItem,
  formatCloudErrorMessage,
  GlobalAppConfigPayload,
  GroupedCatalogData,
  loadCatalogFromServer,
  loadGlobalConfigFromServer,
  purgeAllCloudCatalog,
  saveGlobalConfig,
  subscribeToCatalog,
  subscribeToGlobalConfig,
  updateCatalogItem,
} from '../services/cloudCatalogService';
import {
  fetchStorageOverview,
  hydrateServerStorageFromFirestore,
  notifyRealtimeSync,
  toggleDriveAccountEnabled,
  toggleR2AccountEnabled,
} from '../services/multiStorageService';
import {
  AdsterraConfig,
  AiPromptItem,
  AppNotification,
  BookItem,
  BrandLogoConfig,
  BroadcastConfig,
  DeviceUserRecord,
  DocAppItem,
  DramaItem,
  DriveStorageAccountSummary,
  Language,
  NavTab,
  OwnTransaction,
  PartyMember,
  PasswordEntry,
  PaymentMethodItem,
  PhotoEditItem,
  PublicStorageSummary,
  R2StorageAccountSummary,
  SecurityConfig,
  ServiceOrder,
  ServicePlanItem,
  ShoppingItem,
  SiteCustomizationConfig,
  StorageDestination,
  SupportConfig,
  ThemeMode,
  ToolId,
  VaultFolder,
  VaultMediaItem,
} from '../types';

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function generateUID(): string {
  const existing = localStorage.getItem('hadi_device_uid');
  if (existing && /^HA-[A-Z0-9]{8}$/.test(existing)) return existing;
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = 'HA-';
  for (let i = 0; i < 8; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  localStorage.setItem('hadi_device_uid', id);
  return id;
}

function cleanBroadcastConfig(bc: BroadcastConfig): BroadcastConfig {
  const isLegacyImg = bc.imageUrl === '/src/assets/images/broadcast_banner_gold_1796811030253.jpg';
  const isLegacyTitle = bc.title === 'স্বাগতম — Hadi Assistant';
  return {
    ...DEFAULT_BROADCAST,
    ...bc,
    autoEventsEnabled: bc.autoEventsEnabled !== false,
    showDefaultLogoWhenEmpty: bc.showDefaultLogoWhenEmpty !== false,
    transitionType: bc.transitionType || DEFAULT_BROADCAST.transitionType || 'side_swipe',
    underGlowEnabled: bc.underGlowEnabled !== false,
    underGlowColors:
      Array.isArray(bc.underGlowColors) && bc.underGlowColors.length >= 2
        ? bc.underGlowColors
        : DEFAULT_BROADCAST.underGlowColors,
    imageUrl: isLegacyImg ? '' : bc.imageUrl || '',
    title: isLegacyImg && isLegacyTitle ? '' : bc.title || '',
    message: isLegacyImg && isLegacyTitle ? '' : bc.message || '',
  };
}

function buildPublicStorageSummary(
  drives: DriveStorageAccountSummary[],
  r2List: R2StorageAccountSummary[],
  fallbackR2: R2StorageAccountSummary
): PublicStorageSummary {
  const activeR2s = r2List.length > 0 ? r2List : fallbackR2.connected ? [fallbackR2] : [];
  const connectedDrives = drives.filter((d) => d.connected);
  const connectedR2s = activeR2s.filter((r) => r.connected);

  const items = [
    ...connectedDrives.map((d, idx) => ({
      id: d.id,
      label: d.gmail ? `Drive ${idx + 1} (${d.gmail})` : `Google Drive ${idx + 1}`,
      provider: 'gdrive' as const,
      enabled: d.enabled !== false,
      connected: true,
      usedBytes: Math.max(0, Number(d.usedBytes || 0)),
      limitBytes: Math.max(0, Number(d.limitBytes || 15 * 1024 * 1024 * 1024)),
    })),
    ...connectedR2s.map((r, idx) => ({
      id: r.id,
      label: r.label || `Cloudflare R2 ${idx + 1}`,
      provider: 'r2' as const,
      enabled: r.enabled !== false,
      connected: true,
      usedBytes: Math.max(0, Number(r.usedBytes || 0)),
      limitBytes: Math.max(0, Number(r.limitBytes || 10 * 1024 * 1024 * 1024)),
    })),
  ];

  const totalBytes = items.reduce((sum, x) => sum + x.limitBytes, 0);
  const usedBytes = items.reduce((sum, x) => sum + x.usedBytes, 0);
  const enabledCount = items.filter((x) => x.enabled).length;

  return {
    totalBytes,
    usedBytes,
    enabledCount,
    totalCount: items.length,
    drives: items,
    updatedAt: Date.now(),
  };
}

function mergeAdsterraConfig(remote?: Partial<AdsterraConfig>): AdsterraConfig {
  const defaultTopTicker = DEFAULT_ADSTERRA.topTicker || { enabled: false, text: '', linkUrl: '' };
  const defaultPreRoll = DEFAULT_ADSTERRA.preRoll || {
    enabled: false,
    countdownSeconds: 3,
    directLinkUrl: '',
    adTitle: '',
    adCode: '',
  };
  const rawCountdown = Number(remote?.preRoll?.countdownSeconds);
  const safeCountdown = Number.isFinite(rawCountdown) && rawCountdown >= 1 ? Math.min(30, Math.round(rawCountdown)) : 3;

  return {
    ...DEFAULT_ADSTERRA,
    ...(remote || {}),
    topTicker: {
      code: '',
      ...defaultTopTicker,
      ...(remote?.topTicker || {}),
    },
    adsenseAuto: {
      ...(DEFAULT_ADSTERRA.adsenseAuto || { enabled: false, code: '' }),
      ...(remote?.adsenseAuto || {}),
    },
    banner: {
      ...DEFAULT_ADSTERRA.banner,
      ...(remote?.banner || {}),
    },
    nativeBanner: { ...DEFAULT_ADSTERRA.nativeBanner, ...(remote?.nativeBanner || {}) },
    socialBar: { ...DEFAULT_ADSTERRA.socialBar, ...(remote?.socialBar || {}) },
    popunder: { ...DEFAULT_ADSTERRA.popunder, ...(remote?.popunder || {}) },
    interstitial: { ...DEFAULT_ADSTERRA.interstitial, ...(remote?.interstitial || {}) },
    preRoll: {
      ...defaultPreRoll,
      ...(remote?.preRoll || {}),
      countdownSeconds: safeCountdown,
    },
    directLink: { ...DEFAULT_ADSTERRA.directLink, ...(remote?.directLink || {}) },
  };
}

export interface LockRequest {
  target: 'hisab' | 'admin_login' | 'admin_logout';
  onSuccess: () => void;
}

interface AppContextValue {
  uid: string;
  isCurrentDeviceBlocked: boolean;
  lang: Language;
  setLang: (l: Language) => void;
  dateOffsetDays: number;
  setDateOffsetDays: (n: number) => void;
  hijriOffsetDays: number;
  setHijriOffsetDays: (n: number) => void;

  // Navigation & Back Stack
  activeTab: NavTab;
  activeTool: ToolId | null;
  lastEnteredTool: ToolId | null;
  subView: string | null;
  vaultFolderId: string | null;
  fullscreenReaderOpen: boolean;
  adminSubSection: string | null;
  activeModalId: string | null;
  navigateTab: (tab: NavTab) => void;
  openTool: (tool: ToolId) => void;
  setSubView: (sv: string | null) => void;
  setVaultFolderId: (fid: string | null) => void;
  setFullscreenReaderOpen: (open: boolean) => void;
  setAdminSubSection: (sec: string | null) => void;
  setActiveModalId: (id: string | null) => void;
  openAdminPanel: () => void;
  isAdminPanelOpen: boolean;
  setIsAdminPanelOpen: (open: boolean) => void;

  // Security & Admin Cloud Auth
  security: SecurityConfig;
  setSecurity: React.Dispatch<React.SetStateAction<SecurityConfig>>;
  hisabUnlocked: boolean;
  setHisabUnlocked: (u: boolean) => void;
  lockRequest: LockRequest | null;
  requestUnlock: (target: LockRequest['target'], onSuccess: () => void) => void;
  closeLockModal: () => void;
  firebaseUser: User | null;
  isCloudAdminVerified: boolean;
  connectAdminCloud: () => Promise<void>;
  disconnectAdminCloud: () => Promise<void>;
  syncAllToCloud: () => Promise<boolean>;
  manualCloudSync: () => Promise<void>;
  reloadCloudCatalog: () => Promise<void>;
  saveGlobalConfigNow: (overrides?: Partial<Required<GlobalAppConfigPayload>>) => Promise<boolean>;
  saveCatalogItemCloud: <T extends CatalogEntityBase>(type: CatalogCollectionType, item: T) => Promise<boolean>;
  deleteCatalogItemCloud: (type: CatalogCollectionType, itemId: string, cloudDocId?: string) => Promise<boolean>;
  purgeCloudCatalogNow: () => Promise<number>;
  isCloudCatalogLoading: boolean;
  syncState: 'idle' | 'syncing' | 'synced' | 'error';
  lastSyncedAt: number | null;
  cloudSyncStatus: string;

  // Multi-Storage (Pre-configured + Dynamic Google Drive & Cloudflare R2)
  driveAccounts: DriveStorageAccountSummary[];
  setDriveAccounts: React.Dispatch<React.SetStateAction<DriveStorageAccountSummary[]>>;
  r2Storage: R2StorageAccountSummary;
  setR2Storage: React.Dispatch<React.SetStateAction<R2StorageAccountSummary>>;
  r2Accounts: R2StorageAccountSummary[];
  setR2Accounts: React.Dispatch<React.SetStateAction<R2StorageAccountSummary[]>>;
  storageRedirectUri: string;
  preferredStorageTarget: StorageDestination;
  setPreferredStorageTarget: (dest: StorageDestination) => void;
  refreshStorageOverview: () => Promise<void>;
  storageSummary: PublicStorageSummary;
  toggleStorageDriveFromModal: (id: string, enabled: boolean) => Promise<void>;
  toggleStorageR2FromModal: (id: string, enabled: boolean) => Promise<void>;

  // Global Configs (Cloud Synced) & User Theme
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  siteConfig: SiteCustomizationConfig;
  setSiteConfig: React.Dispatch<React.SetStateAction<SiteCustomizationConfig>>;
  broadcast: BroadcastConfig;
  setBroadcast: React.Dispatch<React.SetStateAction<BroadcastConfig>>;
  publishGlobalBroadcast: (next: BroadcastConfig) => Promise<boolean>;
  supportConfig: SupportConfig;
  setSupportConfig: React.Dispatch<React.SetStateAction<SupportConfig>>;
  paymentMethods: PaymentMethodItem[];
  setPaymentMethods: React.Dispatch<React.SetStateAction<PaymentMethodItem[]>>;
  brandLogo: BrandLogoConfig;
  setBrandLogo: React.Dispatch<React.SetStateAction<BrandLogoConfig>>;
  notifications: AppNotification[];
  setNotifications: React.Dispatch<React.SetStateAction<AppNotification[]>>;
  markAllNotificationsRead: () => void;
  enabledTools: Record<ToolId, boolean>;
  toggleToolEnabled: (tool: ToolId) => Promise<boolean>;

  // Registered Device Users (Admin only)
  deviceUsers: DeviceUserRecord[];
  toggleDeviceBlock: (targetUid: string, nextBlocked: boolean) => Promise<void>;
  refreshAdminCloudLists: () => Promise<void>;

  // Hadi Hisab (Private per device)
  ownTransactions: OwnTransaction[];
  setOwnTransactions: React.Dispatch<React.SetStateAction<OwnTransaction[]>>;
  creditors: PartyMember[];
  setCreditors: React.Dispatch<React.SetStateAction<PartyMember[]>>;
  debtors: PartyMember[];
  setDebtors: React.Dispatch<React.SetStateAction<PartyMember[]>>;

  // Catalog Content Collections (Cloud Synced)
  dramas: DramaItem[];
  setDramas: React.Dispatch<React.SetStateAction<DramaItem[]>>;
  docsApps: DocAppItem[];
  setDocsApps: React.Dispatch<React.SetStateAction<DocAppItem[]>>;
  servicePlans: ServicePlanItem[];
  setServicePlans: React.Dispatch<React.SetStateAction<ServicePlanItem[]>>;
  serviceOrders: ServiceOrder[];
  submitCustomerOrder: (order: Omit<ServiceOrder, 'id' | 'deviceUid' | 'status' | 'createdAt'>) => Promise<ServiceOrder>;
  toggleOrderVerified: (orderId: string) => Promise<void>;
  aiPrompts: AiPromptItem[];
  setAiPrompts: React.Dispatch<React.SetStateAction<AiPromptItem[]>>;
  photoEdits: PhotoEditItem[];
  setPhotoEdits: React.Dispatch<React.SetStateAction<PhotoEditItem[]>>;
  shoppingItems: ShoppingItem[];
  setShoppingItems: React.Dispatch<React.SetStateAction<ShoppingItem[]>>;
  books: BookItem[];
  setBooks: React.Dispatch<React.SetStateAction<BookItem[]>>;

  // Vaults (Private offline per device)
  passwords: PasswordEntry[];
  setPasswords: React.Dispatch<React.SetStateAction<PasswordEntry[]>>;
  vaultFolders: VaultFolder[];
  setVaultFolders: React.Dispatch<React.SetStateAction<VaultFolder[]>>;
  vaultMedia: VaultMediaItem[];
  setVaultMedia: React.Dispatch<React.SetStateAction<VaultMediaItem[]>>;

  // Adsterra & AdSense
  adsterra: AdsterraConfig;
  setAdsterra: React.Dispatch<React.SetStateAction<AdsterraConfig>>;
  shouldShowAds: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [uid] = useState<string>(() => generateUID());
  const [isCurrentDeviceBlocked, setIsCurrentDeviceBlocked] = useState(false);

  const [lang, setLangState] = useState<Language>(() => readLS('hadi_lang', 'bn'));
  const [dateOffsetDays, setDateOffsetDaysState] = useState<number>(() => readLS('hadi_date_offset', 0));
  const [hijriOffsetDays, setHijriOffsetDaysState] = useState<number>(() => readLS('hadi_hijri_offset', 0));

  // Navigation layers
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeTool, setActiveTool] = useState<ToolId | null>(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.get('video')) return 'drama';
    } catch {
      // Ignore
    }
    return null;
  });
  const [lastEnteredTool, setLastEnteredTool] = useState<ToolId | null>(null);
  const [subView, setSubViewState] = useState<string | null>(null);
  const [vaultFolderId, setVaultFolderIdState] = useState<string | null>(null);
  const [fullscreenReaderOpen, setFullscreenReaderOpenState] = useState<boolean>(false);
  const [isAdminPanelOpen, setIsAdminPanelOpenState] = useState<boolean>(false);
  const [adminSubSection, setAdminSubSectionState] = useState<string | null>(null);
  const [activeModalId, setActiveModalIdState] = useState<string | null>(null);

  // Security & Firebase Auth (Hadi Hisab lock is strictly OFF by default until user enables it in Settings)
  const [security, setSecurity] = useState<SecurityConfig>(() => {
    const saved = readLS<Partial<SecurityConfig>>('hadi_security', {});
    return {
      hisabPin: '',
      hisabLockMode: 'pin',
      adminPin: '1234',
      isAdminLoggedIn: false,
      adminQuickLockEnabled: true,
      biometricEnabled: false,
      ...saved,
      hisabLockEnabled: saved.hisabLockEnabled === true,
    };
  });
  const [hisabUnlocked, setHisabUnlocked] = useState(false);
  const [lockRequest, setLockRequest] = useState<LockRequest | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(() => auth.currentUser);
  const [cloudSyncStatus, setCloudSyncStatus] = useState('');
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [isCloudCatalogLoading, setIsCloudCatalogLoading] = useState(true);

  // Purge any stale localStorage catalog/shared config keys from older builds
  useEffect(() => {
    clearLegacyCloudLocalCache();
  }, []);

  // Shared Global Configs (Cloud Only) & Local UI Theme Mode
  const [siteConfig, setSiteConfig] = useState<SiteCustomizationConfig>(() => ({ ...DEFAULT_SITE_CONFIG }));
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() =>
    readLS('hadi_theme_mode', DEFAULT_SITE_CONFIG.defaultTheme || 'dark')
  );
  const [broadcast, setBroadcast] = useState<BroadcastConfig>(() => ({ ...DEFAULT_BROADCAST }));
  const [supportConfig, setSupportConfig] = useState<SupportConfig>(() => ({ ...DEFAULT_SUPPORT }));
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodItem[]>(() => [...DEFAULT_PAYMENT_METHODS]);
  const [brandLogo, setBrandLogo] = useState<BrandLogoConfig>(() => ({ ...DEFAULT_BRAND_LOGO }));
  const [notifications, setNotifications] = useState<AppNotification[]>(() => [...DEFAULT_NOTIFICATIONS]);
  const [enabledTools, setEnabledTools] = useState<Record<ToolId, boolean>>(() => ({ ...DEFAULT_ENABLED_TOOLS }));
  const [adsterra, setAdsterra] = useState<AdsterraConfig>(() => ({ ...DEFAULT_ADSTERRA }));

  // Private Personal Ledgers & Vaults (Device-local private data)
  const [ownTransactions, setOwnTransactions] = useState<OwnTransaction[]>(() => readLS('hadi_own_tx', []));
  const [creditors, setCreditors] = useState<PartyMember[]>(() => readLS('hadi_creditors', []));
  const [debtors, setDebtors] = useState<PartyMember[]>(() => readLS('hadi_debtors', []));
  const [passwords, setPasswords] = useState<PasswordEntry[]>(() => readLS('hadi_passwords', []));
  const [vaultFolders, setVaultFolders] = useState<VaultFolder[]>(() => readLS('hadi_vault_folders', []));
  const [vaultMedia, setVaultMedia] = useState<VaultMediaItem[]>(() => readLS('hadi_vault_media', []));

  // Shared Catalog Collections (Strictly empty until Firebase Firestore loads)
  const [dramas, setDramas] = useState<DramaItem[]>(() => [...DEFAULT_DRAMAS]);
  const [docsApps, setDocsApps] = useState<DocAppItem[]>(() => [...DEFAULT_DOCS_APPS]);
  const [servicePlans, setServicePlans] = useState<ServicePlanItem[]>(() => [...DEFAULT_SERVICE_PLANS]);
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>(() => readLS('hadi_service_orders', []));
  const [aiPrompts, setAiPrompts] = useState<AiPromptItem[]>(() => [...DEFAULT_AI_PROMPTS]);
  const [photoEdits, setPhotoEdits] = useState<PhotoEditItem[]>(() => [...DEFAULT_PHOTO_EDITS]);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>(() => [...DEFAULT_SHOPPING]);
  const [books, setBooks] = useState<BookItem[]>(() => [...DEFAULT_BOOKS]);
  const [deviceUsers, setDeviceUsers] = useState<DeviceUserRecord[]>([]);
  const [driveAccounts, setDriveAccounts] = useState<DriveStorageAccountSummary[]>([]);
  const [r2Storage, setR2Storage] = useState<R2StorageAccountSummary>({
    id: 'r2-primary',
    label: 'Cloudflare R2 Primary',
    accountId: '',
    bucketName: '',
    publicUrl: '',
    enabled: true,
    connected: false,
    hasCredentials: false,
    usedBytes: 0,
    limitBytes: 10 * 1024 * 1024 * 1024,
    objectCount: 0,
    lastSyncAt: null,
  });
  const [r2Accounts, setR2Accounts] = useState<R2StorageAccountSummary[]>([]);
  const [storageSummary, setStorageSummary] = useState<PublicStorageSummary>({
    totalBytes: 0,
    usedBytes: 0,
    enabledCount: 0,
    totalCount: 0,
    drives: [],
    updatedAt: 0,
  });
  const [storageRedirectUri, setStorageRedirectUri] = useState<string>(() =>
    typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : ''
  );
  const [preferredStorageTarget, setPreferredStorageTargetState] = useState<StorageDestination>(() =>
    readLS<StorageDestination>('hadi_storage_target', 'auto')
  );

  const isCloudAdminVerified =
    !!firebaseUser &&
    firebaseUser.emailVerified &&
    firebaseUser.email === 'mdabhadi2@gmail.com';

  // Refs to prevent page-load race conditions and enable synchronous diffing & visibility flush
  const applyingRemoteConfigRef = useRef(false);
  const hasRemoteGlobalHydratedRef = useRef(false);
  const hasServerGlobalHydratedRef = useRef(false);
  const hasServerCatalogHydratedRef = useRef(false);
  const lastSavedGlobalHashRef = useRef<string>('');
  const pendingGlobalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPendingGlobalWriteRef = useRef(false);

  const latestGlobalConfigRef = useRef<Required<GlobalAppConfigPayload>>({
    adsterra,
    broadcast,
    enabledTools,
    supportConfig,
    paymentMethods,
    brandLogo,
    siteConfig,
    hijriOffsetDays,
    storageSummary,
  });
  latestGlobalConfigRef.current = {
    adsterra,
    broadcast,
    enabledTools,
    supportConfig,
    paymentMethods,
    brandLogo,
    siteConfig,
    hijriOffsetDays,
    storageSummary,
  };

  const catalogRefs = useRef<GroupedCatalogData>({
    dramas,
    docsApps,
    servicePlans,
    aiPrompts,
    photoEdits,
    shoppingItems,
    books,
    notifications,
  });
  catalogRefs.current = {
    dramas,
    docsApps,
    servicePlans,
    aiPrompts,
    photoEdits,
    shoppingItems,
    books,
    notifications,
  };

  // LocalStorage persistence ONLY for device-local preferences, security PIN, and private vaults/ledgers
  useEffect(() => writeLS('hadi_lang', lang), [lang]);
  useEffect(() => writeLS('hadi_date_offset', dateOffsetDays), [dateOffsetDays]);
  useEffect(() => writeLS('hadi_security', security), [security]);
  useEffect(() => writeLS('hadi_theme_mode', themeMode), [themeMode]);
  useEffect(() => writeLS('hadi_own_tx', ownTransactions), [ownTransactions]);
  useEffect(() => writeLS('hadi_creditors', creditors), [creditors]);
  useEffect(() => writeLS('hadi_debtors', debtors), [debtors]);
  useEffect(() => writeLS('hadi_service_orders', serviceOrders), [serviceOrders]);
  useEffect(() => writeLS('hadi_passwords', passwords), [passwords]);
  useEffect(() => writeLS('hadi_vault_folders', vaultFolders), [vaultFolders]);
  useEffect(() => writeLS('hadi_vault_media', vaultMedia), [vaultMedia]);

  // Auto-remove Admin broadcast slides expired after 7 days (local view filter; Admin push prunes cloud)
  useEffect(() => {
    const prune = () => {
      const now = Date.now();
      setBroadcast((prev) => {
        if (!prev.slides || prev.slides.length === 0) return prev;
        const alive = prev.slides.filter((s) => s.expiresAt > now);
        if (alive.length === prev.slides.length) return prev;
        return { ...prev, slides: alive };
      });
    };
    prune();
    const timer = setInterval(prune, 60_000);
    return () => clearInterval(timer);
  }, []);

  // Apply Dark/Light & Website Customizer CSS Variables to document root
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'light') {
      root.classList.add('light-theme');
      root.style.setProperty('--app-bg', '#f1f5f9');
      root.style.setProperty('--app-card', '#ffffff');
      root.style.setProperty('--app-text', '#0f172a');
      root.style.setProperty('--app-header-bg', 'rgba(248, 250, 252, 0.94)');
      root.style.setProperty('--app-dock-bg', 'rgba(255, 255, 255, 0.96)');
    } else {
      root.classList.remove('light-theme');
      root.style.setProperty('--app-bg', siteConfig.bgColor || '#07111a');
      root.style.setProperty('--app-card', siteConfig.cardColor || '#0c1a26');
      root.style.setProperty('--app-text', siteConfig.textColor || '#f1f5f9');
      root.style.setProperty('--app-header-bg', siteConfig.headerBannerColor || 'rgba(7, 17, 26, 0.92)');
      root.style.setProperty('--app-dock-bg', siteConfig.dockBgColor || 'rgba(7, 17, 26, 0.95)');
    }
    root.style.setProperty('--app-primary', siteConfig.primaryColor || '#f59e0b');
    root.style.setProperty('--app-hijri', siteConfig.hijriColor || '#34d399');
    root.style.setProperty('--app-bangla', siteConfig.banglaColor || '#fbbf24');
    root.style.setProperty('--app-active-cat', siteConfig.activeCategoryColor || '#10b981');
    root.style.setProperty('--app-dock-active', siteConfig.dockActiveColor || siteConfig.activeCategoryColor || '#10b981');
    const glowVal = Math.max(0, Math.min(100, Number(siteConfig.borderGlowIntensity ?? 65))) / 100;
    root.style.setProperty('--app-glow-intensity', String(glowVal));
    const fontVar =
      siteConfig.fontFamily === 'editorial'
        ? 'var(--font-editorial)'
        : siteConfig.fontFamily === 'modern'
          ? 'var(--font-modern)'
          : 'var(--font-sans)';
    root.style.setProperty('--app-font-family', fontVar);
    const fs = siteConfig.fontScale === 'compact' ? '14px' : siteConfig.fontScale === 'large' ? '17px' : '16px';
    root.style.fontSize = fs;
  }, [themeMode, siteConfig]);

  // Listen to Firebase Auth state & resolve any pending Google redirect login
  useEffect(() => {
    void getRedirectResult(auth).catch(() => {
      // Ignore if no redirect sign-in was pending
    });
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
    });
    return unsub;
  }, []);

  // Register device UID and watch its own block status in real time
  useEffect(() => {
    const devRef = doc(db, 'device_users', uid);
    (async () => {
      try {
        const snap = await getDoc(devRef);
        if (!snap.exists()) {
          await setDoc(devRef, {
            uid,
            blocked: false,
            createdAt: serverTimestamp(),
            lastActiveAt: serverTimestamp(),
          });
        } else {
          const data = snap.data();
          setIsCurrentDeviceBlocked(!!data.blocked);
          await updateDoc(devRef, { lastActiveAt: serverTimestamp() });
        }
      } catch {
        // Offline or network transient
      }
    })();

    const unsub = onSnapshot(
      devRef,
      (snap) => {
        if (snap.exists()) {
          setIsCurrentDeviceBlocked(!!snap.data().blocked);
        }
      },
      () => {
        // Ignore transient offline errors
      }
    );
    return unsub;
  }, [uid]);

  // Apply remote global config helper cleanly (never triggering auto-write loop)
  const applyRemoteGlobalConfig = useCallback((data: GlobalAppConfigPayload | null) => {
    applyingRemoteConfigRef.current = true;
    hasRemoteGlobalHydratedRef.current = true;

    if (data) {
      const nextAdsterra = mergeAdsterraConfig(data.adsterra);
      const nextBroadcast = data.broadcast ? cleanBroadcastConfig(data.broadcast) : { ...DEFAULT_BROADCAST };
      const nextTools = data.enabledTools ? { ...DEFAULT_ENABLED_TOOLS, ...data.enabledTools } : { ...DEFAULT_ENABLED_TOOLS };
      const nextSupport = data.supportConfig ? { ...DEFAULT_SUPPORT, ...data.supportConfig } : { ...DEFAULT_SUPPORT };
      const nextPayments = Array.isArray(data.paymentMethods) ? data.paymentMethods : [...DEFAULT_PAYMENT_METHODS];
      const nextLogo = data.brandLogo ? { ...DEFAULT_BRAND_LOGO, ...data.brandLogo } : { ...DEFAULT_BRAND_LOGO };
      const nextSite = data.siteConfig ? { ...DEFAULT_SITE_CONFIG, ...data.siteConfig } : { ...DEFAULT_SITE_CONFIG };
      const nextHijriOffset =
        typeof data.hijriOffsetDays === 'number' && Number.isFinite(data.hijriOffsetDays)
          ? Math.max(-5, Math.min(5, Math.round(data.hijriOffsetDays)))
          : latestGlobalConfigRef.current.hijriOffsetDays;
      const nextStorageSummary =
        data.storageSummary && Array.isArray(data.storageSummary.drives)
          ? data.storageSummary
          : latestGlobalConfigRef.current.storageSummary;

      const mergedSnapshot: Required<GlobalAppConfigPayload> = {
        adsterra: nextAdsterra,
        broadcast: nextBroadcast,
        enabledTools: nextTools,
        supportConfig: nextSupport,
        paymentMethods: nextPayments,
        brandLogo: nextLogo,
        siteConfig: nextSite,
        hijriOffsetDays: nextHijriOffset,
        storageSummary: nextStorageSummary,
      };
      latestGlobalConfigRef.current = mergedSnapshot;
      lastSavedGlobalHashRef.current = JSON.stringify(mergedSnapshot);

      setAdsterra(nextAdsterra);
      setBroadcast(nextBroadcast);
      setEnabledTools(nextTools);
      setSupportConfig(nextSupport);
      setPaymentMethods(nextPayments);
      setBrandLogo(nextLogo);
      setSiteConfig(nextSite);
      setHijriOffsetDaysState(nextHijriOffset);
      setStorageSummary(nextStorageSummary);
    } else {
      lastSavedGlobalHashRef.current = JSON.stringify(latestGlobalConfigRef.current);
    }

    setLastSyncedAt(Date.now());
    setSyncState('synced');
    setTimeout(() => {
      applyingRemoteConfigRef.current = false;
    }, 150);
  }, []);

  // Apply grouped catalog snapshot cleanly (always mirrors exact Firestore docs, even empty [])
  const applyGroupedCatalog = useCallback((grouped: GroupedCatalogData) => {
    catalogRefs.current = grouped;
    setDramas(grouped.dramas);
    setDocsApps(grouped.docsApps);
    setServicePlans(grouped.servicePlans);
    setAiPrompts(grouped.aiPrompts);
    setPhotoEdits(grouped.photoEdits);
    setShoppingItems(grouped.shoppingItems);
    setBooks(grouped.books);
    setNotifications(grouped.notifications);
    setIsCloudCatalogLoading(false);
    setLastSyncedAt(Date.now());
    setSyncState('synced');
  }, []);

  // Force server-fresh hydration on boot, foreground resume, and reconnect (fixes multi-device cache lag)
  const fetchFreshFromServer = useCallback(async () => {
    try {
      const [remoteGlobal, grouped] = await Promise.all([
        loadGlobalConfigFromServer(),
        loadCatalogFromServer(isCloudAdminVerified),
      ]);
      hasServerGlobalHydratedRef.current = true;
      hasServerCatalogHydratedRef.current = true;
      applyRemoteGlobalConfig(remoteGlobal);
      applyGroupedCatalog(grouped);
    } catch {
      setIsCloudCatalogLoading(false);
    }
  }, [applyGroupedCatalog, applyRemoteGlobalConfig, isCloudAdminVerified]);

  useEffect(() => {
    void fetchFreshFromServer();

    let sse: EventSource | null = null;
    try {
      sse = new EventSource('/api/realtime/events');
      sse.addEventListener('sync', () => {
        if (!hasPendingGlobalWriteRef.current) {
          void fetchFreshFromServer();
        }
      });
    } catch {
      // Static-only hosting fallback relies on Firestore onSnapshot
    }

    const onVisibilityOrOnline = () => {
      if (document.visibilityState === 'visible' && !hasPendingGlobalWriteRef.current) {
        void fetchFreshFromServer();
      }
    };
    const onOnline = () => {
      void fetchFreshFromServer();
    };
    document.addEventListener('visibilitychange', onVisibilityOrOnline);
    window.addEventListener('online', onOnline);
    return () => {
      if (sse) sse.close();
      document.removeEventListener('visibilitychange', onVisibilityOrOnline);
      window.removeEventListener('online', onOnline);
    };
  }, [fetchFreshFromServer]);

  const setPreferredStorageTarget = useCallback((dest: StorageDestination) => {
    setPreferredStorageTargetState(dest);
    writeLS('hadi_storage_target', dest);
  }, []);

  const syncPublicStorageSummaryFromLists = useCallback(
    (drives: DriveStorageAccountSummary[], r2List: R2StorageAccountSummary[], fallbackR2: R2StorageAccountSummary) => {
      const summary = buildPublicStorageSummary(drives, r2List, fallbackR2);
      setStorageSummary(summary);
      return summary;
    },
    []
  );

  const refreshStorageOverview = useCallback(async () => {
    if (!isCloudAdminVerified) return;
    try {
      const overview = await fetchStorageOverview();
      const nextR2s = overview.r2Accounts || (overview.r2.connected ? [overview.r2] : []);
      setDriveAccounts(overview.driveAccounts);
      setR2Storage(overview.r2);
      setR2Accounts(nextR2s);
      if (overview.redirectUri) setStorageRedirectUri(overview.redirectUri);
      syncPublicStorageSummaryFromLists(overview.driveAccounts, nextR2s, overview.r2);
    } catch {
      // Non-blocking on static-only deployments
    }
  }, [isCloudAdminVerified, syncPublicStorageSummaryFromLists]);

  useEffect(() => {
    if (!isCloudAdminVerified) return;
    void (async () => {
      try {
        const overview = await hydrateServerStorageFromFirestore();
        const nextR2s = overview.r2Accounts || (overview.r2.connected ? [overview.r2] : []);
        setDriveAccounts(overview.driveAccounts);
        setR2Storage(overview.r2);
        setR2Accounts(nextR2s);
        if (overview.redirectUri) setStorageRedirectUri(overview.redirectUri);
        syncPublicStorageSummaryFromLists(overview.driveAccounts, nextR2s, overview.r2);
      } catch {
        await refreshStorageOverview();
      }
    })();
  }, [isCloudAdminVerified, refreshStorageOverview, syncPublicStorageSummaryFromLists]);

  // Keep sanitized storageSummary synced whenever Admin updates driveAccounts / r2Accounts
  useEffect(() => {
    if (!isCloudAdminVerified) return;
    if (driveAccounts.length === 0 && r2Accounts.length === 0 && !r2Storage.connected) return;
    syncPublicStorageSummaryFromLists(driveAccounts, r2Accounts, r2Storage);
  }, [isCloudAdminVerified, driveAccounts, r2Accounts, r2Storage, syncPublicStorageSummaryFromLists]);

  const toggleStorageDriveFromModal = useCallback(
    async (id: string, enabled: boolean) => {
      if (!isCloudAdminVerified) return;
      const res = await toggleDriveAccountEnabled(id, enabled);
      setDriveAccounts(res.driveAccounts);
      syncPublicStorageSummaryFromLists(res.driveAccounts, r2Accounts, r2Storage);
    },
    [isCloudAdminVerified, r2Accounts, r2Storage, syncPublicStorageSummaryFromLists]
  );

  const toggleStorageR2FromModal = useCallback(
    async (id: string, enabled: boolean) => {
      if (!isCloudAdminVerified) return;
      const res = await toggleR2AccountEnabled(id, enabled);
      setR2Storage(res.r2);
      setR2Accounts(res.r2Accounts);
      syncPublicStorageSummaryFromLists(driveAccounts, res.r2Accounts, res.r2);
    },
    [isCloudAdminVerified, driveAccounts, syncPublicStorageSummaryFromLists]
  );

  // Real-time listener on global config (Adsterra/AdSense, Broadcast, Tools, Support, PaymentMethods, BrandLogo, SiteConfig)
  useEffect(() => {
    const unsub = subscribeToGlobalConfig(
      (data, meta) => {
        if (meta.fromCache && hasServerGlobalHydratedRef.current) return;
        if (!meta.fromCache) hasServerGlobalHydratedRef.current = true;
        applyRemoteGlobalConfig(data);
      },
      (error) => {
        setSyncState('error');
        setCloudSyncStatus(formatCloudErrorMessage(error, lang));
      }
    );
    return unsub;
  }, [applyRemoteGlobalConfig, lang]);

  // Real-time listener on shared Catalog items (Firestore sole source of truth)
  useEffect(() => {
    const unsub = subscribeToCatalog(
      (grouped, meta) => {
        if (meta.fromCache && hasServerCatalogHydratedRef.current) return;
        if (!meta.fromCache) hasServerCatalogHydratedRef.current = true;
        applyGroupedCatalog(grouped);
      },
      (error) => {
        setIsCloudCatalogLoading(false);
        setSyncState('error');
        setCloudSyncStatus(formatCloudErrorMessage(error, lang));
      },
      isCloudAdminVerified
    );
    return unsub;
  }, [applyGroupedCatalog, isCloudAdminVerified, lang]);

  // Manual explicit cloud reload helper
  const reloadCloudCatalog = useCallback(async () => {
    setIsCloudCatalogLoading(true);
    setSyncState('syncing');
    try {
      const [grouped, remoteGlobal] = await Promise.all([
        loadCatalogFromServer(isCloudAdminVerified),
        loadGlobalConfigFromServer(),
      ]);
      applyRemoteGlobalConfig(remoteGlobal);
      applyGroupedCatalog(grouped);
      setSyncState('synced');
      setLastSyncedAt(Date.now());
    } catch (error) {
      setSyncState('error');
      setCloudSyncStatus(formatCloudErrorMessage(error, lang));
      setIsCloudCatalogLoading(false);
    }
  }, [applyGroupedCatalog, applyRemoteGlobalConfig, isCloudAdminVerified, lang]);

  // Immediate awaited Global Config persistence helper (used by Save buttons & Toggles)
  const saveGlobalConfigNow = useCallback(
    async (overrides?: Partial<Required<GlobalAppConfigPayload>>): Promise<boolean> => {
      const merged: Required<GlobalAppConfigPayload> = {
        ...latestGlobalConfigRef.current,
        ...(overrides || {}),
      };
      latestGlobalConfigRef.current = merged;

      if (pendingGlobalTimerRef.current) {
        clearTimeout(pendingGlobalTimerRef.current);
        pendingGlobalTimerRef.current = null;
      }
      hasPendingGlobalWriteRef.current = false;

      if (!isCloudAdminVerified) {
        setSyncState('error');
        setCloudSyncStatus(
          lang === 'bn'
            ? '⚠️ ক্লাউডে সেভ হয়নি! উপরে "Google Sync চালু করুন" দিয়ে mdabhadi2@gmail.com-এ লগইন করুন।'
            : '⚠️ Not saved! Sign in with mdabhadi2@gmail.com via Google Sync first.'
        );
        return false;
      }

      setSyncState('syncing');
      setCloudSyncStatus(lang === 'bn' ? '☁️ সেটিংস ক্লাউডে সেভ হচ্ছে...' : '☁️ Saving settings to cloud...');
      try {
        await saveGlobalConfig(merged);
        lastSavedGlobalHashRef.current = JSON.stringify(merged);
        void notifyRealtimeSync('global_config_saved');
        setSyncState('synced');
        setLastSyncedAt(Date.now());
        setCloudSyncStatus(
          lang === 'bn' ? '✅ স্থায়ীভাবে ক্লাউডে সেভ হয়েছে (সবার জন্য লাইভ)!' : '✅ Saved permanently to cloud!'
        );
        setTimeout(() => setCloudSyncStatus(''), 2800);
        return true;
      } catch (err) {
        setSyncState('error');
        setCloudSyncStatus(formatCloudErrorMessage(err, lang));
        return false;
      }
    },
    [isCloudAdminVerified, lang]
  );

  // Safe debounced auto-push ONLY after initial server hydration AND only when Admin actually modified config
  useEffect(() => {
    if (!isCloudAdminVerified || applyingRemoteConfigRef.current || !hasRemoteGlobalHydratedRef.current) {
      return;
    }

    const currentSnapshot: Required<GlobalAppConfigPayload> = {
      adsterra,
      broadcast,
      enabledTools,
      supportConfig,
      paymentMethods,
      brandLogo,
      siteConfig,
      hijriOffsetDays,
      storageSummary,
    };
    const nextHash = JSON.stringify(currentSnapshot);
    if (nextHash === lastSavedGlobalHashRef.current) {
      hasPendingGlobalWriteRef.current = false;
      return;
    }

    hasPendingGlobalWriteRef.current = true;
    if (pendingGlobalTimerRef.current) clearTimeout(pendingGlobalTimerRef.current);

    pendingGlobalTimerRef.current = setTimeout(async () => {
      pendingGlobalTimerRef.current = null;
      hasPendingGlobalWriteRef.current = false;
      try {
        setSyncState('syncing');
        await saveGlobalConfig(currentSnapshot);
        lastSavedGlobalHashRef.current = JSON.stringify(currentSnapshot);
        void notifyRealtimeSync('global_config_updated');
        setSyncState('synced');
        setLastSyncedAt(Date.now());
      } catch (err) {
        setSyncState('error');
        setCloudSyncStatus(formatCloudErrorMessage(err, lang));
      }
    }, 350);

    return () => {
      if (pendingGlobalTimerRef.current) {
        clearTimeout(pendingGlobalTimerRef.current);
      }
    };
  }, [
    isCloudAdminVerified,
    adsterra,
    broadcast,
    enabledTools,
    supportConfig,
    paymentMethods,
    brandLogo,
    siteConfig,
    hijriOffsetDays,
    storageSummary,
    lang,
  ]);

  // Flush any pending typed global config changes before pull-to-refresh / reload / tab close
  useEffect(() => {
    const flushIfPending = () => {
      if (isCloudAdminVerified && hasRemoteGlobalHydratedRef.current && hasPendingGlobalWriteRef.current) {
        hasPendingGlobalWriteRef.current = false;
        if (pendingGlobalTimerRef.current) {
          clearTimeout(pendingGlobalTimerRef.current);
          pendingGlobalTimerRef.current = null;
        }
        const snap = latestGlobalConfigRef.current;
        void saveGlobalConfig(snap)
          .then(() => {
            lastSavedGlobalHashRef.current = JSON.stringify(snap);
          })
          .catch(() => {});
      }
    };
    const onVisibilityHide = () => {
      if (document.visibilityState === 'hidden') flushIfPending();
    };
    window.addEventListener('pagehide', flushIfPending);
    window.addEventListener('beforeunload', flushIfPending);
    document.addEventListener('visibilitychange', onVisibilityHide);
    return () => {
      window.removeEventListener('pagehide', flushIfPending);
      window.removeEventListener('beforeunload', flushIfPending);
      document.removeEventListener('visibilitychange', onVisibilityHide);
    };
  }, [isCloudAdminVerified]);

  // Full cloud sync helper for Admin "Push All" button
  const syncAllToCloud = useCallback(async (): Promise<boolean> => {
    if (!isCloudAdminVerified) {
      setSyncState('error');
      setCloudSyncStatus(
        lang === 'bn'
          ? '⚠️ ক্লাউড সিঙ্ক বন্ধ আছে — উপরে "Google Sync চালু করুন" দিয়ে লগইন করুন।'
          : '⚠️ Cloud sync disconnected — sign in with Google Sync above.'
      );
      return false;
    }
    setSyncState('syncing');
    setCloudSyncStatus(lang === 'bn' ? '☁️ ক্লাউডে সিঙ্ক হচ্ছে...' : '☁️ Syncing to cloud...');
    try {
      const currentSnap = latestGlobalConfigRef.current;
      await saveGlobalConfig(currentSnap);
      lastSavedGlobalHashRef.current = JSON.stringify(currentSnap);

      const writes: Promise<void>[] = [];
      const queueList = <T extends CatalogEntityBase>(type: CatalogCollectionType, arr: T[]) => {
        arr.forEach((item) => {
          writes.push(updateCatalogItem(type, item));
        });
      };

      const currCatalog = catalogRefs.current;
      queueList('drama', currCatalog.dramas);
      queueList('docs', currCatalog.docsApps);
      queueList('servicePlans', currCatalog.servicePlans);
      queueList('aiPrompts', currCatalog.aiPrompts);
      queueList('photoEdits', currCatalog.photoEdits);
      queueList('shopping', currCatalog.shoppingItems);
      queueList('books', currCatalog.books);
      queueList(
        'notifications',
        currCatalog.notifications.map((n) => ({ ...n, enabled: true }))
      );

      const results = await Promise.allSettled(writes);
      const firstRejected = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
      const failedCount = results.filter((r) => r.status === 'rejected').length;

      if (failedCount > 0 && firstRejected) {
        setSyncState('error');
        setCloudSyncStatus(
          `${formatCloudErrorMessage(firstRejected.reason, lang)} (${failedCount}টি ব্যর্থ)`
        );
        return false;
      } else {
        setSyncState('synced');
        setLastSyncedAt(Date.now());
        void notifyRealtimeSync('full_cloud_sync');
        setCloudSyncStatus(
          lang === 'bn' ? '✅ সকল ইউজারের জন্য ক্লাউড সিঙ্ক সম্পন্ন!' : '✅ Cloud sync complete for all users!'
        );
        setTimeout(() => setCloudSyncStatus(''), 3000);
        return true;
      }
    } catch (err) {
      setSyncState('error');
      setCloudSyncStatus(formatCloudErrorMessage(err, lang));
      return false;
    }
  }, [isCloudAdminVerified, lang]);

  // Immediate Global Broadcast publisher (saves directly to Firestore `app_config/global`)
  const publishGlobalBroadcast = useCallback(
    async (nextBroadcast: BroadcastConfig): Promise<boolean> => {
      const stamped: BroadcastConfig = {
        ...nextBroadcast,
        updatedAt: Date.now(),
      };
      if (!isCloudAdminVerified) {
        setSyncState('error');
        setCloudSyncStatus(
          lang === 'bn'
            ? '⚠️ ব্রডকাস্ট ক্লাউডে সেভ হয়নি! উপরে "Google Sync চালু করুন" দিয়ে mdabhadi2@gmail.com-এ লগইন করুন।'
            : '⚠️ Broadcast not saved! Sign in with mdabhadi2@gmail.com via Google Sync above.'
        );
        return false;
      }

      applyingRemoteConfigRef.current = true;
      setBroadcast(stamped);
      setTimeout(() => {
        applyingRemoteConfigRef.current = false;
      }, 150);

      const ok = await saveGlobalConfigNow({ broadcast: stamped });
      if (ok) {
        setCloudSyncStatus(
          lang === 'bn' ? '✅ ব্রডকাস্ট সবার ফোনে লাইভ আপডেট হয়েছে!' : '✅ Global broadcast delivered live!'
        );
        setTimeout(() => setCloudSyncStatus(''), 3000);
      }
      return ok;
    },
    [isCloudAdminVerified, lang, saveGlobalConfigNow]
  );

  const refreshAdminCloudLists = useCallback(async () => {
    if (!isCloudAdminVerified) return;
    try {
      const usersSnap = await getDocs(query(collection(db, 'device_users'), orderBy('lastActiveAt', 'desc'), limit(200)));
      const uList: DeviceUserRecord[] = [];
      usersSnap.forEach((d) => {
        const data = d.data();
        uList.push({
          uid: data.uid,
          blocked: !!data.blocked,
          createdAtMs: data.createdAt?.toMillis?.() || Date.now(),
          lastActiveAtMs: data.lastActiveAt?.toMillis?.() || Date.now(),
        });
      });
      setDeviceUsers(uList);

      const ordersSnap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100)));
      const oList: ServiceOrder[] = [];
      ordersSnap.forEach((d) => {
        const data = d.data();
        oList.push({
          id: data.id,
          deviceUid: data.deviceUid,
          planId: data.planId,
          planName: data.planName,
          tool: data.tool,
          paymentMethod: data.paymentMethod,
          trxId: data.trxId,
          senderNumber: data.senderNumber,
          screenshotDataUrl: data.screenshotDataUrl,
          amount: data.amount,
          status: data.status,
          createdAt: data.createdAt?.toMillis?.() || Date.now(),
        });
      });
      if (oList.length > 0) {
        setServiceOrders((prev) => {
          const map = new Map<string, ServiceOrder>();
          prev.forEach((x) => map.set(x.id, x));
          oList.forEach((x) => map.set(x.id, x));
          return Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'device_users/orders');
    }
  }, [isCloudAdminVerified]);

  // Dedicated on-demand manual "Sync" action for Admin Panel (fetches fresh catalog + config + orders from Firestore server)
  const manualCloudSync = useCallback(async () => {
    setSyncState('syncing');
    setCloudSyncStatus(lang === 'bn' ? '🔄 Firebase থেকে ডাটা রিফ্রেশ হচ্ছে...' : '🔄 Syncing from Firebase...');
    try {
      const [grouped, remoteGlobal] = await Promise.all([
        loadCatalogFromServer(isCloudAdminVerified),
        loadGlobalConfigFromServer(),
      ]);
      applyRemoteGlobalConfig(remoteGlobal);
      applyGroupedCatalog(grouped);
      if (isCloudAdminVerified) {
        await refreshAdminCloudLists();
      }
      setSyncState('synced');
      setLastSyncedAt(Date.now());
      setCloudSyncStatus(lang === 'bn' ? '✅ সিঙ্ক সম্পন্ন!' : '✅ Synced with Firebase!');
      setTimeout(() => setCloudSyncStatus(''), 2500);
    } catch (err) {
      setSyncState('error');
      setCloudSyncStatus(formatCloudErrorMessage(err, lang));
    }
  }, [applyGroupedCatalog, applyRemoteGlobalConfig, isCloudAdminVerified, lang, refreshAdminCloudLists]);

  useEffect(() => {
    if (isCloudAdminVerified && isAdminPanelOpen) {
      void refreshAdminCloudLists();
    }
  }, [isCloudAdminVerified, isAdminPanelOpen, refreshAdminCloudLists]);

  const connectAdminCloud = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      throw err;
    }
  };

  const disconnectAdminCloud = async () => {
    await signOut(auth);
  };

  const toggleDeviceBlock = async (targetUid: string, nextBlocked: boolean) => {
    setDeviceUsers((prev) => prev.map((u) => (u.uid === targetUid ? { ...u, blocked: nextBlocked } : u)));
    if (isCloudAdminVerified) {
      try {
        await updateDoc(doc(db, 'device_users', targetUid), {
          blocked: nextBlocked,
          lastActiveAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `device_users/${targetUid}`);
      }
    }
  };

  const submitCustomerOrder: AppContextValue['submitCustomerOrder'] = async (orderInput) => {
    const id = `ORD-${Date.now().toString(36).toUpperCase()}`;
    const localOrder: ServiceOrder = {
      ...orderInput,
      id,
      deviceUid: uid,
      status: 'pending',
      createdAt: Date.now(),
    };
    setServiceOrders((prev) => [localOrder, ...prev]);

    try {
      const firestorePayload: Record<string, unknown> = {
        id,
        deviceUid: uid,
        planId: orderInput.planId,
        planName: orderInput.planName,
        tool: orderInput.tool,
        paymentMethod: orderInput.paymentMethod,
        trxId: orderInput.trxId,
        senderNumber: orderInput.senderNumber,
        amount: orderInput.amount,
        status: 'pending',
        createdAt: serverTimestamp(),
      };
      if (orderInput.screenshotDataUrl) {
        firestorePayload.screenshotDataUrl = orderInput.screenshotDataUrl;
      }
      await setDoc(doc(db, 'orders', id), firestorePayload);
    } catch {
      // Saved locally even if offline
    }
    return localOrder;
  };

  // Watch customer's own submitted order statuses via public-safe order_status docs
  const orderIdsKey = serviceOrders.map((o) => o.id).join(',');
  useEffect(() => {
    const myPending = serviceOrders.filter((o) => o.deviceUid === uid);
    if (myPending.length === 0) return;
    const unsubs = myPending.slice(0, 15).map((ord) =>
      onSnapshot(
        doc(db, 'order_status', ord.id),
        (snap) => {
          if (!snap.exists()) return;
          const st = snap.data().status as 'pending' | 'verified';
          if (st && st !== ord.status) {
            setServiceOrders((prev) => prev.map((x) => (x.id === ord.id ? { ...x, status: st } : x)));
            if (st === 'verified') {
              setNotifications((prev) => {
                const nid = `ord-ok-${ord.id}`;
                if (prev.some((n) => n.id === nid)) return prev;
                return [
                  {
                    id: nid,
                    title: 'অর্ডার এপ্রুভ হয়েছে!',
                    body: `আপনার "${ord.planName}" (TrxID: ${ord.trxId}) অর্ডারটি অ্যাডমিন কর্তৃক সফলভাবে এপ্রুভ করা হয়েছে।`,
                    time: 'এখনই',
                    read: false,
                  },
                  ...prev,
                ];
              });
            }
          }
        },
        () => {
          // Offline safe
        }
      )
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderIdsKey, uid]);

  const toggleOrderVerified = async (orderId: string) => {
    const target = serviceOrders.find((o) => o.id === orderId);
    if (!target) return;
    const nextStatus: 'pending' | 'verified' = target.status === 'verified' ? 'pending' : 'verified';
    setServiceOrders((prev) => prev.map((x) => (x.id === orderId ? { ...x, status: nextStatus } : x)));

    if (nextStatus === 'verified') {
      setNotifications((prev) => {
        const nid = `ord-ok-${orderId}`;
        if (prev.some((n) => n.id === nid)) return prev;
        return [
          {
            id: nid,
            title: 'অর্ডার এপ্রুভ হয়েছে!',
            body: `"${target.planName}" (TrxID: ${target.trxId}) অর্ডারটি সফলভাবে এপ্রুভ করা হয়েছে।`,
            time: 'এখনই',
            read: false,
          },
          ...prev,
        ];
      });
    }

    if (isCloudAdminVerified) {
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'order_status', orderId), {
          id: orderId,
          deviceUid: target.deviceUid,
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
      }
    }
  };

  // Explicit awaited single-item catalog save helper (writes once & syncs local state cleanly)
  const saveCatalogItemCloud = useCallback(
    async <T extends CatalogEntityBase>(type: CatalogCollectionType, item: T): Promise<boolean> => {
      if (!isCloudAdminVerified) {
        setSyncState('error');
        setCloudSyncStatus(
          lang === 'bn'
            ? '⚠️ ক্লাউডে সেভ হয়নি! উপরে "Google Sync চালু করুন" দিয়ে mdabhadi2@gmail.com-এ লগইন করুন।'
            : '⚠️ Not saved! Sign in with mdabhadi2@gmail.com via Google Sync first.'
        );
        return false;
      }

      setSyncState('syncing');
      setCloudSyncStatus(lang === 'bn' ? '☁️ ক্লাউডে সেভ হচ্ছে...' : '☁️ Saving to Firestore...');
      try {
        await updateCatalogItem(type, item);
        const keyMap: Record<CatalogCollectionType, keyof GroupedCatalogData> = {
          drama: 'dramas',
          docs: 'docsApps',
          servicePlans: 'servicePlans',
          aiPrompts: 'aiPrompts',
          photoEdits: 'photoEdits',
          shopping: 'shoppingItems',
          books: 'books',
          notifications: 'notifications',
        };
        const setterMap: Record<CatalogCollectionType, React.Dispatch<React.SetStateAction<never[]>>> = {
          drama: setDramas as unknown as React.Dispatch<React.SetStateAction<never[]>>,
          docs: setDocsApps as unknown as React.Dispatch<React.SetStateAction<never[]>>,
          servicePlans: setServicePlans as unknown as React.Dispatch<React.SetStateAction<never[]>>,
          aiPrompts: setAiPrompts as unknown as React.Dispatch<React.SetStateAction<never[]>>,
          photoEdits: setPhotoEdits as unknown as React.Dispatch<React.SetStateAction<never[]>>,
          shopping: setShoppingItems as unknown as React.Dispatch<React.SetStateAction<never[]>>,
          books: setBooks as unknown as React.Dispatch<React.SetStateAction<never[]>>,
          notifications: setNotifications as unknown as React.Dispatch<React.SetStateAction<never[]>>,
        };
        const listKey = keyMap[type];
        const curList = catalogRefs.current[listKey] as unknown as T[];
        const exists = curList.some((x) => x.id === item.id);
        const nextList = exists
          ? curList.map((x) => (x.id === item.id ? item : x))
          : type === 'books'
            ? [...curList, item]
            : [item, ...curList];
        catalogRefs.current = { ...catalogRefs.current, [listKey]: nextList };
        setterMap[type](nextList as unknown as never[]);

        setSyncState('synced');
        setLastSyncedAt(Date.now());
        void notifyRealtimeSync(`catalog_saved_${type}`);
        setCloudSyncStatus(
          lang === 'bn' ? '✅ ক্লাউডে স্থায়ীভাবে সেভ হয়েছে!' : '✅ Permanently saved to cloud!'
        );
        setTimeout(() => setCloudSyncStatus(''), 2800);
        return true;
      } catch (err) {
        setSyncState('error');
        setCloudSyncStatus(formatCloudErrorMessage(err, lang));
        return false;
      }
    },
    [isCloudAdminVerified, lang]
  );

  const deleteCatalogItemCloud = useCallback(
    async (type: CatalogCollectionType, itemId: string, cloudDocId?: string): Promise<boolean> => {
      if (!isCloudAdminVerified) {
        setSyncState('error');
        setCloudSyncStatus(
          lang === 'bn'
            ? '⚠️ ক্লাউড থেকে ডিলিট হয়নি! উপরে "Google Sync চালু করুন" দিয়ে লগইন করুন।'
            : '⚠️ Not deleted from cloud! Sign in with Google Sync first.'
        );
        return false;
      }

      const keyMap: Record<CatalogCollectionType, keyof GroupedCatalogData> = {
        drama: 'dramas',
        docs: 'docsApps',
        servicePlans: 'servicePlans',
        aiPrompts: 'aiPrompts',
        photoEdits: 'photoEdits',
        shopping: 'shoppingItems',
        books: 'books',
        notifications: 'notifications',
      };
      const setterMap: Record<CatalogCollectionType, React.Dispatch<React.SetStateAction<never[]>>> = {
        drama: setDramas as unknown as React.Dispatch<React.SetStateAction<never[]>>,
        docs: setDocsApps as unknown as React.Dispatch<React.SetStateAction<never[]>>,
        servicePlans: setServicePlans as unknown as React.Dispatch<React.SetStateAction<never[]>>,
        aiPrompts: setAiPrompts as unknown as React.Dispatch<React.SetStateAction<never[]>>,
        photoEdits: setPhotoEdits as unknown as React.Dispatch<React.SetStateAction<never[]>>,
        shopping: setShoppingItems as unknown as React.Dispatch<React.SetStateAction<never[]>>,
        books: setBooks as unknown as React.Dispatch<React.SetStateAction<never[]>>,
        notifications: setNotifications as unknown as React.Dispatch<React.SetStateAction<never[]>>,
      };
      const listKey = keyMap[type];
      const prevList = catalogRefs.current[listKey] as unknown as CatalogEntityBase[];
      const nextList = prevList.filter((x) => x.id !== itemId);
      catalogRefs.current = { ...catalogRefs.current, [listKey]: nextList };
      setterMap[type](nextList as unknown as never[]);

      setSyncState('syncing');
      setCloudSyncStatus(lang === 'bn' ? '🗑️ ক্লাউড থেকে মুছে ফেলা হচ্ছে...' : '🗑️ Deleting from cloud...');
      try {
        await deleteCatalogItem(type, itemId, cloudDocId);
        setSyncState('synced');
        setLastSyncedAt(Date.now());
        void notifyRealtimeSync(`catalog_deleted_${type}`);
        setCloudSyncStatus(
          lang === 'bn' ? '🗑️ ক্লাউড থেকে স্থায়ীভাবে ডিলিট হয়েছে' : '🗑️ Permanently deleted from cloud'
        );
        setTimeout(() => setCloudSyncStatus(''), 2800);
        return true;
      } catch (err) {
        catalogRefs.current = { ...catalogRefs.current, [listKey]: prevList };
        setterMap[type](prevList as unknown as never[]);
        setSyncState('error');
        setCloudSyncStatus(formatCloudErrorMessage(err, lang));
        return false;
      }
    },
    [isCloudAdminVerified, lang]
  );

  const purgeCloudCatalogNow = useCallback(async (): Promise<number> => {
    if (!isCloudAdminVerified) {
      setSyncState('error');
      setCloudSyncStatus(
        lang === 'bn'
          ? '⚠️ ক্লাউড ক্লিয়ার করতে mdabhadi2@gmail.com-এ লগইন করুন।'
          : '⚠️ Sign in with mdabhadi2@gmail.com first.'
      );
      return 0;
    }
    setSyncState('syncing');
    try {
      const count = await purgeAllCloudCatalog();
      await fetchFreshFromServer();
      setSyncState('synced');
      setLastSyncedAt(Date.now());
      setCloudSyncStatus(
        lang === 'bn'
          ? `🗑️ ক্লাউড থেকে ${count}টি পুরোনো আইটেম স্থায়ীভাবে মুছে ফেলা হয়েছে!`
          : `🗑️ Permanently purged ${count} items from cloud!`
      );
      setTimeout(() => setCloudSyncStatus(''), 3500);
      return count;
    } catch (err) {
      setSyncState('error');
      setCloudSyncStatus(formatCloudErrorMessage(err, lang));
      return 0;
    }
  }, [fetchFreshFromServer, isCloudAdminVerified, lang]);

  // Direct modular Firestore CRUD setter: performs mutations outside state updater and blocks fake unverified saves
  const makeCloudCrudSetter = <T extends CatalogEntityBase>(
    type: CatalogCollectionType,
    listKey: keyof GroupedCatalogData,
    setter: React.Dispatch<React.SetStateAction<T[]>>
  ): React.Dispatch<React.SetStateAction<T[]>> => {
    return (updater) => {
      const prev = catalogRefs.current[listKey] as unknown as T[];
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const prevMap = new Map(prev.map((item) => [item.id, item]));
      const nextMap = new Map(next.map((item) => [item.id, item]));

      const added = next.filter((n) => !prevMap.has(n.id));
      const removed = prev.filter((p) => !nextMap.has(p.id));
      const updated = next.filter((n) => {
        const old = prevMap.get(n.id);
        return !!old && JSON.stringify(old) !== JSON.stringify(n);
      });

      const hasChanges = added.length > 0 || removed.length > 0 || updated.length > 0;
      if (!hasChanges) {
        setter(next);
        return;
      }

      if (!isCloudAdminVerified) {
        setSyncState('error');
        setCloudSyncStatus(
          lang === 'bn'
            ? '⚠️ পরিবর্তন সেভ হয়নি! ক্লাউডে সেভ করতে উপরে "Google Sync চালু করুন" দিয়ে mdabhadi2@gmail.com-এ লগইন করুন।'
            : '⚠️ Changes blocked: Sign in with mdabhadi2@gmail.com via Google Sync to save permanently!'
        );
        return;
      }

      catalogRefs.current = { ...catalogRefs.current, [listKey]: next };
      setter(next);

      const ops: Promise<void>[] = [
        ...added.map((item) => addCatalogItem(type, item)),
        ...updated.map((item) => updateCatalogItem(type, item)),
        ...removed.map((item) => deleteCatalogItem(type, item.id, item._cloudDocId)),
      ];

      setSyncState('syncing');
      setCloudSyncStatus(lang === 'bn' ? '☁️ ক্লাউড আপডেট হচ্ছে...' : '☁️ Saving to cloud...');
      void Promise.all(ops)
        .then(() => {
          setSyncState('synced');
          setLastSyncedAt(Date.now());
          void notifyRealtimeSync(`catalog_updated_${type}`);
          const msg =
            removed.length > 0 && added.length === 0 && updated.length === 0
              ? lang === 'bn'
                ? '🗑️ ক্লাউড থেকে স্থায়ীভাবে ডিলিট হয়েছে'
                : '🗑️ Deleted permanently from cloud'
              : lang === 'bn'
                ? '✅ ক্লাউডে স্থায়ীভাবে সেভ হয়েছে (সব ইউজার লাইভ দেখবে)'
                : '✅ Saved permanently to cloud (live for all users)';
          setCloudSyncStatus(msg);
          setTimeout(() => setCloudSyncStatus(''), 2800);
        })
        .catch((err) => {
          setSyncState('error');
          setCloudSyncStatus(formatCloudErrorMessage(err, lang));
          // Revert failed mutation so UI stays strictly truthful to Firestore
          catalogRefs.current = { ...catalogRefs.current, [listKey]: prev };
          setter(prev);
        });
    };
  };

  const setDramasSynced = makeCloudCrudSetter('drama', 'dramas', setDramas);
  const setDocsAppsSynced = makeCloudCrudSetter('docs', 'docsApps', setDocsApps);
  const setServicePlansSynced = makeCloudCrudSetter('servicePlans', 'servicePlans', setServicePlans);
  const setAiPromptsSynced = makeCloudCrudSetter('aiPrompts', 'aiPrompts', setAiPrompts);
  const setPhotoEditsSynced = makeCloudCrudSetter('photoEdits', 'photoEdits', setPhotoEdits);
  const setShoppingItemsSynced = makeCloudCrudSetter('shopping', 'shoppingItems', setShoppingItems);
  const setBooksSynced = makeCloudCrudSetter('books', 'books', setBooks);
  const setNotificationsSynced = makeCloudCrudSetter('notifications', 'notifications', setNotifications);
  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => (n.read ? n : { ...n, read: true })));
  }, []);

  const setLang = (l: Language) => setLangState(l);
  const setThemeMode = (m: ThemeMode) => setThemeModeState(m);
  const toggleThemeMode = () => setThemeModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const setDateOffsetDays = (n: number) => setDateOffsetDaysState(n);
  const setHijriOffsetDays = (n: number) => {
    const clamped = Math.max(-5, Math.min(5, Math.round(n)));
    setHijriOffsetDaysState(clamped);
    if (isCloudAdminVerified) {
      void saveGlobalConfigNow({ hijriOffsetDays: clamped });
    }
  };

  const pushLayerHistory = useCallback(() => {
    try {
      window.history.pushState({ hadiLayer: Date.now() }, '');
    } catch {
      // Ignore
    }
  }, []);

  const pauseAllMedia = () => {
    document.querySelectorAll('video, audio').forEach((el) => {
      try {
        (el as HTMLMediaElement).pause();
      } catch {
        // Ignore
      }
    });
  };

  const handleStepBack = useCallback((): boolean => {
    if (lockRequest) {
      setLockRequest(null);
      return true;
    }
    if (activeModalId) {
      pauseAllMedia();
      setActiveModalIdState(null);
      return true;
    }
    if (fullscreenReaderOpen) {
      setFullscreenReaderOpenState(false);
      return true;
    }
    if (vaultFolderId) {
      setVaultFolderIdState(null);
      return true;
    }
    if (subView) {
      setSubViewState(null);
      return true;
    }
    if (isAdminPanelOpen && adminSubSection) {
      setAdminSubSectionState(null);
      return true;
    }
    if (isAdminPanelOpen) {
      setIsAdminPanelOpenState(false);
      if (activeTab === 'admin') setActiveTab('home');
      return true;
    }
    if (activeTool) {
      setActiveTool(null);
      return true;
    }
    if (activeTab !== 'home') {
      setActiveTab('home');
      return true;
    }
    return false;
  }, [
    lockRequest,
    activeModalId,
    fullscreenReaderOpen,
    vaultFolderId,
    subView,
    isAdminPanelOpen,
    adminSubSection,
    activeTool,
    activeTab,
  ]);

  useEffect(() => {
    const onPopState = () => handleStepBack();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && handleStepBack()) {
        e.preventDefault();
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleStepBack]);

  const requestUnlock = useCallback(
    (target: LockRequest['target'], onSuccess: () => void) => {
      pushLayerHistory();
      setLockRequest({ target, onSuccess });
    },
    [pushLayerHistory]
  );

  const closeLockModal = () => setLockRequest(null);

  const openAdminPanel = useCallback(() => {
    const openNow = () => {
      pushLayerHistory();
      setActiveTool(null);
      setSubViewState(null);
      setVaultFolderIdState(null);
      setFullscreenReaderOpenState(false);
      setAdminSubSectionState(null);
      setIsAdminPanelOpenState(true);
      setActiveTab('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (security.isAdminLoggedIn) {
      if (security.adminQuickLockEnabled !== false) {
        requestUnlock('admin_login', openNow);
      } else {
        openNow();
      }
    } else {
      requestUnlock('admin_login', () => {
        setSecurity((prev) => ({ ...prev, isAdminLoggedIn: true }));
        openNow();
      });
    }
  }, [security.isAdminLoggedIn, security.adminQuickLockEnabled, pushLayerHistory, requestUnlock]);

  const navigateTab = useCallback(
    (tab: NavTab) => {
      if (tab === 'admin') {
        openAdminPanel();
        return;
      }

      const go = () => {
        if (tab !== 'home') pushLayerHistory();
        setActiveTool(null);
        setSubViewState(null);
        setVaultFolderIdState(null);
        setFullscreenReaderOpenState(false);
        setIsAdminPanelOpenState(false);
        setAdminSubSectionState(null);
        setActiveTab(tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };

      if (tab === 'hisab' && security.hisabLockEnabled === true && !hisabUnlocked) {
        requestUnlock('hisab', () => {
          setHisabUnlocked(true);
          go();
        });
        return;
      }
      go();
    },
    [hisabUnlocked, security.hisabLockEnabled, openAdminPanel, pushLayerHistory, requestUnlock]
  );

  const openTool = useCallback(
    (tool: ToolId) => {
      setLastEnteredTool(tool);
      const enter = () => {
        pushLayerHistory();
        setSubViewState(null);
        setVaultFolderIdState(null);
        setFullscreenReaderOpenState(false);
        setIsAdminPanelOpenState(false);
        if (tool === 'hisab') {
          setActiveTool(null);
          setActiveTab('hisab');
        } else {
          setActiveTool(tool);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };

      if (tool === 'hisab' && security.hisabLockEnabled === true && !hisabUnlocked) {
        requestUnlock('hisab', () => {
          setHisabUnlocked(true);
          enter();
        });
        return;
      }
      enter();
    },
    [hisabUnlocked, security.hisabLockEnabled, pushLayerHistory, requestUnlock]
  );

  const setSubView = useCallback(
    (sv: string | null) => {
      if (sv) pushLayerHistory();
      setSubViewState(sv);
    },
    [pushLayerHistory]
  );

  const setVaultFolderId = useCallback(
    (fid: string | null) => {
      if (fid) pushLayerHistory();
      setVaultFolderIdState(fid);
    },
    [pushLayerHistory]
  );

  const setFullscreenReaderOpen = useCallback(
    (open: boolean) => {
      if (open) pushLayerHistory();
      setFullscreenReaderOpenState(open);
    },
    [pushLayerHistory]
  );

  const setAdminSubSection = useCallback(
    (sec: string | null) => {
      if (sec) pushLayerHistory();
      setAdminSubSectionState(sec);
    },
    [pushLayerHistory]
  );

  const setActiveModalId = useCallback(
    (id: string | null) => {
      if (id) pushLayerHistory();
      else pauseAllMedia();
      setActiveModalIdState(id);
    },
    [pushLayerHistory]
  );

  const setIsAdminPanelOpen = (open: boolean) => {
    if (!open) {
      setAdminSubSectionState(null);
      if (activeTab === 'admin') setActiveTab('home');
    }
    setIsAdminPanelOpenState(open);
  };

  // Immediately persist category enable/disable toggles to Firestore & revert if rejected
  const toggleToolEnabled = useCallback(
    async (tool: ToolId): Promise<boolean> => {
      const prevTools = latestGlobalConfigRef.current.enabledTools;
      const nextTools = { ...prevTools, [tool]: !prevTools[tool] };
      setEnabledTools(nextTools);
      const ok = await saveGlobalConfigNow({ enabledTools: nextTools });
      if (!ok) {
        setEnabledTools(prevTools);
        latestGlobalConfigRef.current.enabledTools = prevTools;
      }
      return ok;
    },
    [saveGlobalConfigNow]
  );

  // Ads are strictly OFF while Admin is logged in; immediately ON for all normal users (and on logout!)
  const shouldShowAds = !security.isAdminLoggedIn && adsterra.masterEnabled;

  return (
    <AppContext.Provider
      value={{
        uid,
        isCurrentDeviceBlocked,
        lang,
        setLang,
        dateOffsetDays,
        setDateOffsetDays,
        hijriOffsetDays,
        setHijriOffsetDays,
        activeTab,
        activeTool,
        lastEnteredTool,
        subView,
        vaultFolderId,
        fullscreenReaderOpen,
        adminSubSection,
        activeModalId,
        navigateTab,
        openTool,
        setSubView,
        setVaultFolderId,
        setFullscreenReaderOpen,
        setAdminSubSection,
        setActiveModalId,
        openAdminPanel,
        isAdminPanelOpen,
        setIsAdminPanelOpen,
        security,
        setSecurity,
        hisabUnlocked,
        setHisabUnlocked,
        lockRequest,
        requestUnlock,
        closeLockModal,
        firebaseUser,
        isCloudAdminVerified,
        connectAdminCloud,
        disconnectAdminCloud,
        syncAllToCloud,
        manualCloudSync,
        reloadCloudCatalog,
        saveGlobalConfigNow,
        saveCatalogItemCloud,
        deleteCatalogItemCloud,
        purgeCloudCatalogNow,
        isCloudCatalogLoading,
        syncState,
        lastSyncedAt,
        cloudSyncStatus,
        driveAccounts,
        setDriveAccounts,
        r2Storage,
        setR2Storage,
        r2Accounts,
        setR2Accounts,
        storageRedirectUri,
        preferredStorageTarget,
        setPreferredStorageTarget,
        refreshStorageOverview,
        storageSummary,
        toggleStorageDriveFromModal,
        toggleStorageR2FromModal,
        themeMode,
        setThemeMode,
        toggleThemeMode,
        siteConfig,
        setSiteConfig,
        broadcast,
        setBroadcast,
        publishGlobalBroadcast,
        supportConfig,
        setSupportConfig,
        paymentMethods,
        setPaymentMethods,
        brandLogo,
        setBrandLogo,
        notifications,
        setNotifications: setNotificationsSynced,
        markAllNotificationsRead,
        enabledTools,
        toggleToolEnabled,
        deviceUsers,
        toggleDeviceBlock,
        refreshAdminCloudLists,
        ownTransactions,
        setOwnTransactions,
        creditors,
        setCreditors,
        debtors,
        setDebtors,
        dramas,
        setDramas: setDramasSynced,
        docsApps,
        setDocsApps: setDocsAppsSynced,
        servicePlans,
        setServicePlans: setServicePlansSynced,
        serviceOrders,
        submitCustomerOrder,
        toggleOrderVerified,
        aiPrompts,
        setAiPrompts: setAiPromptsSynced,
        photoEdits,
        setPhotoEdits: setPhotoEditsSynced,
        shoppingItems,
        setShoppingItems: setShoppingItemsSynced,
        books,
        setBooks: setBooksSynced,
        passwords,
        setPasswords,
        vaultFolders,
        setVaultFolders,
        vaultMedia,
        setVaultMedia,
        adsterra,
        setAdsterra,
        shouldShowAds,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
