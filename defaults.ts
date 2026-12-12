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
  ServicePlanItem,
  ShoppingItem,
  SiteCustomizationConfig,
  SupportConfig,
  ToolId,
} from '../types';

export const DEFAULT_ENABLED_TOOLS: Record<ToolId, boolean> = {
  hisab: true,
  faraez: true,
  books: true,
  drama: true,
  docs: true,
  premium: true,
  vpn: true,
  proxy: true,
  ai_prompts: true,
  photo_edit: true,
  prayer: true,
  qr: true,
  pdf_maker: true,
  shopping: true,
  password_vault: true,
  photo_vault: true,
  video_vault: true,
};

export const DEFAULT_SITE_CONFIG: SiteCustomizationConfig = {
  appName: 'Hadi Assistant',
  taglineBn: 'স্মার্ট পার্সোনাল ওয়ার্কস্পেস',
  taglineEn: 'Smart Personal Workspace',
  defaultTheme: 'dark',
  styleVariant: 'glass_neon',
  fontFamily: 'sans',
  primaryColor: '#f59e0b',
  bgColor: '#07111a',
  cardColor: '#0c1a26',
  textColor: '#f1f5f9',
  hijriColor: '#34d399',
  banglaColor: '#fbbf24',
  activeCategoryColor: '#10b981',
  headerBannerColor: '#07111a',
  dockBgColor: '#07111a',
  dockActiveColor: '#10b981',
  floatingCategories: false,
  categoryGlowEnabled: false,
  categoryGlowColors: ['#10b981', '#f59e0b', '#06b6d4', '#ec4899'],
  categoryColors: {},
  borderGlowIntensity: 45,
  quickTickerEnabled: false,
  quickTickerText: '',
  quickTickerUrl: '',
  savedCustomPresets: [],
  cardRadius: '2xl',
  fontScale: 'normal',
  gridColumns: 2,
  splashEnabled: true,
};

export const DEFAULT_BROADCAST: BroadcastConfig = {
  enabled: true,
  autoEventsEnabled: true,
  showDefaultLogoWhenEmpty: true,
  transitionType: 'side_swipe',
  underGlowEnabled: true,
  underGlowColors: ['#f59e0b', '#10b981', '#06b6d4', '#ec4899'],
  title: '',
  message: '',
  imageUrl: '',
  slides: [],
};

export const DEFAULT_SUPPORT: SupportConfig = {
  telegramUsername: '',
  whatsappNumber: '',
};

export const DEFAULT_BRAND_LOGO: BrandLogoConfig = {
  presetId: 'emblem',
  customUrl: '',
};

export const DEFAULT_PAYMENT_METHODS: PaymentMethodItem[] = [];

export const DEFAULT_ADSTERRA: AdsterraConfig = {
  masterEnabled: true,
  topTicker: { enabled: false, text: '', linkUrl: '' },
  adsenseAuto: { enabled: false, code: '' },
  banner: { enabled: false, code: '', imageUrl: '', linkUrl: '' },
  nativeBanner: { enabled: false, code: '' },
  socialBar: { enabled: false, code: '' },
  popunder: { enabled: false, code: '' },
  interstitial: { enabled: false, code: '' },
  preRoll: { enabled: false, countdownSeconds: 3, directLinkUrl: '', adTitle: '', adCode: '' },
  directLink: { enabled: false, url: '' },
};

// Strictly empty arrays: ALL shared content loads directly from Firebase Firestore.
// Zero hardcoded demo items will ever appear for users when Admin leaves lists empty or deletes items.
export const DEFAULT_NOTIFICATIONS: AppNotification[] = [];
export const DEFAULT_DRAMAS: DramaItem[] = [];
export const DEFAULT_DOCS_APPS: DocAppItem[] = [];
export const DEFAULT_SERVICE_PLANS: ServicePlanItem[] = [];
export const DEFAULT_AI_PROMPTS: AiPromptItem[] = [];
export const DEFAULT_PHOTO_EDITS: PhotoEditItem[] = [];
export const DEFAULT_SHOPPING: ShoppingItem[] = [];
export const DEFAULT_BOOKS: BookItem[] = [];
