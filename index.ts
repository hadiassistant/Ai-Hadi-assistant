export type Language = 'bn' | 'en';
export type ThemeMode = 'dark' | 'light';

export type NavTab = 'home' | 'hisab' | 'orders' | 'settings' | 'admin';

export type ToolId =
  | 'hisab'
  | 'faraez'
  | 'books'
  | 'drama'
  | 'docs'
  | 'premium'
  | 'vpn'
  | 'proxy'
  | 'ai_prompts'
  | 'photo_edit'
  | 'prayer'
  | 'qr'
  | 'pdf_maker'
  | 'shopping'
  | 'password_vault'
  | 'photo_vault'
  | 'video_vault';

export interface OwnTransaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  note: string;
  category: string;
  dateISO: string;
  createdAt: number;
}

export interface PartyTransaction {
  id: string;
  action: 'add' | 'deduct';
  amount: number;
  note: string;
  timestamp: number;
}

export interface PartyMember {
  id: string;
  name: string;
  balance: number;
  createdAt: number;
  history: PartyTransaction[];
}

export interface DramaEpisode {
  id: string;
  episodeNumber: number;
  season?: string;
  title: string;
  videoUrl?: string;
  blobKey?: string;
  duration?: string;
}

export interface DramaItem {
  id: string;
  title: string;
  category: string;
  duration: string;
  quality: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  blobKey?: string;
  episodes?: DramaEpisode[];
  description: string;
  enabled: boolean;
  createdAt: number;
}

export interface DurationOption {
  label: string;
  days: number;
  price: number;
}

export interface DocAppItem {
  id: string;
  title: string;
  type: 'Document' | 'App' | 'Template';
  version: string;
  size: string;
  price?: number;
  thumbnailUrl?: string;
  durationOptions?: DurationOption[];
  downloadUrl: string;
  fileDataUrl?: string;
  fileName?: string;
  blobKey?: string;
  description: string;
  enabled: boolean;
}

export type StorageDestination = 'auto' | 'firebase' | 'r2' | `r2:${string}` | `gdrive:${string}`;

export interface DriveStorageAccountSummary {
  id: string;
  gmail: string;
  clientId: string;
  folderId: string;
  folderInput: string;
  isPreset: boolean;
  enabled: boolean;
  connected: boolean;
  hasClientSecret: boolean;
  hasRefreshToken: boolean;
  usedBytes: number;
  limitBytes: number;
  lastQuotaSyncAt: number | null;
  lastError?: string;
}

export interface R2StorageAccountSummary {
  id: string;
  label: string;
  accountId: string;
  bucketName: string;
  publicUrl: string;
  enabled: boolean;
  connected: boolean;
  hasCredentials: boolean;
  usedBytes: number;
  limitBytes: number;
  objectCount: number;
  lastSyncAt: number | null;
  lastError?: string;
}

export interface ServicePlanItem {
  id: string;
  tool: 'premium' | 'vpn' | 'proxy';
  name: string;
  logoText: string;
  validity: string;
  dataLimit: string;
  price: number;
  thumbnailUrl?: string;
  configFileUrl?: string;
  configFileName?: string;
  durationOptions?: DurationOption[];
  features: string[];
  enabled: boolean;
}

export type PaymentProvider = 'bkash' | 'nagad' | 'rocket' | 'binance' | 'upay' | 'custom';

export interface PaymentMethodItem {
  id: string;
  provider: PaymentProvider;
  label: string;
  accountNumber: string;
  accountType: string;
  enabled: boolean;
}

export interface ServiceOrder {
  id: string;
  deviceUid: string;
  planId: string;
  planName: string;
  tool: 'premium' | 'vpn' | 'proxy' | 'docs';
  paymentMethod: string;
  trxId: string;
  senderNumber: string;
  screenshotDataUrl?: string;
  amount: number;
  status: 'pending' | 'verified';
  createdAt: number;
}

export interface AiPromptItem {
  id: string;
  title: string;
  category: string;
  prompt: string;
  enabled: boolean;
}

export interface PhotoEditItem {
  id: string;
  title: string;
  style: string;
  imageUrl: string;
  blobKey?: string;
  prompt: string;
  enabled: boolean;
}

export interface ShoppingItem {
  id: string;
  title: string;
  store: string;
  thumbnailUrl?: string;
  originalPrice: number;
  discountPrice: number;
  discountPercent: number;
  promoCode: string;
  buyUrl: string;
  enabled: boolean;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  category: 'quran' | 'history' | 'uploaded';
  isPublicDomain: boolean;
  description: string;
  pages?: string[];
  blobKey?: string;
  externalUrl?: string;
  enabled: boolean;
}

export interface PasswordEntry {
  id: string;
  service: string;
  username: string;
  password: string;
  notes: string;
  updatedAt: number;
}

export interface VaultFolder {
  id: string;
  type: 'photo' | 'video';
  name: string;
  createdAt: number;
}

export interface VaultMediaItem {
  id: string;
  folderId: string;
  type: 'photo' | 'video';
  name: string;
  blobKey: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
}

export interface AdsterraConfig {
  masterEnabled: boolean;
  topTicker?: { enabled: boolean; text: string; linkUrl?: string; code?: string };
  adsenseAuto?: { enabled: boolean; code: string };
  banner: { enabled: boolean; code: string; imageUrl?: string; linkUrl?: string };
  nativeBanner: { enabled: boolean; code: string };
  socialBar: { enabled: boolean; code: string };
  popunder: { enabled: boolean; code: string };
  interstitial: { enabled: boolean; code: string };
  preRoll?: { enabled: boolean; countdownSeconds: number; directLinkUrl: string; adTitle?: string; adCode?: string };
  directLink: { enabled: boolean; url: string };
}

export interface BroadcastMediaSlide {
  id: string;
  mediaType: 'image' | 'video';
  url: string;
  blobKey?: string;
  title: string;
  message?: string;
  linkUrl?: string;
  eventId?: string;
  withSound?: boolean;
  createdAt: number;
  expiresAt: number;
}

export type BroadcastTransitionType =
  | 'side_swipe'
  | 'center_fire'
  | 'freeze_shatter'
  | 'center_rip'
  | 'paper_crumple'
  | 'right_roll'
  | 'lightning_burn'
  | 'venetian_blinds'
  | 'pixel_dissolve'
  | 'rotate_all';

export interface BroadcastConfig {
  enabled: boolean;
  autoEventsEnabled?: boolean;
  showDefaultLogoWhenEmpty?: boolean;
  transitionType?: BroadcastTransitionType;
  underGlowEnabled?: boolean;
  underGlowColors?: string[];
  title: string;
  message: string;
  imageUrl: string;
  slides?: BroadcastMediaSlide[];
  updatedAt?: number;
}

export interface SupportConfig {
  telegramUsername: string;
  whatsappNumber: string;
}

export type BrandLogoPreset = 'emblem' | 'crescent' | 'arch' | 'star' | 'royal' | 'custom';

export interface BrandLogoConfig {
  presetId: BrandLogoPreset;
  customUrl?: string;
}

export type UiStyleVariant = 'glass_neon' | 'minimal_card' | 'bold_editorial';
export type CustomFontFamily = 'sans' | 'editorial' | 'modern';

export interface SavedThemePreset {
  id: string;
  name: string;
  config: Partial<SiteCustomizationConfig>;
}

export interface SiteCustomizationConfig {
  appName: string;
  taglineBn: string;
  taglineEn: string;
  defaultTheme: ThemeMode;
  styleVariant?: UiStyleVariant;
  fontFamily?: CustomFontFamily;
  primaryColor: string;
  bgColor: string;
  cardColor: string;
  textColor: string;
  hijriColor: string;
  banglaColor: string;
  activeCategoryColor: string;
  headerBannerColor?: string;
  dockBgColor?: string;
  dockActiveColor?: string;
  floatingCategories?: boolean;
  categoryGlowEnabled?: boolean;
  categoryGlowColors?: string[];
  categoryColors?: Record<string, string>;
  borderGlowIntensity?: number;
  quickTickerEnabled?: boolean;
  quickTickerText?: string;
  quickTickerUrl?: string;
  savedCustomPresets?: SavedThemePreset[];
  cardRadius: 'xl' | '2xl' | '3xl';
  fontScale: 'compact' | 'normal' | 'large';
  gridColumns: 2 | 3;
  splashEnabled: boolean;
}

export interface PublicStorageDriveEntry {
  id: string;
  label: string;
  provider: 'gdrive' | 'r2';
  usedBytes: number;
  limitBytes: number;
  enabled: boolean;
  connected: boolean;
}

export interface PublicStorageSummary {
  totalBytes: number;
  usedBytes: number;
  enabledCount: number;
  totalCount: number;
  drives: PublicStorageDriveEntry[];
  updatedAt: number;
}

export interface DeviceUserRecord {
  uid: string;
  blocked: boolean;
  createdAtMs: number;
  lastActiveAtMs: number;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
}

export interface SecurityConfig {
  hisabPin: string;
  hisabLockEnabled?: boolean;
  hisabLockMode?: 'pin' | 'biometric' | 'both';
  adminPin: string;
  isAdminLoggedIn: boolean;
  adminQuickLockEnabled?: boolean;
  biometricEnabled: boolean;
  biometricCredentialId?: string;
}
