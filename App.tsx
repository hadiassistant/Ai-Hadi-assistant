import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { initializeApp } from 'firebase/app';
import {
  Auth,
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  Firestore,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { FirebaseStorage, getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';
import imgEmblemLogo from './assets/images/hadi_emblem_logo_1796811029567.jpg';
import eidAdhaArt from './assets/images/eid_adha_qurbani_banner_1797088279948.jpg';
import eidFitrArt from './assets/images/eid_fitr_celebration_banner_1797088280111.jpg';
import ramadanArt from './assets/images/ramadan_kareem_lantern_banner_1797088280472.jpg';
import baishakhArt from './assets/images/pahela_baishakh_festive_banner_1797088281402.jpg';
import Hls from 'hls.js';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Ban,
  Bell,
  BellOff,
  BookOpen,
  Bot,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Cloud,
  CloudOff,
  Compass,
  Copy,
  CreditCard,
  Crown,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  Fingerprint,
  Folder,
  FolderOpen,
  FolderPlus,
  Globe,
  HardDrive,
  Headphones,
  Image as ImageIcon,
  ImagePlus,
  Info,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  MapPin,
  Maximize2,
  Megaphone,
  Minus,
  Music,
  Package,
  Palette,
  Play,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Settings2,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  StopCircle,
  Timer,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Video,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';


// ==================== src/types/index.ts ====================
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


// ==================== src/data/bundledAssets.ts ====================
// Only the official app emblem icon is bundled locally; zero demo/placeholder content images exist.
export const BUNDLED_IMAGES = {
  emblemLogo: imgEmblemLogo,
};


// ==================== src/data/defaults.ts ====================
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


// ==================== src/data/events90.ts ====================
export type EventCalendarType = 'bn' | 'en' | 'ar';
export type ShariahStatus = 'obligatory' | 'sunnah' | 'recommended' | 'permissible' | 'caution' | 'prohibited';
export type EventMotif =
  | 'qurbani'
  | 'eid'
  | 'ramadan'
  | 'crescent'
  | 'kaaba'
  | 'mosque'
  | 'book'
  | 'baishakh'
  | 'flag'
  | 'flower'
  | 'earth'
  | 'heart'
  | 'star'
  | 'compass';

export interface ScheduledEventItem {
  id: string;
  calendar: EventCalendarType;
  month: number; // 1..12 in its respective calendar (bn=Bangla month, en=Gregorian month, ar=Hijri month)
  day: number; // 1..31
  titleBn: string;
  titleEn: string;
  titleAr?: string;
  subtitleBn: string;
  subtitleEn: string;
  palette: [string, string, string];
  motif: EventMotif;
  artworkSrc?: string;
  originBn: string;
  originEn: string;
  shariahStatus: ShariahStatus;
  shariahLabelBn: string;
  shariahLabelEn: string;
  shariahAnalysisBn: string;
  shariahAnalysisEn: string;
  quranRef: {
    verseRef: string;
    textBn: string;
    textEn: string;
  };
  hadithRef: {
    source: string;
    textBn: string;
    textEn: string;
  };
}

export const EVENT_ARTWORK_MAP = {
  eidAdhaArt,
  eidFitrArt,
  ramadanArt,
  baishakhArt,
};

// Shared Quran & Hadith helpers for cohesive authentic scholarly grounding across 90 events
export const EVENTS_90: ScheduledEventItem[] = [
  // =========================================================================
  // PART 1: 30 BANGLA CALENDAR EVENTS (বাংলা সন — ৩০টি দিবস)
  // =========================================================================
  {
    id: 'bn-01',
    calendar: 'bn',
    month: 1,
    day: 1,
    titleBn: 'পহেলা বৈশাখ — বাংলা নববর্ষ',
    titleEn: 'Pahela Baishakh — Bengali New Year',
    subtitleBn: 'নতুন বাংলা বছরের সূচনা, শুকরিয়া ও হালাল ঐতিহ্য',
    subtitleEn: 'Beginning of the Bengali New Year with gratitude and ethical traditions',
    palette: ['#7f1d1d', '#b45309', '#0f766e'],
    motif: 'baishakh',
    artworkSrc: baishakhArt,
    originBn: 'সম্রাট আকবরের ফসলি সন ও বাংলার কৃষি-বাণিজ্যিক ঐতিহ্য থেকে বাংলা নববর্ষ পহেলা বৈশাখের সূচনা। ব্যবসায়ীরা এদিন হালখাতা ও পরিচ্ছন্ন হিসাবের নতুন খাতা খোলেন।',
    originEn: 'Rooted in Bengal’s agrarian calendar reform for harvest tax clarity and Halkhata ledger renewal among merchants.',
    shariahStatus: 'caution',
    shariahLabelBn: 'শরয়ী সতর্কতা (হালাল সীমা মেনে উদযাপন)',
    shariahLabelEn: 'Permissible Ethics with Shariah Boundaries',
    shariahAnalysisBn: 'নতুন বছরের হিসাব শুরু করা, হালাল খাবার ও আত্মীয়তার বন্ধন বজায় রাখা জায়েজ। তবে বিজাতীয় পূজা-মূর্তির অনুকরণ (মঙ্গল শোভাযাত্রায় মূর্তি/প্রতীক), নারী-পুরুষের বেপর্দা মেলামেশা ও শিরকি বিশ্বাস ইসলামের দৃষ্টিতে সম্পূর্ণ হারাম ও বর্জনীয়।',
    shariahAnalysisEn: 'Renewing honest trade ledgers and enjoying halal hospitality is permissible; however, idolatrous motifs, superstitious omens, and immodesty are strictly forbidden in Islam.',
    quranRef: {
      verseRef: 'সূরা ইবরাহীম ১৪:৭',
      textBn: 'যদি তোমরা কৃতজ্ঞতা প্রকাশ করো, তবে আমি অবশ্যই তোমাদের নিয়ামত বাড়িয়ে দেব।',
      textEn: 'If you are grateful, I will surely increase you in favor.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ও মুসলিম',
      textBn: 'সময়কে গালমন্দ করো না; আল্লাহ স্বয়ং সময়ের নিয়ন্তা। প্রতিটি নতুন দিন নেক আমলের সুযোগ।',
      textEn: 'Do not abuse time, for Allah is the Controller of time; every new day is an opportunity for good deeds.',
    },
  },
  {
    id: 'bn-02',
    calendar: 'bn',
    month: 1,
    day: 2,
    titleBn: 'হালখাতা ও হালাল বাণিজ্য দিবস',
    titleEn: 'Halkhata & Ethical Commerce Day',
    subtitleBn: 'দেনা-পাওনা পরিশোধ ও স্বচ্ছ হিসাবনিকাশ',
    subtitleEn: 'Settling debts transparently and honest bookkeeping',
    palette: ['#064e3b', '#047857', '#d97706'],
    motif: 'book',
    originBn: 'বাংলার প্রাচীন ব্যবসায়ীরা বৈশাখের প্রথম সপ্তাহে পুরোনো দেনা-পাওনা চুকিয়ে নতুন হিসাবের খাতা খুলতেন যা হালখাতা নামে পরিচিত।',
    originEn: 'Traditional Bengali traders settled previous balances and opened fresh red-cloth ledgers.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'ইসলামে উৎসাহিত (সৎ ব্যবসা ও আমানত)',
    shariahLabelEn: 'Encouraged (Honest Trade & Record-Keeping)',
    shariahAnalysisBn: 'লেনদেন লিখে রাখা, পাওনাদারের হক আদায় করা এবং ক্রেতার সাথে সদাচরণ সুন্নাহসম্মত। তবে সুদ, ওজনে কম দেওয়া বা প্রতারণা সম্পূর্ণ হারাম।',
    shariahAnalysisEn: 'Recording debts in writing, fulfilling dues, and treating customers kindly aligns with Sunnah; usury or deceit is forbidden.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:২৮২',
      textBn: 'হে ঈমানদারগণ! যখন তোমরা নির্দিষ্ট মেয়াদের জন্য ঋণের লেনদেন করো, তখন তা লিখে রাখো।',
      textEn: 'O believers, when you contract a debt for a specified term, write it down.',
    },
    hadithRef: {
      source: 'জামে তিরমিযী ১২৫২',
      textBn: 'সত্যবাদী ও আমানতদার ব্যবসায়ী কিয়ামতের দিন নবী, সিদ্দীক ও শহীদদের সাথে থাকবেন।',
      textEn: 'The truthful, trustworthy merchant will be with the Prophets, the truthful, and the martyrs.',
    },
  },
  {
    id: 'bn-03',
    calendar: 'bn',
    month: 1,
    day: 14,
    titleBn: 'গ্রীষ্মকালীন কৃষক ও বৃক্ষরোপণ দিবস',
    titleEn: 'Summer Farmers & Tree Planting Day',
    subtitleBn: 'ফলদ বৃক্ষরোপণ ও কৃষকের কল্যাণে দোয়া',
    subtitleEn: 'Planting fruit trees and honoring agricultural labor',
    palette: ['#14532d', '#15803d', '#ca8a04'],
    motif: 'earth',
    originBn: 'বৈশাখের খরা ও ঝড় মোকাবিলায় বাংলার গ্রামীণ জনপদে ছায়াদানকারী ও ফলদ বৃক্ষ রোপণের ঐতিহ্য বহু পুরোনো।',
    originEn: 'Rural Bengal’s seasonal drive to plant shade and fruit trees against summer heat.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'সদকায়ে জারিয়াহ ও সুন্নাহ',
    shariahLabelEn: 'Sadaqah Jariyah & Sunnah',
    shariahAnalysisBn: 'গাছ লাগানো এবং তা থেকে মানুষ বা পশুপাখি উপকৃত হলে রোপণকারীর আমলনামায় সদকায়ে জারিয়ার সওয়াব লেখা হয়।',
    shariahAnalysisEn: 'Planting trees from which humans or birds eat earns continuous charity (Sadaqah Jariyah).',
    quranRef: {
      verseRef: 'সূরা আল-আনআম ৬:৯৯',
      textBn: 'তিনিই আকাশ থেকে পানি বর্ষণ করেন, অতঃপর তা দিয়ে সব ধরনের উদ্ভিদ উৎপন্ন করেন।',
      textEn: 'It is He who sends down rain from the sky, bringing forth vegetation of all kinds.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ২৩২০',
      textBn: 'কোনো মুসলিম গাছ লাগালে তা থেকে যা কিছু খাওয়া হয় তা তার জন্য সদকা হিসেবে গণ্য হয়।',
      textEn: 'If a Muslim plants a tree, whatever is eaten from it is counted as charity for him.',
    },
  },
  {
    id: 'bn-04',
    calendar: 'bn',
    month: 1,
    day: 25,
    titleBn: 'বাংলা সাহিত্য ও কাব্য চর্চা দিবস',
    titleEn: 'Bengali Literature & Poetry Heritage Day',
    subtitleBn: 'জ্ঞান, নৈতিক সাহিত্য ও সত্যনিষ্ঠ কলম',
    subtitleEn: 'Moral literature, wisdom, and truthful expression',
    palette: ['#1e1b4b', '#4338ca', '#b45309'],
    motif: 'book',
    originBn: 'বাংলা সাহিত্যের সমৃদ্ধ ইতিহাস ও পুঁথি-কাব্য চর্চার স্মারক হিসেবে বৈশাখের শেষ সপ্তাহে সাহিত্য চর্চা আয়োজিত হয়।',
    originEn: 'Commemorating Bengal’s literary heritage, punthi manuscripts, and poetic prose.',
    shariahStatus: 'permissible',
    shariahLabelBn: 'সৎ সাহিত্য জায়েজ, অশ্লীলতা নিষিদ্ধ',
    shariahLabelEn: 'Moral Literature Permissible; Indecency Forbidden',
    shariahAnalysisBn: 'জ্ঞান, নৈতিকতা, দেশপ্রেম ও আল্লাহর স্মরণ-সংবলিত সাহিত্য জায়েজ ও প্রশংসনীয়; তবে অশ্লীলতা, মিথ্যা অপবাদ ও ইসলাম-বিদ্বেষী রচনা হারাম।',
    shariahAnalysisEn: 'Writing that promotes wisdom and ethics is praiseworthy; vulgarity, slander, and blasphemy are haram.',
    quranRef: {
      verseRef: 'সূরা আল-কালাম ৬৮:১',
      textBn: 'নূন। শপথ কলমের এবং যা তারা লিপিবদ্ধ করে তার।',
      textEn: 'Nun. By the pen and what they inscribe.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৬১৪৫',
      textBn: 'নিশ্চয়ই কিছু কবিতার মধ্যে রয়েছে গভীর প্রজ্ঞা ও হিকমত।',
      textEn: 'Indeed, there is wisdom in some poetry.',
    },
  },
  {
    id: 'bn-05',
    calendar: 'bn',
    month: 2,
    day: 1,
    titleBn: 'জ্যৈষ্ঠ মধুমাস — ফল ও নিয়ামতের শুকরিয়া',
    titleEn: 'Jyoishtho Honey-Month Gratitude Day',
    subtitleBn: 'মৌসুমি ফলের দান-সদকা ও পচন রোধ',
    subtitleEn: 'Sharing seasonal fruits and avoiding waste',
    palette: ['#7c2d12', '#d97706', '#166534'],
    motif: 'earth',
    originBn: 'আম, কাঁঠাল, লিচু ও জাম পাকে বলে বাংলা জ্যৈষ্ঠ মাসকে মধুমাস বলা হয়।',
    originEn: 'Known across Bengal as the Honey Month for abundant mangoes, jackfruit, and lychees.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'মুস্তাহাব (প্রতিবেশীকে উপহার ও শুকরিয়া)',
    shariahLabelEn: 'Recommended (Gratitude & Sharing Gifts)',
    shariahAnalysisBn: 'মৌসুমি ফল প্রতিবেশী ও দরিদ্রদের মাঝে হাদিয়া দেওয়া অত্যন্ত সওয়াবের কাজ; অপচয় করা নিষেধ।',
    shariahAnalysisEn: 'Gifting seasonal fruits to neighbors and the poor is highly rewarded; extravagance is prohibited.',
    quranRef: {
      verseRef: 'সূরা আল-আনআম ৬:১৪১',
      textBn: 'যখন ফল উৎপন্ন হয় তখন তা খাও এবং ফসল তোলার দিন তার হক (যাকাত/সদকা) আদায় করো, অপচয় করো না।',
      textEn: 'Eat of its fruit when it yields, and give its due on the day of harvest, and do not waste.',
    },
    hadithRef: {
      source: 'মুয়াত্তা ইমাম মালিক',
      textBn: 'তোমরা পরস্পরকে হাদিয়া দাও, এতে ভালোবাসা বৃদ্ধি পাবে।',
      textEn: 'Exchange gifts with one another, for you will love one another.',
    },
  },
  {
    id: 'bn-06',
    calendar: 'bn',
    month: 2,
    day: 11,
    titleBn: 'বিদ্রোহী কবি ও নৈতিক জাগরণ স্মরণ',
    titleEn: 'Poetic Awakening & Justice Day',
    subtitleBn: 'সাম্য, মানবতা ও অন্যায়ের বিরুদ্ধে কলম',
    subtitleEn: 'Stand for justice, humility, and Islamic spirit in Bangla poetry',
    palette: ['#3b0764', '#7e22ce', '#d97706'],
    motif: 'star',
    originBn: 'জ্যৈষ্ঠ মাসে বাংলায় সাম্যবাদী ও ইসলামী গজল-হামদ-নাতের ঐতিহ্য স্মরণে সাহিত্য ও সাংস্কৃতিক আলোচনা হয়ে থাকে।',
    originEn: 'Honoring Bengali poetry of justice, anti-oppression, and devotional Islamic hamd-naat.',
    shariahStatus: 'permissible',
    shariahLabelBn: 'সত্য ও ন্যায়ের পক্ষে বক্তব্য জায়েজ',
    shariahLabelEn: 'Speaking for Justice is Praiseworthy',
    shariahAnalysisBn: 'জুলুমের প্রতিবাদ ও হামদ-নাত চর্চা প্রশংসনীয়, তবে বাদ্যযন্ত্র ও শিরকি অতিশয়োক্তি পরিহার করতে হবে।',
    shariahAnalysisEn: 'Promoting justice and devotional poetry without unlawful instruments or exaggeration is good.',
    quranRef: {
      verseRef: 'সূরা আন-নিসা ৪:১৩৫',
      textBn: 'হে মুমিনগণ! তোমরা ন্যায়বিচারের ওপর দৃঢ়ভাবে প্রতিষ্ঠিত থাকো আল্লাহর সাক্ষী হয়ে।',
      textEn: 'O believers, be persistently standing firm in justice, witnesses for Allah.',
    },
    hadithRef: {
      source: 'সুনানে আবু দাউদ ৪৩৪৪',
      textBn: 'অত্যাচারী শাসকের সামনে সত্য কথা বলাই সর্বোত্তম জিহাদ।',
      textEn: 'The finest struggle is speaking a word of truth before a tyrannical ruler.',
    },
  },
  {
    id: 'bn-07',
    calendar: 'bn',
    month: 2,
    day: 22,
    titleBn: 'পাঠাভ্যাস ও বাংলা পুঁথি পাঠ দিবস',
    titleEn: 'Bengali Reading & Punthi Heritage Day',
    subtitleBn: 'শুদ্ধ জ্ঞান ও পারিবারিক পড়াশোনার অভ্যাস',
    subtitleEn: 'Cultivating reading habits and beneficial knowledge',
    palette: ['#0f172a', '#1d4ed8', '#f59e0b'],
    motif: 'book',
    originBn: 'বাংলার ঘরে ঘরে ঐতিহ্যবাহী পুঁথি ও জ্ঞানগর্ভ গ্রন্থ পাঠের ঐতিহ্যকে স্মরণ করে এই দিবস পালিত হয়।',
    originEn: 'Celebrating traditional reading gatherings across Bengal.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'ইলম অন্বেষণ ফরজ ও প্রশংসনীয়',
    shariahLabelEn: 'Seeking Beneficial Knowledge is Obligatory',
    shariahAnalysisBn: 'কুরআন, হাদীস ও উপকারী বিজ্ঞান-সাহিত্য পড়া ইসলামের প্রথম নির্দেশ ("ইকরা") বাস্তবায়নের অংশ।',
    shariahAnalysisEn: 'Reading beneficial knowledge honors the first Quranic command: Read.',
    quranRef: {
      verseRef: 'সূরা আল-আলাক ৯৬:১',
      textBn: 'পাঠ করো তোমার প্রতিপালকের নামে, যিনি সৃষ্টি করেছেন।',
      textEn: 'Read in the name of your Lord who created.',
    },
    hadithRef: {
      source: 'সুনানে ইবনে মাজাহ ২২৪',
      textBn: 'প্রত্যেক মুসলিমের ওপর জ্ঞান অর্জন করা ফরজ।',
      textEn: 'Seeking knowledge is obligatory upon every Muslim.',
    },
  },
  {
    id: 'bn-08',
    calendar: 'bn',
    month: 3,
    day: 1,
    titleBn: 'পহেলা আষাঢ় — বর্ষা বরণ ও পানির নিয়ামত',
    titleEn: 'Pahela Asharh — Monsoon & Rain Blessing Day',
    subtitleBn: 'বৃষ্টির সময় দোয়া ও জলজ জীববৈচিত্র্য রক্ষা',
    subtitleEn: 'Monsoon arrival, sunnah prayer during rain, and water care',
    palette: ['#0c4a6e', '#0284c7', '#10b981'],
    motif: 'earth',
    originBn: 'আষাঢ় মাসের প্রথম দিন থেকে বাংলার চিরচেনা বর্ষাকালের সূচনা হয়, যা দেশের কৃষি ও নদীর প্রাণ।',
    originEn: 'Marks the start of Bengal’s monsoon season vital to rivers and paddy.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'সুন্নাহ (বৃষ্টিতে দোয়া: আল্লাহুম্মা সয়্যিবান নাফিআ)',
    shariahLabelEn: 'Sunnah (Prayer Upon Rainfall)',
    shariahAnalysisBn: 'বৃষ্টি আল্লাহর রহমত। বৃষ্টির সময় "আল্লাহুম্মা সয়্যিবান নাফিআ" পড়া সুন্নাহ এবং এ সময়ে দোয়া কবুল হয়।',
    shariahAnalysisEn: 'Rain is mercy; reciting the Sunnah supplication for beneficial rain is encouraged.',
    quranRef: {
      verseRef: 'সূরা আল-ফুরকান ২৫:৪৮',
      textBn: 'তিনিই তাঁর রহমতের (বৃষ্টির) পূর্বে সুসংবাদবাহী বাতাস প্রেরণ করেন এবং আকাশ থেকে পবিত্র পানি বর্ষণ করেন।',
      textEn: 'He sends the winds as good tidings before His mercy and sends down pure water from the sky.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ১০৩২',
      textBn: 'বৃষ্টি নামলে রাসূল (সা.) বলতেন: হে আল্লাহ! উপকারী ও কল্যাণকর বৃষ্টি বর্ষণ করুন।',
      textEn: 'When it rained, the Prophet (pbuh) said: O Allah, make it a beneficial downpour.',
    },
  },
  {
    id: 'bn-09',
    calendar: 'bn',
    month: 3,
    day: 15,
    titleBn: 'নদী ও খাল-বিল সংরক্ষণ দিবস',
    titleEn: 'Bengal Rivers & Wetland Conservation Day',
    subtitleBn: 'পানি দূষণ রোধ ও প্রাকৃতিক ভারসাম্য',
    subtitleEn: 'Protecting rivers and preventing water pollution',
    palette: ['#083344', '#0e7490', '#059669'],
    motif: 'earth',
    originBn: 'নদীমাতৃক বাংলাদেশের হাজারো নদী ও জলাশয় দখল-দূষণমুক্ত রাখার গণসচেতনতা দিবস।',
    originEn: 'Awareness day for keeping Bangladesh’s rivers and wetlands clean.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'পরিবেশ দূষণ ও নদী দখল হারাম',
    shariahLabelEn: 'Water Pollution & Land Grabbing Forbidden',
    shariahAnalysisBn: 'নদী-নালা দখল ও ময়লা ফেলে পানি দূষিত করা মানুষের হক নষ্ট করার শামিল এবং ইসলামে কঠোরভাবে নিষিদ্ধ।',
    shariahAnalysisEn: 'Polluting public water sources or encroaching rivers harms society and is prohibited.',
    quranRef: {
      verseRef: 'সূরা আল-আরাফ ৭:৫৬',
      textBn: 'পৃথিবীতে শান্তি-শৃঙ্খলা প্রতিষ্ঠিত হওয়ার পর তাতে বিপর্যয় সৃষ্টি করো না।',
      textEn: 'Do not cause corruption upon the earth after its reformation.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ২৮৩',
      textBn: 'তোমরা অভিশাপ বয়ে আনা কাজ—রাস্তায় ও ছায়াযুক্ত বিশ্রামস্থলে মলমূত্র বা ময়লা ফেলা—থেকে বিরত থাকো।',
      textEn: 'Beware of the two acts that bring curses: relieving oneself on paths or in shade.',
    },
  },
  {
    id: 'bn-10',
    calendar: 'bn',
    month: 4,
    day: 1,
    titleBn: 'শ্রাবণ জলধারা ও কৃতজ্ঞতা দিবস',
    titleEn: 'Shrabon Monsoon & Water Gratitude Day',
    subtitleBn: 'পানির অপচয় রোধ ও দরিদ্রের তৃষ্ণা মেটানো',
    subtitleEn: 'Conserving water and providing drinking water charity',
    palette: ['#1e3a8a', '#0369a1', '#0f766e'],
    motif: 'compass',
    originBn: 'শ্রাবণের অঝোর ধারায় বাংলার নদী-নালা ভরে ওঠে; এদিন বিশুদ্ধ পানি দান ও সংরক্ষণের গুরুত্ব তুলে ধরা হয়।',
    originEn: 'Peak monsoon celebration emphasizing clean water charity.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'সর্বোত্তম সদকা — পানি পান করানো',
    shariahLabelEn: 'Best Charity: Providing Clean Water',
    shariahAnalysisBn: 'নলকূপ বা পানির ব্যবস্থা করে দেওয়া সর্বোত্তম সদকায়ে জারিয়াহ; আর নদীর তীরে বসেও অজুতে পানি অপচয় করা নিষেধ।',
    shariahAnalysisEn: 'Providing drinking water is among the greatest charities; wasting water is prohibited even beside a river.',
    quranRef: {
      verseRef: 'সূরা আল-আম্বিয়া ২১:৩০',
      textBn: 'এবং আমি পানি থেকে প্রতিটি জীবন্ত বস্তু সৃষ্টি করেছি।',
      textEn: 'And We made from water every living thing.',
    },
    hadithRef: {
      source: 'সুনানে নাসাঈ ৩৬৬৬',
      textBn: 'সাদ ইবনে উবাদা (রা.) জিজ্ঞাসা করলেন: কোন সদকা উত্তম? নবীজি (সা.) বললেন: পানি পান করানো।',
      textEn: 'Sa’d asked: Which charity is best? The Prophet (pbuh) replied: Providing water.',
    },
  },
  {
    id: 'bn-11',
    calendar: 'bn',
    month: 4,
    day: 16,
    titleBn: 'গ্রামীণ স্বাস্থ্য ও পরিচ্ছন্নতা দিবস',
    titleEn: 'Rural Hygiene & Cleanliness Day',
    subtitleBn: 'বর্ষায় রোগ-বালাই প্রতিরোধ ও পবিত্রতা',
    subtitleEn: 'Monsoon sanitation, cleanliness, and community health',
    palette: ['#065f46', '#0d9488', '#38bdf8'],
    motif: 'heart',
    originBn: 'বর্ষার সময় ডেঙ্গু ও পানিবাহিত রোগ থেকে বাঁচতে গ্রাম ও শহরে পরিচ্ছন্নতা অভিযান পরিচালিত হয়।',
    originEn: 'Community cleanliness initiative during monsoon season.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'পবিত্রতা ঈমানের অর্ধেক',
    shariahLabelEn: 'Cleanliness is Half of Faith',
    shariahAnalysisBn: 'পরিষ্কার-পরিচ্ছন্ন থাকা, বাড়ির আঙিনা মশামুক্ত রাখা এবং বিশুদ্ধতা বজায় রাখা ইসলামের মৌলিক শিক্ষা।',
    shariahAnalysisEn: 'Maintaining personal and environmental hygiene is foundational in Islamic practice.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:২২২',
      textBn: 'নিশ্চয়ই আল্লাহ তাওবাকারীদের এবং পবিত্রতা অর্জনকারীদের ভালোবাসেন।',
      textEn: 'Indeed, Allah loves those who repent and those who purify themselves.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ২২৩',
      textBn: 'পবিত্রতা হলো ঈমানের অর্ধেক।',
      textEn: 'Cleanliness is half of faith.',
    },
  },
  {
    id: 'bn-12',
    calendar: 'bn',
    month: 5,
    day: 1,
    titleBn: 'পহেলা ভাদ্র — শরতের আকাশ ও ভ্রাতৃত্ব',
    titleEn: 'Pahela Bhadro — Early Autumn & Brotherhood',
    subtitleBn: 'কাশফুলের শরৎ ও প্রতিবেশীর খোঁজখবর',
    subtitleEn: 'Season shift and checking on relatives and neighbors',
    palette: ['#075985', '#0284c7', '#fbbf24'],
    motif: 'star',
    originBn: 'ভাদ্র মাসের শুরুতে বর্ষা বিদায় নিয়ে শরতের শুভ্র মেঘ ও প্রশান্ত পরিবেশ তৈরি হয়।',
    originEn: 'Transition from heavy rains to serene autumn skies in Bengal.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'আত্মীয়তার সম্পর্ক রক্ষা ওয়াজিব',
    shariahLabelEn: 'Upholding Kinship Ties is Mandatory',
    shariahAnalysisBn: 'ঋতু পরিবর্তনে দরিদ্র আত্মীয় ও প্রতিবেশীর খোঁজ নেওয়া এবং প্রয়োজনে সহায়তা করা বড় ইবাদত।',
    shariahAnalysisEn: 'Caring for relatives and neighbors strengthens community bonds commanded in Islam.',
    quranRef: {
      verseRef: 'সূরা আন-নিসা ৪:৩৬',
      textBn: 'তোমরা পিতা-মাতা, আত্মীয়স্বজন, এতিম, মিসকীন ও নিকট-দূর প্রতিবেশীর সাথে সদ্ব্যবহার করো।',
      textEn: 'Be good to parents, relatives, orphans, the needy, and the near and distant neighbor.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৫৯৮৬',
      textBn: 'যে ব্যক্তি চায় তার রিজিক বৃদ্ধি হোক এবং আয়ু বরকতময় হোক, সে যেন আত্মীয়তার সম্পর্ক বজায় রাখে।',
      textEn: 'Whoever desires expansion in sustenance and longevity should maintain ties of kinship.',
    },
  },
  {
    id: 'bn-13',
    calendar: 'bn',
    month: 5,
    day: 18,
    titleBn: 'তাল-নবান্ন ও গ্রামবাংলার আতিথেয়তা',
    titleEn: 'Rural Hospitality & Sharing Day',
    subtitleBn: 'অতিথি পরায়ণতা ও গ্রামীণ ঐতিহ্য',
    subtitleEn: 'Generous hospitality toward guests and travelers',
    palette: ['#78350f', '#b45309', '#14532d'],
    motif: 'heart',
    originBn: 'ভাদ্র মাসে পাকা তালের পিঠা ও ঘরোয়া আতিথেয়তা গ্রামবাংলার সামাজিক সৌহার্দ্যের অংশ।',
    originEn: 'Rural Bengal hospitality gatherings welcoming neighbors and travelers.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'অতিথি সম্মান করা ঈমানের অংশ',
    shariahLabelEn: 'Honoring the Guest is Part of Faith',
    shariahAnalysisBn: 'হালাল খাদ্য দিয়ে অতিথির সম্মান করা সুন্নাহ এবং জান্নাত লাভের অন্যতম মাধ্যম।',
    shariahAnalysisEn: 'Feeding guests with halal food is a praised Sunnah leading to Paradise.',
    quranRef: {
      verseRef: 'সূরা আয-যারিয়াত ৫১:২৬',
      textBn: 'অতঃপর ইবরাহীম (আ.) দ্রুত পরিবারের কাছে গেলেন এবং একটি ভুনা বাছুর (অতিথির জন্য) নিয়ে এলেন।',
      textEn: 'Then Ibrahim went quickly to his family and brought out a roasted calf for his guests.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৬০১৮',
      textBn: 'যে ব্যক্তি আল্লাহ ও শেষ দিবসের প্রতি ঈমান রাখে, সে যেন তার মেহমানকে সম্মান করে।',
      textEn: 'Whoever believes in Allah and the Last Day should honor his guest.',
    },
  },
  {
    id: 'bn-14',
    calendar: 'bn',
    month: 6,
    day: 5,
    titleBn: 'শারদ প্রাকৃতিক সৌন্দর্য ও তাফাক্কুর দিবস',
    titleEn: 'Autumn Reflection & Creation Contemplation',
    subtitleBn: 'সৃষ্টির বৈচিত্র্য দেখে আল্লাহর মহিমা অনুধাবন',
    subtitleEn: 'Reflecting on Allah’s creation in clear autumn skies',
    palette: ['#0e7490', '#2563eb', '#0f172a'],
    motif: 'compass',
    originBn: 'আশ্বিনের নীল আকাশ ও শিউলি-কাশফুলের শুভ্রতা মানুষকে প্রকৃতির স্রষ্টার কথা স্মরণ করিয়ে দেয়।',
    originEn: 'Clear autumn mornings inviting reflection on the wonders of creation.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'মুস্তাহাব (সৃষ্টি নিয়ে চিন্তা-গবেষণা)',
    shariahLabelEn: 'Recommended (Tafakkur on Creation)',
    shariahAnalysisBn: 'প্রকৃতির সৌন্দর্য দেখে স্রষ্টার তাওহীদ ও কুদরত স্মরণ করা ইবাদত; তবে প্রকৃতি বা সূর্য-চন্দ্রের পূজা শিরক।',
    shariahAnalysisEn: 'Pondering creation to glorify Allah is worship; venerating created objects is shirk.',
    quranRef: {
      verseRef: 'সূরা আলে-ইমরান ৩:১৯০',
      textBn: 'নিশ্চয়ই আসমান ও জমিনের সৃষ্টি এবং রাত ও দিনের পরিবর্তনে জ্ঞানীদের জন্য নিদর্শন রয়েছে।',
      textEn: 'In the creation of the heavens and earth and alternation of night and day are signs for people of understanding.',
    },
    hadithRef: {
      source: 'ইবনে হিব্বান ৬২০',
      textBn: 'যে ব্যক্তি আসমান ও জমিনের নিদর্শন পাঠ করে অথচ চিন্তা করে না, তার জন্য আফসোস।',
      textEn: 'Woe to the one who recites the verses of creation yet does not reflect upon them.',
    },
  },
  {
    id: 'bn-15',
    calendar: 'bn',
    month: 6,
    day: 25,
    titleBn: 'তাওহীদ ও সামাজিক সম্প্রীতি দিবস',
    titleEn: 'Peaceful Coexistence & Mutual Respect Day',
    subtitleBn: 'নিজ ধর্মের অটলতা ও সবার প্রতি ইনসাফ',
    subtitleEn: 'Firmness in monotheism alongside justice for all communities',
    palette: ['#1e293b', '#0f766e', '#b45309'],
    motif: 'mosque',
    originBn: 'আশ্বিনের নানা সামাজিক উৎসবের সময়ে সমাজে শান্তি, নিরাপত্তা ও ধর্মীয় স্বাতন্ত্র্য রক্ষার সচেতনতা দিবস।',
    originEn: 'Emphasizing civic peace, mutual respect, and preserving Islamic identity.',
    shariahStatus: 'caution',
    shariahLabelBn: 'ইনসাফ জরুরি; শিরকি অনুষ্ঠানে অংশগ্রহণ নিষেধ',
    shariahLabelEn: 'Justice Required; Participating in Shirk Forbidden',
    shariahAnalysisBn: 'ইসলাম ভিন্ন ধর্মাবলম্বীদের জান-মাল ও নাগরিক অধিকার রক্ষার নির্দেশ দেয়। কিন্তু মুসলিমদের জন্য অন্য ধর্মের পূজা বা শিরকি আচার-অনুষ্ঠানে অংশগ্রহণ ও প্রশংসা করা হারাম।',
    shariahAnalysisEn: 'Islam mandates justice and safety for all neighbors, while forbidding Muslims from joining non-Islamic religious rituals.',
    quranRef: {
      verseRef: 'সূরা আল-কাফিরুন ১০৯:৬',
      textBn: 'তোমাদের দীন তোমাদের জন্য, আর আমার দীন আমার জন্য।',
      textEn: 'For you is your religion, and for me is my religion.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৩১৬৬',
      textBn: 'যে ব্যক্তি অমুসলিম নাগরিক (মুআহাদ)-কে হত্যা করবে বা জুলুম করবে, সে জান্নাতের সুঘ্রাণও পাবে না।',
      textEn: 'Whoever harms or kills a non-Muslim citizen under treaty will not even smell the fragrance of Paradise.',
    },
  },
  {
    id: 'bn-16',
    calendar: 'bn',
    month: 7,
    day: 1,
    titleBn: 'পহেলা কার্তিক — নবান্নের প্রস্তুতি ও ফসল রক্ষা',
    titleEn: 'Pahela Kartik — Crop Protection & Charity Preparation',
    subtitleBn: 'আসন্ন আমন ধান ও ফসলের ওশর সচেতনতা',
    subtitleEn: 'Preparing harvest and remembering Ushr (crop zakat)',
    palette: ['#713f12', '#15803d', '#ca8a04'],
    motif: 'earth',
    originBn: 'কার্তিক মাসে আমন ধান পাকতে শুরু করে এবং কৃষকের ঘরে সোনালী ফসল ওঠার প্রস্তুতি চলে।',
    originEn: 'Kartik heralds ripening paddy fields across rural Bangladesh.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'ফসলের যাকাত (ওশর) আদায় ফরজ',
    shariahLabelEn: 'Obligatory Ushr (Agricultural Zakat)',
    shariahAnalysisBn: 'নির্ধারিত নিসাব পরিমাণ ফসল উৎপন্ন হলে বৃষ্টির পানিতে সিক্ত জমিতে ১০% এবং সেচকৃত জমিতে ৫% ওশর দেওয়া ফরজ।',
    shariahAnalysisEn: 'Paying 10% (rain-fed) or 5% (irrigated) agricultural charity on harvest reaching nisab is obligatory.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:২৬৭',
      textBn: 'তোমরা উপার্জন করা পবিত্র বস্তু এবং আমি জমিন থেকে যা উৎপন্ন করি তা থেকে ব্যয় করো।',
      textEn: 'Spend from the good things you have earned and from that which We have produced for you from the earth.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ১৪৮৩',
      textBn: 'আকাশের পানিতে উৎপন্ন ফসলে দশ ভাগের এক ভাগ (ওশর) এবং সেচে বিশ ভাগের এক ভাগ যাকাত।',
      textEn: 'On crops watered by rain, a tenth is due; on those irrigated artificially, a twentieth.',
    },
  },
  {
    id: 'bn-17',
    calendar: 'bn',
    month: 7,
    day: 15,
    titleBn: 'কার্তিকের অভাবী-সহায়তা দিবস',
    titleEn: 'Seasonal Food Security & Charity Day',
    subtitleBn: 'অভাবের দিনে অসহায় পরিবারের পাশে দাঁড়ানো',
    subtitleEn: 'Supporting low-income rural families before harvest',
    palette: ['#0f172a', '#065f46', '#d97706'],
    motif: 'heart',
    originBn: 'কার্তিক মাসে ফসল ওঠার আগমুহূর্তে কাজের অভাবে গ্রামীণ দিনমজুরদের সহায়তায় সামাজিক উদ্যোগ জরুরি হয়।',
    originEn: 'Community food drives helping day-laborers ahead of the main harvest.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'ক্ষুধার্তকে অন্নদান মহা ইবাদত',
    shariahLabelEn: 'Feeding the Hungry is Crucial Duty',
    shariahAnalysisBn: 'প্রতিবেশী ক্ষুধার্ত থাকলে নিজের পেট ভরে খাওয়া ঈমানদারের বৈশিষ্ট্য নয়; খাদ্য সহায়তা সরাসরি জান্নাতি আমল।',
    shariahAnalysisEn: 'Ensuring neighbors do not go hungry is an essential sign of true faith.',
    quranRef: {
      verseRef: 'সূরা আল-বালাদ ৯০:১৪-১৬',
      textBn: 'অথবা ক্ষুধার দিনে অন্নদান করা—নিকটাত্মীয় এতিমকে অথবা ধূলি-মলিন মিসকীনকে।',
      textEn: 'Or feeding on a day of severe hunger an orphan of near relationship or a needy person in misery.',
    },
    hadithRef: {
      source: 'আল-আদাবুল মুফরাদ ১১২',
      textBn: 'ঐ ব্যক্তি মুমিন নয়, যে পেট ভরে খায় অথচ তার প্রতিবেশী ক্ষুধার্ত থাকে।',
      textEn: 'He is not a believer who eats his fill while his neighbor goes hungry.',
    },
  },
  {
    id: 'bn-18',
    calendar: 'bn',
    month: 8,
    day: 1,
    titleBn: 'পহেলা অগ্রহায়ণ — নবান্ন উৎসব',
    titleEn: 'Pahela Ogrohayon — Nabanna Harvest Festival',
    subtitleBn: 'নতুন ধানের চাল দিয়ে দরিদ্রদের খাওয়ানো ও শুকরিয়া',
    subtitleEn: 'Sharing newly harvested rice with gratitude to Allah',
    palette: ['#7c2d12', '#d97706', '#047857'],
    motif: 'earth',
    originBn: 'অগ্রহায়ণ মাসে নতুন আমন ধান ঘরে তোলা উপলক্ষে বাংলার কৃষক সমাজ নবান্ন উদযাপন করে থাকে।',
    originEn: 'Bangladesh’s joyous new-rice harvest festival marking rural abundance.',
    shariahStatus: 'permissible',
    shariahLabelBn: 'হালাল আনন্দ ও দান জায়েজ; শিরকি প্রথা নিষেধ',
    shariahLabelEn: 'Halal Harvest Joy & Charity Permissible',
    shariahAnalysisBn: 'নতুন ধান পেয়ে আল্লাহর শুকরিয়া আদায়, পিঠা-পায়েস তৈরি ও গরিবদের দাওয়াত দেওয়া চমৎকার সুন্নাহসম্মত কাজ। তবে ফসলের দেবতা বা লক্ষ্মী-কল্পনা করে কোনো পূজা/মানত শিরক।',
    shariahAnalysisEn: 'Thanking Allah and sharing harvest feasts with the poor is blessed; superstitious fertility rites are forbidden.',
    quranRef: {
      verseRef: 'সূরা আন-নাহল ১৬:১১৪',
      textBn: 'আল্লাহ তোমাদের যে হালাল ও পবিত্র রিজিক দিয়েছেন তা খাও এবং আল্লাহর নিয়ামতের কৃতজ্ঞতা প্রকাশ করো।',
      textEn: 'Eat of what Allah has provided for you, lawful and good, and be grateful for the favor of Allah.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ১২',
      textBn: 'মানুষকে খাবার খাওয়াও এবং পরিচিত-অপরিচিত সবাইকে সালাম দাও।',
      textEn: 'Feed the people and spread peace (salam) to those you know and those you do not.',
    },
  },
  {
    id: 'bn-19',
    calendar: 'bn',
    month: 8,
    day: 25,
    titleBn: 'শীতকালীন কম্বল ও বস্ত্র বিতরণ দিবস',
    titleEn: 'Winter Warmth & Blanket Drive Day',
    subtitleBn: 'অসহায় শীতার্ত মানুষের জন্য শীতবস্ত্র দান',
    subtitleEn: 'Providing warm clothes and blankets to vulnerable families',
    palette: ['#1e1b4b', '#1d4ed8', '#0284c7'],
    motif: 'heart',
    originBn: 'অগ্রহায়ণের শেষে হিমেল হাওয়া নামতে শুরু করলে বাংলার মানুষ শীতার্তদের পাশে দাঁড়ানোর উদ্যোগ নেয়।',
    originEn: 'Annual winter charity campaign supporting impoverished elders and children.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'অভাবীকে বস্ত্রদান — জান্নাতের পোশাক প্রাপ্তি',
    shariahLabelEn: 'Clothing the Needy Earns Paradise Garments',
    shariahAnalysisBn: 'যেকোনো অভাবী মানুষকে শীতের কষ্ট থেকে বাঁচাতে কম্বল বা বস্ত্র দান করলে আল্লাহ তাকে জান্নাতের সবুজ রেশমি পোশাক পরাবেন।',
    shariahAnalysisEn: 'Clothing a needy believer brings immense divine reward of Paradise attire.',
    quranRef: {
      verseRef: 'সূরা আল-ইনসান ৭৬:৮',
      textBn: 'তাঁরা আল্লাহর ভালোবাসায় মিসকীন, এতিম ও বন্দিদের খাদ্য (ও প্রয়োজনীয় সামগ্রী) দান করেন।',
      textEn: 'They give food in spite of love for it to the needy, the orphan, and the captive.',
    },
    hadithRef: {
      source: 'সুনানে আবু দাউদ ১৬৮২',
      textBn: 'যে মুসলিম কোনো বস্ত্রহীন মুসলিমকে কাপড় পরাবে, আল্লাহ তাকে জান্নাতের সবুজ পোশাক পরাবেন।',
      textEn: 'Any Muslim who clothes a Muslim who lacks clothing, Allah will clothe him in the green garments of Paradise.',
    },
  },
  {
    id: 'bn-20',
    calendar: 'bn',
    month: 9,
    day: 1,
    titleBn: 'পহেলা পৌষ — শীতের আগমন ও রোজা-তাহাজ্জুদ',
    titleEn: 'Pahela Poush — Winter Blessings (Easy Fasting & Night Prayer)',
    subtitleBn: 'মুমিনের বসন্তকাল — দীর্ঘ রাতে তাহাজ্জুদ ও ছোট দিনে রোজা',
    subtitleEn: 'Winter is the believer’s spring: short days for fasting, long nights for Qiyam',
    palette: ['#0f172a', '#0369a1', '#0d9488'],
    motif: 'crescent',
    originBn: 'পৌষ মাসে বাংলায় তীব্র শীত ও কুয়াশা নামে; দিন ছোট এবং রাত দীর্ঘ হওয়ায় ইবাদতের বিশেষ সুবিধা পাওয়া যায়।',
    originEn: 'Start of winter in Bengal, cherished in spiritual tradition for quiet worship.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'মুস্তাহাব (নফল রোজা ও রাতের ইবাদত)',
    shariahLabelEn: 'Sunnah (Winter Fasting & Night Prayer)',
    shariahAnalysisBn: 'শীতকালকে হাদীসে মুমিনের বসন্তকাল বলা হয়েছে। সহজে নফল রোজা ও দীর্ঘ রাতে তাহাজ্জুদ আদায় করার সুবর্ণ সময়।',
    shariahAnalysisEn: 'The Prophet called winter the believer’s spring for effortless fasting and extended night prayer.',
    quranRef: {
      verseRef: 'সূরা আল-মুযযাম্মিল ৭৩:২-৪',
      textBn: 'রাতের কিছু অংশ ছাড়া সারা রাত জাগরণ করো (নামাজে)।',
      textEn: 'Arise to pray the night, except a little.',
    },
    hadithRef: {
      source: 'মুসনাদে আহমাদ ১১৭১৬',
      textBn: 'শীতকাল হলো মুমিনের জন্য গনিমত; এর দিনগুলো ছোট হওয়ায় রোজা রাখা সহজ এবং রাত দীর্ঘ হওয়ায় তাহাজ্জুদ পড়া সহজ।',
      textEn: 'Winter is the believer’s spring: its nights are long for praying and its days are short for fasting.',
    },
  },
  {
    id: 'bn-21',
    calendar: 'bn',
    month: 9,
    day: 15,
    titleBn: 'শীতের পিঠা উৎসব ও পারিবারিক মিলন',
    titleEn: 'Winter Pitha Gathering & Family Unity',
    subtitleBn: 'ভাপা-চিতই পিঠা ও আত্মীয়-পরিজনদের মিলনমেলা',
    subtitleEn: 'Traditional Bengali rice cakes strengthening family ties',
    palette: ['#78350f', '#b45309', '#be123c'],
    motif: 'heart',
    originBn: 'পৌষের সন্ধ্যায় ঘরে ঘরে নতুন চালের ভাপা, পাটিসাপটা ও চিতই পিঠা বানানো বাঙালির চিরন্তন উৎসব।',
    originEn: 'Beloved winter tradition of preparing steamed and sweet rice cakes.',
    shariahStatus: 'permissible',
    shariahLabelBn: 'পরিবারের সাথে হালাল আনন্দ সুন্নাহসম্মত',
    shariahLabelEn: 'Permissible Family Joy & Kindness',
    shariahAnalysisBn: 'পরিবার ও আত্মীয়দের সাথে হালাল খাবার ভাগ করে নেওয়া উত্তম। তবে অপচয়, গান-বাজনা ও অশ্লীল আড্ডা বর্জনীয়।',
    shariahAnalysisEn: 'Sharing traditional halal meals with family is joyful; waste and immodest gatherings must be avoided.',
    quranRef: {
      verseRef: 'সূরা আল-আরাফ ৭:৩১',
      textBn: 'খাও ও পান করো, কিন্তু অপচয় করো না। নিশ্চয়ই তিনি অপচয়কারীদের ভালোবাসেন না।',
      textEn: 'Eat and drink, but be not excessive. Indeed, He does not like those who commit excess.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৫৩৫১',
      textBn: 'তুমি তোমার পরিবারের ওপর যে ব্যয় করো, আল্লাহ তারও প্রতিদান দেবেন—এমনকি স্ত্রীর মুখে তুলে দেওয়া গ্রাসটিও।',
      textEn: 'You will be rewarded for whatever you spend for Allah’s sake, even a morsel placed in your spouse’s mouth.',
    },
  },
  {
    id: 'bn-22',
    calendar: 'bn',
    month: 9,
    day: 30,
    titleBn: 'পৌষ সংক্রান্তি — কুসংস্কার বর্জন ও শালীনতা',
    titleEn: 'Poush Sankranti — Cultural Awareness & Tawheed',
    subtitleBn: 'পৌষের সমাপ্তি ও বিজাতীয় পূজা থেকে সতর্কতা',
    subtitleEn: 'Closing Poush with monotheistic clarity and modesty',
    palette: ['#312e81', '#1e40af', '#0f172a'],
    motif: 'star',
    originBn: 'পৌষের শেষ দিনে উপমহাদেশে সাকরাইন/ঘুড়ি ওড়ানো ও বিভিন্ন ধর্মীয়-লোকজ আচার দেখা যায়।',
    originEn: 'End-of-Poush kite flying and regional winter customs.',
    shariahStatus: 'caution',
    shariahLabelBn: 'শরয়ী সতর্কতা (পূজা/জুয়া/বেপর্দা হারাম)',
    shariahLabelEn: 'Shariah Caution (No Idolatry, Gambling, or Recklessness)',
    shariahAnalysisBn: 'সন্তুষ্টিমূলক হালাল খেলাধুলা ও পিঠা খাওয়া জায়েজ; কিন্তু সূর্যপূজা/ধর্মীয় স্নান, ছাদে ডিজে গান-বাজনা, মদ্যপান বা ঝুঁকিপূর্ণ ফানুস/আতশবাজি যা জান-মালের ক্ষতি করে তা নিষিদ্ধ।',
    shariahAnalysisEn: 'Safe halal food and wholesome family games are fine; pagan rites, loud DJ parties, gambling, or dangerous fireworks are forbidden.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:১৯৫',
      textBn: 'এবং তোমরা নিজেদের হাত দিয়ে নিজেদের ধ্বংসের মুখে নিক্ষেপ করো না।',
      textEn: 'And do not throw yourselves into destruction with your own hands.',
    },
    hadithRef: {
      source: 'সুনানে আবু দাউদ ৪০৩১',
      textBn: 'যে ব্যক্তি কোনো জাতির সাদৃশ্য অবলম্বন করবে, সে তাদেরই অন্তর্ভুক্ত গণ্য হবে।',
      textEn: 'Whoever imitates a people (in their religious rites) is one of them.',
    },
  },
  {
    id: 'bn-23',
    calendar: 'bn',
    month: 10,
    day: 1,
    titleBn: 'পহেলা মাঘ — তীব্র শীতে সবর ও দোয়া',
    titleEn: 'Pahela Magh — Patience in Peak Winter',
    subtitleBn: 'অসহায়দের প্রতি সহানুভূতি ও উষ্ণতার দোয়া',
    subtitleEn: 'Compassion during the coldest days of Bengal’s winter',
    palette: ['#0c4a6e', '#1e3a8a', '#334155'],
    motif: 'compass',
    originBn: 'বাংলা প্রবাদে "মাঘের শীত বাঘের গায়" বলা হয়—বছরের শীতলতম মাসের প্রথম দিন।',
    originEn: 'Peak cold period of the Bengali winter calendar.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'ধৈর্য ও অসুস্থদের সেবা',
    shariahLabelEn: 'Patience & Caring for the Elderly',
    shariahAnalysisBn: 'তীব্র শীতে ফজরের ওজু ও নামাজে কষ্ট হলেও পূর্ণ সওয়াব পাওয়া যায়, যা গুনাহ মাফের কারণ হয়।',
    shariahAnalysisEn: 'Performing wudu properly and praying Fajr despite cold weather wipes away sins and elevates ranks.',
    quranRef: {
      verseRef: 'সূরা আয-যুমার ৩৯:১০',
      textBn: 'নিশ্চয়ই ধৈর্যশীলদেরকে অপরিমিত প্রতিদান দেওয়া হবে।',
      textEn: 'Indeed, the patient will be given their reward without account.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ২৫১',
      textBn: 'কষ্টকর অবস্থায় (শীতে) পরিপূর্ণভাবে অজু করা গুনাহ মুছে দেয় এবং মর্যাদা বাড়িয়ে দেয়।',
      textEn: 'Performing ablution thoroughly despite hardship erases sins and raises ranks.',
    },
  },
  {
    id: 'bn-24',
    calendar: 'bn',
    month: 10,
    day: 20,
    titleBn: 'খেজুর রস ও গ্রামবাংলার ঐতিহ্য',
    titleEn: 'Date Palm Sap & Countryside Tradition',
    subtitleBn: 'নিরাপদ খাদ্য গ্রহণ ও রোগ প্রতিরোধ সচেতনতা',
    subtitleEn: 'Safe food consumption and countryside gratitude',
    palette: ['#064e3b', '#047857', '#78350f'],
    motif: 'earth',
    originBn: 'মাঘ মাসে খেজুরের গুড় ও পাটালি গ্রামবাংলার ঘরে ঘরে তৈরি হয়।',
    originEn: 'Peak season of countryside jaggery production.',
    shariahStatus: 'permissible',
    shariahLabelBn: 'হালাল খাদ্য ও স্বাস্থ্য সুরক্ষা ফরজ',
    shariahLabelEn: 'Permissible Food & Health Precaution',
    shariahAnalysisBn: 'খেজুরের গুড় ও নিরাপদ খাদ্য খাওয়া সম্পূর্ণ হালাল। তবে কাঁচা রস থেকে নিপাহ ভাইরাসের মতো ক্ষতিকর রোগ ছড়ালে তা ফুটিয়ে/নিরাপদ করে খাওয়া জরুরি।',
    shariahAnalysisEn: 'Enjoying pure jaggery is halal; taking health precautions against disease is a religious duty.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:১৬৮',
      textBn: 'হে মানুষ! পৃথিবীতে যা হালাল ও পবিত্র (স্বাস্থ্যকর) তা থেকে আহার করো।',
      textEn: 'O mankind, eat from whatever is on earth that is lawful and wholesome.',
    },
    hadithRef: {
      source: 'সুনানে ইবনে মাজাহ ২৩৪০',
      textBn: 'নিজেরও ক্ষতি কোরো না এবং অন্যেরও ক্ষতি কোরো না।',
      textEn: 'There should be neither harming nor reciprocating harm.',
    },
  },
  {
    id: 'bn-25',
    calendar: 'bn',
    month: 11,
    day: 1,
    titleBn: 'পহেলা ফাল্গুন — বসন্ত বরণ ও শালীনতা',
    titleEn: 'Pahela Falgun — Spring Arrival & Modesty',
    subtitleBn: 'বসন্তের ফুলেল শুভেচ্ছা ও পর্দা-শালীনতা রক্ষা',
    subtitleEn: 'Welcoming spring’s beauty while preserving Islamic modesty',
    palette: ['#854d0e', '#d97706', '#be185d'],
    motif: 'flower',
    originBn: 'ফাল্গুনের প্রথম দিনে প্রকৃতি নতুন পাতায় ও পলাশ-শিমুলে সেজে ওঠে যা বসন্ত উৎসব নামে পরিচিত।',
    originEn: 'Arrival of spring blossoms celebrated across Bengali culture.',
    shariahStatus: 'caution',
    shariahLabelBn: 'প্রকৃতি দেখা জায়েজ; বেপর্দা ও অপসংস্কৃতি হারাম',
    shariahLabelEn: 'Nature Appreciation Fine; Immodesty Haram',
    shariahAnalysisBn: 'বসন্তের সুন্দর ফুল ও প্রকৃতি আল্লাহর সৃষ্টির নিদর্শন হিসেবে দেখা জায়েজ। কিন্তু রাস্তায়-পার্কে বেপর্দা মেলামেশা, অশ্লীল নাচ-গান এবং বিজাতীয় ভ্যালেন্টাইনস ডে পালন ইসলামে কঠোরভাবে হারাম।',
    shariahAnalysisEn: 'Appreciating blossoms as Allah’s creation is good; immodest mixing, singing festivals, and imitating Valentine’s customs are strictly forbidden.',
    quranRef: {
      verseRef: 'সূরা আন-নূর ২৪:৩০-৩১',
      textBn: 'মুমিন পুরুষ ও নারীদের বলো, তারা যেন তাদের দৃষ্টি সংযত রাখে এবং লজ্জাস্থানের হেফাজত করে।',
      textEn: 'Tell the believing men and women to lower their gaze and guard their modesty.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৩৪৮৩',
      textBn: 'লজ্জাশীলতা কেবল কল্যাণই বয়ে আনে; লজ্জা ঈমানের অংশ।',
      textEn: 'Modesty brings nothing except good; shyness is a branch of faith.',
    },
  },
  {
    id: 'bn-26',
    calendar: 'bn',
    month: 11,
    day: 8,
    titleBn: 'আন্তর্জাতিক মাতৃভাষা ও বাংলা ভাষা দিবস (৮ ফাল্গুন)',
    titleEn: 'International Mother Language Day (8 Falgun)',
    subtitleBn: 'মাতৃভাষার মর্যাদা ও ভাষা শহীদদের মাগফিরাত দোয়া',
    subtitleEn: 'Honoring Bengali language heritage and praying for martyrs',
    palette: ['#7f1d1d', '#dc2626', '#065f46'],
    motif: 'flag',
    originBn: '১৯৫২ সালের ২১শে ফেব্রুয়ারি (বাংলা ৮ ফাল্গুন) বাংলাকে রাষ্ট্রভাষার মর্যাদার দাবিতে সালাম, বরকত, রফিক, জব্বার প্রমুখ প্রাণ উৎসর্গ করেন।',
    originEn: 'Commemorating the historic 1952 Bengali Language Movement sacrifices.',
    shariahStatus: 'caution',
    shariahLabelBn: 'দোয়া ও সাদাকা সুন্নাহ; ফুল ও মূর্তি-বেদি পূজা নিষেধ',
    shariahLabelEn: 'Praying for Deceased is Sunnah; Altar Rituals Prohibited',
    shariahAnalysisBn: 'মাতৃভাষা আল্লাহর দান। ভাষা শহীদদের জন্য নামাজ, কুরআন তিলাওয়াত, দোয়া ও গরিবদের মাঝে সদকা করা শরীয়তসম্মত উত্তম কাজ। তবে শহীদ মিনারে খালি পায়ে গিয়ে ফুল চড়ানো, নীরবতা পালন বা ভাস্কর্য-বেদিকে সম্মান প্রদর্শন ইসলামী আকীদার পরিপন্থী।',
    shariahAnalysisEn: 'Mother tongue is Allah’s blessing and praying for Muslim martyrs is great; however, barefoot altar wreath rituals mimic idolatrous veneration and should be avoided.',
    quranRef: {
      verseRef: 'সূরা আর-রূম ৩০:২২',
      textBn: 'তাঁর নিদর্শনসমূহের মধ্যে রয়েছে আকাশমণ্ডলী ও পৃথিবীর সৃষ্টি এবং তোমাদের ভাষা ও বর্ণের বৈচিত্র্য।',
      textEn: 'And of His signs is the creation of the heavens and earth and the diversity of your languages and colors.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১৬৩১',
      textBn: 'মানুষ মারা গেলে তার আমল বন্ধ হয়ে যায়—শুধু সদকায়ে জারিয়াহ, উপকারী জ্ঞান ও নেক সন্তানের দোয়া অব্যাহত থাকে।',
      textEn: 'When a person dies, his deeds end except ongoing charity, beneficial knowledge, and righteous prayer.',
    },
  },
  {
    id: 'bn-27',
    calendar: 'bn',
    month: 12,
    day: 1,
    titleBn: 'পহেলা চৈত্র — হিসাব সমাপ্তি ও আত্মসমালোচনা',
    titleEn: 'Pahela Choitro — Year-End Muhasabah Day',
    subtitleBn: 'বিদায়ী বছরের কাজকর্মের হিসাব ও তাওবা',
    subtitleEn: 'Auditing deeds and debts before the Bengali year ends',
    palette: ['#451a03', '#92400e', '#0f172a'],
    motif: 'compass',
    originBn: 'বাংলা সনের দ্বাদশ ও শেষ মাস চৈত্রের শুরুতে বর্ষশেষের চূড়ান্ত হিসাব-নিকাশ শুরু হয়।',
    originEn: 'Start of Choitro, the final month of the Bengali year.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'আত্মসমালোচনা (মুহাসাবা) ওয়াজিব পর্যায়ের উত্তম গুণ',
    shariahLabelEn: 'Self-Accountability (Muhasabah) Strongly Recommended',
    shariahAnalysisBn: 'কিয়ামতের আগে নিজের আমল, পাপ-পুণ্য এবং কারো পাওনা বাকি আছে কিনা তার হিসাব নেওয়া বুদ্ধিমান মুমিনের কাজ।',
    shariahAnalysisEn: 'Calling oneself to account and clearing unpaid debts before passing is wisdom in Islam.',
    quranRef: {
      verseRef: 'সূরা আল-হাশর ৫৯:১৮',
      textBn: 'হে ঈমানদারগণ! আল্লাহকে ভয় করো এবং প্রত্যেকেই ভেবে দেখুক আগামী দিনের (আখিরাতের) জন্য সে কী অগ্রিম পাঠিয়েছে।',
      textEn: 'O believers, fear Allah and let every soul look to what it has put forth for tomorrow.',
    },
    hadithRef: {
      source: 'জামে তিরমিযী ২৪৫৯',
      textBn: 'বুদ্ধিমান সেই ব্যক্তি, যে নিজের আত্মসমালোচনা করে এবং মৃত্যুর পরবর্তী জীবনের জন্য আমল করে।',
      textEn: 'The wise person is one who holds himself accountable and works for what comes after death.',
    },
  },
  {
    id: 'bn-28',
    calendar: 'bn',
    month: 12,
    day: 12,
    titleBn: 'স্বাধীনতা ও জাতীয় দায়িত্ববোধ দিবস (২৬ মার্চ / ১২ চৈত্র)',
    titleEn: 'Independence & Civic Responsibility (12 Choitro)',
    subtitleBn: 'স্বাধীনতার শুকরিয়া, দেশপ্রেম ও ইনসাফ প্রতিষ্ঠা',
    subtitleEn: 'Gratitude for freedom, civic duty, and protecting the homeland',
    palette: ['#064e3b', '#dc2626', '#1e293b'],
    motif: 'flag',
    originBn: '১৯৭১ সালের ২৬ মার্চ (১২ চৈত্র ১৩৭৭) বাংলাদেশের স্বাধীনতা সংগ্রামের সূচনা হয়।',
    originEn: 'Bangladesh’s Independence proclamation on March 26 (12 Choitro).',
    shariahStatus: 'recommended',
    shariahLabelBn: 'দেশপ্রেম, শুকরিয়া ও ইনসাফ জায়েজ ও কর্তব্য',
    shariahLabelEn: 'Civic Care, Gratitude & Justice Encouraged',
    shariahAnalysisBn: 'নিজের দেশের নিরাপত্তা রক্ষা, দুর্নীতিমুক্ত সমাজ গড়া এবং বীর শহীদদের জন্য মাগফিরাত কামনা করা মুমিনের দায়িত্ব; তবে মূর্তিমূলক শ্রদ্ধা নিবেদন বর্জনীয়।',
    shariahAnalysisEn: 'Protecting the homeland from corruption and praying for martyrs is noble; avoid monument worship rituals.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:১২৬',
      textBn: 'ইবরাহীম (আ.) দোয়া করেছিলেন: হে আমার রব! এই শহরকে নিরাপদ ও শান্তিময় করে দিন এবং এর অধিবাসীদের রিজিক দান করুন।',
      textEn: 'My Lord, make this a secure land and provide its people with fruits.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১৯১২',
      textBn: 'আল্লাহর রাস্তায় (দেশের সীমান্ত) একদিন ও একরাত পাহারা দেওয়া এক মাস নফল রোজা ও কিয়ামুল লাইলের চেয়েও উত্তম।',
      textEn: 'Guarding the frontier for a day and night is better than fasting and praying for a month.',
    },
  },
  {
    id: 'bn-29',
    calendar: 'bn',
    month: 12,
    day: 25,
    titleBn: 'ঋণমুক্তি ও আমানত প্রত্যাবর্তন দিবস',
    titleEn: 'Debt Clearance & Trust Return Day',
    subtitleBn: 'বছর শেষ হওয়ার আগেই সব ঋণ ও পাওনা পরিশোধ',
    subtitleEn: 'Clearing loans and returning trusts before the year closes',
    palette: ['#065f46', '#0f766e', '#b45309'],
    motif: 'book',
    originBn: 'চৈত্র মাসের শেষ সপ্তাহে ব্যবসায়ী ও সাধারণ মানুষ সারা বছরের দেনা-পাওনা পরিশোধ করেন।',
    originEn: 'End-of-year civic habit of clearing financial balances before New Year.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'সামর্থ্য থাকলে ঋণ শোধ করা ফরজ',
    shariahLabelEn: 'Repaying Debt Promptly is Obligatory',
    shariahAnalysisBn: 'সামর্থ্য থাকা সত্ত্বেও পাওনাদারের ঋণ পরিশোধে গড়িমসি করা জুলুম। বছর শেষে সকল হিসাব মিটিয়ে ফেলা অপরিহার্য।',
    shariahAnalysisEn: 'Delaying debt repayment when able is oppression in Islamic law.',
    quranRef: {
      verseRef: 'সূরা আন-নিসা ৪:৫৮',
      textBn: 'নিশ্চয়ই আল্লাহ তোমাদেরকে আমানতসমূহ তার প্রকৃত হকদারদের নিকট পৌঁছে দেওয়ার নির্দেশ দিচ্ছেন।',
      textEn: 'Indeed, Allah commands you to render trusts to whom they are due.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ২২৮৭',
      textBn: 'সচ্ছল ব্যক্তির ঋণ পরিশোধে টালবাহানা করা জুলুম।',
      textEn: 'Procrastination in paying debts by a wealthy person is injustice.',
    },
  },
  {
    id: 'bn-30',
    calendar: 'bn',
    month: 12,
    day: 30,
    titleBn: 'চৈত্র সংক্রান্তি — বর্ষবিদায় ও পরিশুদ্ধি',
    titleEn: 'Choitro Sankranti — Year Closing & Purification',
    subtitleBn: 'পুরোনো বছরের গুনাহ থেকে তাওবা ও নতুন সংকল্প',
    subtitleEn: 'Sincere repentance and clean slate for the upcoming year',
    palette: ['#3b0764', '#9333ea', '#0f172a'],
    motif: 'crescent',
    originBn: 'বাংলা সনের একেবারে শেষ দিন চৈত্র সংক্রান্তি হিসেবে পালিত হয়; পরদিন শুরু হয় নতুন বাংলা বছর।',
    originEn: 'Final day of the Bengali year leading into Pahela Baishakh.',
    shariahStatus: 'caution',
    shariahLabelBn: 'তাওবা ও পরিচ্ছন্নতা জায়েজ; চড়ক পূজা হারাম',
    shariahLabelEn: 'Repentance Encouraged; Pagan Rituals Forbidden',
    shariahAnalysisBn: 'বর্ষবিদায় উপলক্ষে ঘরদোর পরিষ্কার করা ও অতীত ভুলের জন্য আল্লাহর কাছে ক্ষমা চাওয়া উত্তম। কিন্তু চৈত্র সংক্রান্তির নামে চড়ক পূজা, শরীর ফোঁড়া ও কুসংস্কারমূলক আচার সম্পূর্ণ হারাম ও শিরক।',
    shariahAnalysisEn: 'Cleaning homes and making istighfar is wonderful; Charak rituals or superstitious practices are completely haram.',
    quranRef: {
      verseRef: 'সূরা আত-তাহরীম ৬৬:৮',
      textBn: 'হে মুমিনগণ! তোমরা আল্লাহর নিকট খাঁটি তাওবা করো।',
      textEn: 'O believers, repent to Allah with sincere repentance.',
    },
    hadithRef: {
      source: 'মুসনাদে আহমাদ',
      textBn: 'প্রতিটি আমলের বিচার হয় তার শেষ অবস্থার ওপর ভিত্তি করে।',
      textEn: 'Deeds are judged according to their final conclusions.',
    },
  },

  // =========================================================================
  // PART 2: 30 ENGLISH / GREGORIAN CALENDAR EVENTS (ইংরেজি ক্যালেন্ডার — ৩০টি দিবস)
  // =========================================================================
  {
    id: 'en-01',
    calendar: 'en',
    month: 1,
    day: 1,
    titleBn: 'নববর্ষ — ১লা জানুয়ারি ও জীবন-সময়ের হিসাব',
    titleEn: 'New Year’s Day — Time Accountability',
    subtitleBn: 'বাজি-আতশবাজি বর্জন করে নেক জীবনের অঙ্গীকার',
    subtitleEn: 'Reflecting on the gift of time without wasteful extravagance',
    palette: ['#0f172a', '#1e40af', '#d97706'],
    motif: 'star',
    originBn: 'গ্রেগরিয়ান ক্যালেন্ডার অনুযায়ী ১লা জানুয়ারি বিশ্বের সর্বত্র প্রশাসনিক ও নাগরিক নতুন বছরের প্রথম দিন।',
    originEn: 'First day of the Gregorian civil year observed globally.',
    shariahStatus: 'caution',
    shariahLabelBn: 'থার্টি ফার্স্ট নাইটের বেহায়াপনা ও আতশবাজি হারাম',
    shariahLabelEn: 'Accountability Good; Wild Parties & Fireworks Haram',
    shariahAnalysisBn: 'অতীতের ভুল সংশোধন ও নতুন বছরের সৎ পরিকল্পনা গ্রহণ জায়েজ। তবে থার্টি ফার্স্ট নাইটে মদ্যপান, ডিজে গান-বাজনা, বেপর্দা উদযাপন এবং অর্থ অপচয়কারী আতশবাজি ইসলামে হারাম।',
    shariahAnalysisEn: 'Setting righteous goals is encouraged; however, New Year’s Eve drinking, immodest parties, and wasteful fireworks are prohibited.',
    quranRef: {
      verseRef: 'সূরা আল-আসর ১০৩:১-৩',
      textBn: 'সময়ের শপথ! নিশ্চয়ই মানুষ ক্ষতির মধ্যে রয়েছে; কেবল তারা ব্যতীত যারা ঈমান আনে ও সৎকর্ম করে।',
      textEn: 'By time, indeed mankind is in loss, except those who believe and do righteous deeds.',
    },
    hadithRef: {
      source: 'মুস্তাদরাকে হাকিম ৭৮৪৬',
      textBn: 'পাঁচটি জিনিসের পূর্বে পাঁচটি জিনিসকে মূল্যবান মনে করো—বার্ধক্যের পূর্বে যৌবন এবং মৃত্যুর পূর্বে জীবনকে।',
      textEn: 'Take advantage of five before five: your youth before old age and your life before death.',
    },
  },
  {
    id: 'en-02',
    calendar: 'en',
    month: 1,
    day: 4,
    titleBn: 'বিশ্ব ব্রেইল ও দৃষ্টিপ্রতিবন্ধী সহায়তা দিবস',
    titleEn: 'World Braille & Accessibility Day',
    subtitleBn: 'দৃষ্টিপ্রতিবন্ধীদের সম্মান ও সহমর্মিতা',
    subtitleEn: 'Empowering visually impaired people with dignity and care',
    palette: ['#1e293b', '#0284c7', '#0f766e'],
    motif: 'heart',
    originBn: 'লুই ব্রেইলের জন্মদিনে দৃষ্টিপ্রতিবন্ধীদের শিক্ষার অধিকার ও মর্যাদা রক্ষায় জাতিসংঘ এই দিবস ঘোষণা করে।',
    originEn: 'UN observance celebrating Braille literacy and accessibility for the blind.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'অন্ধ ও অক্ষমদের পথ দেখানো সওয়াব',
    shariahLabelEn: 'Guiding the Blind is Charity',
    shariahAnalysisBn: 'দৃষ্টিপ্রতিবন্ধীদের অবজ্ঞা করা সম্পূর্ণ হারাম; তাঁদের শিক্ষা, চলাচল ও কুরআন শেখায় সহায়তা করা বড় সদকা।',
    shariahAnalysisEn: 'Mocking anyone with disabilities is forbidden; helping and empowering them earns immense charity.',
    quranRef: {
      verseRef: 'সূরা আল-হুজুরাত ৪৯:১১',
      textBn: 'কোনো সম্প্রদায় যেন অপর কোনো সম্প্রদায়কে উপহাস না করে।',
      textEn: 'Let not a people ridicule another people; perhaps they may be better than them.',
    },
    hadithRef: {
      source: 'জামে তিরমিযী ১৯৫৬',
      textBn: 'দৃষ্টিহীন ব্যক্তিকে পথ দেখিয়ে দেওয়া তোমার জন্য একটি সদকা।',
      textEn: 'Guiding a person with weak eyesight is a charity for you.',
    },
  },
  {
    id: 'en-03',
    calendar: 'en',
    month: 1,
    day: 24,
    titleBn: 'আন্তর্জাতিক শিক্ষা দিবস',
    titleEn: 'International Day of Education',
    subtitleBn: 'সবার জন্য নৈতিক ও উপকারী শিক্ষা',
    subtitleEn: 'Universal access to beneficial and ethical education',
    palette: ['#172554', '#1d4ed8', '#f59e0b'],
    motif: 'book',
    originBn: 'মানবকল্যাণ ও দারিদ্র্য বিমোচনে শিক্ষার ভূমিকা স্মরণে জাতিসংঘ ২৪ জানুয়ারি আন্তর্জাতিক শিক্ষা দিবস পালন করে।',
    originEn: 'Global observance highlighting education as a pillar of human dignity.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'নারী-পুরুষ সবার জন্য জ্ঞান অর্জন ফরজ',
    shariahLabelEn: 'Education for Men & Women is Obligatory',
    shariahAnalysisBn: 'দ্বীনি ও দুনিয়াবি কল্যাণকর শিক্ষা অর্জন এবং শিক্ষককে সম্মান করা ইসলামের অন্যতম প্রধান স্তম্ভ।',
    shariahAnalysisEn: 'Pursuing spiritual and worldly beneficial science and honoring teachers are core Islamic virtues.',
    quranRef: {
      verseRef: 'সূরা ত্বাহা ২০:১১৪',
      textBn: 'এবং বলো: হে আমার প্রতিপালক! আমার জ্ঞান বৃদ্ধি করে দিন।',
      textEn: 'And say: My Lord, increase me in knowledge.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ২৬৯৯',
      textBn: 'যে ব্যক্তি জ্ঞান অর্জনের পথে চলে, আল্লাহ তার জন্য জান্নাতের পথ সহজ করে দেন।',
      textEn: 'Whoever treads a path in search of knowledge, Allah makes easy for him the path to Paradise.',
    },
  },
  {
    id: 'en-04',
    calendar: 'en',
    month: 1,
    day: 28,
    titleBn: 'বিশ্ব ডেটা প্রাইভেসি ও গোপনীয়তা দিবস',
    titleEn: 'International Data Privacy Day',
    subtitleBn: 'আমানত রক্ষা ও অন্যের গোপন বিষয়ে নজরদারি রোধ',
    subtitleEn: 'Safeguarding digital trusts and avoiding snooping',
    palette: ['#0f172a', '#065f46', '#0284c7'],
    motif: 'compass',
    originBn: 'ডিজিটাল যুগে ব্যক্তিগত তথ্য, পাসওয়ার্ড ও প্রাইভেসি সুরক্ষায় সচেতনতা সৃষ্টির বৈশ্বিক দিবস।',
    originEn: 'Raising awareness about respecting personal privacy and securing digital data.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'কারো গোপন বিষয়ে আড়ি পাতা (Spying) হারাম',
    shariahLabelEn: 'Digital Privacy is Trust; Spying is Haram',
    shariahAnalysisBn: 'মানুষের ব্যক্তিগত ছবি, মেসেজ বা তথ্য চুরি, হ্যাকিং ও গোপন দোষ তালাশ করা (তাজাসসুস) কুরআনে সরাসরি হারাম ঘোষণা করা হয়েছে।',
    shariahAnalysisEn: 'Hacking, leaking private photos/messages, or spying on people is strictly prohibited.',
    quranRef: {
      verseRef: 'সূরা আল-হুজুরাত ৪৯:১২',
      textBn: 'তোমরা একে অপরের গোপন দোষ অনুসন্ধান (গোপন নজরদারি) করো না।',
      textEn: 'And do not spy on one another.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৬০৯৭',
      textBn: 'যে ব্যক্তি কারো ব্যক্তিগত কথা আড়ি পেতে শোনে যা সে শোনাতে চায় না, কিয়ামতে তার কানে গলিত সীসা ঢালা হবে।',
      textEn: 'Whoever eavesdrops on private conversations of people who dislike it will face severe punishment.',
    },
  },
  {
    id: 'en-05',
    calendar: 'en',
    month: 2,
    day: 14,
    titleBn: 'পবিত্র শালীনতা ও পারিবারিক পবিত্রতা দিবস',
    titleEn: 'Chastity & Family Integrity Awareness Day',
    subtitleBn: 'ভ্যালেন্টাইনস অপসংস্কৃতি বর্জন ও বৈধ ভালোবাসা',
    subtitleEn: 'Rejecting illicit romance trends; honoring lawful marriage',
    palette: ['#4c0519', '#9f1239', '#0f172a'],
    motif: 'heart',
    originBn: 'পাশ্চাত্যে ১৪ ফেব্রুয়ারি ভালোবাসা দিবস নামে বাণিজ্যিক ও অনৈতিক দিবস প্রচলিত, যা তরুণ সমাজকে বিপথগামী করছে।',
    originEn: 'Countering commercialized illicit romance culture with Islamic family ethics.',
    shariahStatus: 'prohibited',
    shariahLabelBn: 'ভ্যালেন্টাইনস ডে উদযাপন হারাম ও বর্জনীয়',
    shariahLabelEn: 'Valentine’s Day Rituals Strictly Prohibited',
    shariahAnalysisBn: 'বিবাহবহির্ভূত প্রেম-সম্পর্ক, অশ্লীলতা ও বিজাতীয় প্রথা "ভ্যালেন্টাইনস ডে" উদযাপন সম্পূর্ণ হারাম। ইসলামে প্রকৃত ভালোবাসা ও রোমান্টিকতার বৈধ মাধ্যম কেবল পবিত্র বিবাহ ও স্বামী-স্ত্রীর আন্তরিক সম্পর্ক।',
    shariahAnalysisEn: 'Celebrating Valentine’s Day encourages premarital immorality and pagan imitation, which is haram. Islam honors genuine love strictly within lawful marriage.',
    quranRef: {
      verseRef: 'সূরা আল-ইসরা ১৭:৩২',
      textBn: 'তোমরা ব্যভিচারের (অশ্লীল সম্পর্কের) নিকটবর্তীও হয়ো না; নিশ্চয়ই এটি অশ্লীল ও নিকৃষ্ট পথ।',
      textEn: 'And do not approach unlawful sexual immorality. Indeed, it is ever an immorality and an evil way.',
    },
    hadithRef: {
      source: 'সুনানে ইবনে মাজাহ ১৮৪৭',
      textBn: 'দুইজন ভালোবাসার মানুষের জন্য বিবাহের চেয়ে উত্তম কোনো মাধ্যম আর দেখা যায়নি।',
      textEn: 'There is nothing like marriage for two who love one another.',
    },
  },
  {
    id: 'en-06',
    calendar: 'en',
    month: 2,
    day: 21,
    titleBn: 'আন্তর্জাতিক মাতৃভাষা দিবস (২১ ফেব্রুয়ারি)',
    titleEn: 'International Mother Language Day (Feb 21)',
    subtitleBn: 'ভাষার বৈচিত্র্যে আল্লাহর নিদর্শন ও শহীদদের জন্য দোয়া',
    subtitleEn: 'Celebrating linguistic diversity as Allah’s sign & praying for martyrs',
    palette: ['#0f172a', '#be123c', '#047857'],
    motif: 'flag',
    originBn: '১৯৫২ সালের ২১ ফেব্রুয়ারির ভাষা শহীদদের সম্মানে ইউনেস্কো ১৯৯৯ সালে এই দিনটিকে আন্তর্জাতিক মাতৃভাষা দিবস ঘোষণা করে।',
    originEn: 'UNESCO global day honoring mother languages born from Bangladesh’s 1952 movement.',
    shariahStatus: 'caution',
    shariahLabelBn: 'দোয়া-মাগফিরাত প্রশংসনীয়; বেদি/মূর্তিপূজা সাদৃশ্য নিষেধ',
    shariahLabelEn: 'Prayers Praised; Avoid Idolatrous Wreath Rituals',
    shariahAnalysisBn: 'শুদ্ধ ভাষা চর্চা ও মুসলিম ভাষা শহীদদের রুহের মাগফিরাতের জন্য কুরআন খতম, দোয়া ও সদকা করা অত্যন্ত উত্তম। তবে খালি পায়ে শহীদ মিনারে পুষ্পার্ঘ্য অর্পণ ও নীরবতা পালন ইসলামী রীতির সাথে সামঞ্জস্যপূর্ণ নয়।',
    shariahAnalysisEn: 'Praying for the departed and giving charity on their behalf is Sunnah; avoid ritualistic wreath-laying at monuments.',
    quranRef: {
      verseRef: 'সূরা ইবরাহীম ১৪:৪',
      textBn: 'আমি প্রত্যেক রাসূলকেই তাঁর স্বজাতির ভাষায় প্রেরণ করেছি, যাতে তিনি তাদের কাছে স্পষ্টভাবে বর্ণনা করতে পারেন।',
      textEn: 'And We did not send any messenger except speaking in the language of his people to state clearly for them.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১০০৪',
      textBn: 'মৃত ব্যক্তিদের জন্য দোয়া ও সদকা পৌঁছে যায় এবং তাদের মর্যাদা বৃদ্ধি করে।',
      textEn: 'Supplication and charity reach the deceased and elevate their status.',
    },
  },
  {
    id: 'en-07',
    calendar: 'en',
    month: 3,
    day: 8,
    titleBn: 'নারীর মর্যাদা ও ইসলামী অধিকার দিবস',
    titleEn: 'Women’s Dignity & Islamic Rights Day',
    subtitleBn: 'মা, স্ত্রী ও কন্যার সম্মান, উত্তরাধিকার ও নিরাপত্তা',
    subtitleEn: 'Honoring mothers, daughters, and wives with Allah-given rights',
    palette: ['#581c87', '#9d174d', '#0f172a'],
    motif: 'heart',
    originBn: 'বিশ্বজুড়ে নারীর সামাজিক ও অর্থনৈতিক অধিকার নিয়ে আলোচনার দিন; ইসলাম ১৪০০ বছর পূর্বেই নারীর সর্বোচ্চ মর্যাদা নিশ্চিত করেছে।',
    originEn: 'Highlighting women’s dignity; Islam established women’s property, inheritance, and honor 1,400 years ago.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'নারীর হক, মোহরানা ও উত্তরাধিকার ফরজ',
    shariahLabelEn: 'Women’s Honor & Inheritance Rights are Obligatory',
    shariahAnalysisBn: 'নারীর সম্পত্তির অধিকার, ফারায়েজ অনুযায়ী উত্তরাধিকার, মোহরানা, শিক্ষা ও নিরাপত্তা রক্ষা করা ফরজ। তবে ইসলামবিরোধী স্লোগান ও বেপর্দাকে নারী স্বাধীনতা মনে করা বিভ্রান্তি।',
    shariahAnalysisEn: 'Upholding women’s inheritance, dowry, and honor is obligatory; abandoning modesty contradicts Islamic dignity.',
    quranRef: {
      verseRef: 'সূরা আন-নিসা ৪:১৯',
      textBn: 'তোমরা নারীদের সাথে সদ্ভাবে ও উত্তম আচরণের মাধ্যমে জীবনযাপন করো।',
      textEn: 'And live with them in kindness and equity.',
    },
    hadithRef: {
      source: 'জামে তিরমিযী ১১৬২',
      textBn: 'তোমাদের মধ্যে সেই ব্যক্তিই সর্বোত্তম, যে তার স্ত্রী ও পরিবারের কাছে উত্তম।',
      textEn: 'The best of you are those who are best to their wives and families.',
    },
  },
  {
    id: 'en-08',
    calendar: 'en',
    month: 3,
    day: 20,
    titleBn: 'আন্তর্জাতিক প্রশান্তি ও হৃদয়-সন্তুষ্টি দিবস',
    titleEn: 'International Day of True Contentment',
    subtitleBn: 'অর্থবিত্ত নয়—আল্লাহর জিকিরেই অন্তরের প্রকৃত প্রশান্তি',
    subtitleEn: 'True inner happiness comes from remembering Allah, not materialism',
    palette: ['#064e3b', '#059669', '#d97706'],
    motif: 'crescent',
    originBn: 'মানুষের মানসিক সুখ ও সামাজিক কল্যাণ গুরুত্ব দিতে জাতিসংঘ ২০ মার্চ এই দিবস পালন করে।',
    originEn: 'UN day exploring genuine human wellbeing and contentment.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'কানাআত (অল্পে তুষ্টি) ও জিকির প্রশান্তির মূল',
    shariahLabelEn: 'Contentment & Dhikr Bring True Peace',
    shariahAnalysisBn: 'দুনিয়ার লোভ ত্যাগ করে হালাল রিজিকে সন্তুষ্ট থাকা এবং নিয়মিত নামাজ ও জিকির করা প্রকৃত সুখের চাবিকাঠি।',
    shariahAnalysisEn: 'Contentment with halal provision and regular dhikr unlock authentic peace.',
    quranRef: {
      verseRef: 'সূরা আর-রাদ ১৩:২৮',
      textBn: 'জেনে রাখো, একমাত্র আল্লাহর জিকিরেই অন্তরসমূহ প্রশান্তি লাভ করে।',
      textEn: 'Unquestionably, by the remembrance of Allah hearts are assured.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৬৪৪৬',
      textBn: 'অতিরিক্ত ধন-সম্পদ থাকা ধনাঢ্যতা নয়; বরং প্রকৃত ধনাঢ্যতা হলো অন্তরের তৃপ্তি।',
      textEn: 'Richness is not having many possessions, rather true richness is contentment of the soul.',
    },
  },
  {
    id: 'en-09',
    calendar: 'en',
    month: 3,
    day: 22,
    titleBn: 'বিশ্ব পানি দিবস (World Water Day)',
    titleEn: 'World Water Day',
    subtitleBn: 'পানির অপচয় বর্জন ও বিশুদ্ধ পানির সদকা',
    subtitleEn: 'Preventing water waste and quenching thirst for charity',
    palette: ['#0c4a6e', '#0369a1', '#0891b2'],
    motif: 'earth',
    originBn: '১৯৯৩ সাল থেকে মিঠা পানির সংকট মোকাবিলা ও সংরক্ষণের লক্ষ্যে ২২ মার্চ বিশ্ব পানি দিবস পালিত হয়।',
    originEn: 'UN observance focusing on clean freshwater conservation globally.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'পানির অপচয় মাকরূহ/নিষিদ্ধ; সংরক্ষণ জরুরি',
    shariahLabelEn: 'Water Conservation & Anti-Waste Duty',
    shariahAnalysisBn: 'প্রবহমান নদীর ধারে বসেও অজুতে অতিরিক্ত পানি খরচ করা ইসলামে নিষেধ। দরিদ্র এলাকায় নিরাপদ পানির ব্যবস্থা করা বড় ইবাদত।',
    shariahAnalysisEn: 'Excessive water usage even by a flowing river is discouraged in Sunnah.',
    quranRef: {
      verseRef: 'সূরা আল-মুলক ৬৭:৩০',
      textBn: 'বলো, তোমরা ভেবে দেখেছ কি, যদি তোমাদের পানি ভূগর্ভে চলে যায়, তবে কে তোমাদের প্রবহমান পানি এনে দেবে?',
      textEn: 'Say: Have you considered if your water was to become sunken into the earth, who could bring you flowing water?',
    },
    hadithRef: {
      source: 'সুনানে ইবনে মাজাহ ৪২৫',
      textBn: 'সাদ (রা.)-কে নবীজি (সা.) বললেন: অজুতে এই অপচয় কেন? এমনকি প্রবহমান নদীর তীরে থাকলেও (অপচয় কোরো না)।',
      textEn: 'Do not waste water, even if you are at a flowing river.',
    },
  },
  {
    id: 'en-10',
    calendar: 'en',
    month: 4,
    day: 7,
    titleBn: 'বিশ্ব স্বাস্থ্য দিবস (World Health Day)',
    titleEn: 'World Health Day',
    subtitleBn: 'সুস্থতা আল্লাহর বড় আমানত — হারাম খাদ্য ও ধূমপান বর্জন',
    subtitleEn: 'Protecting body health as Allah’s trust; avoiding harmful habits',
    palette: ['#065f46', '#047857', '#0284c7'],
    motif: 'heart',
    originBn: 'বিশ্ব স্বাস্থ্য সংস্থা (WHO) প্রতিষ্ঠার স্মরণে ১৯৫০ সাল থেকে ৭ এপ্রিল বিশ্ব স্বাস্থ্য দিবস পালিত হয়ে আসছে।',
    originEn: 'WHO global public health awareness day.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'শরীরের যত্ন ফরজ; ধূমপান ও মাদক হারাম',
    shariahLabelEn: 'Body Care is Trust; Smoking & Intoxicants Haram',
    shariahAnalysisBn: 'চিকিৎসা নেওয়া, সুষম খাদ্য খাওয়া ও শরীরচর্চা সুন্নাহ। আর ধূমপান, জর্দা, তামাক ও মাদক শরীর ধ্বংস করে বিধায় তা সম্পূর্ণ হারাম।',
    shariahAnalysisEn: 'Seeking medical care and healthy living is Sunnah; tobacco and intoxicants destroy health and are haram.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:১৯৫',
      textBn: 'তোমরা নিজেদের জীবনকে ধ্বংসের দিকে ঠেলে দিও না এবং সৎকর্ম করো।',
      textEn: 'Do not throw yourselves into destruction, and do good.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৬৪১২',
      textBn: 'দুটি নিয়ামতের ব্যাপারে অধিকাংশ মানুষ প্রতারিত হয়: সুস্থতা ও অবসর সময়।',
      textEn: 'Two blessings many people lose out on: health and free time.',
    },
  },
  {
    id: 'en-11',
    calendar: 'en',
    month: 4,
    day: 22,
    titleBn: 'বিশ্ব ধরিত্রী দিবস (World Earth Day)',
    titleEn: 'World Earth Day',
    subtitleBn: 'পৃথিবীর আমানত রক্ষা, সবুজায়ন ও প্লাস্টিক দূষণ রোধ',
    subtitleEn: 'Earth stewardship (Khilafah) and environmental care',
    palette: ['#14532d', '#15803d', '#0369a1'],
    motif: 'earth',
    originBn: '১৯৭০ সাল থেকে পরিবেশ দূষণ ও জলবায়ু বিপর্যয় রোধে ২২ এপ্রিল বিশ্ব ধরিত্রী দিবস পালিত হয়।',
    originEn: 'Annual global commitment to protecting ecosystems and curbing pollution.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'পৃথিবীতে খলিফা হিসেবে পরিবেশ রক্ষা দায়িত্ব',
    shariahLabelEn: 'Stewardship of Earth is Divine Mandate',
    shariahAnalysisBn: 'মানুষ পৃথিবীতে আল্লাহর খলিফা বা প্রতিনিধি। বনাঞ্চল ধ্বংস, নদী দূষণ ও প্রাণিকুলের ক্ষতি করা গুনাহ; পরিচ্ছন্ন ও সবুজ পৃথিবী গড়া ইবাদত।',
    shariahAnalysisEn: 'Muslims are stewards of Earth; preventing environmental destruction fulfills our accountability.',
    quranRef: {
      verseRef: 'সূরা আর-রূম ৩০:৪১',
      textBn: 'মানুষের কৃতকর্মের দরুন স্থলে ও জলে বিপর্যয় ছড়িয়ে পড়েছে।',
      textEn: 'Corruption has appeared throughout the land and sea by reason of what the hands of people have earned.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ২৭৪২',
      textBn: 'দুনিয়া সবুজ ও শ্যামল এবং আল্লাহ তোমাদেরকে এতে প্রতিনিধি নিযুক্ত করেছেন; তিনি দেখেন তোমরা কেমন কাজ করো।',
      textEn: 'The world is green and pleasant, and Allah has made you stewards in it to see how you act.',
    },
  },
  {
    id: 'en-12',
    calendar: 'en',
    month: 4,
    day: 23,
    titleBn: 'বিশ্ব বই ও গ্রন্থাগার দিবস',
    titleEn: 'World Book & Copyright Day',
    subtitleBn: 'বই পাঠ, মেধাস্বত্ব (Copyright) ও লেখকের হক রক্ষা',
    subtitleEn: 'Love for reading and respecting intellectual property rights',
    palette: ['#1e1b4b', '#3730a3', '#b45309'],
    motif: 'book',
    originBn: 'বই পড়া, প্রকাশনা ও লেখকের মেধাস্বত্ব (কপিরাইট) সম্মান জানাতে ইউনেস্কো ২৩ এপ্রিল এ দিবস পালন করে।',
    originEn: 'UNESCO global day promoting literacy, libraries, and copyright ethics.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'লেখকের কপিরাইট ও মেধাস্বত্ব চুরি করা হারাম',
    shariahLabelEn: 'Reading Encouraged; Piracy & Plagiarism Haram',
    shariahAnalysisBn: 'উপকারী বই পড়া ও লাইব্রেরি গড়া মহান আমল। পাশাপাশি লেখক বা নির্মাতার অনুমতি ছাড়া তাঁর বই বা ডিজিটাল প্রোডাক্ট চুরি/পাইরেসি করে বিক্রি করা আমানতের খেয়ানত ও হারাম।',
    shariahAnalysisEn: 'Reading beneficial books is virtuous; pirating or plagiarizing authors’ works violates intellectual property rights.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:১৮৮',
      textBn: 'তোমরা অন্যায়ভাবে একে অপরের সম্পদ (বা হক) গ্রাস করো না।',
      textEn: 'And do not consume one another’s wealth unjustly.',
    },
    hadithRef: {
      source: 'মুসনাদে আহমাদ ২০৬৯৫',
      textBn: 'কোনো মুসলিমের সম্পদ তার আন্তরিক সম্মতি ছাড়া গ্রহণ করা বৈধ নয়।',
      textEn: 'The property of a Muslim is not lawful except with his willing consent.',
    },
  },
  {
    id: 'en-13',
    calendar: 'en',
    month: 5,
    day: 1,
    titleBn: 'আন্তর্জাতিক শ্রমিক দিবস (১লা মে)',
    titleEn: 'International Workers’ Day (May 1)',
    subtitleBn: 'ঘাম শুকানোর আগেই শ্রমিকের ন্যায্য মজুরি আদায়',
    subtitleEn: 'Pay the worker’s wage promptly before their sweat dries',
    palette: ['#7f1d1d', '#b91c1c', '#0f172a'],
    motif: 'compass',
    originBn: '১৮৮৬ সালের শিকাগো শ্রমিক আন্দোলনের পর থেকে সারা বিশ্বে ১লা মে শ্রমজীবী মানুষের অধিকার দিবস হিসেবে পালিত হয়।',
    originEn: 'Global celebration of laborers’ rights and fair working conditions.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'শ্রমিকের মজুরি আটকানো হারাম ও মহাপাপ',
    shariahLabelEn: 'Withholding Wages is Major Sin; Prompt Pay Obligatory',
    shariahAnalysisBn: 'শ্রমিককে সাধ্যের অতিরিক্ত কাজ না দেওয়া, সম্মানের সাথে ব্যবহার করা এবং কাজ শেষ হওয়ার সাথে সাথে ন্যায্য পারিশ্রমিক দিয়ে দেওয়া ইসলামের কঠোর নির্দেশ।',
    shariahAnalysisEn: 'Islam strictly commands fair treatment, manageable workload, and immediate payment of wages.',
    quranRef: {
      verseRef: 'সূরা আল-কাসাস ২৮:২৬',
      textBn: 'নিশ্চয়ই উত্তম মজুর হলো সেই, যে শক্তিশালী ও বিশ্বস্ত।',
      textEn: 'Indeed, the best one you can hire is the strong and the trustworthy.',
    },
    hadithRef: {
      source: 'সুনানে ইবনে মাজাহ ২৪৪৩',
      textBn: 'শ্রমিকের গায়ের ঘাম শুকানোর আগেই তার মজুরি পরিশোধ করে দাও।',
      textEn: 'Give the worker his wages before his sweat dries.',
    },
  },
  {
    id: 'en-14',
    calendar: 'en',
    month: 5,
    day: 3,
    titleBn: 'বিশ্ব সংবাদপত্র স্বাধীনতা ও সত্যনিষ্ঠ সাংবাদিকতা দিবস',
    titleEn: 'World Press Freedom & Truthful Reporting Day',
    subtitleBn: 'গুজব (Fake News) বর্জন ও যাচাই করে সংবাদ প্রকাশ',
    subtitleEn: 'Verifying facts and rejecting rumors & slander',
    palette: ['#0f172a', '#334155', '#d97706'],
    motif: 'book',
    originBn: 'সৎ ও মুক্ত সাংবাদিকতার গুরুত্ব স্মরণে ৩ মে জাতিসংঘ এই দিবস পালন করে।',
    originEn: 'Honoring ethical journalism and factual accountability.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'যাচাই ছাড়া গুজব ছড়ানো হারাম',
    shariahLabelEn: 'Spreading Unverified Rumors is Haram',
    shariahAnalysisBn: 'সত্য তথ্য প্রকাশ করা বড় আমানত। কোনো খবর শোনা মাত্রই যাচাই না করে শেয়ার করা মিথ্যাবাদী হওয়ার জন্য যথেষ্ট।',
    shariahAnalysisEn: 'Verifying news before forwarding is an obligatory Islamic standard against falsehood.',
    quranRef: {
      verseRef: 'সূরা আল-হুজুরাত ৪৯:৬',
      textBn: 'হে ঈমানদারগণ! কোনো ফাসিক ব্যক্তি তোমাদের কাছে কোনো সংবাদ নিয়ে এলে তোমরা তা যাচাই করে দেখো।',
      textEn: 'O believers, if there comes to you a disobedient one with information, investigate it.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ৫',
      textBn: 'একজন মানুষের মিথ্যাবাদী হওয়ার জন্য এতটুকুই যথেষ্ট যে, সে যা শোনে তা-ই (যাচাই ছাড়া) বলে বেড়ায়।',
      textEn: 'It is enough falsehood for a person to narrate everything he hears without verifying.',
    },
  },
  {
    id: 'en-15',
    calendar: 'en',
    month: 5,
    day: 10,
    titleBn: 'বিশ্ব মা ও পিতামাতার সেবা দিবস',
    titleEn: 'Mothers’ Appreciation & Filial Piety Day',
    subtitleBn: 'বছরে একদিন নয়—প্রতিদিন মায়ের পায়ের নিচে জান্নাত তালাশ',
    subtitleEn: 'Honoring mothers every single day, not just one calendar date',
    palette: ['#831843', '#be185d', '#0f172a'],
    motif: 'heart',
    originBn: 'বিশ্বব্যাপী মে মাসের দ্বিতীয় সপ্তাহে মায়েদের সম্মান জানানোর রীতি প্রচলিত; তবে ইসলামে পিতামাতার সেবা বছরের প্রতিটি মুহূর্তের ফরজ ইবাদত।',
    originEn: 'Spring observance honoring mothers; Islam commands lifelong daily care.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'মায়ের সেবা সর্বদা ফরজ; একদিনে সীমাবদ্ধ করা ভুল',
    shariahLabelEn: 'Lifelong Filial Care Obligatory (Not Just One Day)',
    shariahAnalysisBn: 'মায়ের সাথে "উফ" শব্দটিও বলা হারাম। বছরে কেবল একদিন উপহার দিয়ে বাকি সময় অবহেলা করা ইসলামের শিক্ষা নয়; বরং প্রতিদিন মায়ের সেবা ও দোয়া নেওয়াই জান্নাতের পথ।',
    shariahAnalysisEn: 'Honoring mothers cannot be reduced to one annual greeting; lifelong daily service and kindness is obligatory.',
    quranRef: {
      verseRef: 'সূরা আল-ইসরা ১৭:২৩',
      textBn: 'তোমার প্রতিপালক আদেশ দিয়েছেন যে, তাঁকে ছাড়া কারো ইবাদত করো না এবং পিতা-মাতার সাথে সদ্ব্যবহার করো।',
      textEn: 'Your Lord has decreed that you worship none but Him, and to parents, good treatment.',
    },
    hadithRef: {
      source: 'সুনানে নাসাঈ ৩১০৪',
      textBn: 'মায়ের পায়ের নিচে তোমার জান্নাত; অতএব মায়ের সেবায় নিয়োজিত থাকো।',
      textEn: 'Stay by her feet (serving your mother), for Paradise lies there.',
    },
  },
  {
    id: 'en-16',
    calendar: 'en',
    month: 5,
    day: 15,
    titleBn: 'আন্তর্জাতিক পরিবার দিবস (International Family Day)',
    titleEn: 'International Day of Families',
    subtitleBn: 'দাম্পত্য সুখ, সন্তানের দ্বীনি তরবিয়ত ও পারিবারিক বন্ধন',
    subtitleEn: 'Nurturing healthy households, affection, and children’s upbringing',
    palette: ['#065f46', '#047857', '#7c2d12'],
    motif: 'heart',
    originBn: 'সমাজের মূল ভিত্তি হিসেবে পরিবার ব্যবস্থাকে শক্তিশালী করতে জাতিসংঘ ১৫ মে আন্তর্জাতিক পরিবার দিবস পালন করে।',
    originEn: 'UN observance highlighting strong, loving family foundations.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'পরিবারের নৈতিক গঠন সুন্নাহ ও আমানত',
    shariahLabelEn: 'Protecting Family Harmony is Core Islamic Trust',
    shariahAnalysisBn: 'স্বামী-স্ত্রীর ভালোবাসা, সন্তানের ইসলামী শিক্ষা ও বয়স্কদের যত্ন নেওয়ার মাধ্যমে পরিবারকে জান্নাতের বাগান গড়ে তোলা বড় ইবাদত।',
    shariahAnalysisEn: 'Raising children with faith and treating family kindly protects society from collapse.',
    quranRef: {
      verseRef: 'সূরা আত-তাহরীম ৬৬:৬',
      textBn: 'হে ঈমানদারগণ! তোমরা নিজেদের এবং তোমাদের পরিবার-পরিজনকে জাহান্নামের আগুন থেকে রক্ষা করো।',
      textEn: 'O believers, protect yourselves and your families from a Fire.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৮৯৩',
      textBn: 'তোমরা প্রত্যেকেই দায়িত্বশীল এবং প্রত্যেককেই তার অধীনস্থ (পরিবার) সম্পর্কে জিজ্ঞাসা করা হবে।',
      textEn: 'Each of you is a shepherd and each of you is responsible for his flock.',
    },
  },
  {
    id: 'en-17',
    calendar: 'en',
    month: 6,
    day: 5,
    titleBn: 'বিশ্ব পরিবেশ দিবস (World Environment Day)',
    titleEn: 'World Environment Day',
    subtitleBn: 'বৃক্ষরোপণ, কার্বন ও প্লাস্টিক কমানো এবং পরিচ্ছন্নতা',
    subtitleEn: 'Planting trees and preserving clean air, water, and soil',
    palette: ['#14532d', '#16a34a', '#065f46'],
    motif: 'earth',
    originBn: '১৯৭২ সালের স্টকহোম সম্মেলনের স্মরণে প্রতি বছর ৫ জুন বিশ্বব্যাপী পরিবেশ সুরক্ষা দিবস পালিত হয়।',
    originEn: 'UN principal vehicle for encouraging environmental protection worldwide.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'রাস্তা থেকে কষ্টদায়ক আবর্জনা সরানো ঈমানের অঙ্গ',
    shariahLabelEn: 'Removing Harm & Planting Trees is Faith',
    shariahAnalysisBn: 'বনায়ন ও পরিষ্কার-পরিচ্ছন্নতা ইসলামের সরাসরি সুন্নাহ; যেখানে-সেখানে আবর্জনা ফেলা নিষিদ্ধ।',
    shariahAnalysisEn: 'Keeping public paths clean and planting vegetation is rewarded as an act of faith.',
    quranRef: {
      verseRef: 'সূরা আর-রাহমান ৫৫:৭-৯',
      textBn: 'তিনি আকাশকে সমুন্নত করেছেন এবং স্থাপন করেছেন ভারসাম্য (মীযান), যাতে তোমরা ভারসাম্যে সীমা লঙ্ঘন না করো।',
      textEn: 'He raised the heaven and established the balance, that you not transgress within the balance.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ৩৫',
      textBn: 'ঈমানের সত্তরেরও বেশি শাখা রয়েছে... এবং সর্বনিম্ন শাখা হলো রাস্তা থেকে কষ্টদায়ক বস্তু সরিয়ে দেওয়া।',
      textEn: 'Faith has over seventy branches... and the lowest is removing a harmful thing from the road.',
    },
  },
  {
    id: 'en-18',
    calendar: 'en',
    month: 6,
    day: 21,
    titleBn: 'পিতা ও অভিভাবক সম্মান দিবস',
    titleEn: 'Fathers & Guardians Appreciation Day',
    subtitleBn: 'পিতার পরিশ্রমের কদর ও তাঁর জন্য দোয়া',
    subtitleEn: 'Honoring fathers’ silent sacrifices and praying for them daily',
    palette: ['#1e293b', '#0f766e', '#b45309'],
    motif: 'compass',
    originBn: 'জুন মাসের তৃতীয় সপ্তাহে পিতার অবদান স্মরণে দিবসটি পালিত হয়; ইসলাম সন্তানের জন্য পিতার দায়িত্ব ও পিতার প্রতি সন্তানের সেবাকে জান্নাতের দরজা বলেছে।',
    originEn: 'Commemorating fatherhood; Islam calls the father the middle gate of Paradise.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'পিতার সন্তুষ্টিতে আল্লাহর সন্তুষ্টি',
    shariahLabelEn: 'Allah’s Pleasure Lies in Parents’ Pleasure',
    shariahAnalysisBn: 'বৃদ্ধ বয়সে পিতার খরচ চালানো, সম্মানের সাথে কথা বলা ও মৃত্যুর পর তাঁর জন্য "রাব্বির হামহুমা কামা রাব্বাইয়ানি সাগীরা" দোয়া করা ফরজ।',
    shariahAnalysisEn: 'Supporting aging fathers and praying for them consistently is mandatory in Islam.',
    quranRef: {
      verseRef: 'সূরা আল-ইসরা ১৭:২৪',
      textBn: 'বলো: হে আমার প্রতিপালক! তাঁদের উভয়ের প্রতি দয়া করুন যেমন তাঁরা শৈশবে আমাকে লালনপালন করেছেন।',
      textEn: 'Say: My Lord, have mercy upon them as they brought me up when I was small.',
    },
    hadithRef: {
      source: 'জামে তিরমিযী ১৯০০',
      textBn: 'পিতা হলেন জান্নাতের মধ্যম দরজা; তোমার ইচ্ছা হলে তা রক্ষা করো অথবা নষ্ট করো।',
      textEn: 'The father is the middle gate of Paradise, so guard it or lose it.',
    },
  },
  {
    id: 'en-19',
    calendar: 'en',
    month: 7,
    day: 15,
    titleBn: 'বিশ্ব যুব দক্ষতা ও হালাল কর্মসংস্থান দিবস',
    titleEn: 'World Youth Skills Day',
    subtitleBn: 'বেকারত্ব দূর করতে হালাল দক্ষতা ও প্রযুক্তি শিক্ষা',
    subtitleEn: 'Equipping youth with honest skills and halal livelihoods',
    palette: ['#0f172a', '#2563eb', '#059669'],
    motif: 'star',
    originBn: 'তরুণদের কারিগরি, ডিজিটাল ও কর্মমুখী দক্ষতা বিকাশে উৎসাহিত করতে জাতিসংঘ ১৫ জুলাই এই দিবস ঘোষণা করে।',
    originEn: 'Highlighting technical and vocational skills for young people worldwide.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'নিজ হাতে উপার্জন সর্বোত্তম খাদ্য',
    shariahLabelEn: 'Earning by Own Skill is Best Sustenance',
    shariahAnalysisBn: 'অলসতা ও ভিক্ষাবৃত্তি পরিহার করে হালাল পেশা ও প্রযুক্তিগত দক্ষতা অর্জন করা নবীদের সুন্নাহ। তবে হারাম উপার্জন (জুয়া, বেটিং অ্যাপ, সুদ) বর্জনীয়।',
    shariahAnalysisEn: 'Mastering lawful trades avoids idleness; avoid haram earnings like gambling or betting apps.',
    quranRef: {
      verseRef: 'সূরা আন-নাজম ৫৩:৩৯',
      textBn: 'এবং মানুষ তাই পায়, যার জন্য সে চেষ্টা ও পরিশ্রম করে।',
      textEn: 'And that there is not for man except that for which he strives.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ২০৭২',
      textBn: 'নিজ হাতের উপার্জিত খাদ্যের চেয়ে উত্তম কোনো খাদ্য কেউ কখনো খায়নি; দাউদ (আ.) নিজ হাতে উপার্জন করে খেতেন।',
      textEn: 'No one has ever eaten better food than what he earns with his own hands.',
    },
  },
  {
    id: 'en-20',
    calendar: 'en',
    month: 7,
    day: 30,
    titleBn: 'আন্তর্জাতিক বন্ধুত্ব ও সৎসঙ্গ দিবস',
    titleEn: 'International Friendship Day',
    subtitleBn: 'ভালো বন্ধু নির্বাচন — যে তোমাকে জান্নাতের পথে ডাকে',
    subtitleEn: 'Choosing righteous friends who remind you of Allah',
    palette: ['#064e3b', '#0d9488', '#1e40af'],
    motif: 'heart',
    originBn: 'মানুষের মধ্যে সম্প্রীতি ও সুস্থ বন্ধুত্ব গড়তে ৩০ জুলাই বিশ্ব বন্ধুত্ব দিবস পালিত হয়।',
    originEn: 'UN day fostering mutual trust and true friendship across communities.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'দ্বীনদার বন্ধু গ্রহণ সুন্নাহ; মন্দ সঙ্গ ত্যাগ ফরজ',
    shariahLabelEn: 'Righteous Companionship Encouraged; Bad Company Avoided',
    shariahAnalysisBn: 'মানুষ তার বন্ধুর চরিত্র দ্বারা প্রভাবিত হয়। আল্লাহর জন্য ভালোবাসা ও সৎ বন্ধুত্ব কিয়ামতের দিন আরশের ছায়া এনে দেয়; তবে নেশা বা গুনাহের বন্ধু বর্জনীয়।',
    shariahAnalysisEn: 'Loving friends for Allah’s sake earns shade on Judgment Day; avoid companions who encourage sin.',
    quranRef: {
      verseRef: 'সূরা আয-যুখরুফ ৪৩:৬৭',
      textBn: 'সেদিন (কিয়ামতে) মুত্তাকীরা ব্যতীত সব বন্ধুই একে অপরের শত্রুতে পরিণত হবে।',
      textEn: 'Close friends, that Day, will be enemies to each other, except for the righteous.',
    },
    hadithRef: {
      source: 'সুনানে আবু দাউদ ৪৮৩৩',
      textBn: 'মানুষ তার বন্ধুর আদর্শের ওপর থাকে; তাই তোমাদের প্রত্যেকে যেন দেখে নেয় সে কাকে বন্ধু বানাচ্ছে।',
      textEn: 'A man follows the religion of his close friend, so let each of you look at whom he befriends.',
    },
  },
  {
    id: 'en-21',
    calendar: 'en',
    month: 8,
    day: 12,
    titleBn: 'আন্তর্জাতিক যুব দিবস (International Youth Day)',
    titleEn: 'International Youth Day',
    subtitleBn: 'যৌবনের শক্তি আল্লাহর আনুগত্যে ব্যয় করার মহামূল্যবান সুযোগ',
    subtitleEn: 'Channeling youthful energy into worship, service, and integrity',
    palette: ['#1e1b4b', '#4f46e5', '#059669'],
    motif: 'star',
    originBn: 'জাতি ও সমাজ গঠনে তরুণ প্রজন্মের ইতিবাচক ভূমিকা তুলে ধরতে ১২ আগস্ট বিশ্ব যুব দিবস পালিত হয়।',
    originEn: 'Celebrating youth potential in building ethical societies.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'ইবাদতে কাটানো যৌবন — আরশের ছায়ার সুসংবাদ',
    shariahLabelEn: 'Youth Growing in Worship Earns Allah’s Shade',
    shariahAnalysisBn: 'যৌবনকাল জীবনের শ্রেষ্ঠ সম্পদ। এ সময়ে নামাজ, চরিত্র রক্ষা ও সমাজকল্যাণে কাজ করলে কিয়ামতের দিন বিশেষ মর্যাদা পাওয়া যাবে।',
    shariahAnalysisEn: 'A young person growing up in obedience to Allah is among the seven shaded on the Last Day.',
    quranRef: {
      verseRef: 'সূরা আল-কাহফ ১৮:১৩',
      textBn: 'নিশ্চয়ই তারা ছিল কয়েকজন যুবক, যারা তাদের প্রতিপালকের প্রতি ঈমান এনেছিল এবং আমি তাদের সৎপথে চলার শক্তি বাড়িয়ে দিয়েছিলাম।',
      textEn: 'Indeed, they were youths who believed in their Lord, and We increased them in guidance.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৬৬০',
      textBn: 'যে সাত শ্রেণির মানুষ কিয়ামতের দিন আল্লাহর আরশের ছায়ায় স্থান পাবে, তাদের অন্যতম হলো সেই যুবক যার যৌবন কেটেছে আল্লাহর ইবাদতে।',
      textEn: 'Among the seven whom Allah will shade is a youth who grew up in the worship of Allah.',
    },
  },
  {
    id: 'en-22',
    calendar: 'en',
    month: 9,
    day: 5,
    titleBn: 'আন্তর্জাতিক দাতব্য দিবস (Charity Day)',
    titleEn: 'International Day of Charity',
    subtitleBn: 'সদকা ও জাকাতের মাধ্যমে দারিদ্র্য বিমোচন',
    subtitleEn: 'Alleviating hardship through sincere charity and zakat',
    palette: ['#064e3b', '#047857', '#d97706'],
    motif: 'heart',
    originBn: 'বিশ্বজুড়ে মানবসেবা ও স্বেচ্ছাসেবী দান-সদকার চেতনা ছড়িয়ে দিতে ৫ সেপ্টেম্বর এ দিবস পালিত হয়।',
    originEn: 'UN day encouraging philanthropy and volunteerism worldwide.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'দান-সদকায় সম্পদ কমে না, বরং বাড়ে',
    shariahLabelEn: 'Charity Never Decreases Wealth',
    shariahAnalysisBn: 'গোপনে দান করা আল্লাহর ক্রোধ প্রশমিত করে। সৎ নিয়তে দান-সদকা বালা-মুসিবত দূর করে এবং রিজিকে বরকত আনে।',
    shariahAnalysisEn: 'Secret charity extinguishes divine anger and brings immense blessing to provision.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:২৬১',
      textBn: 'যারা আল্লাহর পথে তাদের সম্পদ ব্যয় করে, তাদের উদাহরণ একটি শস্যদানার মতো—যা থেকে সাতটি শীষ জন্মায়।',
      textEn: 'The example of those who spend their wealth in the way of Allah is like a seed that grows seven spikes.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ২৫৮৮',
      textBn: 'সদকা করলে কখনো সম্পদ কমে না।',
      textEn: 'Charity does not decrease wealth.',
    },
  },
  {
    id: 'en-23',
    calendar: 'en',
    month: 9,
    day: 8,
    titleBn: 'আন্তর্জাতিক সাক্ষরতা দিবস (Literacy Day)',
    titleEn: 'International Literacy Day',
    subtitleBn: 'নিরক্ষরতা দূরীকরণ ও পবিত্র কুরআন-জ্ঞান শিক্ষা',
    subtitleEn: 'Eradicating illiteracy and spreading literacy for all',
    palette: ['#1e3a8a', '#1d4ed8', '#0f766e'],
    motif: 'book',
    originBn: '১৯৬৭ সাল থেকে নিরক্ষরতা দূর করে শিক্ষার আলো ছড়িয়ে দিতে ইউনেস্কো ৮ সেপ্টেম্বর সাক্ষরতা দিবস পালন করে।',
    originEn: 'UNESCO global campaign to expand reading and writing skills.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'শিক্ষা বিস্তার করা সদকায়ে জারিয়াহ',
    shariahLabelEn: 'Teaching Literacy is Ongoing Charity',
    shariahAnalysisBn: 'বদর যুদ্ধের বন্দিদের মুক্তিপণ হিসেবে মদীনার ১০ শিশুকে পড়ালেখা শেখানোর শর্ত দিয়েছিলেন রাসূল (সা.)—এটাই ইসলামের সাক্ষরতা দর্শন।',
    shariahAnalysisEn: 'Prophet Muhammad (pbuh) accepted teaching literacy to children as ransom for Badr captives.',
    quranRef: {
      verseRef: 'সূরা আয-যুমার ৩৯:৯',
      textBn: 'বলো: যারা জানে এবং যারা জানে না—তারা কি কখনো সমান হতে পারে?',
      textEn: 'Say: Are those who know equal to those who do not know?',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৫০২৭',
      textBn: 'তোমাদের মধ্যে সর্বোত্তম সেই ব্যক্তি, যে কুরআন শিখে এবং অন্যকে তা শিক্ষা দেয়।',
      textEn: 'The best among you are those who learn the Quran and teach it.',
    },
  },
  {
    id: 'en-24',
    calendar: 'en',
    month: 9,
    day: 21,
    titleBn: 'আন্তর্জাতিক শান্তি দিবস (World Peace Day)',
    titleEn: 'International Day of Peace',
    subtitleBn: 'ইসলাম অর্থই শান্তি — জুলুমমুক্ত ও নিরাপদ সমাজ',
    subtitleEn: 'Islam means peace — building an oppression-free society',
    palette: ['#0f172a', '#0d9488', '#0284c7'],
    motif: 'compass',
    originBn: 'সারা বিশ্বে যুদ্ধ-বিগ্রহ ও হানাহানি বন্ধ করে শান্তি প্রতিষ্ঠার আহ্বানে ২১ সেপ্টেম্বর জাতিসংঘ এই দিবস পালন করে।',
    originEn: 'Global ceasefire and non-violence advocacy day.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'মুসলিম সেই, যার হাত ও জিহ্বা থেকে অন্যরা নিরাপদ',
    shariahLabelEn: 'True Peace Through Justice & Restraint',
    shariahAnalysisBn: 'ইসলাম নিরীহ মানুষ হত্যা, সন্ত্রাস ও ফিতনা-ফাসাদকে সম্পূর্ণ হারাম ঘোষণা করেছে এবং বিশ্বব্যাপী ন্যায়ভিত্তিক শান্তির শিক্ষা দিয়েছে।',
    shariahAnalysisEn: 'Islam strictly prohibits harming innocents and commands spreading salam and justice.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:২০৮',
      textBn: 'হে ঈমানদারগণ! তোমরা পরিপূর্ণভাবে ইসলাম (শান্তির পথ)-এর মধ্যে প্রবেশ করো।',
      textEn: 'O believers, enter into peace (Islam) completely.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ১০',
      textBn: 'প্রকৃত মুসলিম সেই ব্যক্তি, যার জিহ্বা ও হাত থেকে অন্য মুসলিমরা (ও নিরীহ মানুষ) নিরাপদ থাকে।',
      textEn: 'A true Muslim is one from whose tongue and hands people are safe.',
    },
  },
  {
    id: 'en-25',
    calendar: 'en',
    month: 10,
    day: 5,
    titleBn: 'বিশ্ব শিক্ষক দিবস (World Teachers’ Day)',
    titleEn: 'World Teachers’ Day',
    subtitleBn: 'আদর্শ শিক্ষক ও ওস্তাদদের প্রতি শ্রদ্ধা ও দোয়া',
    subtitleEn: 'Honoring teachers and mentors who guide minds and souls',
    palette: ['#312e81', '#1e40af', '#b45309'],
    motif: 'book',
    originBn: 'শিক্ষকদের মর্যাদা ও অবদানের স্বীকৃতিস্বরূপ ইউনেস্কো ১৯৯৪ সাল থেকে ৫ অক্টোবর বিশ্ব শিক্ষক দিবস পালন করে।',
    originEn: 'UNESCO annual tribute to educators worldwide.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'শিক্ষকের সম্মান ইসলামের আদব; বেয়াদবি বর্জনীয়',
    shariahLabelEn: 'Respecting Teachers is Essential Adab',
    shariahAnalysisBn: 'নবী করীম (সা.) নিজেকে "মুআল্লিম" বা শিক্ষক হিসেবে পরিচয় দিয়েছেন। ওস্তাদের সাথে নম্র আচরণ ও কৃতজ্ঞতা প্রকাশ দ্বীনি শিক্ষার অংশ।',
    shariahAnalysisEn: 'The Prophet (pbuh) described himself as a teacher; humility toward mentors opens doors of knowledge.',
    quranRef: {
      verseRef: 'সূরা আলে-ইমরান ৩:১৬৪',
      textBn: 'তিনি তাঁদেরকে কিতাব ও প্রজ্ঞা শিক্ষা দেন, যদিও ইতিপূর্বে তারা স্পষ্ট বিভ্রান্তিতে ছিল।',
      textEn: 'He teaches them the Book and wisdom, even though they were before in clear error.',
    },
    hadithRef: {
      source: 'সুনানে ইবনে মাজাহ ২২৯',
      textBn: 'নিশ্চয়ই আমি কেবল একজন শিক্ষক হিসেবেই প্রেরিত হয়েছি।',
      textEn: 'Indeed, I have been sent only as a teacher.',
    },
  },
  {
    id: 'en-26',
    calendar: 'en',
    month: 10,
    day: 10,
    titleBn: 'বিশ্ব মানসিক স্বাস্থ্য দিবস',
    titleEn: 'World Mental Health Day',
    subtitleBn: 'হতাশা কাটিয়ে তাওয়াক্কুল, সালাত ও চিকিৎসা গ্রহণ',
    subtitleEn: 'Overcoming anxiety via reliance on Allah, prayer, and therapy',
    palette: ['#0f766e', '#0369a1', '#1e1b4b'],
    motif: 'heart',
    originBn: 'মানসিক চাপ, বিষণ্নতা ও উদ্বেগ দূর করে মানসিক স্বাস্থ্যসেবা নিশ্চিত করতে ১০ অক্টোবর এই দিবস পালিত হয়।',
    originEn: 'Global mental health awareness advocating compassionate care.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'মানসিক চিকিৎসা সুন্নাহ; আত্মহত্যা মহাপাপ ও হারাম',
    shariahLabelEn: 'Mental Care is Sunnah; Despair & Suicide Strictly Haram',
    shariahAnalysisBn: 'হতাশায় ভেঙে না পড়ে আল্লাহর রহমতের আশা রাখা, প্রয়োজনে চিকিৎসকের পরামর্শ নেওয়া এবং অন্যের কষ্টে সহানুভূতিশীল হওয়া ইসলামের নির্দেশ। আত্মহত্যা কঠোরভাবে হারাম।',
    shariahAnalysisEn: 'Seeking medical/counseling help is Sunnah; despairing of Allah’s mercy or self-harm is prohibited.',
    quranRef: {
      verseRef: 'সূরা আল-ইনশিরাহ ৯৪:৫-৬',
      textBn: 'নিশ্চয়ই কষ্টের সাথেই স্বস্তি রয়েছে; অবশ্যই কষ্টের সাথেই রয়েছে স্বস্তি।',
      textEn: 'For indeed, with hardship will be ease. Indeed, with hardship will be ease.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৫৬৪১',
      textBn: 'মুমিনের যেকোনো ক্লান্তি, রোগ, দুশ্চিন্তা বা মানসিক কষ্টের কারণেই আল্লাহ তার গুনাহ মাফ করে দেন।',
      textEn: 'No fatigue, illness, sorrow, or anxiety befalls a believer except that Allah expiates some of his sins by it.',
    },
  },
  {
    id: 'en-27',
    calendar: 'en',
    month: 10,
    day: 16,
    titleBn: 'বিশ্ব খাদ্য দিবস (World Food Day)',
    titleEn: 'World Food Day',
    subtitleBn: 'খাদ্য অপচয় বন্ধ ও অসহায় মানুষের ক্ষুধা নিবারণ',
    subtitleEn: 'Ending food waste and feeding hungry neighbors',
    palette: ['#78350f', '#b45309', '#15803d'],
    motif: 'earth',
    originBn: 'জাতিসংঘের খাদ্য ও কৃষি সংস্থা (FAO)-এর প্রতিষ্ঠাবার্ষিকী উপলক্ষে ১৬ অক্টোবর বিশ্ব খাদ্য দিবস পালিত হয়।',
    originEn: 'FAO annual awareness day for food security and eliminating hunger.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'খাদ্য অপচয় হারাম; ক্ষুধার্তকে অন্নদান ওয়াজিব পর্যায়ের সওয়াব',
    shariahLabelEn: 'Food Waste is Prohibited; Sharing Sustenance is Rewarded',
    shariahAnalysisBn: 'প্লেটে খাবার ফেলে নষ্ট করা শয়তানের কাজ। খাবার আগে বিসমিল্লাহ বলা, প্রয়োজন অনুযায়ী নেওয়া ও উদ্বৃত্ত খাবার ক্ষুধার্তদের দেওয়া সুন্নাহ।',
    shariahAnalysisEn: 'Taking only what you will eat and sharing surplus food honors Allah’s provision.',
    quranRef: {
      verseRef: 'সূরা আল-ইসরা ১৭:২৭',
      textBn: 'নিশ্চয়ই অপচয়কারীরা শয়তানের ভাই, আর শয়তান তার প্রতিপালকের প্রতি অতিশয় অকৃতজ্ঞ।',
      textEn: 'Indeed, the wasteful are brothers of the devils.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ২০৩৩',
      textBn: 'তোমরা খাবারের দস্তরখান থেকে পড়ে যাওয়া ছোট টুকরোটিও মুছে খেয়ে নাও, কারণ তোমরা জানো না কোন অংশে বরকত রয়েছে।',
      textEn: 'Do not leave dropped morsels for Satan; you do not know in which part of your food the blessing lies.',
    },
  },
  {
    id: 'en-28',
    calendar: 'en',
    month: 11,
    day: 20,
    titleBn: 'বিশ্ব শিশু অধিকার ও আদর-তরবিয়ত দিবস',
    titleEn: 'World Children’s Day',
    subtitleBn: 'শিশুশ্রম বর্জন, স্নেহ ও ইসলামী আদব শিক্ষা',
    subtitleEn: 'Protecting children’s safety, education, and loving upbringing',
    palette: ['#0284c7', '#0d9488', '#d97706'],
    motif: 'heart',
    originBn: 'শিশুদের অধিকার, শিক্ষা, পুষ্টি ও নির্যাতন প্রতিরোধে ২০ নভেম্বর বিশ্ব শিশু দিবস পালিত হয়।',
    originEn: 'UNICEF global day advocating children’s safety and education.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'শিশুর প্রতি স্নেহ ও নৈতিক শিক্ষা পিতামাতার ফরজ আমানত',
    shariahLabelEn: 'Nurturing Children with Mercy & Faith is Obligatory',
    shariahAnalysisBn: 'শিশুদের ওপর নির্মমতা, শিশুশ্রম ও বৈষম্য হারাম; তাদের আদর-ভালোবাসা ও সুন্দর নাম-আদব শিক্ষা দেওয়া সুন্নাহ।',
    shariahAnalysisEn: 'Cruelty toward children violates the Prophet’s example of deep mercy toward kids.',
    quranRef: {
      verseRef: 'সূরা আল-কাহফ ১৮:৪৬',
      textBn: 'সম্পদ ও সন্তান-সন্ততি পার্থিব জীবনের শোভা।',
      textEn: 'Wealth and children are adornment of the worldly life.',
    },
    hadithRef: {
      source: 'জামে তিরমিযী ১৯১৯',
      textBn: 'যে ব্যক্তি আমাদের ছোটদের স্নেহ করে না এবং বড়দের সম্মান করে না, সে আমাদের দলভুক্ত নয়।',
      textEn: 'He is not one of us who does not show mercy to our young ones and respect our elders.',
    },
  },
  {
    id: 'en-29',
    calendar: 'en',
    month: 12,
    day: 9,
    titleBn: 'আন্তর্জাতিক দুর্নীতিবিরোধী ও হালাল উপার্জন দিবস',
    titleEn: 'International Anti-Corruption Day',
    subtitleBn: 'ঘুষ, সুদ ও অবৈধ অর্থ বর্জন — হালাল রিজিক',
    subtitleEn: 'Rejecting bribery, embezzlement, and unlawful wealth',
    palette: ['#7f1d1d', '#991b1b', '#0f172a'],
    motif: 'compass',
    originBn: 'সমাজ ও রাষ্ট্র থেকে ঘুষ, অর্থ আত্মসাৎ ও দুর্নীতি নির্মূলের শপথ নিয়ে ৯ ডিসেম্বর এ দিবস পালিত হয়।',
    originEn: 'UN global observance fighting bribery and public embezzlement.',
    shariahStatus: 'prohibited',
    shariahLabelBn: 'ঘুষদাতা ও ঘুষগ্রহীতা উভয়েই অভিশপ্ত ও হারাম',
    shariahLabelEn: 'Bribery & Embezzlement Strictly Haram',
    shariahAnalysisBn: 'ঘুষ, কমিশন-দুর্নীতি ও সরকারি সম্পদ আত্মসাৎ করলে কোনো দোয়া-ইবাদত কবুল হয় না। হালাল এক টাকা হারাম কোটি টাকার চেয়ে উত্তম।',
    shariahAnalysisEn: 'Bribery brings Allah’s curse and renders prayers rejected until unlawful wealth is returned.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:১৮৮',
      textBn: 'জেনেশুনে অন্যায়ভাবে বিচারক/কর্তৃপক্ষকে ঘুষ দিয়ে মানুষের সম্পদের অংশ গ্রাস করো না।',
      textEn: 'Do not offer your wealth to the authorities to consume a portion of others’ wealth sinfully.',
    },
    hadithRef: {
      source: 'সুনানে আবু দাউদ ৩৫৮০',
      textBn: 'ঘুষদাতা ও ঘুষগ্রহীতা উভয়ের ওপর রাসূলুল্লাহ (সা.) অভিশাপ দিয়েছেন।',
      textEn: 'Allah’s curse is upon the one who gives a bribe and the one who takes it.',
    },
  },
  {
    id: 'en-30',
    calendar: 'en',
    month: 12,
    day: 10,
    titleBn: 'মানবাধিকার ও বিদায় হজের ইনসাফ দিবস',
    titleEn: 'Human Rights & Farewell Sermon Equity Day',
    subtitleBn: 'বর্ণবৈষম্যহীন মানবিক মর্যাদা — ইসলামের শাশ্বত সনদ',
    subtitleEn: 'Universal human dignity declared in the Farewell Sermon',
    palette: ['#064e3b', '#1e3a8a', '#b45309'],
    motif: 'kaaba',
    originBn: '১৯৪৮ সালের ১০ ডিসেম্বর মানবাধিকার সনদ গৃহীত হয়; তবে তার ১,৩০০ বছর আগেই রাসূল (সা.) বিদায় হজের ভাষণে সর্বশ্রেষ্ঠ মানবাধিকার সনদ ঘোষণা করেছিলেন।',
    originEn: 'Universal Human Rights observance echoing the Prophet’s historic Farewell Sermon.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'বর্ণবৈষম্য হারাম; মানুষ মর্যাদায় সমান',
    shariahLabelEn: 'Racism Prohibited; Honor Lies Only in Taqwa',
    shariahAnalysisBn: 'আরবের ওপর অনারবের বা সাদার ওপর কালোর কোনো শ্রেষ্ঠত্ব নেই—একমাত্র তাকওয়াই মর্যাদার মাপকাঠি। প্রতিটি মানুষের জান, মাল ও সম্মান পবিত্র।',
    shariahAnalysisEn: 'No race has superiority over another; every person’s life, wealth, and dignity are sacred.',
    quranRef: {
      verseRef: 'সূরা আল-ইসরা ১৭:৭০',
      textBn: 'নিশ্চয়ই আমি আদম সন্তানকে সম্মানিত ও মর্যাদাবান করেছি।',
      textEn: 'And We have certainly honored the children of Adam.',
    },
    hadithRef: {
      source: 'মুসনাদে আহমাদ ২৩৪৮৯',
      textBn: 'সাদার ওপর কালোর এবং কালোর ওপর সাদার কোনো শ্রেষ্ঠত্ব নেই—শ্রেষ্ঠত্ব কেবল তাকওয়ার মাধ্যমে।',
      textEn: 'An Arab has no superiority over a non-Arab, nor white over black, except by piety.',
    },
  },

  // =========================================================================
  // PART 3: 30 ARABIC / HIJRI CALENDAR EVENTS (আরবি/হিজরি ক্যালেন্ডার — ৩০টি দিবস, মাগরিব থেকে ২৪ ঘণ্টা)
  // =========================================================================
  {
    id: 'ar-01',
    calendar: 'ar',
    month: 1,
    day: 1,
    titleBn: 'পহেলা মহররম — হিজরি নববর্ষ',
    titleEn: '1 Muharram — Islamic New Year',
    titleAr: 'رأس السنة الهجرية',
    subtitleBn: 'রাসূল (সা.)-এর মদীনা হিজরত ও ইসলামী সনের সূচনা',
    subtitleEn: 'Commemorating the Prophetic Hijrah and the start of the Hijri Year',
    palette: ['#064e3b', '#0f766e', '#b45309'],
    motif: 'crescent',
    originBn: 'হযরত উমর (রা.)-এর খেলাফতকালে নবী করীম (সা.)-এর মক্কা থেকে মদীনা হিজরতকে কেন্দ্র করে মহররম থেকে হিজরি সনের গণনা শুরু হয়।',
    originEn: 'Instituted during Caliph Umar ibn al-Khattab’s era marking the Prophet’s migration to Madinah.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'হিজরির শিক্ষা স্মরণ ও দোয়া উত্তম; বিদআতী অনুষ্ঠান নয়',
    shariahLabelEn: 'Reflective Gratitude & Duas Recommended; Avoid Innovation',
    shariahAnalysisBn: 'হিজরি তারিখ স্মরণ, পাপ ত্যাগের সংকল্প (প্রকৃত হিজরত) এবং হিজরি নববর্ষে কল্যাণের দোয়া করা ভালো; তবে এ দিনে নির্দিষ্ট কোনো বিশেষ নামাজ বা কুসংস্কারমূলক রীতি প্রমাণিত নয়।',
    shariahAnalysisEn: 'Reflecting on Hijrah as forsaking sin is great; avoid inventing unauthentic specific rituals.',
    quranRef: {
      verseRef: 'সূরা আত-তাওবাহ ৯:৪০',
      textBn: 'দুঃখ কোরো না, নিশ্চয়ই আল্লাহ আমাদের সাথে আছেন (গুহায় হিজরতের সময়)।',
      textEn: 'Do not grieve; indeed Allah is with us.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ১০',
      textBn: 'প্রকৃত মুহাজির সেই ব্যক্তি, যে আল্লাহ যা নিষেধ করেছেন তা পরিত্যাগ করে।',
      textEn: 'The true emigrant (Muhajir) is the one who abandons what Allah has forbidden.',
    },
  },
  {
    id: 'ar-02',
    calendar: 'ar',
    month: 1,
    day: 9,
    titleBn: 'তা’সুআ — আশুরার আগের রোজা (৯ মহররম)',
    titleEn: '9 Muharram — Day of Tasu’a',
    titleAr: 'تاسوعاء',
    subtitleBn: 'ইহুদিদের সাদৃশ্য এড়াতে আশুরার সাথে ৯ তারিখের সুন্নাহ রোজা',
    subtitleEn: 'Sunnah fasting alongside Ashura to distinguish Muslim practice',
    palette: ['#0c4a6e', '#0369a1', '#065f46'],
    motif: 'crescent',
    originBn: 'রাসূল (সা.) মদীনায় ইহুদিদের কেবল ১০ মহররম রোজা রাখতে দেখে আগামী বছর ৯ তারিখেও রোজা রাখার ঘোষণা দেন।',
    originEn: 'Established by the Prophet (pbuh) to observe both 9th and 10th Muharram.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'খুবই ফজিলতপূর্ণ মুস্তাহাব ও সুন্নাহ রোজা',
    shariahLabelEn: 'Highly Recommended Sunnah Fast',
    shariahAnalysisBn: '৯ ও ১০ মহররম (অথবা ১০ ও ১১ মহররম) মিলিয়ে দুটি রোজা রাখা সুন্নাহ, যাতে আশুরার মহান সওয়াব পূর্ণভাবে অর্জিত হয়।',
    shariahAnalysisEn: 'Fasting the 9th together with the 10th of Muharram is authentic Sunnah.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:১৮৩',
      textBn: 'তোমাদের ওপর সিয়াম ফরজ করা হয়েছে যাতে তোমরা মুত্তাকী হতে পারো।',
      textEn: 'Fasting has been prescribed for you that you may become righteous.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১১৩৪',
      textBn: 'আগামী বছর বেঁচে থাকলে ইনশাআল্লাহ আমি ৯ মহররমেও রোজা রাখব।',
      textEn: 'If I live until next year, I will certainly fast on the ninth day (of Muharram).',
    },
  },
  {
    id: 'ar-03',
    calendar: 'ar',
    month: 1,
    day: 10,
    titleBn: 'পবিত্র আশুরা — ১০ মহররম',
    titleEn: '10 Muharram — Day of Ashura',
    titleAr: 'يوم عاشوراء',
    subtitleBn: 'মূসা (আ.)-এর মুক্তি ও রোজার মাধ্যমে ১ বছরের গুনাহ মাফ',
    subtitleEn: 'Salvation of Prophet Musa (as); fasting expiates past year’s minor sins',
    palette: ['#1e1b4b', '#065f46', '#b45309'],
    motif: 'mosque',
    originBn: 'এই দিনে আল্লাহ হযরত মূসা (আ.) ও তাঁর জাতিকে ফেরাউনের কবল থেকে রক্ষা করেন; এবং পরবর্তীকালে কারবালায় হযরত হুসাইন (রা.) শাহাদাত বরণ করেন।',
    originEn: 'Historic day Allah saved Musa (as) from Pharaoh, and later the martyrdom of Husayn (ra) at Karbala.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'রোজা রাখা সুন্নাহ; মাতম-তাজিয়া বুক চাপড়ানো হারাম',
    shariahLabelEn: 'Fasting Sunnah; Self-Harm & Mourning Processions Haram',
    shariahAnalysisBn: 'আশুরার দিন রোজা রাখলে বিগত এক বছরের গুনাহ মাফ হয় এবং পরিবারের জন্য ভালো খাবারের ব্যবস্থা করা প্রশংসনীয়। তবে হুসাইন (রা.)-এর শোকের নামে বুক চাপড়ানো, শরীর রক্তাক্ত করা, কালো কাপড় পরা ও তাজিয়া মিছিল করা ইসলামে কঠোরভাবে হারাম ও বিদআত।',
    shariahAnalysisEn: 'Fasting expiates one year of sins; however, self-flagellation, chest-beating, and mourning processions are strictly forbidden.',
    quranRef: {
      verseRef: 'সূরা আশ-শুআরা ২৬:৬৩-৬৬',
      textBn: 'অতঃপর মূসা ও তাঁর সঙ্গীদের সকলকেই আমি রক্ষা করলাম এবং অপর দলকে (ফেরাউন বাহিনীকে) ডুবিয়ে দিলাম।',
      textEn: 'And We saved Musa and those with him, all together. Then We drowned the others.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১১৬২',
      textBn: 'আশুরার দিনের রোজার ব্যাপারে আমি আল্লাহর কাছে আশা করি যে, তিনি বিগত এক বছরের গুনাহ মাফ করে দেবেন।',
      textEn: 'Fasting the Day of Ashura, I hope from Allah that it will expiate the sins of the previous year.',
    },
  },
  {
    id: 'ar-04',
    calendar: 'ar',
    month: 1,
    day: 15,
    titleBn: 'শহরে-হারাম মহররমের তাৎপর্য ও সৎকর্ম',
    titleEn: '15 Muharram — Sanctity of the Sacred Month',
    titleAr: 'شهر الله المحرم',
    subtitleBn: 'আল্লাহর মাস মহররমে অধিক নফল রোজা ও জুলুম বর্জন',
    subtitleEn: 'Increasing voluntary fasts and avoiding wrong in the Sacred Month',
    palette: ['#0f172a', '#047857', '#d97706'],
    motif: 'star',
    originBn: 'ইসলামের চারটি সম্মানিত (হারাম) মাসের অন্যতম হলো মহররম, যাকে হাদীসে "আল্লাহর মাস" বলা হয়েছে।',
    originEn: 'One of the four sacred months honored in the Quran and Sunnah.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'রমজানের পর মহররমের নফল রোজা সর্বোত্তম',
    shariahLabelEn: 'Best Voluntary Fasts After Ramadan',
    shariahAnalysisBn: 'মহররম মাসে বিশেষভাবে ঝগড়া-বিবাদ ও জুলুম থেকে বেঁচে থাকা এবং আইয়ামে বীযের (১৩, ১৪, ১৫) রোজা রাখা অত্যন্ত সওয়াবের।',
    shariahAnalysisEn: 'Abstaining from quarrels and observing White Days fasts (13–15) brings multiplied reward.',
    quranRef: {
      verseRef: 'সূরা আত-তাওবাহ ৯:৩৬',
      textBn: 'নিশ্চয়ই আল্লাহর বিধানমতে মাস সংখ্যা বারো... এর মধ্যে চারটি মাস সম্মানিত; সুতরাং সেগুলোতে নিজেদের ওপর জুলুম করো না।',
      textEn: 'Indeed, the number of months with Allah is twelve... of these four are sacred; so do not wrong yourselves therein.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১১৬৩',
      textBn: 'রমজান মাসের পর সর্বোত্তম রোজা হলো আল্লাহর মাস মহররমের রোজা।',
      textEn: 'The most excellent fast after Ramadan is Allah’s month of Muharram.',
    },
  },
  {
    id: 'ar-05',
    calendar: 'ar',
    month: 2,
    day: 1,
    titleBn: 'পহেলা সফর — কুসংস্কার ও অপয়া বিশ্বাস খণ্ডন',
    titleEn: '1 Safar — Refuting Superstitions & Bad Omens',
    titleAr: 'بداية شهر صفر',
    subtitleBn: 'সফর মাস অশুভ নয় — অশুভ বা কুলক্ষণ বিশ্বাস শিরক',
    subtitleEn: 'Safar carries no bad omen; believing in unlucky months is false',
    palette: ['#1e293b', '#0f766e', '#0369a1'],
    motif: 'compass',
    originBn: 'জাহিলী যুগে মানুষ সফর মাসকে অশুভ ও বালা-মুসিবতের মাস মনে করে বিয়ে-শাদি বন্ধ রাখত।',
    originEn: 'Pre-Islamic Arabs falsely considered Safar a month of misfortune and avoided marriages.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'সফর মাসকে অশুভ বা "তেরো তেরি" মনে করা শিরক',
    shariahLabelEn: 'Omens & Calling Safar Unlucky Strictly Forbidden',
    shariahAnalysisBn: 'ইসলামে কোনো মাস, দিন বা সংখ্যা অশুভ নয়। সফর মাসে বিয়ে করা, ব্যবসা শুরু করা এবং ভ্রমণ করা সম্পূর্ণ হালাল ও সুন্নাহ। কুলক্ষণ (তিয়ারা) বিশ্বাস করা শিরকের অন্তর্ভুক্ত।',
    shariahAnalysisEn: 'No month is unlucky in Islam. Marriage and trade in Safar are completely blessed; superstition is forbidden.',
    quranRef: {
      verseRef: 'সূরা আত-তাগাবুন ৬৪:১১',
      textBn: 'আল্লাহর অনুমতি ছাড়া কোনো বিপদই আপতিত হয় না। আর যে আল্লাহর প্রতি ঈমান আনে, আল্লাহ তার অন্তরকে সৎপথে পরিচালিত করেন।',
      textEn: 'No disaster strikes except by permission of Allah.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৫৭৫৭',
      textBn: 'কোনো রোগ নিজে নিজে সংক্রমিত হয় না, কুলক্ষণ বলে কিছু নেই, পেঁচায় কোনো অমঙ্গল নেই এবং সফর মাসেও কোনো অশুভত্ব নেই।',
      textEn: 'There is no contagion, no evil omen, no owl superstition, and no bad omen in the month of Safar.',
    },
  },
  {
    id: 'ar-06',
    calendar: 'ar',
    month: 2,
    day: 15,
    titleBn: 'আখিরি চাহার শোম্বা ও সফর মাসের মধ্যভাগ — শিরকি ধারণা বর্জন',
    titleEn: '15 Safar — Authentic Seerah Without Unproven Innovations',
    titleAr: 'منتصف شهر صفر',
    subtitleBn: 'সহীহ সুন্নাহর অনুসরণ ও মনগড়া প্রথা পরিহার',
    subtitleEn: 'Following authentic Sunnah rather than unproven customs',
    palette: ['#0f172a', '#1d4ed8', '#065f46'],
    motif: 'book',
    originBn: 'সফর মাসের শেষ বা মধ্যভাগে নানা মনগড়া দোয়া-তাবিজ ও বিশেষ গোসলের প্রচলন কিছু অঞ্চলে দেখা যায়, যার কোনো সহীহ ভিত্তি নেই।',
    originEn: 'Addressing regional innovations sometimes practiced in late Safar.',
    shariahStatus: 'caution',
    shariahLabelBn: 'কোনো নতুন ইবাদত দলিল ছাড়া জায়েজ নয়',
    shariahLabelEn: 'Worship Requires Quran/Hadith Proof',
    shariahAnalysisBn: 'রাসূল (সা.)-এর সুস্থতার জন্য শুকরিয়া ও তাঁর ওপর দরুদ পড়া সবসময়ের আমল; কিন্তু সফর মাসে বিশেষ "৭ সালাম" লিখে ধুয়ে পানি খাওয়া বা বালা-নাযিল হওয়ার ভয় করা ভিত্তিহীন।',
    shariahAnalysisEn: 'Sending blessings upon the Prophet is always praised, while unauthenticated ritual baths or amulets should be avoided.',
    quranRef: {
      verseRef: 'সূরা আল-হাশর ৫৯:৭',
      textBn: 'রাসূল তোমাদেরকে যা দেন তা গ্রহণ করো এবং যা থেকে নিষেধ করেন তা থেকে বিরত থাকো।',
      textEn: 'And whatever the Messenger has given you, take; and what he has forbidden you, refrain from.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ২৬৯৭',
      textBn: 'যে ব্যক্তি আমাদের এই দ্বীনে এমন কোনো নতুন বিষয় উদ্ভাবন করল যা এর অন্তর্ভুক্ত নয়, তা প্রত্যাখ্যাত।',
      textEn: 'Whoever innovates something in this matter of ours that is not part of it will have it rejected.',
    },
  },
  {
    id: 'ar-07',
    calendar: 'ar',
    month: 3,
    day: 1,
    titleBn: 'পহেলা রবিউল আউয়াল — সীরাতুন্নবী (সা.) পাঠ',
    titleEn: '1 Rabi al-Awwal — Seerah Study Month',
    titleAr: 'بداية ربيع الأول',
    subtitleBn: 'নবী করীম (সা.)-এর আদর্শ চরিত্র ও সুন্নাহ চর্চা',
    subtitleEn: 'Studying the noble life, mercy, and character of Prophet Muhammad (pbuh)',
    palette: ['#064e3b', '#059669', '#d97706'],
    motif: 'mosque',
    originBn: 'রবিউল আউয়াল মাসে মহানবী হযরত মুহাম্মদ (সা.)-এর জন্ম, মদীনায় হিজরত ও ইন্তেকালের ঐতিহাসিক ঘটনা সংঘটিত হয়।',
    originEn: 'Historic month marking the birth, migration to Madinah, and passing of the Final Messenger.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'সীরাত পাঠ ও সুন্নাহ বাস্তবায়ন প্রকৃত নবীপ্রেম',
    shariahLabelEn: 'Studying Seerah & Living the Sunnah',
    shariahAnalysisBn: 'মহানবী (সা.)-এর জীবনী পড়া, বেশি বেশি দরুদ শরিফ পড়া ও জীবনে সুন্নাহ পালন করা সর্বোত্তম নবীপ্রেম।',
    shariahAnalysisEn: 'Reading the Seerah, sending Salawat, and practicing his Sunnah demonstrate authentic love for him.',
    quranRef: {
      verseRef: 'সূরা আল-আহযাব ৩৩:২১',
      textBn: 'নিশ্চয়ই তোমাদের জন্য রাসূলুল্লাহর (সা.) জীবনেই রয়েছে সর্বোত্তম আদর্শ।',
      textEn: 'There has certainly been for you in the Messenger of Allah an excellent pattern.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ৩৮৪',
      textBn: 'যে ব্যক্তি আমার ওপর একবার দরুদ পাঠ করবে, আল্লাহ তার ওপর দশবার রহমত বর্ষণ করবেন।',
      textEn: 'Whoever sends blessings upon me once, Allah will send blessings upon him tenfold.',
    },
  },
  {
    id: 'ar-08',
    calendar: 'ar',
    month: 3,
    day: 12,
    titleBn: '১২ রবিউল আউয়াল — সীরাত ও ইন্তেকাল দিবস (সুন্নাহ বনাম বিদআত)',
    titleEn: '12 Rabi al-Awwal — Authentic Love of the Prophet (pbuh)',
    titleAr: 'سيرة النبي ﷺ',
    subtitleBn: 'মিছিল-বাদ্যযন্ত্র নয় — সুন্নাহ পালন ও সোমবারের রোজায় প্রকৃত ভালোবাসা',
    subtitleEn: 'True love is obedience & Monday fasting, not invented festivities',
    palette: ['#065f46', '#047857', '#ca8a04'],
    motif: 'mosque',
    originBn: 'ঐতিহাসিক এই দিনে যেমন নবীজির আগমন (মতান্তরে ৯ বা ১২ তারিখে), তেমনি ১১ হিজরির ১২ রবিউল আউয়াল রাসূল (সা.)-এর ইন্তেকাল সংঘটিত হয়।',
    originEn: 'Date closely associated with both the Prophet’s arrival and his passing in 11 AH.',
    shariahStatus: 'caution',
    shariahLabelBn: 'জুলুস/উৎসব বিদআত; সোমবারের রোজা ও আনুগত্য সুন্নাহ',
    shariahLabelEn: 'Avoid Processions/Innovations; Fast Mondays & Follow Sunnah',
    shariahAnalysisBn: 'সাহাবায়ে কেরাম ১২ রবিউল আউয়ালে কোনো ঈদ বা জশনে জুলুস পালন করেননি, কারণ এ দিনে নবীজি (সা.) ইন্তেকালও করেছিলেন। নবীজিকে ভালোবাসলে প্রতি সোমবার রোজা রাখা (যেমন তিনি জন্মদিনে রাখতেন), নামাজ কায়েম করা ও তাঁর সুন্নাহ মানা ফরজ।',
    shariahAnalysisEn: 'The Companions did not celebrate 12 Rabi al-Awwal as an Eid; the Prophet himself fasted every Monday in gratitude to Allah.',
    quranRef: {
      verseRef: 'সূরা আলে-ইমরান ৩:৩১',
      textBn: 'বলো: যদি তোমরা আল্লাহকে ভালোবাসো তবে আমার অনুসরণ করো, তাহলেই আল্লাহ তোমাদের ভালোবাসবেন।',
      textEn: 'Say: If you should love Allah, then follow me, so Allah will love you.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১১৬২',
      textBn: 'সোমবারে রোজা রাখা সম্পর্কে জিজ্ঞাসা করা হলে নবীজি (সা.) বললেন: এই দিনেই আমার জন্ম হয়েছে এবং এই দিনেই আমার ওপর ওহী নাজিল শুরু হয়েছে।',
      textEn: 'Asked about fasting on Mondays, he replied: That is the day I was born and the day revelation came to me.',
    },
  },
  {
    id: 'ar-09',
    calendar: 'ar',
    month: 4,
    day: 11,
    titleBn: 'তাওয়াক্কুল ও সৎকর্মশীলদের আদর্শ স্মরণ (১১ রবিউস সানি)',
    titleEn: '11 Rabi al-Thani — Pure Tawheed Without Shrine Veneration',
    titleAr: 'التوحيد الخالص',
    subtitleBn: 'দোয়া কেবল আল্লাহর কাছেই — পীর-মাজারে সেজদা/মানত শিরক',
    subtitleEn: 'Call upon Allah alone; seeking help from graves contradicts Tawheed',
    palette: ['#1e293b', '#0f766e', '#d97706'],
    motif: 'kaaba',
    originBn: 'এই দিনে বিভিন্ন অঞ্চলে "গিয়ারাভী শরীফ" বা পীর-আউলিয়ার নামে ওরস ও মানত পালিত হয়, যার সংশোধন অত্যন্ত জরুরি।',
    originEn: 'Clarifying authentic Islamic respect for righteous scholars vs prohibited grave practices.',
    shariahStatus: 'caution',
    shariahLabelBn: 'নেককারদের ভালোবাসা উত্তম; মাজারে মানত ও ফাতেহা-খানি শিরক/বিদআত',
    shariahLabelEn: 'Love Scholars; Grave Veneration & Unproven Rituals Forbidden',
    shariahAnalysisBn: 'আবদুল কাদির জিলানী (রহ.)-সহ সকল বুজুর্গকে ভালোবাসা ভালো, কিন্তু তাঁদের নামে নির্দিষ্ট দিনে খাবার বিলানো বা মাজারে গিয়ে কিছু চাওয়া ও সেজদা করা বড় শিরক ও বিদআত। সাহায্য কেবল আল্লাহর কাছেই চাইতে হবে।',
    shariahAnalysisEn: 'Respecting pious scholars is praiseworthy, while offering vows or supplicating to saints/graves violates pure monotheism.',
    quranRef: {
      verseRef: 'সূরা আল-ফাতিহা ১:৫',
      textBn: 'আমরা কেবল আপনারই ইবাদত করি এবং কেবল আপনারই নিকট সাহায্য প্রার্থনা করি।',
      textEn: 'It is You we worship and You we ask for help.',
    },
    hadithRef: {
      source: 'জামে তিরমিযী ২৫১৬',
      textBn: 'যখন কোনো কিছু চাইবে, তখন একমাত্র আল্লাহর কাছেই চাইবে; আর যখন সাহায্য চাইবে, কেবল আল্লাহর কাছেই সাহায্য চাইবে।',
      textEn: 'When you ask, ask Allah; and when you seek help, seek help from Allah.',
    },
  },
  {
    id: 'ar-10',
    calendar: 'ar',
    month: 5,
    day: 13,
    titleBn: 'জমাদিউল আউয়াল — আইয়ামে বীযের সুন্নাহ রোজা (১৩-১৫)',
    titleEn: '13 Jumada al-Awwal — White Days Fasting (Ayyam al-Beed)',
    titleAr: 'الأيام البيض',
    subtitleBn: 'প্রতি হিজরি মাসের ১৩, ১৪ ও ১৫ তারিখের সুন্নাহ রোজা',
    subtitleEn: 'Monthly Sunnah fasts on the 13th, 14th, and 15th of the Hijri month',
    palette: ['#0f172a', '#1e40af', '#fbbf24'],
    motif: 'crescent',
    originBn: 'চন্দ্র মাসের মাঝামাঝি ১৩, ১৪ ও ১৫ তারিখ রাতে পূর্ণিমার আলোয় রাত সাদা (শুভ্র) থাকে বলে এ দিনগুলোকে আইয়ামে বীয বলা হয়।',
    originEn: 'Named the Bright/White Days because the full moon illuminates the entire night.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'প্রতি মাসে ৩টি রোজা = সারা বছর রোজা রাখার সওয়াব',
    shariahLabelEn: 'Sunnah Fast Equal to Fasting the Entire Year',
    shariahAnalysisBn: 'নবী করীম (সা.) প্রতি মাসে তিনটি (১৩, ১৪, ১৫) রোজা রাখার বিশেষ উপদেশ দিয়েছেন। একটি নেক আমলে ১০ গুণ সওয়াব হিসেবে ৩×১০ = ৩০ দিনের সওয়াব মিলে।',
    shariahAnalysisEn: 'Fasting 3 days monthly equals the reward of perpetual fasting by Allah’s tenfold multiplication.',
    quranRef: {
      verseRef: 'সূরা আল-আনআম ৬:১৬০',
      textBn: 'যে একটি সৎকর্ম করবে, তার জন্য রয়েছে তার দশ গুণ প্রতিদান।',
      textEn: 'Whoever comes with a good deed will have ten times the like thereof.',
    },
    hadithRef: {
      source: 'জামে তিরমিযী ৭৬১',
      textBn: 'হে আবু যর! মাসে তিনটি রোজা রাখতে চাইলে ১৩, ১৪ ও ১৫ তারিখে রাখো।',
      textEn: 'If you fast three days of the month, fast the 13th, 14th, and 15th.',
    },
  },
  {
    id: 'ar-11',
    calendar: 'ar',
    month: 6,
    day: 15,
    titleBn: 'জমাদিউস সানি — ইস্তিগফার ও মধ্যবর্তী মাসের আত্মশুদ্ধি',
    titleEn: '15 Jumada al-Thani — Istighfar & Heart Purification',
    titleAr: 'الاستغفار والتوبة',
    subtitleBn: 'রজব ও রমজানের আগেই হৃদয় পরিষ্কার করার প্রস্তুতি',
    subtitleEn: 'Cleansing the heart ahead of the coming sacred months',
    palette: ['#064e3b', '#0d9488', '#0f172a'],
    motif: 'star',
    originBn: 'ইসলামী বছরের ষষ্ঠ মাস জমাদিউস সানির মধ্যভাগে পূর্ববর্তী ৬ মাসের আত্মসমালোচনা ও পরবর্তী ৬ মাসের (রজব-রমজান-হজ) প্রস্তুতি নেওয়া হয়।',
    originEn: 'Mid-year Hijri reflection preparing for Rajab, Shaban, and Ramadan.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'দৈনিক ৭০-১০০ বার ইস্তিগফার করা সুন্নাহ',
    shariahLabelEn: 'Frequent Istighfar is Prophetic Sunnah',
    shariahAnalysisBn: 'যেকোনো সময় আন্তরিকভাবে "আস্তাগফিরুল্লাহ" পড়া বিপদ-আপদ দূর করে ও রিজিকের দরজা খুলে দেয়।',
    shariahAnalysisEn: 'Sincere daily repentance relieves anxiety and brings blessings in sustenance.',
    quranRef: {
      verseRef: 'সূরা নূহ ৭১:১০-১১',
      textBn: 'তোমরা তোমাদের প্রতিপালকের নিকট ক্ষমা প্রার্থনা করো, নিশ্চয়ই তিনি অত্যন্ত ক্ষমাশীল; তিনি তোমাদের ওপর মুষলধারে বৃষ্টি ও সম্পদ বর্ষণ করবেন।',
      textEn: 'Ask forgiveness of your Lord. Indeed, He is ever a Perpetual Forgiver.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৬৩০৭',
      textBn: 'আল্লাহর শপথ! আমি প্রতিদিন আল্লাহর নিকট সত্তরবারেরও বেশি ক্ষমা প্রার্থনা ও তাওবা করি।',
      textEn: 'By Allah, I ask for Allah’s forgiveness and turn to Him in repentance more than seventy times a day.',
    },
  },
  {
    id: 'ar-12',
    calendar: 'ar',
    month: 7,
    day: 1,
    titleBn: 'পহেলা রজব — সম্মানিত মাসের সূচনা',
    titleEn: '1 Rajab — Beginning of a Sacred Month',
    titleAr: 'شهر رجب الحرام',
    subtitleBn: 'রমজানের ৬০ দিন পূর্বে আত্মিক প্রস্তুতির শুরু',
    subtitleEn: 'Opening of the sacred month of Rajab; preparing for Ramadan',
    palette: ['#0c4a6e', '#0369a1', '#d97706'],
    motif: 'crescent',
    originBn: 'আরবের সম্মানিত চারটি হারাম মাসের একটি হলো রজব; এখান থেকেই মুসলিমরা মানসিকভাবে রমজানের প্রস্তুতি শুরু করে।',
    originEn: 'Rajab is one of the four sacred months honored before Shaban and Ramadan.',
    shariahStatus: 'caution',
    shariahLabelBn: 'জুলুম বর্জন ফরজ; রজবের বিশেষ নামাজ/হাজারি রোজার কথা সহীহ নয়',
    shariahLabelEn: 'Sacred Month Honored; Avoid Weak Rajab-Specific Rituals',
    shariahAnalysisBn: 'রজব নিঃসন্দেহে একটি সম্মানিত মাস—তাই এ মাসে গুনাহ থেকে বেঁচে থাকা জরুরি। তবে রজবের প্রথম জুমায় "সালাতুর রাগায়েব" বা ১-২৭ রজবকে এক হাজার রোজার সমান বলা হাদীসগুলো জাল বা দুর্বল। সাধারণ নফল রোজা-ইবাদত অবশ্যই জায়েজ।',
    shariahAnalysisEn: 'Honor Rajab by avoiding sins and doing general good deeds, while avoiding unverified Rajab-specific prayers like Salat al-Raghaib.',
    quranRef: {
      verseRef: 'সূরা আত-তাওবাহ ৯:৩৬',
      textBn: 'এই চার সম্মানিত মাসে তোমরা নিজেদের ওপর জুলুম কোরো না।',
      textEn: 'Do not wrong yourselves during these four sacred months.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ও ইবনে তাইমিয়্যাহ ফাতাওয়া',
      textBn: 'রজব মাসে বিশেষ কোনো নামাজ বা আলাদা রোজার ফজিলত সম্পর্কে নবীজি (সা.) থেকে সহীহ কোনো বর্ণনা সাব্যস্ত হয়নি।',
      textEn: 'No specific prayer or distinct fast unique to Rajab is authentically established from the Prophet (pbuh).',
    },
  },
  {
    id: 'ar-13',
    calendar: 'ar',
    month: 7,
    day: 27,
    titleBn: 'লাইলাতুল ইসরা ওয়াল মি’রাজ (২৭ রজব)',
    titleEn: '27 Rajab — Isra & Mi’raj Reflection',
    titleAr: 'ليلة الإسراء والمعراج',
    subtitleBn: 'পাঁচ ওয়াক্ত নামাজ ফরজ হওয়ার ঐতিহাসিক শিক্ষা ও বিদআত বর্জন',
    subtitleEn: 'Reflecting on the gift of the 5 daily prayers without invented rituals',
    palette: ['#1e1b4b', '#4338ca', '#fbbf24'],
    motif: 'kaaba',
    originBn: 'মিরাজের রাতে রাসূল (সা.) বায়তুল মুকাদ্দাস ও ঊর্ধ্বাকাশ ভ্রমণ করেন এবং আল্লাহর পক্ষ থেকে পাঁচ ওয়াক্ত সালাত ফরজ হয়।',
    originEn: 'Historic night journey from Makkah to Al-Aqsa and ascension where the five daily prayers were enjoined.',
    shariahStatus: 'caution',
    shariahLabelBn: '৫ ওয়াক্ত নামাজ গুরুত্ব দিয়ে পড়া মূল শিক্ষা; ২৭ রজব উদযাপন বিদআত',
    shariahLabelEn: 'Uphold 5 Daily Prayers; Avoid Night-Specific Rituals on 27 Rajab',
    shariahAnalysisBn: 'ইসরা ও মি’রাজ সত্য ও মুজিযা, তবে এর সঠিক তারিখ ২৭ রজবই ছিল—এমন কোনো অকাট্য প্রমাণ নেই। এবং রাসূল (সা.) ও সাহাবীরা কখনো ২৭ রজবের রাতে বিশেষ নামাজ বা পরদিন রোজা পালন করেননি। মি’রাজের আসল দাবি হলো: পাঁচ ওয়াক্ত নামাজ কখনো কাজা না করা।',
    shariahAnalysisEn: 'The Miracle of Mi’raj gifted us the five daily prayers, though marking 27 Rajab with special prayers or fasting has no Prophetic precedent.',
    quranRef: {
      verseRef: 'সূরা আল-ইসরা ১৭:১',
      textBn: 'পবিত্র ও মহিমাময় তিনি, যিনি তাঁর বান্দাকে রজনীতে ভ্রমণ করিয়েছিলেন মসজিদুল হারাম থেকে মসজিদুল আকসায়।',
      textEn: 'Exalted is He who took His Servant by night from al-Masjid al-Haram to al-Masjid al-Aqsa.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১৬২',
      textBn: 'প্রথমে ৫০ ওয়াক্ত নামাজ ফরজ ছিল, পরে আল্লাহ তাআলা তা কমিয়ে ৫ ওয়াক্ত করেন—তবে সওয়াব পুরো ৫০ ওয়াক্তের সমান।',
      textEn: 'Fifty daily prayers were reduced to five in practice, yet equal to fifty in reward.',
    },
  },
  {
    id: 'ar-14',
    calendar: 'ar',
    month: 8,
    day: 1,
    titleBn: 'পহেলা শা’বান — রমজানের পূর্ব-প্রস্তুতি',
    titleEn: '1 Shaban — Month of Prophetic Fasting Preparation',
    titleAr: 'بداية شعبان',
    subtitleBn: 'বেশি বেশি নফল রোজা ও রমজানের পূর্বে আমলের গতি বাড়ানো',
    subtitleEn: 'Increasing voluntary fasts before Ramadan as practiced by the Prophet (pbuh)',
    palette: ['#064e3b', '#0f766e', '#d97706'],
    motif: 'crescent',
    originBn: 'রজব ও রমজানের মধ্যবর্তী গুরুত্বপূর্ণ মাস শা’বান; এ মাসে বান্দার বাৎসরিক আমলনামা আল্লাহর দরবারে পেশ করা হয়।',
    originEn: 'The month preceding Ramadan when annual deeds are presented to Allah.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'রমজানের পর শা’বান মাসে রাসূল (সা.) সবচেয়ে বেশি রোজা রাখতেন',
    shariahLabelEn: 'Sunnah to Increase Fasts in Shaban',
    shariahAnalysisBn: 'হযরত আয়েশা (রা.) বর্ণনা করেন, নবীজি (সা.) রমজানের পর শা’বান মাসেই সবচেয়ে বেশি রোজা রাখতেন। তবে শা’বানের একেবারে শেষ ১-২ দিন রমজানের সন্দেহে রোজা রাখা নিষেধ।',
    shariahAnalysisEn: 'Fasting much of Shaban is authentic Sunnah, stopping a day or two before Ramadan unless habitual.',
    quranRef: {
      verseRef: 'সূরা আল-হাদীস ৫৭:২১',
      textBn: 'তোমরা তোমাদের প্রতিপালকের ক্ষমা ও জান্নাতের দিকে দ্রুত ধাবিত হও।',
      textEn: 'Race toward forgiveness from your Lord and a Garden.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ১৯৭০',
      textBn: 'শা’বান মাসে মানুষ গাফেল থাকে অথচ এ মাসে আল্লাহর কাছে আমল ওঠানো হয়; তাই আমি চাই রোজা অবস্থায় আমার আমল ওঠানো হোক।',
      textEn: 'Deeds are raised up to Allah during Shaban, and I love that my deeds be raised while I am fasting.',
    },
  },
  {
    id: 'ar-15',
    calendar: 'ar',
    month: 8,
    day: 15,
    titleBn: 'নিসফ শা’বান (১৫ শা’বান রাত — শবে বরাত)',
    titleEn: '15 Shaban — Night of Forgiveness (Nisf Shaban)',
    titleAr: 'ليلة النصف من شعبان',
    subtitleBn: 'হিংসা-বিদ্বেষ ও শিরক ত্যাগ করলে আল্লাহর ক্ষমা লাভ',
    subtitleEn: 'Seeking Allah’s mercy by abandoning shirk and malice toward others',
    palette: ['#1e1b4b', '#312e81', '#0d9488'],
    motif: 'crescent',
    originBn: 'হাসান ও সহীহ সনদে বর্ণিত হাদীস অনুযায়ী শা’বানের ১৫তম রাতে আল্লাহ তাআলা শিরককারী ও বিদ্বেষপোষণকারী ছাড়া সকলকে ক্ষমা করেন।',
    originEn: 'Mid-Shaban night highlighted in hadith for divine mercy upon those free of shirk and rancor.',
    shariahStatus: 'caution',
    shariahLabelBn: 'একাকী দোয়া-নফল জায়েজ; হালুয়া-রুটি, আলোকসজ্জা ও আতশবাজি বিদআত',
    shariahLabelEn: 'Quiet Dua Fine; Fireworks, Grave Lights & Sweets Unproven',
    shariahAnalysisBn: 'নিসফ শা’বানে সবচেয়ে বড় কাজ হলো শিরক ও কারো প্রতি হিংসা-শত্রুতা থেকে অন্তর পরিষ্কার করা এবং একাকী নফল ইবাদত ও তাওবা করা। তবে মসজিদে আলোকসজ্জা, সম্মিলিত বিশেষ নামাজ ("সালাতুল আলফিয়া"), কবরস্থানে মেলা, আতশবাজি ও হালুয়া-রুটিকে ধর্মীয় প্রথা বানানো সম্পূর্ণ বিদআত ও বর্জনীয়।',
    shariahAnalysisEn: 'Cleanse your heart from malice and shirk with quiet personal prayer; avoid fireworks, festive halua-roti rituals, or group innovations.',
    quranRef: {
      verseRef: 'সূরা আয-যুমার ৩৯:৫৩',
      textBn: 'হে আমার বান্দারা, যারা নিজেদের ওপর জুলুম করেছ—তোমরা আল্লাহর রহমত থেকে নিরাশ হয়ো না। নিশ্চয়ই আল্লাহ সকল গুনাহ ক্ষমা করেন।',
      textEn: 'Do not despair of the mercy of Allah. Indeed, Allah forgives all sins.',
    },
    hadithRef: {
      source: 'সুনানে ইবনে মাজাহ ১৩৯০ (সহীহ)',
      textBn: '১৫ শা’বানের রাতে আল্লাহ সকল সৃষ্টির প্রতি দৃষ্টি দেন এবং মুশরিক ও বিদ্বেষী ব্যক্তি ছাড়া সবাইকে ক্ষমা করে দেন।',
      textEn: 'Allah looks upon His creation on the night of mid-Shaban and forgives all except an idolater or one harboring rancor.',
    },
  },
  {
    id: 'ar-16',
    calendar: 'ar',
    month: 9,
    day: 1,
    titleBn: 'পহেলা রমজান — পবিত্র মাহে রমজানের আগমন',
    titleEn: '1 Ramadan — Welcome Blessed Ramadan',
    titleAr: 'أهلاً رمضان المبارك',
    subtitleBn: 'সিয়াম, তারাবিহ, কুরআন তিলাওয়াত ও শয়তান শৃঙ্খলিত হওয়ার মাস',
    subtitleEn: 'Month of Quran, fasting, night prayers, and multiplied mercy',
    palette: ['#064e3b', '#047857', '#d97706'],
    motif: 'ramadan',
    artworkSrc: ramadanArt,
    originBn: 'দ্বিতীয় হিজরিতে রমজান মাসের পূর্ণ এক মাস রোজা রাখা মুসলিম উম্মাহর ওপর ফরজ হয়; এ মাসেই পবিত্র কুরআন অবতীর্ণ হয়েছে।',
    originEn: 'Prescribed in 2 AH; the blessed month in which the Holy Quran was revealed.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'প্রাপ্তবয়স্ক সুস্থ মুসলিমের ওপর রমজানের রোজা ফরজ',
    shariahLabelEn: 'Fasting Ramadan is One of the 5 Pillars of Islam',
    shariahAnalysisBn: 'ইচ্ছাকৃতভাবে রমজানের একটি রোজা ভঙ্গ করা মহাপাপ। সেহরি খাওয়া সুন্নাহ, দ্রুত ইফতার করা সুন্নাহ, তারাবিহ আদায় ও কুরআন খতম করা মাসের প্রাণ।',
    shariahAnalysisEn: 'Fasting from Fajr to Maghrib is obligatory; Suhoor, prompt Iftar, Tarawih, and Quran recitation bring immense forgiveness.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:১৮৫',
      textBn: 'রমজান মাস হলো সেই মাস যাতে কুরআন নাজিল করা হয়েছে—মানুষের জন্য হেদায়েত ও সত্য-মিথ্যার পার্থক্যকারী রূপে।',
      textEn: 'The month of Ramadan is that in which was revealed the Quran, a guidance for the people.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৩৮ ও ১৮৯৯',
      textBn: 'রমজান এলে জান্নাতের দরজাগুলো খুলে দেওয়া হয়, জাহান্নামের দরজা বন্ধ করা হয় এবং শয়তানদের শৃঙ্খলিত করা হয়।',
      textEn: 'When Ramadan begins, the gates of Paradise are opened, Hellfire’s gates are closed, and devils are chained.',
    },
  },
  {
    id: 'ar-17',
    calendar: 'ar',
    month: 9,
    day: 10,
    titleBn: 'রমজানের প্রথম দশক সমাপ্তি ও রহমত (১০ রমজান)',
    titleEn: '10 Ramadan — First Ashra Reflection & Steadfastness',
    titleAr: 'العشر الأول من رمضان',
    subtitleBn: 'দয়ালু আল্লাহর রহমত অর্জন ও জিহ্বা-চক্ষু সংযত রাখা',
    subtitleEn: 'Deepening fasting sincerity beyond just abstaining from food',
    palette: ['#0f766e', '#0369a1', '#b45309'],
    motif: 'ramadan',
    artworkSrc: ramadanArt,
    originBn: 'রমজানের প্রথম ১০ দিন অতিবাহিত হওয়ার সাথে সাথে মুমিন নিজের রোজা শুধু ক্ষুধা নয়—বরং গীবত ও পাপমুক্ত কিনা তা যাচাই করে।',
    originEn: 'Check-in after the first ten days of Ramadan on guarding tongue and eyes.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'মিথ্যা ও গীবত ত্যাগ না করলে রোজা অর্থহীন',
    shariahLabelEn: 'Guarding Tongue & Gaze Completes the Fast',
    shariahAnalysisBn: 'রোজাদারের দায়িত্ব হলো খাওয়া-দাওয়া ছাড়ার পাশাপাশি মিথ্যা কথা, গালিগালাজ, পরনিন্দা ও হারাম দৃশ্য দেখা থেকে সম্পূর্ণ বিরত থাকা।',
    shariahAnalysisEn: 'True fasting refrains from falsehood, gossip, and haram entertainment alongside food.',
    quranRef: {
      verseRef: 'সূরা আল-মুমিনূন ২৩:৩',
      textBn: 'যারা অনর্থক কাজ-কর্ম থেকে নিজেদের বিরত রাখে।',
      textEn: 'Those who turn away from ill speech and vain activities.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ১৯০৩',
      textBn: 'যে ব্যক্তি মিথ্যা কথা ও অন্যায় কাজ পরিত্যাগ করল না, তার পানাহার পরিত্যাগ করায় আল্লাহর কোনো প্রয়োজন নেই।',
      textEn: 'Whoever does not give up forged speech and evil actions, Allah has no need of his leaving food and drink.',
    },
  },
  {
    id: 'ar-18',
    calendar: 'ar',
    month: 9,
    day: 17,
    titleBn: 'ঐতিহাসিক বদর দিবস (১৭ রমজান)',
    titleEn: '17 Ramadan — Battle of Badr Victory Day',
    titleAr: 'غزوة بدر الكبرى',
    subtitleBn: 'হক ও বাতিলের পার্থক্যকারী মহাবিজয় — ৩১৩ জন মুজাহিদের তাওয়াক্কুল',
    subtitleEn: 'Yawm al-Furqan: Allah’s miraculous aid to 313 believers relying on Him',
    palette: ['#064e3b', '#1e3a8a', '#b45309'],
    motif: 'kaaba',
    originBn: 'দ্বিতীয় হিজরির ১৭ রমজান বদর প্রান্তরে ৩১৩ জন নিরস্ত্রপ্রায় মুসলিম ১,০০০ সশস্ত্র কুরাইশ বাহিনীর ওপর আল্লাহর সাহায্যে ঐতিহাসিক বিজয় লাভ করেন।',
    originEn: 'In 2 AH on 17 Ramadan, Allah granted decisive victory at Badr to 313 Muslims.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'তাওয়াক্কুল, দোয়া ও সাহাবীদের প্রতি ভালোবাসার শিক্ষা',
    shariahLabelEn: 'Lesson of Reliance on Allah & Honoring Companions',
    shariahAnalysisBn: 'সংখ্যা ও শক্তির চেয়ে আল্লাহর সাহায্য ও ঈমানি দৃঢ়তা বড়—এটাই বদরের শিক্ষা। বদরি সাহাবীদের সম্মান ও তাঁদের জন্য রাদিয়াল্লাহু আনহু পড়া কর্তব্য।',
    shariahAnalysisEn: 'Victory comes from Allah’s aid, steadfast faith, and sincere dua rather than sheer numbers.',
    quranRef: {
      verseRef: 'সূরা আলে-ইমরান ৩:১২৩',
      textBn: 'অবশ্যই আল্লাহ তোমাদের বদরের প্রান্তরে সাহায্য করেছিলেন, অথচ তোমরা ছিলে দুর্বল।',
      textEn: 'And already had Allah given you victory at Badr while you were few in number.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৩০০৭',
      textBn: 'আল্লাহ বদর যুদ্ধে অংশগ্রহণকারীদের প্রতি দৃষ্টি দিয়ে বলেছেন: তোমরা যা ইচ্ছা করো, আমি তোমাদের ক্ষমা করে দিয়েছি।',
      textEn: 'Allah looked at the people of Badr and said: Do what you will, for I have forgiven you.',
    },
  },
  {
    id: 'ar-19',
    calendar: 'ar',
    month: 9,
    day: 20,
    titleBn: 'মক্কা বিজয় ও রমজানের শেষ দশকের ইতিকাফ (২০ রমজান)',
    titleEn: '20 Ramadan — Conquest of Makkah & Beginning of I’tikaf',
    titleAr: 'فتح مكة والاعتكاف',
    subtitleBn: 'মসজিদে ইতিকাফ, ক্ষমাশীলতা ও মক্কায় তাওহীদের বিজয়',
    subtitleEn: 'Entering I’tikaf at sunset & recalling the peaceful Conquest of Makkah',
    palette: ['#0f172a', '#065f46', '#d97706'],
    motif: 'kaaba',
    originBn: 'অষ্টম হিজরির ২০ রমজান রক্তপাতহীন মক্কা বিজয় সংঘটিত হয় এবং কাবাঘর মূর্তিমুক্ত হয়; এদিন আসর/মাগরিব থেকেই শুরু হয় শেষ ১০ দিনের সুন্নাহ ইতিকাফ।',
    originEn: 'Marks the bloodless Conquest of Makkah in 8 AH and entering 10-day Sunnah I’tikaf.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'শেষ দশকে ইতিকাফ সুন্নাতে মুআক্কাদা কিফায়াহ',
    shariahLabelEn: 'Sunnah I’tikaf & Noble Forgiveness',
    shariahAnalysisBn: 'শেষ ১০ দিন দুনিয়াবি ব্যস্ততা ছেড়ে মসজিদে অবস্থান (ইতিকাফ) করা অত্যন্ত মর্যাদাপূর্ণ সুন্নাহ এবং প্রতিশোধের সক্ষমতা থাকা সত্ত্বেও ক্ষমা করে দেওয়া মহত্ত্বের পরিচয়।',
    shariahAnalysisEn: 'Observing I’tikaf in the mosque during the final 10 nights guarantees catching Laylatul Qadr.',
    quranRef: {
      verseRef: 'সূরা আন-নাসর ১১০:১-৩',
      textBn: 'যখন আল্লাহর সাহায্য ও বিজয় আসবে... তখন আপনার প্রতিপালকের প্রশংসাসহ পবিত্রতা ঘোষণা করুন ও ক্ষমা চান।',
      textEn: 'When the victory of Allah has come and the conquest... exalt Him with praise and ask forgiveness.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ২০২৬',
      textBn: 'নবী করীম (সা.) ইন্তেকাল পর্যন্ত প্রতি রমজানের শেষ দশ দিন ইতিকাফ করতেন।',
      textEn: 'The Prophet (pbuh) used to observe I’tikaf during the last ten days of Ramadan until he passed away.',
    },
  },
  {
    id: 'ar-20',
    calendar: 'ar',
    month: 9,
    day: 21,
    titleBn: 'লাইলাতুল কদরের প্রথম বিজোড় রাত (২১ রমজান)',
    titleEn: '21 Ramadan — Seeking Laylatul Qadr Begins',
    titleAr: 'ليلة القدر (٢١ رمضان)',
    subtitleBn: 'হাজার মাসের চেয়েও শ্রেষ্ঠ রজনীর তালাশ — বেজোড় রাতসমূহে জাগরণ',
    subtitleEn: 'First odd night of the last ten: better than a thousand months',
    palette: ['#1e1b4b', '#312e81', '#fbbf24'],
    motif: 'ramadan',
    artworkSrc: ramadanArt,
    originBn: 'রমজানের শেষ দশকের ২১, ২৩, ২৫, ২৭ ও ২৯ তারিখের রাতগুলোর যেকোনো একটিতেই মহিমান্বিত লাইলাতুল কদর অবস্থিত।',
    originEn: 'First of the five odd nights where Laylatul Qadr is sought.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'বেজোড় ৫ রাতে বিশেষ ইবাদত ও দোয়া সুন্নাহ',
    shariahLabelEn: 'Striving in Worship Across All Odd Nights',
    shariahAnalysisBn: 'লাইলাতুল কদর কেবল ২৭ তারিখে সীমাবদ্ধ নয়; বরং শেষ দশকের সব বিজোড় রাতে কদর তালাশ করাই সুন্নাহ।',
    shariahAnalysisEn: 'Seeking Laylatul Qadr across every odd night (21, 23, 25, 27, 29) follows exact Prophetic guidance.',
    quranRef: {
      verseRef: 'সূরা আল-কদর ৯৭:১-৩',
      textBn: 'আমি একে (কুরআনকে) কদরের রাতে নাজিল করেছি... কদরের রাত হাজার মাসের চেয়েও উত্তম।',
      textEn: 'Indeed, We sent it down during the Night of Decree... better than a thousand months.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ২০১৭',
      textBn: 'তোমরা রমজানের শেষ দশ দিনের বেজোড় রাতগুলোতে লাইলাতুল কদর অনুসন্ধান করো।',
      textEn: 'Seek Laylatul Qadr in the odd nights of the last ten days of Ramadan.',
    },
  },
  {
    id: 'ar-21',
    calendar: 'ar',
    month: 9,
    day: 27,
    titleBn: 'লাইলাতুল কদরের বিশেষ তালাশ (২৭ রমজান)',
    titleEn: '27 Ramadan — Night of Decree Reflections',
    titleAr: 'ليلة ٢٧ من رمضان',
    subtitleBn: 'দোয়া: আল্লাহুম্মা ইন্নাকা আফুউন তুহিব্বুল আফওয়া ফা’ফু আন্নি',
    subtitleEn: 'Reciting the Sunnah prayer of pardon & dedicating the night to Quran',
    palette: ['#0f172a', '#1e3a8a', '#f59e0b'],
    motif: 'ramadan',
    artworkSrc: ramadanArt,
    originBn: 'অনেক সাহাবী ও তাবেয়ীর মতে ২৭ রমজানের রাতে লাইলাতুল কদর হওয়ার সম্ভাবনা অত্যন্ত প্রবল।',
    originEn: 'Historically among the most emphasized odd nights of the final Ashra.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'তাহাজ্জুদ, কুরআন, দোয়া ও সদকা — ১ রাত = ৮৩+ বছরের ইবাদত',
    shariahLabelEn: 'Standing in Prayer Forgives Past Sins',
    shariahAnalysisBn: 'একটি রাত ইবাদত করলে ৮৩ বছর ৪ মাসের বেশি সময় ইবাদতের সওয়াব মেলে। তবে মসজিদে খাবারের জন্য ভিড় বা শোরগোল না করে একান্ত মনোযোগে আল্লাহর কাছে ক্ষমা চাইতে হবে।',
    shariahAnalysisEn: 'A single night’s sincere worship surpasses 83 years; spend it quietly in prayer, Quran, and seeking forgiveness.',
    quranRef: {
      verseRef: 'সূরা আল-কদর ৯৭:৪-৫',
      textBn: 'সে রাতে ফেরেশতাগণ ও রূহ (জিবরীল আ.) প্রতিপালকের অনুমতিক্রমে অবতীর্ণ হন... ফজর উদয় হওয়া পর্যন্ত বিরাজ করে শান্তি।',
      textEn: 'The angels and the Spirit descend therein by permission of their Lord... Peace it is until the emergence of dawn.',
    },
    hadithRef: {
      source: 'জামে তিরমিযী ৩৫১৩',
      textBn: 'আয়েশা (রা.) জিজ্ঞাসা করলেন: কদরের রাত পেলে কী দোয়া পড়ব? নবীজি (সা.) বললেন: "হে আল্লাহ! আপনি ক্ষমাশীল, ক্ষমা করতে ভালোবাসেন—অতএব আমাকে ক্ষমা করুন।"',
      textEn: 'Ask: O Allah, You are Pardoning and love to pardon, so pardon me.',
    },
  },
  {
    id: 'ar-22',
    calendar: 'ar',
    month: 9,
    day: 29,
    titleBn: 'সাদাকাতুল ফিতর ও শাওয়ালের চাঁদ অনুসন্ধান (২৯ রমজান)',
    titleEn: '29 Ramadan — Sadaqatul Fitr & Crescent Sighting',
    titleAr: 'زكاة الفطر واستطلاع الهلال',
    subtitleBn: 'ঈদের নামাজের আগেই ফিতরা আদায় ও চাঁদ দেখা',
    subtitleEn: 'Fulfilling Zakat al-Fitr before Eid Prayer & observing the Shawwal crescent',
    palette: ['#064e3b', '#047857', '#ca8a04'],
    motif: 'crescent',
    originBn: 'রমজানের ২৯ তারিখে সূর্যাস্তের পর শাওয়ালের চাঁদ দেখা হয় এবং গরিবদের ঈদের আনন্দ নিশ্চিত করতে ফিতরা আদায় করা হয়।',
    originEn: 'Evening of crescent sighting and finalizing Zakat al-Fitr so every poor household celebrates Eid.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'সামর্থ্যবান ছোট-বড় সবার পক্ষ থেকে ফিতরা ওয়াজিব',
    shariahLabelEn: 'Zakat al-Fitr is Obligatory Before Eid Prayer',
    shariahAnalysisBn: 'রোজার ছোটখাটো ত্রুটি পরিশুদ্ধ করা এবং মিসকীনদের ঈদের খাবারের ব্যবস্থা করার জন্য ঈদের নামাজে যাওয়ার আগেই ফিতরা পরিশোধ করা ওয়াজিব। ঈদের নামাজের পর দিলে তা সাধারণ সদকা হিসেবে গণ্য হয়।',
    shariahAnalysisEn: 'Paying Zakat al-Fitr before Eid prayer purifies the fast and feeds the poor on Eid morning.',
    quranRef: {
      verseRef: 'সূরা আল-আ’লা ৮৭:১৪-১৫',
      textBn: 'নিশ্চয়ই সেই সফলকাম হয়েছে, যে পবিত্র হয়েছে (যাকাত/ফিতরা আদায় করেছে) এবং তার রবের নাম স্মরণ করে সালাত আদায় করেছে।',
      textEn: 'He has certainly succeeded who purifies himself, and mentions the name of his Lord and prays.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ১৫০৩',
      textBn: 'রাসূলুল্লাহ (সা.) এক সা’ খেজুর বা যব দ্বারা ফিতরা ফরজ করেছেন—ছোট-বড়, স্বাধীন-দাস, নারী-পুরুষ সকল মুসলিমের ওপর; এবং ঈদের নামাজের আগেই তা আদায়ের নির্দেশ দিয়েছেন।',
      textEn: 'The Messenger of Allah (pbuh) made Zakat al-Fitr obligatory and commanded it be given before people go out for Eid prayer.',
    },
  },
  {
    id: 'ar-23',
    calendar: 'ar',
    month: 10,
    day: 1,
    titleBn: 'ঈদুল ফিতর — ১লা শাওয়াল',
    titleEn: '1 Shawwal — Eid al-Fitr Mubarak',
    titleAr: 'عيد الفطر المبارك',
    subtitleBn: 'রোজার শুকরিয়া, ঈদগাহে নামাজ, তাকবীর ও প্রিয়জনদের আনন্দ',
    subtitleEn: 'Festival of breaking the fast with Takbir, Eid prayer, and community joy',
    palette: ['#064e3b', '#059669', '#f59e0b'],
    motif: 'eid',
    artworkSrc: eidFitrArt,
    originBn: 'দ্বিতীয় হিজরিতে প্রথম ঈদুল ফিতর পালিত হয়; এক মাস সিয়াম সাধনার পর মহান আল্লাহর পক্ষ থেকে বান্দার জন্য পুরস্কার ও আনন্দের দিন।',
    originEn: 'Prescribed in 2 AH as Allah’s joyous reward after a month of fasting Ramadan.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'ঈদের দিন রোজা রাখা হারাম; গোসল, তাকবীর ও ঈদের নামাজ সুন্নাহ/ওয়াজিব',
    shariahLabelEn: 'Fasting on Eid is Haram; Eid Prayer & Joyful Takbir Enjoined',
    shariahAnalysisBn: 'ঈদের সকালে গোসল করা, উত্তম পোশাক পরা, বিজোড় খেজুর খেয়ে ঈদগাহে যাওয়া এবং যাওয়ার সময় আস্তে/জোরে তাকবীর বলা সুন্নাহ। তবে ঈদের দিন রোজা রাখা সম্পূর্ণ হারাম এবং গান-বাজনা ও বেপর্দা আড্ডা বর্জনীয়।',
    shariahAnalysisEn: 'Bathe, wear clean clothes, eat odd dates, recite Takbir, and pray Eid salah; fasting on Eid or immodesty is forbidden.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:১৮৫',
      textBn: 'যাতে তোমরা গণনা পূর্ণ করো এবং আল্লাহ তোমাদের যে হেদায়েত দিয়েছেন সেজন্য তাঁর মহিমা (তাকবীর) ঘোষণা করো ও কৃতজ্ঞ হও।',
      textEn: 'So you may complete the period and glorify Allah for that to which He has guided you, and perhaps you will be grateful.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৯৫২ ও ১৯৯০',
      textBn: 'রাসূলুল্লাহ (সা.) ঈদুল ফিতরের দিন কিছু খেজুর না খেয়ে নামাজে বের হতেন না; এবং দুই ঈদের দিন রোজা রাখতে নিষেধ করেছেন।',
      textEn: 'The Prophet (pbuh) never went out on Eid al-Fitr without eating an odd number of dates, and forbade fasting on the two Eids.',
    },
  },
  {
    id: 'ar-24',
    calendar: 'ar',
    month: 10,
    day: 2,
    titleBn: 'শাওয়ালের ছয় রোজা শুরু (২ শাওয়াল)',
    titleEn: '2 Shawwal — Starting the 6 Fasts of Shawwal',
    titleAr: 'صيام الست من شوال',
    subtitleBn: 'রমজানের পর শাওয়ালে ৬টি রোজা = পুরো বছর রোজার সওয়াব',
    subtitleEn: 'Fasting 6 days in Shawwal after Ramadan equals a lifetime of fasting',
    palette: ['#0f766e', '#0369a1', '#0f172a'],
    motif: 'crescent',
    originBn: 'ঈদুল ফিতরের পরপরই ২ শাওয়াল থেকে শুরু করে শাওয়াল মাসের ভেতরে যেকোনো ৬ দিন নফল রোজা রাখার সুন্নাহ চালু হয়।',
    originEn: 'Observing six voluntary fasts during Shawwal right after Eid day.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'সারা বছর রোজা রাখার সমান সওয়াব — মুস্তাহাব সুন্নাহ',
    shariahLabelEn: 'Sunnah Fast Yielding Perpetual Fasting Reward',
    shariahAnalysisBn: 'রমজানের ৩০ রোজা × ১০ = ৩০০ দিন, এবং শাওয়ালের ৬ রোজা × ১০ = ৬০ দিন; মোট ৩৬০ দিন অর্থাৎ সারা বছর রোজার সওয়াব! (টানা বা আলাদাভাবেও রাখা যায়)।',
    shariahAnalysisEn: 'Ramadan plus six days in Shawwal (consecutive or spread out) yields a full year’s reward.',
    quranRef: {
      verseRef: 'সূরা আল-ইনশিরাহ ৯৪:৭',
      textBn: 'অতএব যখনই তুমি (একটি ইবাদত থেকে) অবসর পাবে, তখনই (আরেকটি ইবাদতে) পরিশ্রম করো।',
      textEn: 'So when you have finished your duties, then stand up for worship.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১১৬৪',
      textBn: 'যে ব্যক্তি রমজানের রোজা রাখল এবং এরপর শাওয়ালের ছয়টি রোজা রাখল, সে যেন সারা বছর রোজা রাখল।',
      textEn: 'Whoever fasts Ramadan and follows it with six days of Shawwal, it is as if he fasted the entire year.',
    },
  },
  {
    id: 'ar-25',
    calendar: 'ar',
    month: 11,
    day: 1,
    titleBn: 'পহেলা জিলকদ — সম্মানিত হজ মৌসুমের সূচনা',
    titleEn: '1 Dhul Qadah — First Month of Sacred Hajj & Peace',
    titleAr: 'شهر ذي القعدة الحرام',
    subtitleBn: 'চতুর্থ হারাম মাস ও হজের সফরের প্রস্তুতি',
    subtitleEn: 'Sacred month of truce and preparing for Hajj pilgrimage',
    palette: ['#1e293b', '#065f46', '#b45309'],
    motif: 'kaaba',
    originBn: 'চারটি হারাম মাসের একটি জিলকদ; প্রাচীন আরবরাও এ মাসে যুদ্ধ-বিগ্রহ বন্ধ করে কাবায় হজের সফরের প্রস্তুতি নিত।',
    originEn: 'One of the four sacred months marking the peaceful Hajj preparation season.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'হজের মাসে উমরাহ অত্যন্ত ফজিলতপূর্ণ; ঝগড়া-ফাসাদ হারাম',
    shariahLabelEn: 'Sacred Month Honored; Avoid Wrongdoing & Disputes',
    shariahAnalysisBn: 'হাদিস অনুযায়ী রাসূলুল্লাহ (সা.) তাঁর সবগুলো উমরাহই (৪টি) জিলকদ মাসে আদায় করেছেন। হারাম মাসে গুনাহ অন্যান্য মাসের চেয়ে গুরুতর, তাই সংযম জরুরি।',
    shariahAnalysisEn: 'The Prophet (pbuh) performed all four of his Umrahs in Dhul Qadah; safeguard conduct in sacred months.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:১৯৭',
      textBn: 'হজের মাসগুলো সুবিদিত (শাওয়াল, জিলকদ ও জিলহজ); অতএব যে ব্যক্তি এসব মাসে হজ ফরজ করে নেয়, সে যেন হজে অশ্লীলতা, গুনাহ ও ঝগড়া না করে।',
      textEn: 'Hajj is during well-known months... there is to be no sexual relations, no disobedience, and no disputing during Hajj.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ১৭৭৮',
      textBn: 'রাসূলুল্লাহ (সা.) চারটি উমরাহ আদায় করেছিলেন, এবং সবগুলোই ছিল জিলকদ মাসে (বিদায় হজের সাথে একটি ছাড়া)।',
      textEn: 'The Prophet (pbuh) performed four Umrahs, all of them in Dhul Qadah.',
    },
  },
  {
    id: 'ar-26',
    calendar: 'ar',
    month: 12,
    day: 1,
    titleBn: 'পহেলা জিলহজ — বছরের শ্রেষ্ঠ ১০ দিনের শুরু',
    titleEn: '1 Dhul Hijjah — Greatest 10 Days of the Year',
    titleAr: 'العشر الأوائل من ذي الحجة',
    subtitleBn: 'জিলহজের ১-১০ তারিখে তাকবীর, রোজা, সদকা ও কুরবানির নিয়ত',
    subtitleEn: 'Beloved deeds in these ten days surpass all other days of the year',
    palette: ['#064e3b', '#b45309', '#0f172a'],
    motif: 'kaaba',
    originBn: 'পৃথিবীর বুকে সবচেয়ে মর্যাদাপূর্ণ ১০টি দিন হলো জিলহজ মাসের প্রথম ১০ দিন—যেখানে সালাত, সিয়াম, সদকা ও হজ একসাথে জমা হয়।',
    originEn: 'The ten greatest days of the Islamic year combining prayer, charity, fasting, and Hajj.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'কুরবানিদাতার জন্য ১–১০ জিলহজ চুল-নখ না কাটা সুন্নাহ ও মুস্তাহাব',
    shariahLabelEn: 'Most Beloved Deeds; Abstain from Trimming Hair/Nails if Offering Sacrifice',
    shariahAnalysisBn: 'জিলহজের ১-৯ তারিখ রোজা রাখা, তাকবীর (আল্লাহু আকবার, লা ইলাহা ইল্লাল্লাহ) পড়া এবং যিনি কুরবানি করবেন তাঁর জন্য জিলহজের চাঁদ ওঠার পর থেকে কুরবানি সম্পন্ন হওয়া পর্যন্ত শরীরের কোনো চুল ও নখ না কাটা সুন্নাহ।',
    shariahAnalysisEn: 'Increase dhikr and fast days 1–9; those intending Qurbani refrain from cutting hair or nails until the sacrifice is offered.',
    quranRef: {
      verseRef: 'সূরা আল-ফাজর ৮৯:১-২',
      textBn: 'শপথ প্রভাতের, এবং শপথ দশটি (জিলহজের প্রথম ১০) রজনীর।',
      textEn: 'By the dawn, and by the ten nights.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ৯৬৯ ও মুসলিম ১৯৭৭',
      textBn: 'এই দশ দিনের নেক আমলের চেয়ে আল্লাহর নিকট অধিক প্রিয় আর কোনো আমল নেই; এবং যে ব্যক্তি কুরবানি করতে চায় সে যেন চুল ও নখ না কাটে।',
      textEn: 'No good deeds are dearer to Allah than those done in these ten days.',
    },
  },
  {
    id: 'ar-27',
    calendar: 'ar',
    month: 12,
    day: 8,
    titleBn: '৮ জিলহজ — ইয়াওমুত তারউইয়া (হজের আনুষ্ঠানিক সূচনা)',
    titleEn: '8 Dhul Hijjah — Day of Tarwiyah (Hajj Begins)',
    titleAr: 'يوم التروية',
    subtitleBn: 'হাজীদের ইহরাম বেঁধে মিনার উদ্দেশ্যে রওনা ও তালবিয়াহ',
    subtitleEn: 'Pilgrims don Ihram, recite Talbiyah, and head to Mina',
    palette: ['#0f766e', '#065f46', '#d97706'],
    motif: 'kaaba',
    originBn: 'হাজীরা আরাফার উদ্দেশ্যে পানি সংগ্রহ করে এদিন মিনায় অবস্থান শুরু করেন বলে এই দিনকে "তারউইয়া" বলা হয়।',
    originEn: 'First day of the Hajj rites when pilgrims enter Mina.',
    shariahStatus: 'recommended',
    shariahLabelBn: 'তাকবীরে তাশরীক ও হজ-উমরার দোয়ার প্রস্তুতি',
    shariahLabelEn: 'Preparing with Takbir and Talbiyah',
    shariahAnalysisBn: 'হাজীরা মিনায় অবস্থান করেন আর বিশ্বজুড়ে মুসলিমরা জিলহজের অষ্টম দিনে তাকবীর, রোজা ও আরাফার প্রস্তুতি নেয়।',
    shariahAnalysisEn: 'Muslims worldwide recite Takbir and prepare for the pinnacle Day of Arafah.',
    quranRef: {
      verseRef: 'সূরা আল-হাজ ২২:২৭',
      textBn: 'মানুষের মাঝে হজের ঘোষণা দাও, তারা তোমার কাছে আসবে পায়ে হেঁটে ও সর্বপ্রকার কৃশকায় উটের পিঠে চড়ে দূর-দূরান্ত থেকে।',
      textEn: 'Proclaim to the people the Hajj; they will come to you on foot and on every lean camel.',
    },
    hadithRef: {
      source: 'সহীহ বুখারী ১৬৫৩',
      textBn: 'তারউইয়ার দিন হাজীগণ মিনার উদ্দেশ্যে রওনা হয়ে জোহর, আসর, মাগরিব, এশা ও ফজর মিনায় আদায় করেন।',
      textEn: 'On the Day of Tarwiyah, the pilgrims proceeded to Mina and prayed five prayers there.',
    },
  },
  {
    id: 'ar-28',
    calendar: 'ar',
    month: 12,
    day: 9,
    titleBn: '৯ জিলহজ — পবিত্র আরাফার দিন',
    titleEn: '9 Dhul Hijjah — Day of Arafah',
    titleAr: 'يوم عرفة',
    subtitleBn: 'আরাফার রোজায় ২ বছরের গুনাহ মাফ ও ফজর থেকে তাকবীরে তাশরীক শুরু',
    subtitleEn: 'Fasting Arafah expiates 2 years of sins; Takbir al-Tashriq begins at Fajr',
    palette: ['#064e3b', '#047857', '#f59e0b'],
    motif: 'kaaba',
    originBn: 'হজের মূল রুকন "উকুফে আরাফা"র দিন; এদিনে আরাফাতের ময়দানে সূর্যাস্তের পূর্বে লাখো হাজীর দোয়ায় আল্লাহ সবচেয়ে বেশি বান্দাকে জাহান্নাম থেকে মুক্তি দেন।',
    originEn: 'The greatest day of the year, pinnacle of Hajj, when Allah frees countless souls from the Fire.',
    shariahStatus: 'sunnah',
    shariahLabelBn: 'আরাফার রোজা (হাজী ছাড়া) সুন্নাহ ও তাকবীরে তাশরীক ওয়াজিব',
    shariahLabelEn: 'Arafah Fast Expiates 2 Years; Takbir Obligatory After Prayers',
    shariahAnalysisBn: '৯ জিলহজ ফজর থেকে ১৩ জিলহজ আসর পর্যন্ত প্রতি ফরজ নামাজের পর তাকবীরে তাশরীক ("আল্লাহু আকবার আল্লাহু আকবার...") পড়া ওয়াজিব। এবং নন-হাজীদের জন্য আরাফার রোজায় পূর্ববর্তী ও পরবর্তী মোট ২ বছরের গুনাহ মাফ হয়!',
    shariahAnalysisEn: 'Fasting Arafah (for non-pilgrims) expiates sins of the past and coming year; recite Takbir al-Tashriq after every fard salah.',
    quranRef: {
      verseRef: 'সূরা আল-মায়েদা ৫:৩',
      textBn: 'আজ (আরাফার দিনে) আমি তোমাদের জন্য তোমাদের দ্বীনকে পরিপূর্ণ করে দিলাম এবং আমার নিয়ামত সম্পূর্ণ করলাম।',
      textEn: 'This day I have perfected for you your religion and completed My favor upon you.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১১৬২ ও ১৩৪৮',
      textBn: 'আরাফার দিনের রোজার ব্যাপারে আমি আশা করি এটি পূর্বের ১ বছর ও পরের ১ বছরের গুনাহ মাফ করবে। আর আরাফার দিন আল্লাহ সবচেয়ে বেশি বান্দাকে জাহান্নাম থেকে মুক্তি দেন।',
      textEn: 'Fasting the Day of Arafah expiates the sins of the preceding year and the coming year.',
    },
  },
  {
    id: 'ar-29',
    calendar: 'ar',
    month: 12,
    day: 10,
    titleBn: 'পবিত্র ঈদুল আজহা — কোরবানির ঈদ (১০ জিলহজ)',
    titleEn: '10 Dhul Hijjah — Eid al-Adha (Qurbani Eid)',
    titleAr: 'عيد الأضحى المبارك',
    subtitleBn: 'ইবরাহীম (আ.)-এর ত্যাগের আদর্শ, ঈদের সালাত ও হালাল কুরবানি',
    subtitleEn: 'Sacred sacrifice of Prophet Ibrahim (as), Eid prayer, and sharing Qurbani meat',
    palette: ['#064e3b', '#047857', '#d97706'],
    motif: 'qurbani',
    artworkSrc: eidAdhaArt,
    originBn: 'হযরত ইবরাহীম (আ.) ও তাঁর পুত্র ইসমাঈল (আ.)-এর আল্লাহর নির্দেশে সর্বোচ্চ আত্মত্যাগের স্মৃতিতে ইসলামের সর্ববৃহৎ এই কুরবানির ঈদ পালিত হয়।',
    originEn: 'Commemorating Prophet Ibrahim (as) and Ismail’s (as) ultimate submission and divine redemption.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'সামর্থ্যবানের ওপর কুরবানি ওয়াজিব/সুন্নাহ; ঈদের দিন রোজা হারাম',
    shariahLabelEn: 'Qurbani & Eid Prayer Prescribed; Fasting Forbidden',
    shariahAnalysisBn: 'নিসাব পরিমাণ সম্পদের মালিকের ওপর ১০–১২ জিলহজের মধ্যে হালাল পশু (গরু, মহিষ, উট, ছাগল, ভেড়া বা দুম্বা) কুরবানি করা ওয়াজিব। ঈদের নামাজের আগে কুরবানি সহীহ হয় না। গোশত তিন ভাগে (নিজ, আত্মীয় ও গরিব) বণ্টন করা মুস্তাহাব। লোক-দেখানো গর্ব, দামি গরু নিয়ে অহংকার এবং রাস্তাঘাটে রক্ত-বর্জ্য ফেলে পরিবেশ নোংরা করা সম্পূর্ণ নিষেধ।',
    shariahAnalysisEn: 'Offer an unblemished sacrifice after Eid salah; share meat with family and the poor. Showcasing price/pride and leaving waste on public streets are prohibited.',
    quranRef: {
      verseRef: 'সূরা আল-হাজ ২২:৩৭ ও সূরা আল-কাওসার ১০৮:২',
      textBn: 'কুরবানির গোশত বা রক্ত আল্লাহর নিকট পৌঁছে না, বরং পৌঁছে কেবল তোমাদের তাকওয়া। অতএব তোমার রবের উদ্দেশ্যে সালাত পড়ো ও কুরবানি করো।',
      textEn: 'Neither their meat nor their blood reaches Allah, but what reaches Him is piety from you.',
    },
    hadithRef: {
      source: 'জামে তিরমিযী ১৪৯৩ ও ইবনে মাজাহ ৩১২৬',
      textBn: 'কুরবানির দিনে রক্ত প্রবাহিত করার চেয়ে প্রিয় কোনো আমল মানুষের আর নেই; আর কুরবানির পশুর প্রতিটি লোমের বিনিময়ে একটি করে সওয়াব রয়েছে।',
      textEn: 'No deed is dearer to Allah on the Day of Sacrifice than shedding sacrificial blood; every hair brings a reward.',
    },
  },
  {
    id: 'ar-30',
    calendar: 'ar',
    month: 12,
    day: 11,
    titleBn: 'আইয়ামে তাশরিক — খাওয়া, পান ও তাকবীরের দিন (১১–১৩ জিলহজ)',
    titleEn: '11–13 Dhul Hijjah — Days of Tashriq & Joy',
    titleAr: 'أيام التشريق',
    subtitleBn: 'ঈদের পর আরও ২ দিন কুরবানি করার সুযোগ ও রোজা রাখা নিষেধ',
    subtitleEn: 'Days of eating, drinking halal meat, and remembering Allah; fasting forbidden',
    palette: ['#065f46', '#b45309', '#0f172a'],
    motif: 'qurbani',
    artworkSrc: eidAdhaArt,
    originBn: 'ঈদুল আজহার পর ১১, ১২ ও ১৩ জিলহজকে আইয়ামে তাশরিক বলা হয়; হাজীরা এদিনে মিনায় রাত্রিযাপন ও জামারাতে কঙ্কর নিক্ষেপ করেন।',
    originEn: 'The three joyful days following Eid al-Adha when pilgrims stay in Mina.',
    shariahStatus: 'obligatory',
    shariahLabelBn: 'রোজা রাখা হারাম; ১২ জিলহজ সূর্যাস্ত পর্যন্ত কুরবানি ও ১৩ আসর পর্যন্ত তাকবীর',
    shariahLabelEn: 'Fasting Prohibited; Continue Qurbani (till 12th) & Takbir (till 13th Asr)',
    shariahAnalysisBn: '১১ ও ১২ জিলহজ সূর্যাস্তের আগে পর্যন্ত কুরবানি করা যায় এবং ১৩ জিলহজ আসর পর্যন্ত ফরজ নামাজের পর তাকবীরে তাশরীক পড়া ওয়াজিব। এই দিনগুলোতে নফল রোজা রাখা হারাম।',
    shariahAnalysisEn: 'Qurbani remains valid until sunset on 12 Dhul Hijjah; recite Takbir until Asr on 13 Dhul Hijjah; fasting is prohibited on these days.',
    quranRef: {
      verseRef: 'সূরা আল-বাকারা ২:২০৩',
      textBn: 'এবং নির্দিষ্ট দিনগুলোতে (আইয়ামে তাশরিকে) তোমরা আল্লাহকে অধিক স্মরণ (তাকবীর) করো।',
      textEn: 'And remember Allah during the specific numbered days.',
    },
    hadithRef: {
      source: 'সহীহ মুসলিম ১১৪১',
      textBn: 'আইয়ামে তাশরিক হলো খাওয়া, পান করা এবং আল্লাহর জিকির (তাকবীর) করার দিন।',
      textEn: 'The Days of Tashriq are days of eating, drinking, and remembering Allah.',
    },
  },
];


// ==================== src/lib/firebase.ts ====================
const app = initializeApp(firebaseConfig);
export const db: Firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth: Auth = getAuth(app);
export const storage: FirebaseStorage = getStorage(app);

// Keep Admin Firebase Auth session persistent across reloads & browser restarts
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore if browser restricts persistence
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();


// ==================== src/utils/i18n.ts ====================
const EN_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function formatNum(val: number | string, lang: Language): string {
  const s = String(val);
  if (lang === 'en') return s;
  return s.replace(/[0-9]/g, (d) => BN_DIGITS[EN_DIGITS.indexOf(d)] ?? d);
}

export function formatMoney(amount: number, lang: Language): string {
  const rounded = Math.round(amount * 100) / 100;
  const formatted = rounded.toLocaleString('en-IN');
  return lang === 'bn' ? `৳${formatNum(formatted, 'bn')}` : `৳${formatted}`;
}

export const TEXT = {
  bn: {
    appName: 'Hadi Assistant',
    online: 'অনলাইন',
    offline: 'অফলাইন মোড',
    home: 'হোম',
    hisab: 'হাদি হিসাব',
    orders: 'মাই অর্ডার',
    faraez: 'ফারায়েজ',
    books: 'লাইব্রেরি',
    settings: 'সেটিং',
    admin: 'অ্যাডমিন',
    adminPanel: 'অ্যাডমিন কন্ট্রোল সেন্টার',
    support: 'সাপোর্ট',
    notifications: 'নোটিফিকেশন',
    allTools: 'সব টুলস ও ক্যাটাগরি',
    searchPlaceholder: 'টুলস বা ফিচার খুঁজুন...',
    unlockTitle: 'নিরাপত্তা যাচাই',
    useBiometric: 'ফিঙ্গারপ্রিন্ট / বায়োমেট্রিক দিয়ে খুলুন',
    orUsePin: 'অথবা পাসওয়ার্ড / পিন ব্যবহার করুন',
    enterPin: 'পিন / পাসওয়ার্ড লিখুন',
    unlockBtn: 'আনলক করুন',
    wrongPin: 'ভুল পিন! আবার চেষ্টা করুন।',
    cancel: 'বাতিল',
    save: 'সংরক্ষণ করুন',
    delete: 'মুছুন',
    add: 'যোগ করুন',
    copy: 'কপি করুন',
    copied: 'কপি হয়েছে!',
    downloadPdf: 'আসল PDF ডাউনলোড করুন',
    adsActive: 'অ্যাড চালু',
    adsPaused: 'অ্যাড বন্ধ',
    noToolsFound: 'এই ক্যাটাগরি বর্তমানে অ্যাডমিন দ্বারা বন্ধ আছে বা পাওয়া যায়নি।',
  },
  en: {
    appName: 'Hadi Assistant',
    online: 'Online',
    offline: 'Offline Mode',
    home: 'Home',
    hisab: 'Hadi Hisab',
    orders: 'My Orders',
    faraez: 'Faraez',
    books: 'Library',
    settings: 'Settings',
    admin: 'Admin',
    adminPanel: 'Admin Control Center',
    support: 'Support',
    notifications: 'Notifications',
    allTools: 'All Tools & Categories',
    searchPlaceholder: 'Search tools or features...',
    unlockTitle: 'Security Verification',
    useBiometric: 'Unlock with Fingerprint / Biometric',
    orUsePin: 'Or use Password / PIN directly',
    enterPin: 'Enter PIN / Password',
    unlockBtn: 'Unlock',
    wrongPin: 'Incorrect PIN. Please try again.',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    add: 'Add',
    copy: 'Copy',
    copied: 'Copied!',
    downloadPdf: 'Download Real PDF',
    adsActive: 'Ads Active',
    adsPaused: 'Ads Paused',
    noToolsFound: 'No tools found or currently disabled by admin.',
  },
} as const;


// ==================== src/utils/prayerMath.ts ====================
export interface CityCoords {
  id: string;
  bn: string;
  en: string;
  lat: number;
  lng: number;
}

export const BD_CITIES: CityCoords[] = [
  { id: 'dhaka', bn: 'ঢাকা', en: 'Dhaka', lat: 23.8103, lng: 90.4125 },
  { id: 'ctg', bn: 'চট্টগ্রাম', en: 'Chattogram', lat: 22.3569, lng: 91.7832 },
  { id: 'sylhet', bn: 'সিলেট', en: 'Sylhet', lat: 24.8949, lng: 91.8687 },
  { id: 'raj', bn: 'রাজশাহী', en: 'Rajshahi', lat: 24.3745, lng: 88.6042 },
  { id: 'khulna', bn: 'খুলনা', en: 'Khulna', lat: 22.8456, lng: 89.5403 },
  { id: 'barishal', bn: 'বরিশাল', en: 'Barishal', lat: 22.701, lng: 90.3535 },
  { id: 'rangpur', bn: 'রংপুর', en: 'Rangpur', lat: 25.7439, lng: 89.2752 },
  { id: 'mymensingh', bn: 'ময়মনসিংহ', en: 'Mymensingh', lat: 24.7471, lng: 90.4203 },
];

export function computePrayerTimes(date: Date, lat: number, lng: number) {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const tzOffset = -date.getTimezoneOffset() / 60;
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000);

  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma);

  const solarNoonMin = 720 - 4 * lng - eqTime + tzOffset * 60;

  const hourAngleForZenith = (zenithDeg: number) => {
    const cosH =
      (Math.cos(zenithDeg * rad) - Math.sin(lat * rad) * Math.sin(decl)) /
      (Math.cos(lat * rad) * Math.cos(decl));
    const clamped = Math.max(-1, Math.min(1, cosH));
    return Math.acos(clamped) * deg * 4;
  };

  const fajrDelta = hourAngleForZenith(108);
  const sunriseDelta = hourAngleForZenith(90.833);
  const asrAngle = Math.atan(1 / (2 + Math.tan(Math.abs(lat * rad - decl)))) * deg;
  const asrDelta = hourAngleForZenith(90 - asrAngle);
  const ishaDelta = hourAngleForZenith(108);

  const toMin = (m: number) => ((m % 1440) + 1440) % 1440;
  return {
    fajr: toMin(solarNoonMin - fajrDelta),
    sunrise: toMin(solarNoonMin - sunriseDelta),
    dhuhr: toMin(solarNoonMin + 2),
    asr: toMin(solarNoonMin + asrDelta),
    maghrib: toMin(solarNoonMin + sunriseDelta + 2),
    isha: toMin(solarNoonMin + ishaDelta),
  };
}

export function fmtMinutes(minFloat: number, lang: 'bn' | 'en'): string {
  const total = Math.round(minFloat);
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const ampm = h24 >= 12 ? (lang === 'bn' ? 'অপরাহ্ণ' : 'PM') : lang === 'bn' ? 'পূর্বাহ্ণ' : 'AM';
  const h12 = h24 % 12 || 12;
  const str = `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
  return formatNum(str, lang);
}


// ==================== src/utils/dates.ts ====================
const BN_DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const BN_ENG_MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];
const EN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const BONGABDO_MONTHS_BN = [
  'বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন',
  'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র',
];
export const BONGABDO_MONTHS_EN = [
  'Boishakh', 'Jyoishtho', 'Asharh', 'Shrabon', 'Bhadro', 'Ashwin',
  'Kartik', 'Ogrohayon', 'Poush', 'Magh', 'Falgun', 'Choitro',
];

export const HIJRI_MONTHS_BN = [
  'মহররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি',
  'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ',
];
export const HIJRI_MONTHS_EN = [
  'Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Awwal', 'Jumada al-Thani',
  'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah',
];

function isGregorianLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function getBanglaDate(date: Date, lang: Language): { full: string; monthName: string; day: number; month: number; year: number } {
  const gYear = date.getFullYear();
  const pohelaCurrent = new Date(gYear, 3, 14);
  let bYear = gYear - 593;
  let start = pohelaCurrent;
  if (date < pohelaCurrent) {
    bYear -= 1;
    start = new Date(gYear - 1, 3, 14);
  }
  const diffDays = Math.floor(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
      86400000
  );
  const falgunDays = isGregorianLeap(start.getFullYear() + 1) ? 30 : 29;
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30];
  let rem = diffDays;
  let mIdx = 0;
  while (mIdx < 11 && rem >= lengths[mIdx]) {
    rem -= lengths[mIdx];
    mIdx++;
  }
  const bDay = rem + 1;
  const mName = lang === 'bn' ? BONGABDO_MONTHS_BN[mIdx] : BONGABDO_MONTHS_EN[mIdx];
  const full =
    lang === 'bn'
      ? `${formatNum(bDay, 'bn')} ${mName} ${formatNum(bYear, 'bn')}`
      : `${bDay} ${mName} ${bYear}`;
  return { full, monthName: mName, day: bDay, month: mIdx + 1, year: bYear };
}

export function getHijriDate(
  date: Date,
  hijriOffsetDays: number,
  lang: Language,
  afterMaghrib = false
): { full: string; monthName: string; day: number; month: number; year: number } {
  const maghribShift = afterMaghrib ? 1 : 0;
  const adjusted = new Date(date.getTime() + (hijriOffsetDays + maghribShift) * 86400000);

  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(adjusted);
    const day = Number(parts.find((p) => p.type === 'day')?.value || 1);
    const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
    const year = Number(parts.find((p) => p.type === 'year')?.value || 1448);
    if (month >= 1 && month <= 12 && year > 1300) {
      const mName = lang === 'bn' ? HIJRI_MONTHS_BN[month - 1] : HIJRI_MONTHS_EN[month - 1];
      const full =
        lang === 'bn'
          ? `${formatNum(day, 'bn')} ${mName} ${formatNum(year, 'bn')} হি.`
          : `${day} ${mName} ${year} AH`;
      return { full, monthName: mName, day, month, year };
    }
  } catch {
    // Fallback below
  }

  const jd =
    Math.floor(Date.UTC(adjusted.getFullYear(), adjusted.getMonth(), adjusted.getDate()) / 86400000) + 2440588;
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const m = Math.floor((24 * l) / 709);
  const d = l - Math.floor((709 * m) / 24);
  const y = 30 * n + j - 30;
  const mName =
    lang === 'bn'
      ? HIJRI_MONTHS_BN[m - 1] || HIJRI_MONTHS_BN[0]
      : HIJRI_MONTHS_EN[m - 1] || HIJRI_MONTHS_EN[0];
  const full =
    lang === 'bn'
      ? `${formatNum(d, 'bn')} ${mName} ${formatNum(y, 'bn')} হি.`
      : `${d} ${mName} ${y} AH`;
  return { full, monthName: mName, day: d, month: m, year: y };
}

function getMaghribMinutesForDate(date: Date): number {
  const savedCityId =
    typeof localStorage !== 'undefined' ? localStorage.getItem('hadi_prayer_city') || 'dhaka' : 'dhaka';
  const city = BD_CITIES.find((c) => c.id === savedCityId) || BD_CITIES[0];
  const times = computePrayerTimes(date, city.lat, city.lng);
  return times.maghrib;
}

export function getTriDatesForDate(targetDate: Date, hijriOffsetDays: number, lang: Language, forceAfterMaghrib?: boolean) {
  const maghribMin = getMaghribMinutesForDate(targetDate);
  const curMin = targetDate.getHours() * 60 + targetDate.getMinutes();
  const isAfterMaghrib = forceAfterMaghrib !== undefined ? forceAfterMaghrib : curMin >= maghribMin;

  const dayName = lang === 'bn' ? BN_DAYS[targetDate.getDay()] : EN_DAYS[targetDate.getDay()];
  const gDay = targetDate.getDate();
  const gMonthIdx = targetDate.getMonth() + 1;
  const gMonth = lang === 'bn' ? BN_ENG_MONTHS[targetDate.getMonth()] : EN_MONTHS[targetDate.getMonth()];
  const gYear = targetDate.getFullYear();

  const gregorian =
    lang === 'bn'
      ? `${dayName}, ${formatNum(gDay, 'bn')} ${gMonth} ${formatNum(gYear, 'bn')}`
      : `${dayName}, ${gDay} ${gMonth} ${gYear}`;

  const banglaObj = getBanglaDate(targetDate, lang);
  const hijriObj = getHijriDate(targetDate, hijriOffsetDays, lang, isAfterMaghrib);

  return {
    dayName,
    gregorian,
    gregorianDay: gDay,
    gregorianMonth: gMonthIdx,
    gregorianYear: gYear,
    bangla: banglaObj.full,
    banglaMonth: banglaObj.monthName,
    banglaDay: banglaObj.day,
    banglaMonthNum: banglaObj.month,
    banglaYear: banglaObj.year,
    hijri: hijriObj.full,
    hijriMonth: hijriObj.monthName,
    hijriDay: hijriObj.day,
    hijriMonthNum: hijriObj.month,
    hijriYear: hijriObj.year,
    isAfterMaghrib,
    maghribMinutes: maghribMin,
    maghribTimeStr: fmtMinutes(maghribMin, lang),
  };
}

export function getTriDates(dateOffsetDays: number, hijriOffsetDays: number, lang: Language) {
  const now = new Date(Date.now() + dateOffsetDays * 86400000);
  return getTriDatesForDate(now, hijriOffsetDays, lang);
}

/**
 * Computes ALL active scheduled events for the current timestamp (real-time exact 24-hour window):
 * - Bangla & English events start at 12:00 AM (00:00) on their calendar date for 24 hours.
 * - Arabic (Hijri) events start at Maghrib time on the evening that begins that Hijri date (respecting Admin hijriOffsetDays!)
 *   and remain active for exact 24 hours until the next Maghrib.
 * - Multiple events matching the same active window all return together so they cycle in the broadcast banner.
 */
export function getActiveScheduledEvents(
  nowMs: number,
  dateOffsetDays: number,
  hijriOffsetDays: number,
  lang: Language
): ScheduledEventItem[] {
  const ref = new Date(nowMs + dateOffsetDays * 86400000);
  const maghribMin = getMaghribMinutesForDate(ref);
  const curMin = ref.getHours() * 60 + ref.getMinutes();
  const isAfterMaghrib = curMin >= maghribMin;

  const banglaNow = getBanglaDate(ref, lang);
  const gMonth = ref.getMonth() + 1;
  const gDay = ref.getDate();

  // Because Hijri calendar days begin at Maghrib and run for 24h until the next Maghrib,
  // `getHijriDate(ref, hijriOffsetDays, lang, isAfterMaghrib)` represents the EXACT active Hijri date
  // for the entire 24-hour Maghrib-to-Maghrib window!
  const activeHijri = getHijriDate(ref, hijriOffsetDays, lang, isAfterMaghrib);

  const active: ScheduledEventItem[] = [];
  for (const ev of EVENTS_90) {
    if (ev.calendar === 'en' && ev.month === gMonth && ev.day === gDay) {
      active.push(ev);
    } else if (ev.calendar === 'bn' && ev.month === banglaNow.month && ev.day === banglaNow.day) {
      active.push(ev);
    } else if (ev.calendar === 'ar' && ev.month === activeHijri.month && ev.day === activeHijri.day) {
      active.push(ev);
    }
  }
  return active;
}

/**
 * Returns all events associated with a specific Gregorian date (for the interactive Settings Calendar view).
 * Includes daytime & evening-after-Maghrib Hijri matches for that calendar square.
 */
export function getEventsForGregorianDay(
  date: Date,
  hijriOffsetDays: number,
  lang: Language
): ScheduledEventItem[] {
  const gMonth = date.getMonth() + 1;
  const gDay = date.getDate();
  const bn = getBanglaDate(date, lang);
  const hijriDaytime = getHijriDate(date, hijriOffsetDays, lang, false);
  const hijriEvening = getHijriDate(date, hijriOffsetDays, lang, true);

  const seen = new Set<string>();
  const matched: ScheduledEventItem[] = [];
  for (const ev of EVENTS_90) {
    let hit = false;
    if (ev.calendar === 'en' && ev.month === gMonth && ev.day === gDay) hit = true;
    if (ev.calendar === 'bn' && ev.month === bn.month && ev.day === bn.day) hit = true;
    if (
      ev.calendar === 'ar' &&
      ((ev.month === hijriDaytime.month && ev.day === hijriDaytime.day) ||
        (ev.month === hijriEvening.month && ev.day === hijriEvening.day))
    ) {
      hit = true;
    }
    if (hit && !seen.has(ev.id)) {
      seen.add(ev.id);
      matched.push(ev);
    }
  }
  return matched;
}


// ==================== src/utils/faraezEngine.ts ====================
export interface HeirCounts {
  husband: number;
  wife: number;
  son: number;
  daughter: number;
  sonsSon: number;
  sonsDaughter: number;
  father: number;
  mother: number;
  grandfather: number;
  paternalGrandmother: number;
  maternalGrandmother: number;
  fullBrother: number;
  fullSister: number;
  maternalBrother: number;
  maternalSister: number;
  paternalBrother: number;
  paternalSister: number;
  fullNephew: number;
  fullUncle: number;
  fullCousin: number;
  // Step / Non-heir relations (explicitly checked for Islamic Siraji Faraez accuracy)
  stepFather: number;
  stepMother: number;
  stepGrandmother: number;
  stepSon: number;
  stepDaughter: number;
}

export const INITIAL_HEIRS: HeirCounts = {
  husband: 0,
  wife: 0,
  son: 0,
  daughter: 0,
  sonsSon: 0,
  sonsDaughter: 0,
  father: 0,
  mother: 0,
  grandfather: 0,
  paternalGrandmother: 0,
  maternalGrandmother: 0,
  fullBrother: 0,
  fullSister: 0,
  maternalBrother: 0,
  maternalSister: 0,
  paternalBrother: 0,
  paternalSister: 0,
  fullNephew: 0,
  fullUncle: 0,
  fullCousin: 0,
  stepFather: 0,
  stepMother: 0,
  stepGrandmother: 0,
  stepSon: 0,
  stepDaughter: 0,
};

export interface HeirResultRow {
  key: keyof HeirCounts;
  nameBn: string;
  nameEn: string;
  count: number;
  category: 'যাবিল ফুরুয' | 'আসাবা' | 'যাবিল ফুরুয + আসাবা' | 'মাহজুব (বঞ্চিত)';
  categoryEn: 'Zabil Furuz' | 'Asaba' | 'Furuz + Asaba' | 'Mahjub (Blocked)';
  fractionLabel: string;
  totalRatio: number; // 0..1
  perHeadRatio: number;
  reasonBn: string;
  reasonEn: string;
}

export interface FaraezResult {
  rows: HeirResultRow[];
  blockedRows: HeirResultRow[];
  adjustmentNoteBn: string;
  adjustmentNoteEn: string;
  awlApplied: boolean;
  raddApplied: boolean;
  warningBn?: string;
  warningEn?: string;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a), y = Math.abs(b);
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatFraction(num: number): string {
  if (num <= 0) return '০';
  // Check common denominators up to 720
  const dens = [2, 3, 4, 6, 8, 9, 12, 16, 18, 24, 27, 32, 36, 48, 72, 96, 144, 216];
  for (const d of dens) {
    const n = Math.round(num * d);
    if (Math.abs(n / d - num) < 1e-6) {
      const g = gcd(n, d);
      return `${n / g}/${d / g}`;
    }
  }
  return `${(num * 100).toFixed(2)}%`;
}

export function calculateSirajiFaraez(h: HeirCounts): FaraezResult {
  const rows: HeirResultRow[] = [];
  const blockedRows: HeirResultRow[] = [];

  if (h.husband > 0 && h.wife > 0) {
    return {
      rows: [],
      blockedRows: [],
      adjustmentNoteBn: '',
      adjustmentNoteEn: '',
      awlApplied: false,
      raddApplied: false,
      warningBn: 'স্বামী এবং স্ত্রী একসাথে জীবিত ওয়ারিশ হতে পারেন না—অনুগ্রহ করে যেকোনো একটি ০ রাখুন।',
      warningEn: 'Husband and Wife cannot both be heirs simultaneously — please set one to 0.',
    };
  }

  const hasSon = h.son > 0;
  const hasDaughter = h.daughter > 0;
  const hasSonsSon = h.sonsSon > 0;
  const hasSonsDaughter = h.sonsDaughter > 0;
  const hasMaleDesc = hasSon || hasSonsSon;
  const hasAnyDesc = hasSon || hasDaughter || hasSonsSon || hasSonsDaughter;
  const hasFather = h.father > 0;
  const hasMother = h.mother > 0;
  const hasGrandfather = h.grandfather > 0 && !hasFather;

  const totalSiblings =
    h.fullBrother + h.fullSister + h.maternalBrother + h.maternalSister + h.paternalBrother + h.paternalSister;

  // Track Furuz allocations
  type Alloc = {
    key: keyof HeirCounts;
    nameBn: string;
    nameEn: string;
    count: number;
    furuzRatio: number;
    asabaRatio: number;
    furuzLabel: string;
    reasonBn: string;
    reasonEn: string;
    isSpouse?: boolean;
  };

  const active: Record<string, Alloc> = {};
  const addBlocked = (
    key: keyof HeirCounts,
    nameBn: string,
    nameEn: string,
    count: number,
    reasonBn: string,
    reasonEn: string
  ) => {
    if (count <= 0) return;
    blockedRows.push({
      key,
      nameBn,
      nameEn,
      count,
      category: 'মাহজুব (বঞ্চিত)',
      categoryEn: 'Mahjub (Blocked)',
      fractionLabel: '০',
      totalRatio: 0,
      perHeadRatio: 0,
      reasonBn,
      reasonEn,
    });
  };

  // Step relations (Non-heirs under Islamic Siraji Sharia — shown explicitly in blocked/non-heir summary)
  if (h.stepFather > 0) {
    addBlocked(
      'stepFather',
      'সৎ বাবা (মায়ের অন্য স্বামী)',
      'Step-Father',
      h.stepFather,
      'শরয়ী ওয়ারিশ নন — কেবল জন্মদাতা আসল পিতা ওয়ারিশ হন',
      'Non-heir in Sharia — only biological father inherits'
    );
  }
  if (h.stepMother > 0) {
    addBlocked(
      'stepMother',
      'সৎ মা (বাবার অন্য স্ত্রী)',
      'Step-Mother',
      h.stepMother,
      'সন্তানের সম্পদে সৎ মা ওয়ারিশ নন (বাবার সম্পদ ভাগ হলে "স্ত্রী ১–৪" ঘরে ধরুন)',
      'Non-heir to step-child (for father’s estate, enter surviving co-wives under Wife 1–4)'
    );
  }
  if (h.stepGrandmother > 0) {
    addBlocked(
      'stepGrandmother',
      'সৎ দাদি (দাদার অন্য স্ত্রী)',
      'Step-Grandmother',
      h.stepGrandmother,
      'শরয়ী ওয়ারিশ নন — কেবল আসল দাদি (সহীহা) বা নানি অংশ পান',
      'Non-heir in Sharia — only true paternal/maternal grandmother qualifies'
    );
  }
  if (h.stepSon > 0) {
    addBlocked(
      'stepSon',
      'সৎ ছেলে (আগের ঘরের সন্তান)',
      'Step-Son',
      h.stepSon,
      'রক্তের সন্তান না হওয়ায় শরয়ী উত্তরাধিকারী নন (গায়রে ওয়ারিশ)',
      'Non-heir — step-children do not inherit without blood lineage'
    );
  }
  if (h.stepDaughter > 0) {
    addBlocked(
      'stepDaughter',
      'সৎ মেয়ে (আগের ঘরের সন্তান)',
      'Step-Daughter',
      h.stepDaughter,
      'রক্তের সন্তান না হওয়ায় শরয়ী উত্তরাধিকারী নন (গায়রে ওয়ারিশ)',
      'Non-heir — step-children do not inherit without blood lineage'
    );
  }

  // 1. Spouse
  if (h.husband > 0) {
    const r = hasAnyDesc ? 1 / 4 : 1 / 2;
    active.husband = {
      key: 'husband',
      nameBn: 'স্বামী',
      nameEn: 'Husband',
      count: 1,
      furuzRatio: r,
      asabaRatio: 0,
      furuzLabel: hasAnyDesc ? '১/৪' : '১/২',
      reasonBn: hasAnyDesc ? 'সন্তান/পৌত্র-পৌত্রী থাকায় ১/৪ অংশ' : 'কোনো সন্তান না থাকায় ১/২ অংশ',
      reasonEn: hasAnyDesc ? '1/4 due to presence of descendants' : '1/2 due to no descendants',
      isSpouse: true,
    };
  }
  if (h.wife > 0) {
    const c = Math.min(4, h.wife);
    const r = hasAnyDesc ? 1 / 8 : 1 / 4;
    active.wife = {
      key: 'wife',
      nameBn: c > 1 ? 'স্ত্রীগণ (আসল ও সৎ মা সমান)' : 'স্ত্রী',
      nameEn: c > 1 ? 'Wives (Co-wives equal)' : 'Wife',
      count: c,
      furuzRatio: r,
      asabaRatio: 0,
      furuzLabel: hasAnyDesc ? '১/৮' : '১/৪',
      reasonBn: hasAnyDesc ? 'সন্তান থাকায় ১/৮ অংশ (জীবিত সকল স্ত্রীর মাঝে সমান বণ্টন)' : 'সন্তান না থাকায় ১/৪ অংশ (সকল স্ত্রীর মাঝে সমান বণ্টন)',
      reasonEn: hasAnyDesc ? '1/8 shared equally among surviving wives' : '1/4 shared equally among surviving wives',
      isSpouse: true,
    };
  }

  // 2. Father & Grandfather
  if (hasFather) {
    if (hasMaleDesc) {
      active.father = {
        key: 'father',
        nameBn: 'আসল বাবা',
        nameEn: 'Biological Father',
        count: 1,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬',
        reasonBn: 'পুত্র বা পৌত্র থাকায় নির্ধারিত ১/৬ অংশ',
        reasonEn: 'Fixed 1/6 due to male descendant',
      };
    } else if (hasDaughter || hasSonsDaughter) {
      active.father = {
        key: 'father',
        nameBn: 'আসল বাবা',
        nameEn: 'Biological Father',
        count: 1,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬ + আসাবা',
        reasonBn: 'কন্যা থাকায় ১/৬ এবং অবশিষ্ট আসাবা অংশ',
        reasonEn: '1/6 plus residue as Asaba',
      };
    } else {
      active.father = {
        key: 'father',
        nameBn: 'আসল বাবা',
        nameEn: 'Biological Father',
        count: 1,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'সন্তান না থাকায় অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Sole residuary (Asaba) with no descendants',
      };
    }
  }
  if (h.grandfather > 0) {
    if (hasFather) {
      addBlocked('grandfather', 'দাদা (সহীহ)', 'Grandfather', h.grandfather, 'বাবা জীবিত থাকায় মাহজুব', 'Blocked by Father');
    } else if (hasMaleDesc) {
      active.grandfather = {
        key: 'grandfather',
        nameBn: 'দাদা (সহীহ)',
        nameEn: 'Grandfather',
        count: 1,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬',
        reasonBn: 'পুত্র/পৌত্র থাকায় ১/৬ অংশ',
        reasonEn: 'Fixed 1/6 due to male descendant',
      };
    } else {
      active.grandfather = {
        key: 'grandfather',
        nameBn: 'দাদা (সহীহ)',
        nameEn: 'Grandfather',
        count: 1,
        furuzRatio: hasAnyDesc ? 1 / 6 : 0,
        asabaRatio: 0,
        furuzLabel: hasAnyDesc ? '১/৬ + আসাবা' : 'আসাবা',
        reasonBn: hasAnyDesc ? 'কন্যা থাকায় ১/৬ + আসাবা' : 'বাবা না থাকায় আসাবা',
        reasonEn: hasAnyDesc ? '1/6 + Asaba' : 'Asaba in absence of Father',
      };
    }
  }

  // 3. Mother (including Umariyyatayn)
  if (hasMother) {
    const isUmariyyatayn =
      (h.husband > 0 || h.wife > 0) &&
      hasFather &&
      !hasAnyDesc &&
      totalSiblings === 0;
    if (isUmariyyatayn) {
      const spouseShare = h.husband > 0 ? 1 / 2 : 1 / 4;
      const rem = 1 - spouseShare;
      active.mother = {
        key: 'mother',
        nameBn: 'আসল মা',
        nameEn: 'Biological Mother',
        count: 1,
        furuzRatio: rem / 3,
        asabaRatio: 0,
        furuzLabel: `অবশিষ্টের ১/৩ (${formatFraction(rem / 3)})`,
        reasonBn: 'উমারিয়্যাতাইন মাসআলা অনুযায়ী অবশিষ্টের ১/৩ অংশ',
        reasonEn: 'Umariyyatayn case: 1/3 of remainder after spouse',
      };
    } else if (hasAnyDesc || totalSiblings >= 2) {
      active.mother = {
        key: 'mother',
        nameBn: 'আসল মা',
        nameEn: 'Biological Mother',
        count: 1,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬',
        reasonBn: 'সন্তান অথবা ২+ ভাই-বোন থাকায় ১/৬ অংশ',
        reasonEn: '1/6 due to descendants or 2+ siblings',
      };
    } else {
      active.mother = {
        key: 'mother',
        nameBn: 'আসল মা',
        nameEn: 'Biological Mother',
        count: 1,
        furuzRatio: 1 / 3,
        asabaRatio: 0,
        furuzLabel: '১/৩',
        reasonBn: 'সন্তান ও একাধিক ভাই-বোন না থাকায় ১/৩ অংশ',
        reasonEn: '1/3 with no descendants and <2 siblings',
      };
    }
  }

  // 4. Grandmothers (Dadi / Nani)
  const dadiAllowed = h.paternalGrandmother > 0 && !hasMother && !hasFather;
  const naniAllowed = h.maternalGrandmother > 0 && !hasMother;
  if (h.paternalGrandmother > 0 && !dadiAllowed) {
    addBlocked(
      'paternalGrandmother',
      'দাদি (সহীহা)',
      'Paternal Grandmother',
      h.paternalGrandmother,
      hasMother ? 'মা থাকায় মাহজুব' : 'বাবা থাকায় মাহজুব',
      hasMother ? 'Blocked by Mother' : 'Blocked by Father'
    );
  }
  if (h.maternalGrandmother > 0 && !naniAllowed) {
    addBlocked(
      'maternalGrandmother',
      'নানি (সহীহা)',
      'Maternal Grandmother',
      h.maternalGrandmother,
      'মা থাকায় মাহজুব',
      'Blocked by Mother'
    );
  }
  if (dadiAllowed && naniAllowed) {
    active.paternalGrandmother = {
      key: 'paternalGrandmother',
      nameBn: 'দাদি (সহীহা)',
      nameEn: 'Paternal Grandmother',
      count: h.paternalGrandmother,
      furuzRatio: 1 / 12,
      asabaRatio: 0,
      furuzLabel: '১/১২ (১/৬ অংশীদার)',
      reasonBn: 'নানির সাথে ১/৬ অংশে সমান অংশীদার',
      reasonEn: 'Shares 1/6 equally with Maternal Grandmother',
    };
    active.maternalGrandmother = {
      key: 'maternalGrandmother',
      nameBn: 'নানি (সহীহা)',
      nameEn: 'Maternal Grandmother',
      count: h.maternalGrandmother,
      furuzRatio: 1 / 12,
      asabaRatio: 0,
      furuzLabel: '১/১২ (১/৬ অংশীদার)',
      reasonBn: 'দাদির সাথে ১/৬ অংশে সমান অংশীদার',
      reasonEn: 'Shares 1/6 equally with Paternal Grandmother',
    };
  } else if (dadiAllowed) {
    active.paternalGrandmother = {
      key: 'paternalGrandmother',
      nameBn: 'দাদি (সহীহা)',
      nameEn: 'Paternal Grandmother',
      count: h.paternalGrandmother,
      furuzRatio: 1 / 6,
      asabaRatio: 0,
      furuzLabel: '১/৬',
      reasonBn: 'মা ও বাবা না থাকায় ১/৬ অংশ',
      reasonEn: '1/6 in absence of Mother and Father',
    };
  } else if (naniAllowed) {
    active.maternalGrandmother = {
      key: 'maternalGrandmother',
      nameBn: 'নানি (সহীহা)',
      nameEn: 'Maternal Grandmother',
      count: h.maternalGrandmother,
      furuzRatio: 1 / 6,
      asabaRatio: 0,
      furuzLabel: '১/৬',
      reasonBn: 'মা না থাকায় ১/৬ অংশ',
      reasonEn: '1/6 in absence of Mother',
    };
  }

  // 5. Descendants
  if (hasSon) {
    active.son = {
      key: 'son',
      nameBn: 'ছেলে',
      nameEn: 'Son',
      count: h.son,
      furuzRatio: 0,
      asabaRatio: 0,
      furuzLabel: 'আসাবা',
      reasonBn: 'প্রধান আসাবা (কন্যার দ্বিগুণ হারে)',
      reasonEn: 'Primary Asaba (2:1 with daughters)',
    };
    if (hasDaughter) {
      active.daughter = {
        key: 'daughter',
        nameBn: 'মেয়ে',
        nameEn: 'Daughter',
        count: h.daughter,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা (ছেলের সাথে)',
        reasonBn: 'ছেলের সাথে আসাবা বিল গায়র (২:১)',
        reasonEn: 'Asaba with Son (2:1 ratio)',
      };
    }
  } else if (hasDaughter) {
    const r = h.daughter === 1 ? 1 / 2 : 2 / 3;
    active.daughter = {
      key: 'daughter',
      nameBn: 'মেয়ে',
      nameEn: 'Daughter',
      count: h.daughter,
      furuzRatio: r,
      asabaRatio: 0,
      furuzLabel: h.daughter === 1 ? '১/২' : '২/৩',
      reasonBn: h.daughter === 1 ? 'একজন মেয়ে ও ছেলে না থাকায় ১/২' : 'একাধিক মেয়ে ও ছেলে না থাকায় ২/৩',
      reasonEn: h.daughter === 1 ? '1/2 for sole daughter' : '2/3 shared for 2+ daughters',
    };
  }

  // Son's Son & Son's Daughter
  if (h.sonsSon > 0) {
    if (hasSon) {
      addBlocked('sonsSon', 'ছেলের ছেলে (পৌত্র)', "Son's Son", h.sonsSon, 'ছেলে থাকায় মাহজুব', 'Blocked by Son');
    } else {
      active.sonsSon = {
        key: 'sonsSon',
        nameBn: 'ছেলের ছেলে (পৌত্র)',
        nameEn: "Son's Son",
        count: h.sonsSon,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'ছেলে না থাকায় আসাবা',
        reasonEn: 'Asaba in absence of Son',
      };
    }
  }
  if (h.sonsDaughter > 0) {
    if (hasSon) {
      addBlocked('sonsDaughter', 'ছেলের মেয়ে (পৌত্রী)', "Son's Daughter", h.sonsDaughter, 'ছেলে থাকায় মাহজুব', 'Blocked by Son');
    } else if (hasSonsSon) {
      active.sonsDaughter = {
        key: 'sonsDaughter',
        nameBn: 'ছেলের মেয়ে (পৌত্রী)',
        nameEn: "Son's Daughter",
        count: h.sonsDaughter,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা (পৌত্রের সাথে)',
        reasonBn: 'পৌত্রের সাথে আসাবা বিল গায়র (২:১)',
        reasonEn: "Asaba with Son's Son (2:1)",
      };
    } else if (h.daughter >= 2) {
      addBlocked('sonsDaughter', 'ছেলের মেয়ে (পৌত্রী)', "Son's Daughter", h.sonsDaughter, '২ বা ততোধিক মেয়ে থাকায় ২/৩ পূর্ণ হয়েছে', 'Blocked by 2+ daughters');
    } else if (h.daughter === 1) {
      active.sonsDaughter = {
        key: 'sonsDaughter',
        nameBn: 'ছেলের মেয়ে (পৌত্রী)',
        nameEn: "Son's Daughter",
        count: h.sonsDaughter,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬',
        reasonBn: '১ জন মেয়ের সাথে ২/৩ পূর্ণ করতে ১/৬ অংশ',
        reasonEn: '1/6 to complete 2/3 alongside 1 daughter',
      };
    } else {
      const r = h.sonsDaughter === 1 ? 1 / 2 : 2 / 3;
      active.sonsDaughter = {
        key: 'sonsDaughter',
        nameBn: 'ছেলের মেয়ে (পৌত্রী)',
        nameEn: "Son's Daughter",
        count: h.sonsDaughter,
        furuzRatio: r,
        asabaRatio: 0,
        furuzLabel: h.sonsDaughter === 1 ? '১/২' : '২/৩',
        reasonBn: h.sonsDaughter === 1 ? '১ জন পৌত্রী থাকায় ১/২ অংশ' : 'একাধিক পৌত্রী থাকায় ২/৩ অংশ',
        reasonEn: h.sonsDaughter === 1 ? '1/2 for sole granddaughter' : '2/3 for 2+ granddaughters',
      };
    }
  }

  // 6. Siblings & Extended Agnatic Heirs
  const blockedByAscOrMaleDesc = hasMaleDesc || hasFather || hasGrandfather;
  const blockReasonAsc = hasMaleDesc
    ? 'পুত্র/পৌত্র থাকায় মাহজুব'
    : hasFather
      ? 'বাবা থাকায় মাহজুব'
      : 'দাদা (সহীহ) থাকায় মাহজুব';
  const blockReasonAscEn = hasMaleDesc ? 'Blocked by male descendant' : hasFather ? 'Blocked by Father' : 'Blocked by Grandfather';

  // Maternal siblings (blocked by ANY descendant or Father/Grandfather)
  const matBlocked = hasAnyDesc || hasFather || hasGrandfather;
  const matCount = h.maternalBrother + h.maternalSister;
  if (matCount > 0) {
    if (matBlocked) {
      const rBn = hasAnyDesc ? 'সন্তান/পৌত্র-পৌত্রী থাকায় মাহজুব' : blockReasonAsc;
      const rEn = hasAnyDesc ? 'Blocked by descendant' : blockReasonAscEn;
      addBlocked('maternalBrother', 'বৈপিত্রেয় ভাই', 'Maternal Brother', h.maternalBrother, rBn, rEn);
      addBlocked('maternalSister', 'বৈপিত্রেয় বোন', 'Maternal Sister', h.maternalSister, rBn, rEn);
    } else {
      const totalR = matCount === 1 ? 1 / 6 : 1 / 3;
      if (h.maternalBrother > 0) {
        const share = totalR * (h.maternalBrother / matCount);
        active.maternalBrother = {
          key: 'maternalBrother',
          nameBn: 'বৈপিত্রেয় ভাই',
          nameEn: 'Maternal Brother',
          count: h.maternalBrother,
          furuzRatio: share,
          asabaRatio: 0,
          furuzLabel: formatFraction(share),
          reasonBn: matCount === 1 ? 'একজন হওয়ায় ১/৬ অংশ' : 'একাধিক হওয়ায় ১/৩ অংশে সমান ভাগ',
          reasonEn: matCount === 1 ? '1/6 as sole maternal sibling' : 'Equal share in 1/3',
        };
      }
      if (h.maternalSister > 0) {
        const share = totalR * (h.maternalSister / matCount);
        active.maternalSister = {
          key: 'maternalSister',
          nameBn: 'বৈপিত্রেয় বোন',
          nameEn: 'Maternal Sister',
          count: h.maternalSister,
          furuzRatio: share,
          asabaRatio: 0,
          furuzLabel: formatFraction(share),
          reasonBn: matCount === 1 ? 'একজন হওয়ায় ১/৬ অংশ' : 'একাধিক হওয়ায় ১/৩ অংশে সমান ভাগ',
          reasonEn: matCount === 1 ? '1/6 as sole maternal sibling' : 'Equal share in 1/3',
        };
      }
    }
  }

  // Full siblings
  const hasFemaleDesc = hasDaughter || hasSonsDaughter;
  if (h.fullBrother > 0) {
    if (blockedByAscOrMaleDesc) {
      addBlocked('fullBrother', 'আপন ভাই', 'Full Brother', h.fullBrother, blockReasonAsc, blockReasonAscEn);
    } else {
      active.fullBrother = {
        key: 'fullBrother',
        nameBn: 'আপন ভাই',
        nameEn: 'Full Brother',
        count: h.fullBrother,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Residuary (Asaba)',
      };
    }
  }
  const fullSisAsabaMaalGhayr = !blockedByAscOrMaleDesc && h.fullBrother === 0 && h.fullSister > 0 && hasFemaleDesc;
  if (h.fullSister > 0) {
    if (blockedByAscOrMaleDesc) {
      addBlocked('fullSister', 'আপন বোন', 'Full Sister', h.fullSister, blockReasonAsc, blockReasonAscEn);
    } else if (h.fullBrother > 0) {
      active.fullSister = {
        key: 'fullSister',
        nameBn: 'আপন বোন',
        nameEn: 'Full Sister',
        count: h.fullSister,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা (ভাইয়ের সাথে)',
        reasonBn: 'আপন ভাইয়ের সাথে আসাবা (২:১)',
        reasonEn: 'Asaba with Full Brother (2:1)',
      };
    } else if (hasFemaleDesc) {
      active.fullSister = {
        key: 'fullSister',
        nameBn: 'আপন বোন',
        nameEn: 'Full Sister',
        count: h.fullSister,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা মাআল গায়র',
        reasonBn: 'কন্যা/পৌত্রী থাকায় অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Asaba ma’al ghayr alongside daughter',
      };
    } else {
      const r = h.fullSister === 1 ? 1 / 2 : 2 / 3;
      active.fullSister = {
        key: 'fullSister',
        nameBn: 'আপন বোন',
        nameEn: 'Full Sister',
        count: h.fullSister,
        furuzRatio: r,
        asabaRatio: 0,
        furuzLabel: h.fullSister === 1 ? '১/২' : '২/৩',
        reasonBn: h.fullSister === 1 ? 'একজন আপন বোন থাকায় ১/২' : 'একাধিক আপন বোন থাকায় ২/৩',
        reasonEn: h.fullSister === 1 ? '1/2 for sole full sister' : '2/3 for 2+ full sisters',
      };
    }
  }

  // Paternal Half Siblings
  const patSibBlockedByFull = (!blockedByAscOrMaleDesc && (h.fullBrother > 0 || fullSisAsabaMaalGhayr));
  const patSibReasonBn = blockedByAscOrMaleDesc
    ? blockReasonAsc
    : h.fullBrother > 0
      ? 'আপন ভাই থাকায় মাহজুব'
      : 'আপন বোন আসাবা হওয়ায় মাহজুব';
  const patSibReasonEn = blockedByAscOrMaleDesc
    ? blockReasonAscEn
    : h.fullBrother > 0
      ? 'Blocked by Full Brother'
      : 'Blocked by Full Sister (Asaba)';

  if (h.paternalBrother > 0) {
    if (blockedByAscOrMaleDesc || patSibBlockedByFull) {
      addBlocked('paternalBrother', 'বৈমাত্রেয় ভাই', 'Paternal Half-Brother', h.paternalBrother, patSibReasonBn, patSibReasonEn);
    } else {
      active.paternalBrother = {
        key: 'paternalBrother',
        nameBn: 'বৈমাত্রেয় ভাই',
        nameEn: 'Paternal Half-Brother',
        count: h.paternalBrother,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Residuary (Asaba)',
      };
    }
  }

  const patSisAsabaMaalGhayr =
    !blockedByAscOrMaleDesc && !patSibBlockedByFull && h.paternalBrother === 0 && h.paternalSister > 0 && hasFemaleDesc;

  if (h.paternalSister > 0) {
    if (blockedByAscOrMaleDesc || patSibBlockedByFull) {
      addBlocked('paternalSister', 'বৈমাত্রেয় বোন', 'Paternal Half-Sister', h.paternalSister, patSibReasonBn, patSibReasonEn);
    } else if (h.paternalBrother > 0) {
      active.paternalSister = {
        key: 'paternalSister',
        nameBn: 'বৈমাত্রেয় বোন',
        nameEn: 'Paternal Half-Sister',
        count: h.paternalSister,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা (ভাইয়ের সাথে)',
        reasonBn: 'বৈমাত্রেয় ভাইয়ের সাথে আসাবা (২:১)',
        reasonEn: 'Asaba with Paternal Half-Brother',
      };
    } else if (h.fullSister >= 2) {
      addBlocked(
        'paternalSister',
        'বৈমাত্রেয় বোন',
        'Paternal Half-Sister',
        h.paternalSister,
        '২ বা ততোধিক আপন বোন ২/৩ পাওয়ায় মাহজুব',
        'Blocked by 2+ Full Sisters'
      );
    } else if (h.fullSister === 1) {
      active.paternalSister = {
        key: 'paternalSister',
        nameBn: 'বৈমাত্রেয় বোন',
        nameEn: 'Paternal Half-Sister',
        count: h.paternalSister,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬',
        reasonBn: '১ জন আপন বোনের সাথে ২/৩ পূর্ণ করতে ১/৬',
        reasonEn: '1/6 to complete 2/3 with 1 Full Sister',
      };
    } else if (hasFemaleDesc) {
      active.paternalSister = {
        key: 'paternalSister',
        nameBn: 'বৈমাত্রেয় বোন',
        nameEn: 'Paternal Half-Sister',
        count: h.paternalSister,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা মাআল গায়র',
        reasonBn: 'কন্যা থাকায় অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Asaba ma’al ghayr with daughter',
      };
    } else {
      const r = h.paternalSister === 1 ? 1 / 2 : 2 / 3;
      active.paternalSister = {
        key: 'paternalSister',
        nameBn: 'বৈমাত্রেয় বোন',
        nameEn: 'Paternal Half-Sister',
        count: h.paternalSister,
        furuzRatio: r,
        asabaRatio: 0,
        furuzLabel: h.paternalSister === 1 ? '১/২' : '২/৩',
        reasonBn: h.paternalSister === 1 ? '১ জন বৈমাত্রেয় বোন থাকায় ১/২' : 'একাধিক বৈমাত্রেয় বোন থাকায় ২/৩',
        reasonEn: h.paternalSister === 1 ? '1/2 for sole paternal sister' : '2/3 for 2+ paternal sisters',
      };
    }
  }

  // Distant Asaba: Nephew, Uncle, Cousin
  const anyBrotherOrSisAsaba =
    (!blockedByAscOrMaleDesc && (h.fullBrother > 0 || fullSisAsabaMaalGhayr || h.paternalBrother > 0 || patSisAsabaMaalGhayr));

  if (h.fullNephew > 0) {
    if (blockedByAscOrMaleDesc || anyBrotherOrSisAsaba) {
      addBlocked('fullNephew', 'আপন ভাইয়ের ছেলে', "Full Brother's Son", h.fullNephew, 'নিকটবর্তী আসাবা থাকায় মাহজুব', 'Blocked by closer Asaba');
    } else {
      active.fullNephew = {
        key: 'fullNephew',
        nameBn: 'আপন ভাইয়ের ছেলে',
        nameEn: "Full Brother's Son",
        count: h.fullNephew,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'নিকটতম আসাবা হিসেবে অবশিষ্টভোগী',
        reasonEn: 'Residuary (Asaba)',
      };
    }
  }
  const hasNephew = !blockedByAscOrMaleDesc && !anyBrotherOrSisAsaba && h.fullNephew > 0;
  if (h.fullUncle > 0) {
    if (blockedByAscOrMaleDesc || anyBrotherOrSisAsaba || hasNephew) {
      addBlocked('fullUncle', 'আপন চাচা', 'Full Paternal Uncle', h.fullUncle, 'নিকটবর্তী আসাবা থাকায় মাহজুব', 'Blocked by closer Asaba');
    } else {
      active.fullUncle = {
        key: 'fullUncle',
        nameBn: 'আপন চাচা',
        nameEn: 'Full Paternal Uncle',
        count: h.fullUncle,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'নিকটতম আসাবা হিসেবে অবশিষ্টভোগী',
        reasonEn: 'Residuary (Asaba)',
      };
    }
  }
  const hasUncle = !blockedByAscOrMaleDesc && !anyBrotherOrSisAsaba && !hasNephew && h.fullUncle > 0;
  if (h.fullCousin > 0) {
    if (blockedByAscOrMaleDesc || anyBrotherOrSisAsaba || hasNephew || hasUncle) {
      addBlocked('fullCousin', 'চাচাতো ভাই', 'Paternal Cousin', h.fullCousin, 'নিকটবর্তী আসাবা থাকায় মাহজুব', 'Blocked by closer Asaba');
    } else {
      active.fullCousin = {
        key: 'fullCousin',
        nameBn: 'চাচাতো ভাই',
        nameEn: 'Paternal Cousin',
        count: h.fullCousin,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Residuary (Asaba)',
      };
    }
  }

  // Sum Furuz
  const allocList = Object.values(active);
  const totalFuruz = allocList.reduce((sum, a) => sum + a.furuzRatio, 0);

  let awlApplied = false;
  let raddApplied = false;

  // Determine Asaba group
  const hasAsabaInActive =
    !!active.son ||
    !!active.sonsSon ||
    (!!active.father && !hasMaleDesc) ||
    (!!active.grandfather && !hasMaleDesc) ||
    !!active.fullBrother ||
    fullSisAsabaMaalGhayr ||
    !!active.paternalBrother ||
    patSisAsabaMaalGhayr ||
    !!active.fullNephew ||
    !!active.fullUncle ||
    !!active.fullCousin;

  if (totalFuruz > 1 + 1e-6) {
    // Awl
    awlApplied = true;
    allocList.forEach((a) => {
      a.furuzRatio = a.furuzRatio / totalFuruz;
    });
  } else if (totalFuruz < 1 - 1e-6) {
    const remainder = 1 - totalFuruz;
    if (hasAsabaInActive) {
      if (active.son) {
        const units = h.son * 2 + (active.daughter ? h.daughter : 0);
        active.son.asabaRatio = remainder * ((h.son * 2) / units);
        if (active.daughter) active.daughter.asabaRatio = remainder * (h.daughter / units);
      } else if (active.sonsSon) {
        const units = h.sonsSon * 2 + (active.sonsDaughter ? h.sonsDaughter : 0);
        active.sonsSon.asabaRatio = remainder * ((h.sonsSon * 2) / units);
        if (active.sonsDaughter) active.sonsDaughter.asabaRatio = remainder * (h.sonsDaughter / units);
      } else if (active.father && !hasMaleDesc) {
        active.father.asabaRatio = remainder;
      } else if (active.grandfather && !hasMaleDesc) {
        active.grandfather.asabaRatio = remainder;
      } else if (active.fullBrother) {
        const units = h.fullBrother * 2 + (active.fullSister ? h.fullSister : 0);
        active.fullBrother.asabaRatio = remainder * ((h.fullBrother * 2) / units);
        if (active.fullSister) active.fullSister.asabaRatio = remainder * (h.fullSister / units);
      } else if (fullSisAsabaMaalGhayr && active.fullSister) {
        active.fullSister.asabaRatio = remainder;
      } else if (active.paternalBrother) {
        const units = h.paternalBrother * 2 + (active.paternalSister ? h.paternalSister : 0);
        active.paternalBrother.asabaRatio = remainder * ((h.paternalBrother * 2) / units);
        if (active.paternalSister) active.paternalSister.asabaRatio = remainder * (h.paternalSister / units);
      } else if (patSisAsabaMaalGhayr && active.paternalSister) {
        active.paternalSister.asabaRatio = remainder;
      } else if (active.fullNephew) {
        active.fullNephew.asabaRatio = remainder;
      } else if (active.fullUncle) {
        active.fullUncle.asabaRatio = remainder;
      } else if (active.fullCousin) {
        active.fullCousin.asabaRatio = remainder;
      }
    } else if (allocList.length > 0) {
      // Radd: return remainder to non-spouse Zabil Furuz
      const nonSpouseSum = allocList.filter((a) => !a.isSpouse).reduce((s, a) => s + a.furuzRatio, 0);
      if (nonSpouseSum > 0) {
        raddApplied = true;
        allocList.forEach((a) => {
          if (!a.isSpouse) {
            a.furuzRatio += remainder * (a.furuzRatio / nonSpouseSum);
          }
        });
      } else {
        // Only spouse exists
        raddApplied = true;
        allocList.forEach((a) => {
          a.furuzRatio += remainder;
        });
      }
    }
  }

  for (const a of allocList) {
    const totalRatio = a.furuzRatio + a.asabaRatio;
    const isFuruz = a.furuzRatio > 1e-6;
    const isAsaba = a.asabaRatio > 1e-6;
    const cat: HeirResultRow['category'] =
      isFuruz && isAsaba ? 'যাবিল ফুরুয + আসাবা' : isFuruz ? 'যাবিল ফুরুয' : 'আসাবা';
    const catEn: HeirResultRow['categoryEn'] =
      isFuruz && isAsaba ? 'Furuz + Asaba' : isFuruz ? 'Zabil Furuz' : 'Asaba';

    rows.push({
      key: a.key,
      nameBn: a.nameBn,
      nameEn: a.nameEn,
      count: a.count,
      category: cat,
      categoryEn: catEn,
      fractionLabel: awlApplied || raddApplied ? formatFraction(totalRatio) : a.furuzLabel,
      totalRatio,
      perHeadRatio: a.count > 0 ? totalRatio / a.count : 0,
      reasonBn: a.reasonBn,
      reasonEn: a.reasonEn,
    });
  }

  let adjustmentNoteBn = 'সম্পূর্ণ সম্পত্তি যাবিল ফুরুয ও আসাবা নিয়মে সুষমভাবে বণ্টিত হয়েছে।';
  let adjustmentNoteEn = 'Estate distributed cleanly via Zabil Furuz and Asaba rules.';
  if (awlApplied) {
    adjustmentNoteBn = 'নির্ধারিত অংশের যোগফল ১-এর বেশি হওয়ায় সিরাজী নিয়মে "আউল (Awl)" প্রয়োগ করে আনুপাতিক হ্রাস করা হয়েছে।';
    adjustmentNoteEn = 'Sum of fixed shares exceeded 1; Awl (proportional reduction) applied per Siraji rules.';
  } else if (raddApplied) {
    adjustmentNoteBn = 'আসাবা না থাকায় অবশিষ্ট সম্পত্তি "রদ্দ (Radd)" নিয়মে যাবিল ফুরুযের মাঝে ফিরিয়ে দেওয়া হয়েছে।';
    adjustmentNoteEn = 'No Asaba present; surplus returned via Radd to eligible fixed-share heirs.';
  }

  return {
    rows,
    blockedRows,
    adjustmentNoteBn,
    adjustmentNoteEn,
    awlApplied,
    raddApplied,
  };
}


// ==================== src/utils/security.ts ====================
// WebAuthn Biometric + Local PIN Verification

function randomChallenge(): Uint8Array {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return arr;
}

function bufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str);
}

function base64ToBuffer(base64: string): Uint8Array {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function isBiometricSupported(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function registerBiometricCredential(uid: string): Promise<string | null> {
  if (!window.PublicKeyCredential) return null;
  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: randomChallenge() as unknown as BufferSource,
        rp: {
          name: 'Hadi Assistant',
          id: window.location.hostname || 'localhost',
        },
        user: {
          id: new TextEncoder().encode(uid) as unknown as BufferSource,
          name: uid,
          displayName: 'Hadi Assistant User',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (credential) {
      return bufferToBase64(credential.rawId);
    }
    return null;
  } catch {
    return null;
  }
}

export async function verifyBiometricCredential(credentialId?: string): Promise<{ ok: boolean; reason?: string }> {
  if (!window.PublicKeyCredential) {
    return { ok: false, reason: 'WebAuthn unsupported on this device/browser' };
  }
  try {
    const allowCredentials: PublicKeyCredentialDescriptor[] | undefined = credentialId
      ? [
          {
            type: 'public-key',
            id: base64ToBuffer(credentialId) as unknown as BufferSource,
            transports: ['internal'],
          },
        ]
      : undefined;

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomChallenge() as unknown as BufferSource,
        allowCredentials,
        userVerification: 'required',
        timeout: 60000,
      },
    });
    return { ok: !!assertion };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'Biometric cancelled' };
  }
}


// ==================== src/utils/idb.ts ====================
const DB_NAME = 'hadi_assistant_media_db';
const DB_VERSION = 2;
const STORE_NAME = 'blobs';
const JSON_STORE = 'json_cache';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains(JSON_STORE)) {
        db.createObjectStore(JSON_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveBlob(key: string, blob: Blob): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getBlob(key: string): Promise<Blob | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve((req.result as Blob) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteBlob(key: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getBlobObjectUrl(key: string): Promise<string | null> {
  const blob = await getBlob(key);
  if (!blob) return null;
  return URL.createObjectURL(blob);
}

export async function saveJsonCache<T>(key: string, data: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(JSON_STORE, 'readwrite');
    tx.objectStore(JSON_STORE).put(data, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getJsonCache<T>(key: string): Promise<T | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(JSON_STORE, 'readonly');
    const req = tx.objectStore(JSON_STORE).get(key);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllBlobKeys(): Promise<string[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAllKeys();
    req.onsuccess = () => resolve((req.result as string[]) || []);
    req.onerror = () => reject(req.error);
  });
}


// ==================== src/utils/imageCompress.ts ====================
/**
 * Compresses an uploaded image File into a lightweight base64 JPEG Data URL
 * suitable for storing inside a Firestore order document (< 200KB).
 */
export async function compressScreenshotFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const maxW = 720;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}


// ==================== src/utils/broadcastMedia.ts ====================
export const BROADCAST_BANNER_WIDTH = 1280;
export const BROADCAST_BANNER_HEIGHT = 720;
export const BROADCAST_BANNER_RATIO = BROADCAST_BANNER_WIDTH / BROADCAST_BANNER_HEIGHT; // Exact 16:9

export interface FormattedBroadcastImage {
  file: File;
  dataUrl: string;
  width: number;
  height: number;
}

export interface BroadcastVideoMeta {
  width: number;
  height: number;
  durationSec: number;
}

/**
 * Automatically converts any uploaded image (portrait, square, 4:3, or widescreen)
 * into a crisp 16:9 (1280x720) Broadcast Banner frame.
 * Near-16:9 images fill edge-to-edge; other ratios preserve full image height/width
 * centered over a softly blurred ambient fill so nothing important gets cropped off.
 */
export async function formatBroadcastImageToBanner(
  sourceFile: File,
  maxBytesForInlineFallback = 550_000
): Promise<FormattedBroadcastImage> {
  const objectUrl = URL.createObjectURL(sourceFile);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid broadcast image file'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width || BROADCAST_BANNER_WIDTH;
    const srcH = img.naturalHeight || img.height || BROADCAST_BANNER_HEIGHT;
    const srcRatio = srcW / Math.max(1, srcH);

    const canvas = document.createElement('canvas');
    canvas.width = BROADCAST_BANNER_WIDTH;
    canvas.height = BROADCAST_BANNER_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D unavailable');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#07111a';
    ctx.fillRect(0, 0, BROADCAST_BANNER_WIDTH, BROADCAST_BANNER_HEIGHT);

    const isNearWidescreen = srcRatio >= 1.56 && srcRatio <= 1.98;
    if (isNearWidescreen) {
      // Nearly 16:9 already -> clean full-bleed cover
      let sx = 0;
      let sy = 0;
      let sw = srcW;
      let sh = srcH;
      if (srcRatio > BROADCAST_BANNER_RATIO) {
        sw = srcH * BROADCAST_BANNER_RATIO;
        sx = (srcW - sw) / 2;
      } else {
        sh = srcW / BROADCAST_BANNER_RATIO;
        sy = (srcH - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, BROADCAST_BANNER_WIDTH, BROADCAST_BANNER_HEIGHT);
    } else {
      // Portrait / Square / 4:3 -> blurred ambient 16:9 backdrop + full uncropped centered subject
      ctx.save();
      ctx.filter = 'blur(26px) brightness(0.52) saturate(1.15)';
      const bgScale = Math.max(BROADCAST_BANNER_WIDTH / srcW, BROADCAST_BANNER_HEIGHT / srcH) * 1.1;
      const bgW = srcW * bgScale;
      const bgH = srcH * bgScale;
      ctx.drawImage(img, (BROADCAST_BANNER_WIDTH - bgW) / 2, (BROADCAST_BANNER_HEIGHT - bgH) / 2, bgW, bgH);
      ctx.restore();

      const fgScale = Math.min(BROADCAST_BANNER_WIDTH / srcW, BROADCAST_BANNER_HEIGHT / srcH);
      const fgW = srcW * fgScale;
      const fgH = srcH * fgScale;
      const fgX = (BROADCAST_BANNER_WIDTH - fgW) / 2;
      const fgY = (BROADCAST_BANNER_HEIGHT - fgH) / 2;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 24;
      ctx.drawImage(img, fgX, fgY, fgW, fgH);
      ctx.restore();
    }

    // Encode high-quality JPEG, stepping down quality if needed so Firestore inline fallback stays under limit
    let quality = 0.86;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > maxBytesForInlineFallback && quality > 0.45) {
      quality = Number((quality - 0.1).toFixed(2));
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to export cropped broadcast banner image'));
        },
        'image/jpeg',
        quality
      );
    });

    const baseName = sourceFile.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'broadcast_banner';
    const croppedFile = new File([blob], `${baseName}_1280x720.jpg`, { type: 'image/jpeg' });

    return {
      file: croppedFile,
      dataUrl,
      width: BROADCAST_BANNER_WIDTH,
      height: BROADCAST_BANNER_HEIGHT,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Reads natural video dimensions and duration for live 16:9 aspect-ratio previewing.
 */
export async function inspectBroadcastVideoMeta(file: File): Promise<BroadcastVideoMeta> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<BroadcastVideoMeta>((resolve) => {
      const vid = document.createElement('video');
      vid.preload = 'metadata';
      vid.onloadedmetadata = () => {
        resolve({
          width: vid.videoWidth || BROADCAST_BANNER_WIDTH,
          height: vid.videoHeight || BROADCAST_BANNER_HEIGHT,
          durationSec: Math.round(vid.duration || 0),
        });
      };
      vid.onerror = () => {
        resolve({ width: BROADCAST_BANNER_WIDTH, height: BROADCAST_BANNER_HEIGHT, durationSec: 0 });
      };
      vid.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}


// ==================== src/utils/videoUrl.ts ====================
export type ResolvedVideoSource =
  | {
      kind: 'gdrive-iframe';
      src: string;
      fileId: string;
      label: string;
    }
  | {
      kind: 'video';
      src: string;
      isHls: boolean;
      label: string;
    };

/**
 * Extracts a Google Drive File ID from any shareable/public Drive link format:
 * - https://drive.google.com/file/d/<FILE_ID>/view?usp=sharing
 * - https://drive.google.com/file/d/<FILE_ID>/preview
 * - https://drive.google.com/open?id=<FILE_ID>
 * - https://drive.google.com/uc?id=<FILE_ID>&export=download
 * - https://docs.google.com/file/d/<FILE_ID>/edit
 *
 * Returns null for internal backend proxy routes (`/api/media/gdrive/...`) so Range streaming stays intact.
 */
export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/api/media/') || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (!host.includes('drive.google.com') && !host.includes('docs.google.com')) {
      return null;
    }

    // /file/d/<ID>/...
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    if (fileMatch?.[1]) return fileMatch[1];

    // ?id=<ID> (open?id=..., uc?id=...)
    const qId = parsed.searchParams.get('id');
    if (qId && /^[a-zA-Z0-9_-]{10,}$/.test(qId)) return qId;
  } catch {
    // Fallback regex in case user pasted partial drive.google.com URL
    const fallbackMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    if (fallbackMatch?.[1]) return fallbackMatch[1];
  }

  return null;
}

export function isHlsStreamUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  const withoutHash = trimmed.split('#')[0] || '';
  const withoutQuery = withoutHash.split('?')[0] || '';
  return withoutQuery.toLowerCase().endsWith('.m3u8');
}

/**
 * Converts any entered video URL (external Google Drive share links, Cloudflare R2 URLs,
 * direct .mp4/.webm links, internal /api/media/* proxies, or .m3u8 HLS streams)
 * into a directly playable format.
 */
export function parsePlayableVideoSource(rawUrl: string): ResolvedVideoSource {
  const trimmed = rawUrl.trim();
  const driveFileId = extractGoogleDriveFileId(trimmed);
  if (driveFileId) {
    return {
      kind: 'gdrive-iframe',
      src: `https://drive.google.com/file/d/${driveFileId}/preview`,
      fileId: driveFileId,
      label: 'Google Drive Embed (/preview)',
    };
  }

  const hls = isHlsStreamUrl(trimmed);
  const lower = trimmed.toLowerCase();
  const isR2 =
    lower.includes('/api/media/r2/') ||
    lower.includes('/api/media/r2-bucket/') ||
    lower.includes('.r2.dev') ||
    lower.includes('r2.cloudflarestorage');
  const isGdriveProxy = lower.includes('/api/media/gdrive/');

  return {
    kind: 'video',
    src: trimmed,
    isHls: hls,
    label: hls
      ? 'HLS (.m3u8)'
      : isR2
        ? 'Cloudflare R2'
        : isGdriveProxy
          ? 'Drive Stream Proxy'
          : 'Direct Video',
  };
}


// ==================== src/utils/pdf.ts ====================
/**
 * Generates a crisp multi-page A4 PDF from an HTML string.
 * Loads html2canvas & jsPDF dynamically on demand to keep the core mobile bundle ultra-light,
 * with a clean native Print-to-PDF fallback if offline.
 */
interface PdfEngine {
  html2canvas: (
    el: HTMLElement,
    opts: { scale: number; useCORS: boolean; backgroundColor: string; logging: boolean }
  ) => Promise<HTMLCanvasElement>;
  jsPDF: new (opts: { orientation: 'portrait'; unit: 'mm'; format: 'a4' }) => {
    internal: { pageSize: { getWidth: () => number; getHeight: () => number } };
    addImage: (data: string, fmt: string, x: number, y: number, w: number, h: number) => void;
    addPage: () => void;
    save: (name: string) => void;
  };
}

let cachedEngine: PdfEngine | null = null;

async function loadPdfEngine(): Promise<PdfEngine | null> {
  if (cachedEngine) return cachedEngine;
  try {
    const [h2cMod, jspdfMod] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);
    const html2canvas = (h2cMod as { default?: PdfEngine['html2canvas'] }).default || (h2cMod as unknown as PdfEngine['html2canvas']);
    const jsPDF =
      (jspdfMod as { jsPDF?: PdfEngine['jsPDF']; default?: PdfEngine['jsPDF'] }).jsPDF ||
      (jspdfMod as { default?: { jsPDF?: PdfEngine['jsPDF'] } }).default?.jsPDF ||
      (jspdfMod as { default?: PdfEngine['jsPDF'] }).default;
    if (typeof html2canvas === 'function' && typeof jsPDF === 'function') {
      cachedEngine = { html2canvas, jsPDF };
      return cachedEngine;
    }
  } catch {
    // Fallback to CDN below if local dynamic chunk unavailable
  }

  try {
    const h2cUrl = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/+esm';
    const jspdfUrl = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm';
    const [h2cMod, jspdfMod] = await Promise.all([
      import(/* @vite-ignore */ h2cUrl),
      import(/* @vite-ignore */ jspdfUrl),
    ]);
    const html2canvas = h2cMod.default || h2cMod;
    const jsPDF = jspdfMod.jsPDF || jspdfMod.default?.jsPDF || jspdfMod.default;
    if (typeof html2canvas === 'function' && typeof jsPDF === 'function') {
      cachedEngine = { html2canvas, jsPDF };
      return cachedEngine;
    }
  } catch {
    // Offline or blocked CDN -> fallback to browser print-to-PDF
  }
  return null;
}

function fallbackPrintHtml(htmlContent: string, title: string): void {
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  document.body.appendChild(frame);
  const doc = frame.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(`<!doctype html><html><head><meta charset="utf-8"/><title>${title}</title>
      <style>body{font-family:'Hind Siliguri','Plus Jakarta Sans',sans-serif;padding:24px;color:#0f172a;background:#fff;}</style>
      </head><body>${htmlContent}</body></html>`);
    doc.close();
    setTimeout(() => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      setTimeout(() => document.body.removeChild(frame), 1500);
    }, 250);
  } else {
    document.body.removeChild(frame);
  }
}

export async function exportHtmlToPdf(htmlContent: string, filename: string): Promise<void> {
  const engine = await loadPdfEngine();
  if (!engine) {
    fallbackPrintHtml(htmlContent, filename);
    return;
  }

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '0';
  container.style.width = '794px';
  container.style.background = '#ffffff';
  container.style.color = '#0f172a';
  container.style.padding = '36px';
  container.style.fontFamily = "'Hind Siliguri', 'Plus Jakarta Sans', sans-serif";
  container.style.zIndex = '-1';
  container.innerHTML = htmlContent;
  document.body.appendChild(container);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const canvas = await engine.html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new engine.jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 2) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}

/**
 * Renders HTML receipt to a crisp high-resolution PNG image and triggers direct download
 * so it saves straight into the user's phone Gallery / Downloads folder.
 */
export async function exportHtmlToReceiptImage(htmlContent: string, filename: string): Promise<boolean> {
  const engine = await loadPdfEngine();
  if (!engine) return false;

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '0';
  container.style.width = '820px';
  container.style.background = '#fffdf7';
  container.style.color = '#0f172a';
  container.style.padding = '32px';
  container.style.fontFamily = "'Hind Siliguri', 'Plus Jakarta Sans', sans-serif";
  container.style.zIndex = '-1';
  container.innerHTML = htmlContent;
  document.body.appendChild(container);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const canvas = await engine.html2canvas(container, {
      scale: 2.2,
      useCORS: true,
      backgroundColor: '#fffdf7',
      logging: false,
    });

    const safeName = filename.endsWith('.png') ? filename : `${filename}.png`;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png', 1.0));
    if (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = safeName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return true;
    }

    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } finally {
    document.body.removeChild(container);
  }
}


// ==================== src/hooks/usePWAInstall.ts ====================
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, isIOS, install };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return isOnline;
}


// ==================== src/services/cloudCatalogService.ts ====================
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


// ==================== src/services/cloudStorageService.ts ====================
export interface UploadedCloudMedia {
  url: string;
  storagePath: string;
}

/**
 * Upload an image, video, PDF, or binary file directly to Firebase Storage
 * so it gets a permanent HTTPS download URL accessible across every device.
 */
export async function uploadMediaToCloudStorage(
  file: File,
  folder: 'broadcast' | 'movies' | 'books' | 'docs' | 'photo_edits'
): Promise<UploadedCloudMedia> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const storagePath = `hadi_assistant/${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  await uploadBytes(storageRef, file, {
    contentType: file.type || 'application/octet-stream',
  });
  const url = await getDownloadURL(storageRef);
  return { url, storagePath };
}


// ==================== src/services/multiStorageService.ts ====================
export type UploadFolder = 'broadcast' | 'movies' | 'books' | 'docs' | 'photo_edits' | 'services';

export interface StorageOverviewResponse {
  driveAccounts: DriveStorageAccountSummary[];
  r2: R2StorageAccountSummary;
  r2Accounts: R2StorageAccountSummary[];
  redirectUri: string;
}

export interface UnifiedUploadResult {
  url: string;
  provider: 'gdrive' | 'r2' | 'firebase';
  accountId?: string;
}

const ADMIN_STORAGE_COL = 'admin_storage';
const CHUNK_SIZE_BYTES = 6 * 1024 * 1024; // 6 MB (exact multiple of 256 KB for Drive, > 5 MB S3 minimum for R2)
const LARGE_FILE_THRESHOLD = 10 * 1024 * 1024; // 10 MB

export function extractDriveFolderId(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const foldersMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{8,128})/);
  if (foldersMatch) return foldersMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{8,128})/);
  if (idParamMatch) return idParamMatch[1];
  if (/^[a-zA-Z0-9_-]{8,128}$/.test(trimmed)) return trimmed;
  return trimmed.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export function formatStorageBytes(bytes: number): string {
  const safe = Math.max(0, Number(bytes) || 0);
  if (safe >= 1024 * 1024 * 1024) {
    return `${(safe / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  if (safe >= 1024 * 1024) {
    return `${(safe / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (safe >= 1024) {
    return `${(safe / 1024).toFixed(0)} KB`;
  }
  return `${safe} B`;
}

async function getAdminIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Admin Google Sign-In required');
  return user.getIdToken();
}

async function adminApiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = await getAdminIdToken();
  const headers = new Headers(init.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  const resp = await fetch(url, { ...init, headers });
  const text = await resp.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    parsed = { error: text || `HTTP ${resp.status}` };
  }
  if (!resp.ok) {
    throw new Error(String(parsed.error || `Request failed (${resp.status})`));
  }
  return parsed as T;
}

function sendBinaryWithProgress(params: {
  method: 'POST' | 'PUT';
  url: string;
  token: string;
  headers: Record<string, string>;
  body: Blob | ArrayBuffer;
  onProgress?: (loadedRatio: number) => void;
}): Promise<Record<string, unknown>> {
  const { method, url, token, headers, body, onProgress } = params;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    for (const [k, v] of Object.entries(headers)) {
      if (v !== undefined && v !== null) {
        xhr.setRequestHeader(k, v);
      }
    }
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0 && onProgress) {
        onProgress(Math.min(1, Math.max(0, ev.loaded / ev.total)));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading file'));
    xhr.onload = () => {
      let parsed: Record<string, unknown> = {};
      try {
        parsed = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : {};
      } catch {
        parsed = { error: xhr.responseText || `HTTP ${xhr.status}` };
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed);
      } else {
        reject(new Error(String(parsed.error || `Upload failed (${xhr.status})`)));
      }
    };
    xhr.send(body);
  });
}

export async function fetchStorageOverview(): Promise<StorageOverviewResponse> {
  return adminApiFetch<StorageOverviewResponse>('/api/storage/accounts');
}

export async function persistStorageRecordToFirestore(accountId: string): Promise<void> {
  try {
    const exported = await adminApiFetch<{
      id: string;
      kind: 'gdrive' | 'r2';
      payload: Record<string, unknown>;
    }>(`/api/storage/export-record/${encodeURIComponent(accountId)}`);

    await setDoc(doc(db, ADMIN_STORAGE_COL, exported.id), {
      id: exported.id,
      kind: exported.kind,
      payload: exported.payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${ADMIN_STORAGE_COL}/${accountId}`);
  }
}

export async function hydrateServerStorageFromFirestore(): Promise<StorageOverviewResponse> {
  const records: Array<{ id: string; kind: string; payload: Record<string, unknown> }> = [];
  try {
    const snap = await getDocs(collection(db, ADMIN_STORAGE_COL));
    snap.forEach((d) => {
      const data = d.data();
      if (data && typeof data.kind === 'string' && data.payload && typeof data.payload === 'object') {
        records.push({
          id: String(data.id || d.id),
          kind: data.kind,
          payload: data.payload as Record<string, unknown>,
        });
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, ADMIN_STORAGE_COL);
  }

  return adminApiFetch<StorageOverviewResponse>('/api/storage/hydrate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ records }),
  });
}

export async function saveDriveAccountConfig(input: {
  id: string;
  gmail: string;
  clientId: string;
  clientSecret?: string;
  folderInput: string;
}): Promise<{ account: DriveStorageAccountSummary; driveAccounts: DriveStorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    account: DriveStorageAccountSummary;
    driveAccounts: DriveStorageAccountSummary[];
  }>('/api/storage/gdrive/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  await persistStorageRecordToFirestore(res.account.id);
  return res;
}

export async function verifyAndAddDriveByToken(input: {
  id?: string;
  gmail: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  folderInput: string;
}): Promise<{ message: string; account: DriveStorageAccountSummary; driveAccounts: DriveStorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    message: string;
    account: DriveStorageAccountSummary;
    driveAccounts: DriveStorageAccountSummary[];
  }>('/api/storage/gdrive/verify-add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  await persistStorageRecordToFirestore(res.account.id);
  return { message: res.message, account: res.account, driveAccounts: res.driveAccounts };
}

export async function toggleDriveAccountEnabled(
  id: string,
  enabled: boolean
): Promise<{ account: DriveStorageAccountSummary; driveAccounts: DriveStorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    account: DriveStorageAccountSummary;
    driveAccounts: DriveStorageAccountSummary[];
  }>(`/api/storage/gdrive/${encodeURIComponent(id)}/toggle`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
  await persistStorageRecordToFirestore(id);
  return { account: res.account, driveAccounts: res.driveAccounts };
}

export async function deleteDriveAccountConfig(id: string): Promise<DriveStorageAccountSummary[]> {
  const res = await adminApiFetch<{ ok: boolean; driveAccounts: DriveStorageAccountSummary[] }>(
    `/api/storage/gdrive/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
  try {
    const existing = res.driveAccounts.find((a) => a.id === id);
    if (existing) {
      await persistStorageRecordToFirestore(id);
    } else {
      await deleteDoc(doc(db, ADMIN_STORAGE_COL, id));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${ADMIN_STORAGE_COL}/${id}`);
  }
  return res.driveAccounts;
}

export async function refreshDriveAccountQuota(id: string): Promise<DriveStorageAccountSummary> {
  const res = await adminApiFetch<{ account: DriveStorageAccountSummary }>(
    `/api/storage/gdrive/${encodeURIComponent(id)}/quota`,
    { method: 'POST' }
  );
  await persistStorageRecordToFirestore(id);
  return res.account;
}

export async function connectDriveAccountWithPopup(input: {
  id?: string;
  gmail: string;
  clientId: string;
  clientSecret?: string;
  folderInput: string;
}): Promise<StorageOverviewResponse> {
  // Never saves an unverified new account before Google OAuth verification succeeds!
  const { authUrl, accountId } = await adminApiFetch<{ authUrl: string; redirectUri: string; accountId: string }>(
    '/api/gdrive/oauth/url',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountId: input.id || 'new',
        gmail: input.gmail,
        clientId: input.clientId,
        clientSecret: input.clientSecret,
        folderInput: input.folderInput,
      }),
    }
  );

  const width = 520;
  const height = 660;
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
  const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
  const popup = window.open(
    authUrl,
    'hadi_gdrive_oauth',
    `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
  );
  if (!popup) {
    throw new Error('অ্যাড হয় নাই, সমস্যা আছে: ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ Allow করে আবার চেষ্টা করুন।');
  }

  const verifiedAccountId = await new Promise<string>((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      clearInterval(closedTimer);
      clearTimeout(timeoutTimer);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== popup) return;
      const data = event.data as { type?: string; error?: string; accountId?: string } | null;
      if (!data || typeof data.type !== 'string') return;

      if (data.type === 'OAUTH_AUTH_SUCCESS') {
        settled = true;
        cleanup();
        resolve(data.accountId || accountId);
      } else if (data.type === 'OAUTH_AUTH_ERROR') {
        settled = true;
        cleanup();
        reject(new Error(`অ্যাড হয় নাই, সমস্যা আছে: ${data.error || 'Google Drive OAuth অনুমোদিত হয়নি'}`));
      }
    };

    const closedTimer = setInterval(() => {
      if (popup.closed && !settled) {
        settled = true;
        cleanup();
        reject(new Error('অ্যাড হয় নাই, সমস্যা আছে: অনুমোদন সম্পূর্ণ হওয়ার আগেই উইন্ডো বন্ধ হয়ে গেছে'));
      }
    }, 500);

    const timeoutTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        try {
          popup.close();
        } catch {
          // Ignore
        }
        reject(new Error('অ্যাড হয় নাই, সমস্যা আছে: Google OAuth অনুমোদনের সময় শেষ হয়েছে'));
      }
    }, 5 * 60 * 1000);

    window.addEventListener('message', onMessage);
  });

  await persistStorageRecordToFirestore(verifiedAccountId);
  return fetchStorageOverview();
}

export async function connectR2StorageConfig(input: {
  id?: string;
  label?: string;
  limitGb?: number;
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicUrl: string;
}): Promise<{ message: string; r2: R2StorageAccountSummary; r2Accounts: R2StorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    message: string;
    r2: R2StorageAccountSummary;
    r2Accounts: R2StorageAccountSummary[];
  }>('/api/storage/r2/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  await persistStorageRecordToFirestore(res.r2.id);
  return { message: res.message, r2: res.r2, r2Accounts: res.r2Accounts };
}

export async function toggleR2AccountEnabled(
  id: string,
  enabled: boolean
): Promise<{ r2: R2StorageAccountSummary; r2Accounts: R2StorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    r2: R2StorageAccountSummary;
    r2Accounts: R2StorageAccountSummary[];
  }>(`/api/storage/r2/${encodeURIComponent(id)}/toggle`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
  await persistStorageRecordToFirestore(id);
  return { r2: res.r2, r2Accounts: res.r2Accounts };
}

export async function refreshR2BucketUsage(
  id: string
): Promise<{ r2: R2StorageAccountSummary; r2Accounts: R2StorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    r2: R2StorageAccountSummary;
    r2Accounts: R2StorageAccountSummary[];
  }>(`/api/storage/r2/${encodeURIComponent(id)}/sync`, {
    method: 'POST',
  });
  await persistStorageRecordToFirestore(id);
  return { r2: res.r2, r2Accounts: res.r2Accounts };
}

export async function disconnectR2StorageConfig(
  id = 'r2-primary'
): Promise<{ r2: R2StorageAccountSummary; r2Accounts: R2StorageAccountSummary[] }> {
  const res = await adminApiFetch<{
    ok: boolean;
    r2: R2StorageAccountSummary;
    r2Accounts: R2StorageAccountSummary[];
  }>(`/api/storage/r2/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  try {
    await deleteDoc(doc(db, ADMIN_STORAGE_COL, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${ADMIN_STORAGE_COL}/${id}`);
  }
  return { r2: res.r2, r2Accounts: res.r2Accounts };
}

export function selectAutoStorageDestination(
  driveAccounts: DriveStorageAccountSummary[],
  r2OrList: R2StorageAccountSummary | R2StorageAccountSummary[]
): StorageDestination {
  const candidates: Array<{ dest: StorageDestination; ratio: number; freeBytes: number }> = [];
  const r2List = Array.isArray(r2OrList) ? r2OrList : [r2OrList];

  for (const acc of driveAccounts) {
    if (acc.connected && acc.enabled !== false && acc.hasRefreshToken) {
      const limit = Math.max(1, acc.limitBytes || 15 * 1024 * 1024 * 1024);
      const free = Math.max(0, limit - (acc.usedBytes || 0));
      if (free > 10 * 1024 * 1024) {
        candidates.push({
          dest: `gdrive:${acc.id}`,
          ratio: (acc.usedBytes || 0) / limit,
          freeBytes: free,
        });
      }
    }
  }

  for (const r2 of r2List) {
    if (r2.connected && r2.enabled !== false && r2.hasCredentials) {
      const limit = Math.max(1, r2.limitBytes || 10 * 1024 * 1024 * 1024);
      const free = Math.max(0, limit - (r2.usedBytes || 0));
      if (free > 10 * 1024 * 1024) {
        candidates.push({
          dest: `r2:${r2.id}`,
          ratio: (r2.usedBytes || 0) / limit,
          freeBytes: free,
        });
      }
    }
  }

  if (candidates.length === 0) return 'firebase';
  candidates.sort((a, b) => a.ratio - b.ratio || b.freeBytes - a.freeBytes);
  return candidates[0].dest;
}

export async function uploadFileViaMultiStorage(params: {
  file: File;
  folder: UploadFolder;
  destination: StorageDestination;
  driveAccounts: DriveStorageAccountSummary[];
  r2: R2StorageAccountSummary;
  r2Accounts?: R2StorageAccountSummary[];
  onProgress?: (percent: number) => void;
  onStorageUpdated?: () => Promise<void> | void;
}): Promise<UnifiedUploadResult> {
  const { file, folder, destination, driveAccounts, r2, r2Accounts, onProgress, onStorageUpdated } = params;
  const allR2 = r2Accounts && r2Accounts.length > 0 ? r2Accounts : r2.connected ? [r2] : [];
  const resolvedDest =
    destination === 'auto' ? selectAutoStorageDestination(driveAccounts, allR2) : destination;

  onProgress?.(2);

  if (resolvedDest.startsWith('gdrive:')) {
    const accountId = resolvedDest.slice('gdrive:'.length);
    const acc = driveAccounts.find((a) => a.id === accountId);
    if (!acc || !acc.connected) {
      throw new Error('নির্বাচিত Google Drive অ্যাকাউন্টটি কানেক্ট করা নেই। প্রথমে Storage Settings থেকে কানেক্ট করুন।');
    }
    if (acc.enabled === false) {
      throw new Error(`"${acc.gmail}" বর্তমানে OFF করা আছে — আপলোড করতে আগে Storage Settings থেকে ON করুন।`);
    }

    const token = await getAdminIdToken();
    let finalUrl = '';

    if (file.size > LARGE_FILE_THRESHOLD) {
      const initRes = await adminApiFetch<{ ok: boolean; sessionId: string }>('/api/gdrive/upload/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          totalSize: file.size,
          folderId: acc.folderId || '',
        }),
      });

      let offset = 0;
      while (offset < file.size) {
        const nextEnd = Math.min(file.size, offset + CHUNK_SIZE_BYTES);
        const slice = file.slice(offset, nextEnd);
        const endByte = nextEnd - 1;
        const basePct = offset / file.size;
        const chunkWeight = (nextEnd - offset) / file.size;

        const chunkResp = await sendBinaryWithProgress({
          method: 'PUT',
          url: '/api/gdrive/upload/chunk',
          token,
          headers: {
            'x-session-id': initRes.sessionId,
            'x-start-byte': String(offset),
            'x-end-byte': String(endByte),
          },
          body: slice,
          onProgress: (ratio) => {
            const pct = Math.min(99, Math.round((basePct + chunkWeight * ratio) * 100));
            onProgress?.(Math.max(3, pct));
          },
        });

        if (chunkResp.done && typeof chunkResp.url === 'string') {
          finalUrl = chunkResp.url;
        }
        offset = nextEnd;
      }
    } else {
      const resp = await sendBinaryWithProgress({
        method: 'POST',
        url: '/api/gdrive/upload',
        token,
        headers: {
          'x-account-id': accountId,
          'x-file-name': encodeURIComponent(file.name),
          'x-mime-type': file.type || 'application/octet-stream',
          'x-folder-id': acc.folderId || '',
        },
        body: file,
        onProgress: (ratio) => onProgress?.(Math.min(99, Math.max(5, Math.round(ratio * 100)))),
      });
      finalUrl = String(resp.url || '');
    }

    if (!finalUrl) {
      throw new Error('Google Drive আপলোড সম্পন্ন হয়নি');
    }
    onProgress?.(100);
    await persistStorageRecordToFirestore(accountId);
    if (onStorageUpdated) await onStorageUpdated();
    return { url: finalUrl, provider: 'gdrive', accountId };
  }

  if (resolvedDest === 'r2' || resolvedDest.startsWith('r2:')) {
    const requestedR2Id = resolvedDest.startsWith('r2:') ? resolvedDest.slice('r2:'.length) : r2.id || 'r2-primary';
    const targetR2 = allR2.find((item) => item.id === requestedR2Id) || allR2.find((item) => item.connected);
    if (!targetR2 || !targetR2.connected) {
      throw new Error('নির্বাচিত Cloudflare R2 স্টোরেজটি কানেক্ট করা নেই। প্রথমে Storage Settings থেকে কানেক্ট করুন।');
    }
    if (targetR2.enabled === false) {
      throw new Error(`"${targetR2.label || targetR2.bucketName}" বর্তমানে OFF করা আছে — আপলোড করতে আগে ON করুন।`);
    }

    const token = await getAdminIdToken();
    let finalUrl = '';

    if (file.size > LARGE_FILE_THRESHOLD) {
      const initRes = await adminApiFetch<{ ok: boolean; sessionId: string; r2Id: string }>('/api/r2/upload/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          r2Id: targetR2.id,
          folder,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
        }),
      });

      let offset = 0;
      let partNumber = 1;
      while (offset < file.size) {
        const nextEnd = Math.min(file.size, offset + CHUNK_SIZE_BYTES);
        const slice = file.slice(offset, nextEnd);
        const basePct = offset / file.size;
        const chunkWeight = (nextEnd - offset) / file.size;

        await sendBinaryWithProgress({
          method: 'PUT',
          url: '/api/r2/upload/part',
          token,
          headers: {
            'x-session-id': initRes.sessionId,
            'x-part-number': String(partNumber),
          },
          body: slice,
          onProgress: (ratio) => {
            const pct = Math.min(97, Math.round((basePct + chunkWeight * ratio) * 100));
            onProgress?.(Math.max(3, pct));
          },
        });

        offset = nextEnd;
        partNumber += 1;
      }

      const doneRes = await adminApiFetch<{ ok: boolean; url: string }>('/api/r2/upload/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: initRes.sessionId }),
      });
      finalUrl = doneRes.url;
    } else {
      const resp = await sendBinaryWithProgress({
        method: 'POST',
        url: '/api/r2/upload',
        token,
        headers: {
          'x-r2-id': targetR2.id,
          'x-folder': folder,
          'x-file-name': encodeURIComponent(file.name),
          'x-mime-type': file.type || 'application/octet-stream',
        },
        body: file,
        onProgress: (ratio) => onProgress?.(Math.min(99, Math.max(5, Math.round(ratio * 100)))),
      });
      finalUrl = String(resp.url || '');
    }

    if (!finalUrl) {
      throw new Error('Cloudflare R2 আপলোড সম্পন্ন হয়নি');
    }
    onProgress?.(100);
    await persistStorageRecordToFirestore(targetR2.id);
    if (onStorageUpdated) await onStorageUpdated();
    return { url: finalUrl, provider: 'r2', accountId: targetR2.id };
  }

  const fbFolder = folder === 'services' ? 'docs' : folder;
  onProgress?.(35);
  const fbRes = await uploadMediaToCloudStorage(file, fbFolder);
  onProgress?.(100);
  return { url: fbRes.url, provider: 'firebase' };
}

export async function notifyRealtimeSync(reason: string): Promise<void> {
  try {
    if (!auth.currentUser) return;
    await adminApiFetch<{ ok: boolean }>('/api/realtime/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
  } catch {
    // Non-blocking fallback when offline or static build
  }
}


// ==================== src/context/AppContext.tsx ====================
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

// ==================== src/components/BrandLogo.tsx ====================
export const LOGO_PRESETS: { id: BrandLogoPreset; bn: string; en: string }[] = [
  { id: 'emblem', bn: 'ক্লাসিক এমারেল্ড ক্রেস্ট', en: 'Classic Crest' },
  { id: 'crescent', bn: 'গোল্ডেন হিলাল মিনার', en: 'Golden Crescent' },
  { id: 'arch', bn: 'রয়্যাল মেহরাব আর্চ', en: 'Royal Arch' },
  { id: 'star', bn: 'অষ্টভুজ নূর স্টার', en: 'Octagon Star' },
  { id: 'royal', bn: 'সুলতানি জ্যামিতিক', en: 'Sultani Seal' },
];

export const BrandLogo: React.FC<{ config: BrandLogoConfig; className?: string }> = ({
  config,
  className = 'w-full h-full',
}) => {
  const [imgErr, setImgErr] = useState(false);

  const validCustomUrl =
    config.customUrl && !config.customUrl.startsWith('/src/assets/images/') ? config.customUrl : '';

  if (config.presetId === 'custom' && validCustomUrl && !imgErr) {
    return (
      <img
        src={validCustomUrl}
        alt="Hadi Assistant"
        onError={() => setImgErr(true)}
        className={`${className} object-cover`}
      />
    );
  }

  if (config.presetId === 'emblem' && !imgErr) {
    return (
      <img
        src={BUNDLED_IMAGES.emblemLogo}
        alt="Hadi Assistant"
        onError={() => setImgErr(true)}
        className={`${className} object-cover`}
      />
    );
  }

  if (config.presetId === 'crescent') {
    return (
      <svg viewBox="0 0 100 100" className={`${className} bg-[#07111a] p-1.5`}>
        <rect x="6" y="6" width="88" height="88" rx="20" fill="none" stroke="#f59e0b" strokeWidth="3" strokeOpacity="0.4" />
        <path
          d="M56 22a28 28 0 1 0 22 45 22 22 0 1 1-22-45z"
          fill="#f59e0b"
        />
        <polygon points="66,34 69,41 76,41 70,45 72,52 66,48 60,52 62,45 56,41 63,41" fill="#fbbf24" />
      </svg>
    );
  }

  if (config.presetId === 'arch') {
    return (
      <svg viewBox="0 0 100 100" className={`${className} bg-[#07111a] p-1.5`}>
        <path
          d="M22 82V46c0-16 14-26 28-32 14 6 28 16 28 32v36H22z"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <path
          d="M36 82V52c0-9 7-15 14-19 7 4 14 10 14 19v30"
          fill="none"
          stroke="#10b981"
          strokeWidth="3.5"
        />
        <circle cx="50" cy="48" r="5" fill="#f59e0b" />
      </svg>
    );
  }

  if (config.presetId === 'star') {
    return (
      <svg viewBox="0 0 100 100" className={`${className} bg-[#07111a] p-1.5`}>
        <rect x="22" y="22" width="56" height="56" rx="4" fill="none" stroke="#f59e0b" strokeWidth="4" />
        <rect x="22" y="22" width="56" height="56" rx="4" transform="rotate(45 50 50)" fill="none" stroke="#fbbf24" strokeWidth="4" />
        <circle cx="50" cy="50" r="10" fill="#10b981" stroke="#f59e0b" strokeWidth="2.5" />
      </svg>
    );
  }

  // 'royal' or fallback
  return (
    <svg viewBox="0 0 100 100" className={`${className} bg-[#07111a] p-1.5`}>
      <circle cx="50" cy="50" r="38" fill="none" stroke="#f59e0b" strokeWidth="4" />
      <circle cx="50" cy="50" r="28" fill="none" stroke="#10b981" strokeWidth="2.5" strokeDasharray="6 4" />
      <text x="50" y="59" textAnchor="middle" fill="#f59e0b" fontSize="28" fontWeight="800" fontFamily="serif">
        H
      </text>
    </svg>
  );
};

const BENGALI_DIGITS_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function normalizeNumericInput(rawInput: string, allowDecimal: boolean): string {
  const ascii = rawInput.replace(/[০-৯]/g, (ch) => BENGALI_DIGITS_MAP[ch] ?? ch);
  if (allowDecimal) {
    let cleaned = ascii.replace(/[^0-9.]/g, '');
    const dotIdx = cleaned.indexOf('.');
    if (dotIdx !== -1) {
      cleaned = cleaned.slice(0, dotIdx + 1) + cleaned.slice(dotIdx + 1).replace(/\./g, '');
    }
    if (cleaned === '.') return '0.';
    return cleaned.replace(/^0+(?=\d)/, '');
  }
  const digits = ascii.replace(/\D/g, '');
  return digits.replace(/^0+(?=\d)/, '');
}

interface SmartNumberInputProps {
  value: number | string;
  onValueChange: (cleanedString: string, numericValue: number) => void;
  allowDecimal?: boolean;
  min?: number;
  max?: number;
  defaultDisplayZero?: boolean;
  placeholder?: string;
  required?: boolean;
  autoFocus?: boolean;
  className?: string;
  ariaLabel?: string;
}

const SmartNumberInput: React.FC<SmartNumberInputProps> = ({
  value,
  onValueChange,
  allowDecimal = false,
  min = 0,
  max,
  defaultDisplayZero = false,
  placeholder,
  required,
  autoFocus,
  className,
  ariaLabel,
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState<string>(() => {
    const raw = value === undefined || value === null ? '' : String(value);
    return raw === '' && defaultDisplayZero ? '0' : raw;
  });

  const externalDisplay =
    value === undefined || value === null || value === ''
      ? defaultDisplayZero
        ? '0'
        : ''
      : String(value);

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    const current = externalDisplay;
    if (current === '0') {
      setDraft('');
    } else {
      setDraft(current);
      requestAnimationFrame(() => {
        try {
          e.target.setSelectionRange(current.length, current.length);
        } catch {
          // Ignore selection errors
        }
      });
    }
    setFocused(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let cleaned = normalizeNumericInput(e.target.value, allowDecimal);
    let num = cleaned === '' || cleaned === '.' ? 0 : Number(cleaned);
    if (!Number.isFinite(num)) num = 0;

    if (max !== undefined && num > max) {
      num = max;
      cleaned = String(max);
    }

    setDraft(cleaned);
    onValueChange(cleaned, Math.max(0, num));
  };

  const handleBlur = () => {
    setFocused(false);
    if (draft === '' || draft === '.') {
      if (defaultDisplayZero) {
        const fallback = Math.max(0, min);
        setDraft(String(fallback));
        onValueChange(String(fallback), fallback);
      } else {
        setDraft('');
        onValueChange('', 0);
      }
      return;
    }
    let num = Number(draft);
    if (!Number.isFinite(num)) num = 0;
    if (num < min) num = min;
    if (max !== undefined && num > max) num = max;
    const finalStr = String(num);
    setDraft(finalStr);
    onValueChange(finalStr, num);
  };

  return (
    <input
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      pattern={allowDecimal ? '[0-9]*\\.?[0-9]*' : '[0-9]*'}
      value={focused ? draft : externalDisplay}
      onFocus={handleFocus}
      onChange={handleChange}
      onBlur={handleBlur}
      placeholder={placeholder}
      required={required}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      className={className}
    />
  );
};


// ==================== src/components/PaymentLogo.tsx ====================
export const PaymentLogo: React.FC<{ provider: PaymentProvider; className?: string }> = ({
  provider,
  className = 'w-8 h-8',
}) => {
  switch (provider) {
    case 'bkash':
      return (
        <div
          className={`${className} rounded-lg bg-[#E2136E] flex items-center justify-center shrink-0 shadow-sm`}
          title="bKash"
        >
          <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
            <path d="M8 7l10 8-4 10-6-18z" fill="#ffffff" />
            <path d="M18 15l7-4-3 10-4-6z" fill="#ffd6e7" />
          </svg>
        </div>
      );
    case 'nagad':
      return (
        <div
          className={`${className} rounded-lg bg-gradient-to-br from-[#F7941D] to-[#ED1C24] flex items-center justify-center shrink-0 shadow-sm`}
          title="Nagad"
        >
          <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
            <circle cx="16" cy="16" r="10" stroke="#ffffff" strokeWidth="2.5" />
            <path d="M12 20V12l8 8V12" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );
    case 'rocket':
      return (
        <div
          className={`${className} rounded-lg bg-[#8C3494] flex items-center justify-center shrink-0 shadow-sm`}
          title="Rocket"
        >
          <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
            <path d="M16 5c4 4 6 9 6 14l-6 4-6-4c0-5 2-10 6-14z" fill="#ffffff" />
            <circle cx="16" cy="15" r="2.5" fill="#8C3494" />
            <path d="M12 23l4 4 4-4" stroke="#ffd8ff" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      );
    case 'binance':
      return (
        <div
          className={`${className} rounded-lg bg-[#181A20] border border-[#F3BA2F]/50 flex items-center justify-center shrink-0 shadow-sm`}
          title="Binance"
        >
          <svg viewBox="0 0 32 32" className="w-5 h-5" fill="#F3BA2F">
            <path d="M16 6l5 5-2.2 2.2L16 10.4l-2.8 2.8L11 11l5-5zm-7.8 7.8L10.4 16l-2.2 2.2L6 16l2.2-2.2zm15.6 0L26 16l-2.2 2.2-2.2-2.2 2.2-2.2zM16 13.5l2.5 2.5-2.5 2.5-2.5-2.5 2.5-2.5zm0 8.1l2.8-2.8L21 21l-5 5-5-5 2.2-2.2 2.8 2.8z" />
          </svg>
        </div>
      );
    case 'upay':
      return (
        <div
          className={`${className} rounded-lg bg-[#0055A5] flex items-center justify-center shrink-0 shadow-sm`}
          title="Upay"
        >
          <span className="text-[11px] font-extrabold text-[#FFD200]">up</span>
        </div>
      );
    default:
      return (
        <div
          className={`${className} rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0`}
          title="Payment"
        >
          <span className="text-xs font-bold text-amber-400">৳</span>
        </div>
      );
  }
};


// ==================== src/components/SplashIntro.tsx ====================
export const SplashIntro: React.FC<{
  logo: BrandLogoConfig;
  lang: Language;
  appName?: string;
  tagline?: string;
  enabled?: boolean;
}> = ({ logo, lang, appName = 'Hadi Assistant', tagline, enabled = true }) => {
  const [visible, setVisible] = useState(enabled);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }
    const fadeTimer = setTimeout(() => setFading(true), 950);
    const hideTimer = setTimeout(() => setVisible(false), 1250);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [enabled]);

  if (!enabled || !visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#07111a] flex flex-col items-center justify-center px-6 transition-all duration-300 ${
        fading ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <div className="relative animate-[splashScale_0.55s_cubic-bezier(0.16,1,0.3,1)_both]">
        <div className="absolute -inset-4 rounded-3xl bg-amber-500/20 blur-xl" />
        <div className="relative w-24 h-24 rounded-2xl border-2 border-amber-500 overflow-hidden shadow-2xl bg-[#0c1a26]">
          <BrandLogo config={logo} />
        </div>
      </div>

      <div className="mt-5 text-center animate-[splashSlide_0.45s_ease-out_0.2s_both]">
        <h1 className="text-2xl font-bold tracking-tight text-amber-400">{appName}</h1>
        <p className="text-xs text-slate-400 mt-1">
          {tagline || (lang === 'bn' ? 'স্বাগতম · স্মার্ট পার্সোনাল ওয়ার্কস্পেস' : 'Welcome · Smart Personal Workspace')}
        </p>
      </div>
    </div>
  );
};


// ==================== src/components/AdsterraOverlay.tsx ====================
/**
 * Safely injects raw AdSense / Adsterra HTML markup AND executes any embedded <script> tags
 * (both external <script src="..."> and inline <script>...</script>) in document order.
 */
function injectAdMarkupWithScripts(container: HTMLElement, rawHtml: string): void {
  container.innerHTML = '';
  const template = document.createElement('template');
  template.innerHTML = rawHtml.trim();

  const nodes = Array.from(template.content.childNodes);
  for (const node of nodes) {
    if (node.nodeName === 'SCRIPT') {
      const oldScript = node as HTMLScriptElement;
      const newScript = document.createElement('script');
      Array.from(oldScript.attributes).forEach((attr) => {
        newScript.setAttribute(attr.name, attr.value);
      });
      if (oldScript.textContent) {
        newScript.textContent = oldScript.textContent;
      }
      container.appendChild(newScript);
    } else {
      container.appendChild(node.cloneNode(true));
      if (node.nodeType === Node.ELEMENT_NODE) {
        const lastInserted = container.lastElementChild;
        if (lastInserted) {
          const nestedScripts = Array.from(lastInserted.querySelectorAll('script'));
          for (const oldNested of nestedScripts) {
            const replacement = document.createElement('script');
            Array.from(oldNested.attributes).forEach((attr) => {
              replacement.setAttribute(attr.name, attr.value);
            });
            if (oldNested.textContent) {
              replacement.textContent = oldNested.textContent;
            }
            oldNested.parentNode?.replaceChild(replacement, oldNested);
          }
        }
      }
    }
  }
}

function sanitizeSafeHttpUrl(raw?: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

/**
 * 1) Top Scroller / Ticker Bar Ad:
 * Renders dedicated space at the top of the app ONLY when shouldShowAds && topTicker.enabled && (text || code).
 * Supports scrolling promotional text/link AND/OR AdSense/Adsterra top bar HTML/JS script.
 * Strictly hidden (returns null) when toggled OFF or completely empty.
 */
export const TopTickerAdBanner: React.FC = () => {
  const { shouldShowAds, adsterra } = useApp();
  const codeContainerRef = useRef<HTMLDivElement>(null);
  const ticker = adsterra.topTicker;
  const isEnabled = !!ticker?.enabled;
  const text = (ticker?.text || '').trim();
  const code = (ticker?.code || '').trim();
  const safeHref = sanitizeSafeHttpUrl(ticker?.linkUrl);

  useEffect(() => {
    const el = codeContainerRef.current;
    if (!el) return;
    el.innerHTML = '';
    if (!shouldShowAds || !isEnabled || !code) return;
    injectAdMarkupWithScripts(el, code);
    return () => {
      el.innerHTML = '';
    };
  }, [shouldShowAds, isEnabled, code]);

  if (!shouldShowAds || !isEnabled || (!text && !code)) return null;

  const contentNode = (
    <span className="inline-flex items-center gap-2.5 text-xs font-semibold text-amber-200 px-6">
      <Megaphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>{text}</span>
      {safeHref && <ExternalLink className="w-3 h-3 text-emerald-400 shrink-0" />}
    </span>
  );

  return (
    <div
      className="relative z-20 w-full bg-gradient-to-r from-[#07111a] via-[#0c1a26] to-[#07111a] border-b border-amber-500/30"
      role="region"
      aria-label="Top Sponsored Ad Bar"
    >
      {text && (
        <div className="hadi-ticker-wrap w-full min-h-[38px] flex items-center overflow-hidden bg-amber-500/10 py-1.5">
          {safeHref ? (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hadi-ticker-track hover:underline"
            >
              {contentNode}
              <span className="text-amber-500/40 px-3" aria-hidden="true">
                •
              </span>
              {contentNode}
              <span className="text-amber-500/40 px-3" aria-hidden="true">
                •
              </span>
            </a>
          ) : (
            <div className="hadi-ticker-track">
              {contentNode}
              <span className="text-amber-500/40 px-3" aria-hidden="true">
                •
              </span>
              {contentNode}
              <span className="text-amber-500/40 px-3" aria-hidden="true">
                •
              </span>
            </div>
          )}
        </div>
      )}

      {code && (
        <div
          ref={codeContainerRef}
          className="max-w-6xl mx-auto px-3 py-1.5 min-h-[48px] flex items-center justify-center overflow-x-auto"
        />
      )}
    </div>
  );
};

/**
 * 2) Banner & Native Banner Ad Slot:
 * Renders HTML/JS Adsterra/AdSense markup OR responsive Image Banner + Click Link.
 * Strictly hidden (returns null) when toggled OFF or empty.
 */
export const AdsterraBannerSlot: React.FC<{ slotType: 'banner' | 'nativeBanner' }> = ({ slotType }) => {
  const { shouldShowAds, adsterra, lang } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const slot = adsterra[slotType];
  const isEnabled = !!slot?.enabled;
  const code = slot?.code || '';
  const imageUrl = slotType === 'banner' ? (adsterra.banner.imageUrl || '').trim() : '';
  const linkUrl = slotType === 'banner' ? sanitizeSafeHttpUrl(adsterra.banner.linkUrl) : null;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = '';
    if (!shouldShowAds || !isEnabled || !code.trim()) return;
    injectAdMarkupWithScripts(el, code);
    return () => {
      el.innerHTML = '';
    };
  }, [shouldShowAds, isEnabled, code]);

  if (!shouldShowAds || !isEnabled || (!code.trim() && !imageUrl)) return null;

  return (
    <div className="my-3 rounded-xl bg-[#0c1a26] border border-white/10 p-2 text-center overflow-hidden">
      <div className="text-[10px] text-slate-500 mb-1">
        {lang === 'bn' ? 'স্পন্সরড বিজ্ঞাপন' : 'Sponsored'}
      </div>

      {imageUrl && (
        <div className={code.trim() ? 'mb-2' : ''}>
          {linkUrl ? (
            <a
              href={linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg overflow-hidden border border-white/10 hover:border-amber-500/40 transition-colors"
            >
              <img
                src={imageUrl}
                alt="Sponsored Banner"
                referrerPolicy="no-referrer"
                className="w-full max-h-32 sm:max-h-40 object-contain mx-auto bg-[#07111a]"
              />
            </a>
          ) : (
            <img
              src={imageUrl}
              alt="Sponsored Banner"
              referrerPolicy="no-referrer"
              className="w-full max-h-32 sm:max-h-40 object-contain mx-auto rounded-lg bg-[#07111a]"
            />
          )}
        </div>
      )}

      {code.trim() && (
        <div ref={containerRef} className="min-h-[50px] flex items-center justify-center overflow-x-auto" />
      )}
    </div>
  );
};

/**
 * 3) Pre-Roll Video Ad Overlay:
 * Displayed inside the video player viewport ONLY when shouldShowAds && preRoll.enabled.
 * Counts down `countdownSeconds` (default 3s), showcases optional Adsterra Direct Link / ad script,
 * and seamlessly unlocks video playback when the countdown finishes.
 */
export const PreRollVideoAd: React.FC<{
  onComplete: () => void;
  videoTitle?: string;
}> = ({ onComplete, videoTitle }) => {
  const { shouldShowAds, adsterra, lang } = useApp();
  const preRoll = adsterra.preRoll;
  const initialSeconds = Math.max(1, Math.min(30, Number(preRoll?.countdownSeconds) || 3));
  const [secondsLeft, setSecondsLeft] = useState<number>(initialSeconds);
  const codeRef = useRef<HTMLDivElement>(null);

  const directHref =
    sanitizeSafeHttpUrl(preRoll?.directLinkUrl) || sanitizeSafeHttpUrl(adsterra.directLink?.url);
  const adTitle = (preRoll?.adTitle || '').trim();
  const adCode = (preRoll?.adCode || '').trim();

  useEffect(() => {
    if (!shouldShowAds || !preRoll?.enabled) {
      onComplete();
      return;
    }
    setSecondsLeft(initialSeconds);
  }, [shouldShowAds, preRoll?.enabled, initialSeconds, onComplete]);

  useEffect(() => {
    const el = codeRef.current;
    if (!el) return;
    el.innerHTML = '';
    if (shouldShowAds && preRoll?.enabled && adCode) {
      injectAdMarkupWithScripts(el, adCode);
    }
    return () => {
      el.innerHTML = '';
    };
  }, [shouldShowAds, preRoll?.enabled, adCode]);

  useEffect(() => {
    if (!shouldShowAds || !preRoll?.enabled) return;
    if (secondsLeft <= 0) {
      const doneTimer = setTimeout(() => onComplete(), 450);
      return () => clearTimeout(doneTimer);
    }
    const tick = setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(tick);
  }, [secondsLeft, shouldShowAds, preRoll?.enabled, onComplete]);

  if (!shouldShowAds || !preRoll?.enabled) return null;

  return (
    <div className="w-full h-full bg-[#07111a] flex flex-col items-center justify-center p-4 text-center relative overflow-y-auto">
      <div className="absolute top-2.5 left-3 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/35 text-[10px] font-bold text-amber-300 flex items-center gap-1">
        <Timer className="w-3 h-3" />
        <span>
          {secondsLeft > 0
            ? lang === 'bn'
              ? `ভিডিও শুরু হতে ${secondsLeft} সেকেন্ড বাকি`
              : `Video starts in ${secondsLeft}s`
            : lang === 'bn'
              ? 'ভিডিও চালু হচ্ছে...'
              : 'Starting video...'}
        </span>
      </div>

      <div className="max-w-md w-full space-y-3 my-auto pt-6">
        <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
          {lang === 'bn' ? 'স্পন্সরড প্রি-রোল বিজ্ঞাপন' : 'Sponsored Ad'}
        </div>

        <h4 className="text-sm sm:text-base font-bold text-slate-100 line-clamp-2">
          {adTitle ||
            (videoTitle
              ? lang === 'bn'
                ? `"${videoTitle}" লোড হচ্ছে...`
                : `Loading "${videoTitle}"...`
              : lang === 'bn'
                ? 'আমাদের স্পন্সর অফার দেখুন'
                : 'Check out our Sponsor Offer')}
        </h4>

        {adCode && (
          <div
            ref={codeRef}
            className="rounded-xl bg-[#0c1a26] border border-white/10 p-2 max-h-36 overflow-hidden flex items-center justify-center"
          />
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {directHref && (
            <a
              href={directHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg transition-transform active:scale-95"
            >
              <span>{lang === 'bn' ? 'অফার ভিজিট করুন' : 'Visit Sponsor'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            type="button"
            disabled={secondsLeft > 0}
            onClick={onComplete}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
              secondsLeft > 0
                ? 'bg-white/10 text-slate-400 cursor-not-allowed'
                : 'bg-emerald-500 text-[#07111a] hover:bg-emerald-400'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>
              {secondsLeft > 0
                ? lang === 'bn'
                  ? `অপেক্ষা করুন (${secondsLeft}s)`
                  : `Wait (${secondsLeft}s)`
                : lang === 'bn'
                  ? 'ভিডিও চালু করুন'
                  : 'Play Video'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const AdsterraGlobalScripts: React.FC = () => {
  const { shouldShowAds, adsterra, lang } = useApp();
  const [showInterstitial, setShowInterstitial] = React.useState(false);
  const interstitialRef = useRef<HTMLDivElement>(null);

  const autoEnabled = !!adsterra.adsenseAuto?.enabled;
  const autoCode = adsterra.adsenseAuto?.code || '';
  const socialEnabled = !!adsterra.socialBar?.enabled;
  const socialCode = adsterra.socialBar?.code || '';
  const popEnabled = !!adsterra.popunder?.enabled;
  const popCode = adsterra.popunder?.code || '';
  const interEnabled = !!adsterra.interstitial?.enabled;
  const interCode = adsterra.interstitial?.code || '';

  useEffect(() => {
    const injected: HTMLElement[] = [];
    if (shouldShowAds) {
      const entries: { key: string; enabled: boolean; code: string; target: 'head' | 'body' }[] = [
        { key: 'adsenseAuto', enabled: autoEnabled, code: autoCode, target: 'head' },
        { key: 'socialBar', enabled: socialEnabled, code: socialCode, target: 'body' },
        { key: 'popunder', enabled: popEnabled, code: popCode, target: 'body' },
      ];
      entries.forEach(({ key, enabled, code, target }) => {
        if (enabled && code.trim()) {
          const wrapper = document.createElement('div');
          wrapper.setAttribute('data-ad-runtime', key);
          injectAdMarkupWithScripts(wrapper, code);
          if (target === 'head') {
            const scripts = Array.from(wrapper.querySelectorAll('script'));
            if (scripts.length > 0 && wrapper.children.length === scripts.length) {
              scripts.forEach((s) => {
                s.setAttribute('data-ad-runtime', key);
                document.head.appendChild(s);
                injected.push(s);
              });
            } else {
              document.body.appendChild(wrapper);
              injected.push(wrapper);
            }
          } else {
            document.body.appendChild(wrapper);
            injected.push(wrapper);
          }
        }
      });
    }
    return () => {
      injected.forEach((node) => node.remove());
    };
  }, [shouldShowAds, autoEnabled, autoCode, socialEnabled, socialCode, popEnabled, popCode]);

  useEffect(() => {
    if (shouldShowAds && interEnabled && interCode.trim()) {
      const timer = setTimeout(() => setShowInterstitial(true), 12000);
      return () => clearTimeout(timer);
    } else {
      setShowInterstitial(false);
    }
  }, [shouldShowAds, interEnabled, interCode]);

  useEffect(() => {
    const el = interstitialRef.current;
    if (!el || !showInterstitial || !shouldShowAds || !interEnabled || !interCode.trim()) return;
    injectAdMarkupWithScripts(el, interCode);
    return () => {
      el.innerHTML = '';
    };
  }, [showInterstitial, shouldShowAds, interEnabled, interCode]);

  if (!shouldShowAds) return null;

  const directLinkHref = sanitizeSafeHttpUrl(adsterra.directLink.url);

  return (
    <>
      {adsterra.directLink.enabled && directLinkHref && (
        <a
          href={directLinkHref}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-20 right-4 z-30 flex items-center gap-1.5 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-[#07111a] px-3 py-2 text-xs font-bold shadow-lg transition-transform active:scale-95"
        >
          <span>{lang === 'bn' ? 'স্পন্সরড অফার' : 'Sponsored Offer'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}

      {showInterstitial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400">
                {lang === 'bn' ? 'বিজ্ঞাপন' : 'Advertisement'}
              </span>
              <button
                onClick={() => setShowInterstitial(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10"
                aria-label="Close ad"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              ref={interstitialRef}
              className="min-h-[180px] rounded-xl bg-[#07111a] flex items-center justify-center text-xs text-slate-300 p-3 overflow-hidden"
            />
          </div>
        </div>
      )}
    </>
  );
};


// ==================== src/components/EventArtworkPoster.tsx ====================
interface EventArtworkPosterProps {
  event: ScheduledEventItem;
  lang: Language;
  compact?: boolean;
  hidePromptHint?: boolean;
}

const renderMotifSvg = (motif: ScheduledEventItem['motif'], c1: string, c2: string, c3: string) => {
  switch (motif) {
    case 'qurbani':
      return (
        <svg viewBox="0 0 240 160" className="w-full h-full opacity-90" aria-hidden="true">
          <defs>
            <linearGradient id="qGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={c2} stopOpacity="0.95" />
              <stop offset="100%" stopColor={c3} stopOpacity="0.85" />
            </linearGradient>
          </defs>
          {/* Crescent & Star */}
          <path d="M188 22a22 22 0 1 0 18 32 17 17 0 1 1-18-32z" fill={c3} opacity="0.9" />
          <circle cx="204" cy="34" r="2.5" fill="#fff" />
          {/* Stylized Festive Qurbani Bull / Camel Silhouette */}
          <path
            d="M52 126v-24c0-14 10-24 26-26l14-2c12-1 22-8 28-14 3-3 7-3 10-1l11 9c4 3 10 3 13 0 2-2 5-1 5 2-1 8-7 13-15 15l-4 14v27h-9v-18H98v18h-9v-16H64v16H52zm85-54c3-6 2-11-3-14 6 1 11 6 10 13l-7 1z"
            fill="url(#qGrad)"
          />
          <circle cx="137" cy="78" r="2" fill="#07111a" />
          {/* Festive Bunting */}
          <path d="M12 18 Q70 36 140 16" fill="none" stroke={c2} strokeWidth="2" strokeDasharray="5 4" />
        </svg>
      );
    case 'ramadan':
    case 'crescent':
      return (
        <svg viewBox="0 0 240 160" className="w-full h-full opacity-90" aria-hidden="true">
          {/* Hanging Lanterns */}
          <line x1="175" y1="0" x2="175" y2="28" stroke={c3} strokeWidth="2" />
          <polygon points="165,28 185,28 190,46 175,60 160,46" fill={c2} opacity="0.9" />
          <circle cx="175" cy="43" r="5" fill="#fff7ed" />
          <line x1="208" y1="0" x2="208" y2="42" stroke={c2} strokeWidth="1.5" />
          <polygon points="201,42 215,42 218,55 208,65 198,55" fill={c3} opacity="0.85" />
          {/* Large Crescent */}
          <path d="M135 28a36 36 0 1 0 32 52 28 28 0 1 1-32-52z" fill={c3} opacity="0.92" />
          <polygon points="154,32 157,39 164,39 158,44 160,51 154,47 148,51 150,44 144,39 151,39" fill="#fef3c7" />
        </svg>
      );
    case 'eid':
    case 'mosque':
    case 'kaaba':
      return (
        <svg viewBox="0 0 240 160" className="w-full h-full opacity-90" aria-hidden="true">
          {motif === 'kaaba' ? (
            <>
              <rect x="132" y="54" width="66" height="72" rx="4" fill="#18181b" stroke={c2} strokeWidth="2" />
              <rect x="132" y="68" width="66" height="10" fill={c3} />
              <rect x="168" y="90" width="14" height="24" rx="2" fill={c2} />
            </>
          ) : (
            <>
              {/* Mosque Dome & Minarets */}
              <rect x="120" y="58" width="10" height="70" fill={c2} opacity="0.85" />
              <rect x="202" y="58" width="10" height="70" fill={c2} opacity="0.85" />
              <path d="M134 92c0-24 14-40 32-44 18 4 32 20 32 44v36h-64V92z" fill={c3} opacity="0.88" />
              <path d="M158 128v-20a8 8 0 0 1 16 0v20h-16z" fill="#07111a" />
              <path d="M166 34a7 7 0 1 0 6 10 5.5 5.5 0 1 1-6-10z" fill="#fff" />
            </>
          )}
        </svg>
      );
    case 'baishakh':
    case 'flower':
      return (
        <svg viewBox="0 0 240 160" className="w-full h-full opacity-90" aria-hidden="true">
          {/* Decorative Alpana Mandala Flower */}
          <g transform="translate(178 78)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-24"
                rx="10"
                ry="22"
                fill={deg % 90 === 0 ? c2 : c3}
                opacity="0.85"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="14" fill="#fef3c7" />
            <circle cx="0" cy="0" r="6" fill={c1} />
          </g>
        </svg>
      );
    case 'flag':
      return (
        <svg viewBox="0 0 240 160" className="w-full h-full opacity-90" aria-hidden="true">
          <rect x="122" y="28" width="4" height="106" rx="2" fill="#e2e8f0" />
          <path d="M126 32c22-6 44 6 68-2v48c-24 8-46-4-68 2V32z" fill={c2} opacity="0.92" />
          <circle cx="158" cy="56" r="14" fill={c3} opacity="0.95" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 240 160" className="w-full h-full opacity-90" aria-hidden="true">
          <path d="M124 44c16-8 34-6 44 4v64c-10-8-28-10-44-2V44z" fill={c2} opacity="0.9" />
          <path d="M212 44c-16-8-34-6-44 4v64c10-8 28-10 44-2V44z" fill={c3} opacity="0.9" />
          <circle cx="168" cy="30" r="9" fill="#fef3c7" opacity="0.85" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 240 160" className="w-full h-full opacity-85" aria-hidden="true">
          <circle cx="176" cy="78" r="42" fill={c2} opacity="0.24" />
          <circle cx="176" cy="78" r="28" fill={c3} opacity="0.35" />
          <polygon
            points="176,46 184,66 206,68 189,82 194,104 176,92 158,104 163,82 146,68 168,66"
            fill={c3}
            opacity="0.92"
          />
        </svg>
      );
  }
};

export const EventArtworkPoster: React.FC<EventArtworkPosterProps> = ({
  event,
  lang,
  compact = false,
  hidePromptHint = false,
}) => {
  const [c1, c2, c3] = event.palette;
  const calLabel =
    event.calendar === 'bn'
      ? lang === 'bn'
        ? 'বাংলা দিবস'
        : 'Bangla Day'
      : event.calendar === 'ar'
        ? lang === 'bn'
          ? 'আরবি হিজরি দিবস'
          : 'Hijri Islamic Day'
        : lang === 'bn'
          ? 'ইংরেজি দিবস'
          : 'International Day';

  const mainTitle = lang === 'bn' ? event.titleBn : event.titleEn;
  const subTitle = lang === 'bn' ? event.subtitleBn : event.subtitleEn;

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none flex flex-col justify-between"
      style={{
        background: `radial-gradient(circle at 82% 24%, ${c2}55 0%, transparent 54%), linear-gradient(135deg, #07111a 0%, ${c1} 52%, #091522 100%)`,
      }}
    >
      {/* Bespoke generated image artwork if attached, layered cleanly */}
      {event.artworkSrc ? (
        <>
          <img
            src={event.artworkSrc}
            alt={mainTitle}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(7,17,26,0.92) 0%, rgba(7,17,26,0.72) 52%, rgba(7,17,26,0.22) 100%), linear-gradient(0deg, rgba(7,17,26,0.94) 0%, transparent 58%)',
            }}
          />
        </>
      ) : (
        <div className="absolute inset-0 pointer-events-none">{renderMotifSvg(event.motif, c1, c2, c3)}</div>
      )}

      {/* Top Tag (ZERO countdown badge, clean calendar origin) */}
      <div className="relative z-10 flex items-center justify-between gap-2 p-2.5 sm:p-3">
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(7,17,26,0.78)',
            borderColor: `${c2}66`,
            color: c3,
          }}
        >
          <Calendar className="w-3 h-3 shrink-0" />
          <span>{calLabel}</span>
        </span>

        {event.titleAr && (
          <span
            className="font-arabic text-xs sm:text-sm font-bold px-2.5 py-0.5 rounded-lg bg-[#07111a]/75 backdrop-blur-md border border-white/10"
            style={{ color: c3 }}
          >
            {event.titleAr}
          </span>
        )}
      </div>

      {/* Bottom Multi-Scale Colorful Typography */}
      <div className={`relative z-10 ${compact ? 'p-3' : 'p-3.5 sm:p-5'} space-y-1 max-w-[88%]`}>
        <h3
          className={`${
            compact ? 'text-base sm:text-lg' : 'text-lg sm:text-2xl'
          } font-extrabold leading-tight tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]`}
          style={{
            backgroundImage: `linear-gradient(90deg, #ffffff 0%, ${c3} 55%, ${c2} 100%)`,
            WebkitBackgroundClip: 'text',
            color: 'transparent',
          }}
        >
          {mainTitle}
        </h3>

        <p className="text-[11px] sm:text-xs font-medium text-slate-200 line-clamp-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
          {subTitle}
        </p>

        {!hidePromptHint && (
          <div className="pt-0.5 flex items-center gap-1.5 text-[10px] font-bold" style={{ color: c2 }}>
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>
              {lang === 'bn' ? 'ট্যাপ করে উৎপত্তি ও শরয়ী বিশ্লেষণ পড়ুন' : 'Tap to read origin & Islamic Shariah view'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};


// ==================== src/components/EventShariahModal.tsx ====================
interface EventShariahModalProps {
  event: ScheduledEventItem | null;
  lang: Language;
  onClose: () => void;
}

const STATUS_STYLE: Record<
  ShariahStatus,
  { border: string; bg: string; text: string; icon: React.FC<{ className?: string }> }
> = {
  obligatory: {
    border: 'border-emerald-500/45',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-300',
    icon: CheckCircle2,
  },
  sunnah: {
    border: 'border-emerald-500/45',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-300',
    icon: CheckCircle2,
  },
  recommended: {
    border: 'border-sky-500/45',
    bg: 'bg-sky-500/15',
    text: 'text-sky-300',
    icon: CheckCircle2,
  },
  permissible: {
    border: 'border-amber-500/45',
    bg: 'bg-amber-500/15',
    text: 'text-amber-300',
    icon: Info,
  },
  caution: {
    border: 'border-orange-500/45',
    bg: 'bg-orange-500/15',
    text: 'text-orange-300',
    icon: ShieldAlert,
  },
  prohibited: {
    border: 'border-rose-500/45',
    bg: 'bg-rose-500/15',
    text: 'text-rose-300',
    icon: ShieldAlert,
  },
};

export const EventShariahModal: React.FC<EventShariahModalProps> = ({ event, lang, onClose }) => {
  if (!event) return null;

  const st = STATUS_STYLE[event.shariahStatus] || STATUS_STYLE.permissible;
  const StatusIcon = st.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 shadow-2xl">
        {/* Hero Artwork Header */}
        <div className="relative aspect-video w-full overflow-hidden bg-[#07111a]">
          <EventArtworkPoster event={event} lang={lang} hidePromptHint />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="absolute top-3 right-3 z-20 w-10 h-10 rounded-xl bg-[#07111a]/85 backdrop-blur-md border border-white/20 text-slate-100 flex items-center justify-center hover:bg-[#07111a]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 sm:p-6 space-y-4 pb-safe">
          {/* Shariah Classification Bar */}
          <div className={`rounded-xl border ${st.border} ${st.bg} p-3 flex items-start gap-2.5`}>
            <StatusIcon className={`w-5 h-5 shrink-0 mt-0.5 ${st.text}`} />
            <div className="min-w-0 flex-1">
              <div className={`text-xs font-bold ${st.text}`}>
                {lang === 'bn' ? 'শরয়ী বিধান ও অবস্থান:' : 'Islamic / Shariah Ruling:'}{' '}
                {lang === 'bn' ? event.shariahLabelBn : event.shariahLabelEn}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {event.titleEn} {event.titleAr ? `· ${event.titleAr}` : ''}
              </div>
            </div>
          </div>

          {/* 1. Background & Origin */}
          <section className="rounded-xl bg-[#07111a] border border-white/10 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
              <Info className="w-4 h-4 shrink-0" />
              <span>{lang === 'bn' ? 'দিবসটির পটভূমি ও উৎপত্তি' : 'Background & Historical Origin'}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {lang === 'bn' ? event.originBn : event.originEn}
            </p>
          </section>

          {/* 2. Islamic / Shariah Analysis */}
          <section className="rounded-xl bg-[#07111a] border border-white/10 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <Scale className="w-4 h-4 shrink-0" />
              <span>{lang === 'bn' ? 'ইসলামী ও শরয়ী বিশ্লেষণ (করণীয় ও বর্জনীয়)' : 'Islamic / Shariah Analysis & Guidance'}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {lang === 'bn' ? event.shariahAnalysisBn : event.shariahAnalysisEn}
            </p>
          </section>

          {/* 3. Quran & Hadith Evidence */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-400 px-0.5">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>{lang === 'bn' ? 'কুরআন ও সহীহ হাদীসের দলিল' : 'Quran & Authentic Hadith Evidence'}</span>
            </div>

            <div className="rounded-xl bg-emerald-950/30 border border-emerald-500/25 p-3.5 space-y-1">
              <div className="text-[11px] font-bold text-emerald-400">{event.quranRef.verseRef}</div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {lang === 'bn' ? event.quranRef.textBn : event.quranRef.textEn}
              </p>
            </div>

            <div className="rounded-xl bg-amber-950/25 border border-amber-500/25 p-3.5 space-y-1">
              <div className="text-[11px] font-bold text-amber-400">{event.hadithRef.source}</div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {lang === 'bn' ? event.hadithRef.textBn : event.hadithRef.textEn}
              </p>
            </div>
          </section>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold transition-colors"
          >
            {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};


// ==================== src/components/FloatingBroadcastBanner.tsx ====================
export interface FloatingSlideItem {
  id: string;
  mediaType: 'image' | 'video' | 'event';
  url: string;
  blobKey?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  withSound?: boolean;
  linkUrl?: string;
  eventItem?: ScheduledEventItem;
}

const ROTATE_SEQUENCE: Exclude<BroadcastTransitionType, 'rotate_all'>[] = [
  'side_swipe',
  'center_fire',
  'freeze_shatter',
  'center_rip',
  'paper_crumple',
  'right_roll',
  'lightning_burn',
  'venetian_blinds',
  'pixel_dissolve',
];

interface FloatingBroadcastBannerProps {
  broadcast: BroadcastConfig;
  siteConfig: SiteCustomizationConfig;
  brandLogo: BrandLogoConfig;
  lang: Language;
  dateOffsetDays: number;
  hijriOffsetDays: number;
  onSelectEvent?: (ev: ScheduledEventItem) => void;
  /** Optional overrides when Admin live-previews transitions inside Broadcast Studio */
  previewSlides?: FloatingSlideItem[];
  overrideTransition?: BroadcastTransitionType;
  manualTriggerTick?: number;
}

export const FloatingBroadcastBanner: React.FC<FloatingBroadcastBannerProps> = ({
  broadcast,
  siteConfig,
  brandLogo,
  lang,
  dateOffsetDays,
  hijriOffsetDays,
  onSelectEvent,
  previewSlides,
  overrideTransition,
  manualTriggerTick,
}) => {
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [slideIdx, setSlideIdx] = useState(0);
  const [prevSlide, setPrevSlide] = useState<FloatingSlideItem | null>(null);
  const [activeEffect, setActiveEffect] = useState<Exclude<BroadcastTransitionType, 'rotate_all'>>('side_swipe');
  const [rotateStep, setRotateStep] = useState(0);
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [userUnmuted, setUserUnmuted] = useState(true);
  const [nonWideVideoIds, setNonWideVideoIds] = useState<Record<string, boolean>>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prevSlideRef = useRef<FloatingSlideItem | null>(null);
  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Re-evaluate time every 30 seconds so Maghrib-to-Maghrib Hijri events trigger live in real time
  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const floatingSlides = useMemo<FloatingSlideItem[]>(() => {
    if (previewSlides && previewSlides.length > 0) return previewSlides;

    const items: FloatingSlideItem[] = [];
    const now = nowTick;

    // 1. Active manual photo/video slides (Strictly clean: NO default badge or checkmark overlays)
    const adminSlides = (broadcast.slides || []).filter((s) => s.expiresAt > now);
    adminSlides.forEach((s) => {
      items.push({
        id: s.id,
        mediaType: s.mediaType,
        url: s.url,
        blobKey: s.blobKey,
        title: (s.title || '').trim(),
        subtitle: (s.message || '').trim() || undefined,
        withSound: s.withSound,
        linkUrl: s.linkUrl,
      });
    });

    // 2. Active scheduled events (Bangla/English 00:00-24:00 + Arabic Maghrib-to-Maghrib 24h)
    if (broadcast.autoEventsEnabled !== false) {
      const scheduled = getActiveScheduledEvents(now, dateOffsetDays, hijriOffsetDays, lang);
      scheduled.forEach((ev) => {
        items.push({
          id: `evt-${ev.id}`,
          mediaType: 'event',
          url: ev.artworkSrc || '',
          title: lang === 'bn' ? ev.titleBn : ev.titleEn,
          subtitle: lang === 'bn' ? ev.subtitleBn : ev.subtitleEn,
          eventItem: ev,
        });
      });
    }

    // 3. Legacy single manual banner fallback
    if (adminSlides.length === 0 && (broadcast.imageUrl || broadcast.title || broadcast.message)) {
      items.push({
        id: 'legacy-main',
        mediaType: 'image',
        url: broadcast.imageUrl || '',
        title: (broadcast.title || '').trim(),
        subtitle: (broadcast.message || '').trim() || undefined,
      });
    }

    return items;
  }, [previewSlides, nowTick, broadcast, lang, dateOffsetDays, hijriOffsetDays]);

  // Resolve IndexedDB blobs for slides
  useEffect(() => {
    let active = true;
    const keys = floatingSlides.map((s) => s.blobKey).filter(Boolean) as string[];
    if (keys.length === 0) return;
    (async () => {
      const loaded: Record<string, string> = {};
      for (const k of keys) {
        if (!blobUrls[k]) {
          const u = await getBlobObjectUrl(k);
          if (u) loaded[k] = u;
        }
      }
      if (active && Object.keys(loaded).length > 0) {
        setBlobUrls((prev) => ({ ...prev, ...loaded }));
      }
    })();
    return () => {
      active = false;
    };
  }, [floatingSlides, blobUrls]);

  // Reset slide index when broadcast updated
  useEffect(() => {
    setSlideIdx(0);
    setPrevSlide(null);
  }, [broadcast.updatedAt]);

  const safeSlideIdx = floatingSlides.length > 0 ? slideIdx % floatingSlides.length : 0;
  const activeSlide = floatingSlides[safeSlideIdx] || null;

  const triggerSlideChange = (nextIndex: number) => {
    const outgoing = activeSlide;
    const mode = overrideTransition || broadcast.transitionType || 'side_swipe';
    let chosen: Exclude<BroadcastTransitionType, 'rotate_all'>;
    if (mode === 'rotate_all') {
      chosen = ROTATE_SEQUENCE[rotateStep % ROTATE_SEQUENCE.length];
      setRotateStep((s) => s + 1);
    } else {
      chosen = mode;
    }

    if (outgoing && floatingSlides.length > 1) {
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
      prevSlideRef.current = outgoing;
      setPrevSlide(outgoing);
      setActiveEffect(chosen);
      animTimerRef.current = setTimeout(() => {
        setPrevSlide(null);
      }, 2500);
    }
    setSlideIdx(nextIndex);
  };

  // Manual demo trigger from AdminPanel
  useEffect(() => {
    if (manualTriggerTick && manualTriggerTick > 0 && floatingSlides.length > 1) {
      triggerSlideChange((safeSlideIdx + 1) % floatingSlides.length);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manualTriggerTick]);

  // Auto-cycle when 2+ slides exist
  useEffect(() => {
    if (!broadcast.enabled && !previewSlides) return;
    if (floatingSlides.length <= 1) return;
    if (activeSlide?.mediaType === 'video') return;
    const timer = setInterval(() => {
      triggerSlideChange((safeSlideIdx + 1) % floatingSlides.length);
    }, 7600);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [broadcast.enabled, previewSlides, floatingSlides.length, activeSlide?.mediaType, safeSlideIdx, broadcast.transitionType, overrideTransition]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || activeSlide?.mediaType !== 'video') return;
    const allowSound = !!activeSlide.withSound && userUnmuted;
    vid.muted = !allowSound;
    vid.play().catch(() => {
      vid.muted = true;
      vid.play().catch(() => {});
    });
  }, [activeSlide, userUnmuted]);

  // Completely blank mode when Admin deletes/clears broadcast AND hides default logo (and no events active)
  if (!previewSlides && (!broadcast.enabled || (floatingSlides.length === 0 && broadcast.showDefaultLogoWhenEmpty === false))) {
    return null;
  }

  const radiusCls =
    siteConfig.cardRadius === 'xl'
      ? 'rounded-xl'
      : siteConfig.cardRadius === '3xl'
        ? 'rounded-3xl'
        : 'rounded-2xl';

  const glowColors =
    broadcast.underGlowColors && broadcast.underGlowColors.length >= 2
      ? broadcast.underGlowColors
      : ['#f59e0b', '#10b981', '#06b6d4', '#ec4899'];

  const glowEnabled = broadcast.underGlowEnabled !== false;

  const getMediaSrc = (s: FloatingSlideItem | null) => {
    if (!s) return '';
    return s.blobKey ? blobUrls[s.blobKey] || s.url : s.url;
  };

  const renderSlideBody = (slide: FloatingSlideItem, isExitingLayer = false) => {
    if (slide.mediaType === 'event' && slide.eventItem) {
      return <EventArtworkPoster event={slide.eventItem} lang={lang} compact />;
    }

    const src = getMediaSrc(slide);
    const isNonWideVideo = !!nonWideVideoIds[slide.id];
    const hasBottomCaption = !!(slide.title || slide.subtitle);

    if (src) {
      return (
        <div className="relative w-full h-full bg-[#07111a] overflow-hidden">
          {slide.mediaType === 'video' && !isExitingLayer ? (
            <>
              {/* Blurred 16:9 ambient layer if uploaded video is portrait/square/4:3 so full subject stays uncropped inside 16:9 */}
              {isNonWideVideo && (
                <video
                  src={src}
                  playsInline
                  autoPlay
                  loop
                  muted
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-55 pointer-events-none"
                />
              )}
              <video
                ref={videoRef}
                key={slide.id}
                src={src}
                playsInline
                autoPlay
                loop={floatingSlides.length === 1}
                muted={!slide.withSound || !userUnmuted}
                onLoadedMetadata={(e) => {
                  const el = e.currentTarget;
                  if (el.videoWidth && el.videoHeight) {
                    const ratio = el.videoWidth / el.videoHeight;
                    const nonWide = ratio < 1.54 || ratio > 2.02;
                    setNonWideVideoIds((prev) =>
                      prev[slide.id] === nonWide ? prev : { ...prev, [slide.id]: nonWide }
                    );
                  }
                }}
                onEnded={() => {
                  if (floatingSlides.length > 1) {
                    triggerSlideChange((safeSlideIdx + 1) % floatingSlides.length);
                  }
                }}
                className={`relative z-10 w-full h-full block ${
                  isNonWideVideo ? 'object-contain' : 'object-cover object-center'
                }`}
              />
            </>
          ) : (
            <img
              src={src}
              alt={slide.title || 'Broadcast'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center block"
            />
          )}

          {/* Subtle gradient scrim ONLY when bottom caption text exists */}
          {hasBottomCaption && (
            <div className="absolute inset-x-0 bottom-0 h-2/5 z-10 bg-gradient-to-t from-[#07111a]/95 via-[#07111a]/45 to-transparent pointer-events-none" />
          )}

          {/* Audio toggle ONLY when video has sound enabled (zero top badges or extra text) */}
          {slide.mediaType === 'video' && slide.withSound && !isExitingLayer && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setUserUnmuted((u) => !u);
              }}
              aria-label={userUnmuted ? 'Mute video' : 'Unmute video'}
              className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-[#07111a]/75 backdrop-blur-md border border-white/20 text-slate-100 flex items-center justify-center"
            >
              {userUnmuted ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
          )}

          {/* Bottom title ONLY if Admin actually entered a title/subtitle */}
          {hasBottomCaption && (
            <div className="absolute inset-x-0 bottom-0 z-20 p-3.5 pointer-events-none">
              {slide.title && (
                <div className="text-xs sm:text-sm text-white font-bold truncate drop-shadow">
                  {slide.title}
                </div>
              )}
              {slide.subtitle && (
                <p className="text-[11px] text-slate-200 line-clamp-2 mt-0.5 drop-shadow">
                  {slide.subtitle}
                </p>
              )}
            </div>
          )}
        </div>
      );
    }

    // Text-only / Logo-backed manual broadcast card (clean, zero top badges)
    return (
      <div className="relative w-full h-full bg-gradient-to-br from-[#07111a] via-[#0c1a26] to-[#0a221d] p-4 flex items-center gap-4 overflow-hidden">
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 border-amber-500/50 overflow-hidden bg-[#07111a] shrink-0 shadow-lg">
          <BrandLogo config={brandLogo} />
        </div>
        {hasBottomCaption && (
          <div className="min-w-0 flex-1">
            {slide.title && <div className="text-sm font-bold text-amber-300 truncate">{slide.title}</div>}
            {slide.subtitle && <p className="text-xs text-slate-300 mt-1 line-clamp-3">{slide.subtitle}</p>}
          </div>
        )}
      </div>
    );
  };

  const renderRealisticFireOverlay = () => (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      {/* Charred dark outer halo + multi-layered flickering flames */}
      <div className="relative w-52 h-52 bc-fx-fire-ring flex items-center justify-center">
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(254,249,195,0.95) 0%, rgba(251,146,60,0.92) 32%, rgba(220,38,38,0.75) 56%, rgba(28,12,4,0.85) 78%, transparent 100%)',
            boxShadow: '0 0 56px 24px rgba(234,88,12,0.85)',
          }}
        />
        <svg viewBox="0 0 180 180" className="w-full h-full bc-fx-flame-flicker" aria-hidden="true">
          <defs>
            <radialGradient id="realisticFlameOuter" cx="50%" cy="55%" r="55%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="42%" stopColor="#fb923c" />
              <stop offset="78%" stopColor="#dc2626" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="realisticFlameCore" cx="50%" cy="60%" r="45%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Organic multi-tongue flames radiating & licking upward */}
          <path
            d="M90 10 C105 38 134 40 128 72 C152 68 164 95 144 114 C160 132 136 164 108 154 C100 172 76 172 68 154 C38 164 18 132 36 112 C16 94 28 66 52 70 C48 38 75 36 90 10 Z"
            fill="url(#realisticFlameOuter)"
          />
          <path
            d="M90 36 C102 58 118 65 112 88 C128 88 132 114 114 126 C112 146 68 146 66 126 C46 114 52 88 68 88 C62 65 78 58 90 36 Z"
            fill="url(#realisticFlameCore)"
          />
        </svg>
        {/* Glowing flying embers */}
        <span className="bc-fx-ember absolute left-10 top-12 w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_8px_#fbbf24]" />
        <span className="bc-fx-ember absolute right-10 top-14 w-1.5 h-1.5 rounded-full bg-orange-400 shadow-[0_0_8px_#fb923c]" style={{ animationDelay: '0.28s' }} />
        <span className="bc-fx-ember absolute left-1/2 top-8 w-2 h-2 rounded-full bg-yellow-200 shadow-[0_0_10px_#fef08a]" style={{ animationDelay: '0.52s' }} />
        <span className="bc-fx-ember absolute right-14 bottom-12 w-1.5 h-1.5 rounded-full bg-red-400 shadow-[0_0_8px_#f87171]" style={{ animationDelay: '0.75s' }} />
      </div>
    </div>
  );

  const renderExitingOverlay = () => {
    if (!prevSlide) return null;

    if (activeEffect === 'freeze_shatter') {
      return (
        <div key={`fx-${prevSlide.id}-${slideIdx}`} className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
          <div className="absolute inset-0 bc-shard-tl">{renderSlideBody(prevSlide, true)}</div>
          <div className="absolute inset-0 bc-shard-tr">{renderSlideBody(prevSlide, true)}</div>
          <div className="absolute inset-0 bc-shard-bl">{renderSlideBody(prevSlide, true)}</div>
          <div className="absolute inset-0 bc-shard-br">{renderSlideBody(prevSlide, true)}</div>
          <div
            className="absolute inset-0 bc-fx-freeze-glaze"
            style={{
              background:
                'radial-gradient(circle, rgba(186,230,253,0.55) 0%, rgba(56,189,248,0.35) 55%, rgba(14,165,233,0.65) 100%)',
            }}
          />
        </div>
      );
    }

    if (activeEffect === 'center_rip') {
      return (
        <div key={`fx-${prevSlide.id}-${slideIdx}`} className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
          <div className="absolute inset-0 bc-rip-left">{renderSlideBody(prevSlide, true)}</div>
          <div className="absolute inset-0 bc-rip-right">{renderSlideBody(prevSlide, true)}</div>
        </div>
      );
    }

    if (activeEffect === 'venetian_blinds') {
      return (
        <div key={`fx-${prevSlide.id}-${slideIdx}`} className="absolute inset-0 z-20 pointer-events-none flex flex-col">
          {[0, 1, 2, 3, 4, 5, 6].map((slat) => (
            <div
              key={slat}
              className="flex-1 overflow-hidden relative bc-blind-slat bg-[#0c1a26]"
              style={{ animationDelay: `${slat * 110}ms` }}
            >
              <div
                className="w-full h-[700%] absolute left-0"
                style={{ top: `${-slat * 100}%` }}
              >
                {renderSlideBody(prevSlide, true)}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (activeEffect === 'pixel_dissolve') {
      const cols = 6;
      const rows = 4;
      const cells = Array.from({ length: cols * rows }, (_, idx) => idx);
      return (
        <div
          key={`fx-${prevSlide.id}-${slideIdx}`}
          className="absolute inset-0 z-20 pointer-events-none grid grid-cols-6 grid-rows-4"
        >
          {cells.map((idx) => {
            const delay = ((idx * 37) % 11) * 90;
            return (
              <div
                key={idx}
                className="bc-pixel-cell bg-[#0c1a26] border border-amber-500/15"
                style={{
                  animationDelay: `${delay}ms`,
                  background:
                    idx % 3 === 0
                      ? 'rgba(12, 26, 38, 0.96)'
                      : idx % 3 === 1
                        ? 'rgba(15, 32, 48, 0.94)'
                        : 'rgba(245, 158, 11, 0.25)',
                }}
              />
            );
          })}
        </div>
      );
    }

    return (
      <div
        key={`fx-${prevSlide.id}-${slideIdx}`}
        className={`absolute inset-0 z-20 pointer-events-none overflow-hidden bc-exit-${activeEffect}`}
      >
        {renderSlideBody(prevSlide, true)}

        {/* Realistic Center Fire Ring + Multi-Tongue Flames + Flying Embers */}
        {activeEffect === 'center_fire' && renderRealisticFireOverlay()}

        {/* Right-Side Paper Roll Cylinder */}
        {activeEffect === 'right_roll' && (
          <div
            className="absolute top-0 bottom-0 bc-fx-roll-cylinder rounded-full shadow-[-8px_0_22px_rgba(0,0,0,0.85)]"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(226,232,240,0.92) 45%, rgba(100,116,139,0.75) 100%)',
            }}
          />
        )}

        {/* Lightning Strike & Realistic Flame Burn Overlay */}
        {activeEffect === 'lightning_burn' && (
          <>
            {renderRealisticFireOverlay()}
            <svg
              viewBox="0 0 320 180"
              className="absolute inset-0 w-full h-full bc-fx-lightning-bolt"
              aria-hidden="true"
            >
              <rect width="320" height="180" fill="rgba(255,255,255,0.22)" />
              <polyline
                points="168,0 144,58 176,66 138,128 164,132 142,180"
                fill="none"
                stroke="#fef08a"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="168,0 144,58 176,66 138,128 164,132 142,180"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </>
        )}
      </div>
    );
  };

  const handleBannerTap = () => {
    if (!activeSlide) return;
    if (activeSlide.mediaType === 'event' && activeSlide.eventItem && onSelectEvent) {
      onSelectEvent(activeSlide.eventItem);
      return;
    }
    if (activeSlide.linkUrl) {
      try {
        const u = new URL(activeSlide.linkUrl.startsWith('http') ? activeSlide.linkUrl : `https://${activeSlide.linkUrl}`);
        const a = document.createElement('a');
        a.href = u.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
      } catch {
        // Ignore invalid link
      }
    }
  };

  return (
    <div className="relative pt-1 pb-3">
      {/* Multi-Color Animated Under-Glow Lighting (3-4 Admin-customizable stops) */}
      {glowEnabled && (
        <div
          aria-hidden="true"
          className="hadi-under-glow absolute inset-x-4 -bottom-1 h-8 rounded-full blur-xl pointer-events-none"
          style={{
            background: `linear-gradient(90deg, ${glowColors.join(', ')})`,
          }}
        />
      )}

      {/* Ambient Depth Frame */}
      <div
        aria-hidden="true"
        className="absolute inset-x-3 top-2.5 bottom-1.5 rounded-3xl border border-white/10 opacity-70 pointer-events-none"
        style={
          glowEnabled
            ? {
                background: `linear-gradient(90deg, ${glowColors[0]}26, ${glowColors[1]}1f, ${glowColors[glowColors.length - 1]}26)`,
              }
            : undefined
        }
      />

      <div
        className={`relative ${radiusCls} bg-[#0c1a26] border border-amber-500/35 overflow-hidden shadow-[0_18px_38px_-12px_rgba(245,158,11,0.28)]`}
      >
        {activeSlide ? (
          <div
            onClick={handleBannerTap}
            role={activeSlide.eventItem || activeSlide.linkUrl ? 'button' : undefined}
            tabIndex={activeSlide.eventItem || activeSlide.linkUrl ? 0 : undefined}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && (activeSlide.eventItem || activeSlide.linkUrl)) {
                e.preventDefault();
                handleBannerTap();
              }
            }}
            className={`relative w-full aspect-video bg-[#07111a] overflow-hidden ${
              activeSlide.eventItem || activeSlide.linkUrl ? 'cursor-pointer' : ''
            }`}
          >
            {/* Incoming Active Slide */}
            <div key={`in-${activeSlide.id}-${slideIdx}`} className={`absolute inset-0 z-10 bc-enter-${activeEffect === 'side_swipe' ? 'side_swipe' : 'center_fire'}`}>
              {renderSlideBody(activeSlide)}
            </div>

            {/* Exiting Animated Transition Layer */}
            {renderExitingOverlay()}

            {/* Left / Right carousel controls when 2+ slides */}
            {floatingSlides.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerSlideChange((safeSlideIdx - 1 + floatingSlides.length) % floatingSlides.length);
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-[#07111a]/75 border border-white/15 text-slate-100 flex items-center justify-center hover:bg-[#07111a]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerSlideChange((safeSlideIdx + 1) % floatingSlides.length);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-[#07111a]/75 border border-white/15 text-slate-100 flex items-center justify-center hover:bg-[#07111a]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        ) : (
          /* Default Brand Logo Card when no broadcast or scheduled event is active & showDefaultLogoWhenEmpty is ON (Zero top badges) */
          <div className="relative w-full aspect-video bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.14)_0%,rgba(16,185,129,0.08)_45%,#07111a_100%)] flex flex-col items-center justify-center p-4 select-none overflow-hidden">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-amber-500/65 overflow-hidden bg-[#07111a] shadow-[0_0_26px_rgba(245,158,11,0.25)]">
              <BrandLogo config={brandLogo} />
            </div>
            <div className="mt-2 text-center">
              <div className="text-sm font-extrabold text-slate-100 tracking-tight">
                {siteConfig.appName || 'Hadi Assistant'}
              </div>
              <div className="text-[11px] text-amber-300/90">
                {lang === 'bn'
                  ? siteConfig.taglineBn || 'স্মার্ট পার্সোনাল ওয়ার্কস্পেস'
                  : siteConfig.taglineEn || 'Smart Personal Workspace'}
              </div>
            </div>
          </div>
        )}

        {/* Carousel pagination dots when 2+ slides */}
        {floatingSlides.length > 1 && (
          <div className="bg-[#07111a]/90 border-t border-white/5 px-3 py-1.5 flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-300 truncate font-medium">{activeSlide?.title || ''}</span>
            <div className="flex items-center gap-1 shrink-0">
              {floatingSlides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => triggerSlideChange(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === safeSlideIdx ? 'w-4 bg-amber-400' : 'w-1.5 bg-slate-600'
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


// ==================== src/components/LiveStorageModal.tsx ====================
interface LiveStorageModalProps {
  open: boolean;
  onClose: () => void;
}

export const LiveStorageModal: React.FC<LiveStorageModalProps> = ({ open, onClose }) => {
  const {
    lang,
    storageSummary,
    isCloudAdminVerified,
    security,
    setIsAdminPanelOpen,
    setAdminSubSection,
    openAdminPanel,
    refreshStorageOverview,
    toggleStorageDriveFromModal,
    toggleStorageR2FromModal,
  } = useApp();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  if (!open) return null;

  const canManage = isCloudAdminVerified && security.isAdminLoggedIn;
  const gdriveItems = storageSummary.drives.filter((d) => d.provider === 'gdrive');
  const r2Items = storageSummary.drives.filter((d) => d.provider === 'r2');

  const freeBytes = Math.max(0, storageSummary.totalBytes - storageSummary.usedBytes);
  const usedPct =
    storageSummary.totalBytes > 0
      ? Math.min(100, Math.round((storageSummary.usedBytes / storageSummary.totalBytes) * 100))
      : 0;

  const handleOpenStorageSettings = () => {
    onClose();
    if (security.isAdminLoggedIn) {
      setIsAdminPanelOpen(true);
      setAdminSubSection('storage');
    } else {
      openAdminPanel();
    }
  };

  const handleRefresh = async () => {
    if (!canManage) return;
    setRefreshing(true);
    try {
      await refreshStorageOverview();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-emerald-500/30 p-5 space-y-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-100">
                {lang === 'bn' ? 'লাইভ স্টোরেজ ড্যাশবোর্ড' : 'Live Storage Breakdown'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {lang === 'bn'
                  ? 'সংযুক্ত Google Drive ও Cloudflare R2-এর তাৎক্ষণিক অবস্থা'
                  : 'Real-time connected Google Drive & Cloudflare R2 breakdown'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {canManage && (
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                aria-label="Refresh storage overview"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#07111a] border border-white/15 text-emerald-300 flex items-center justify-center hover:bg-[#112231]"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close storage modal"
              className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-white/10 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Total Summary Strip */}
        <div className="rounded-2xl bg-[#07111a] border border-emerald-500/25 p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#0c1a26] border border-white/10 p-2.5">
              <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'মোট ধারণক্ষমতা' : 'Total Capacity'}</div>
              <div className="text-sm sm:text-base font-extrabold text-white font-mono-num mt-0.5">
                {formatStorageBytes(storageSummary.totalBytes)}
              </div>
            </div>
            <div className="rounded-xl bg-[#0c1a26] border border-white/10 p-2.5">
              <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'ব্যবহৃত (Used)' : 'Used'}</div>
              <div className="text-sm sm:text-base font-extrabold text-amber-300 font-mono-num mt-0.5">
                {formatStorageBytes(storageSummary.usedBytes)}
              </div>
            </div>
            <div className="rounded-xl bg-[#0c1a26] border border-white/10 p-2.5">
              <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'ফাঁকা (Free)' : 'Free'}</div>
              <div className="text-sm sm:text-base font-extrabold text-emerald-300 font-mono-num mt-0.5">
                {formatStorageBytes(freeBytes)}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-slate-300">
                {storageSummary.enabledCount} / {storageSummary.drives.length}{' '}
                {lang === 'bn' ? 'টি স্টোরেজ চালু (ON)' : 'Storages Active'}
              </span>
              <span className="text-amber-300 font-mono-num">{usedPct}% Used</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 transition-all duration-500"
                style={{ width: `${usedPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Google Drive Accounts Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-sky-300 px-0.5">
            <span className="flex items-center gap-1.5">
              <Cloud className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সংযুক্ত Google Drive একাউন্ট' : 'Connected Google Drive Accounts'}</span>
            </span>
            <span className="font-mono-num text-[11px] text-slate-400">{gdriveItems.length}</span>
          </div>

          {gdriveItems.length === 0 ? (
            <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 text-xs text-slate-400 text-center">
              {lang === 'bn' ? 'কোনো Google Drive এখনো সংযুক্ত নয়' : 'No Google Drive connected yet'}
            </div>
          ) : (
            <div className="space-y-2">
              {gdriveItems.map((d) => {
                const free = Math.max(0, d.limitBytes - d.usedBytes);
                const pct = d.limitBytes > 0 ? Math.min(100, Math.round((d.usedBytes / d.limitBytes) * 100)) : 0;
                const isBusy = busyId === d.id;
                return (
                  <div key={d.id} className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">{d.label}</div>
                        <div className="text-[11px] text-slate-400 font-mono-num">
                          {formatStorageBytes(d.usedBytes)} / {formatStorageBytes(d.limitBytes)} ·{' '}
                          <span className="text-emerald-400">{formatStorageBytes(free)} Free</span>
                        </div>
                      </div>

                      {canManage ? (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={d.enabled}
                          disabled={isBusy}
                          onClick={async () => {
                            setBusyId(d.id);
                            try {
                              await toggleStorageDriveFromModal(d.id, !d.enabled);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 shrink-0 ${
                            d.enabled
                              ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                              : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                          }`}
                        >
                          <span
                            className={`w-6 h-3.5 rounded-full p-0.5 flex items-center transition-colors ${
                              d.enabled ? 'bg-emerald-500 justify-end' : 'bg-slate-600 justify-start'
                            }`}
                          >
                            <span className="w-2.5 h-2.5 rounded-full bg-white" />
                          </span>
                          <span>{isBusy ? '...' : d.enabled ? 'ON' : 'OFF'}</span>
                        </button>
                      ) : (
                        <span
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border shrink-0 ${
                            d.enabled
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : 'bg-slate-800 border-white/10 text-slate-400'
                          }`}
                        >
                          {d.enabled ? 'ON' : 'OFF'}
                        </span>
                      )}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full bg-sky-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cloudflare R2 Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-amber-300 px-0.5">
            <span className="flex items-center gap-1.5">
              <Database className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সংযুক্ত Cloudflare R2 বাকেট' : 'Connected Cloudflare R2 Buckets'}</span>
            </span>
            <span className="font-mono-num text-[11px] text-slate-400">{r2Items.length}</span>
          </div>

          {r2Items.length === 0 ? (
            <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 text-xs text-slate-400 text-center">
              {lang === 'bn' ? 'কোনো Cloudflare R2 এখনো সংযুক্ত নয়' : 'No Cloudflare R2 bucket connected yet'}
            </div>
          ) : (
            <div className="space-y-2">
              {r2Items.map((r) => {
                const free = Math.max(0, r.limitBytes - r.usedBytes);
                const pct = r.limitBytes > 0 ? Math.min(100, Math.round((r.usedBytes / r.limitBytes) * 100)) : 0;
                const isBusy = busyId === r.id;
                return (
                  <div key={r.id} className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">{r.label}</div>
                        <div className="text-[11px] text-slate-400 font-mono-num">
                          {formatStorageBytes(r.usedBytes)} / {formatStorageBytes(r.limitBytes)} ·{' '}
                          <span className="text-emerald-400">{formatStorageBytes(free)} Free</span>
                        </div>
                      </div>

                      {canManage ? (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={r.enabled}
                          disabled={isBusy}
                          onClick={async () => {
                            setBusyId(r.id);
                            try {
                              await toggleStorageR2FromModal(r.id, !r.enabled);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 shrink-0 ${
                            r.enabled
                              ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                              : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                          }`}
                        >
                          <span
                            className={`w-6 h-3.5 rounded-full p-0.5 flex items-center transition-colors ${
                              r.enabled ? 'bg-emerald-500 justify-end' : 'bg-slate-600 justify-start'
                            }`}
                          >
                            <span className="w-2.5 h-2.5 rounded-full bg-white" />
                          </span>
                          <span>{isBusy ? '...' : r.enabled ? 'ON' : 'OFF'}</span>
                        </button>
                      ) : (
                        <span
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border shrink-0 ${
                            r.enabled
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : 'bg-slate-800 border-white/10 text-slate-400'
                          }`}
                        >
                          {r.enabled ? 'ON' : 'OFF'}
                        </span>
                      )}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row gap-2 pt-1 pb-safe">
          {security.isAdminLoggedIn && (
            <button
              type="button"
              onClick={handleOpenStorageSettings}
              className="flex-1 min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-extrabold flex items-center justify-center gap-2"
            >
              <Settings2 className="w-4 h-4" />
              <span>{lang === 'bn' ? 'স্টোরেজ সেটিংস / নতুন যোগ করুন' : 'Storage Settings / Add Drive or R2'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold"
          >
            {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};


// ==================== src/components/LockModal.tsx ====================
export const LockModal: React.FC = () => {
  const { lockRequest, closeLockModal, security, setSecurity, uid, lang } = useApp();
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioStatus, setBioStatus] = useState('');

  useEffect(() => {
    if (lockRequest) {
      setPinInput('');
      setError('');
      setBioStatus('');
      isBiometricSupported().then(setBioAvailable);
    }
  }, [lockRequest]);

  if (!lockRequest) return null;

  const t = TEXT[lang];
  const isHisab = lockRequest.target === 'hisab';
  const expectedPin = isHisab ? security.hisabPin : security.adminPin;
  const hisabMode = security.hisabLockMode || 'pin';
  const showBiometricBtn = isHisab
    ? hisabMode === 'biometric' || hisabMode === 'both' || security.biometricEnabled
    : security.biometricEnabled;
  const showPinForm = !isHisab || hisabMode !== 'biometric' || !bioAvailable || !!expectedPin;

  const titleMap = {
    hisab: lang === 'bn' ? 'হাদি হিসাব আনলক করুন' : 'Unlock Hadi Hisab',
    admin_login: lang === 'bn' ? 'অ্যাডমিন প্যানেল লগইন' : 'Admin Panel Login',
    admin_logout: lang === 'bn' ? 'অ্যাডমিন থেকে লগআউট যাচাই' : 'Verify Admin Logout',
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (expectedPin && pinInput.trim() === expectedPin) {
      const cb = lockRequest.onSuccess;
      closeLockModal();
      cb();
    } else {
      setError(t.wrongPin);
    }
  };

  const handleBiometric = async () => {
    setError('');
    setBioStatus(lang === 'bn' ? 'ফিঙ্গারপ্রিন্ট যাচাই হচ্ছে...' : 'Verifying biometric...');

    if (!security.biometricCredentialId) {
      const newCred = await registerBiometricCredential(uid);
      if (newCred) {
        setSecurity((prev) => ({ ...prev, biometricCredentialId: newCred, biometricEnabled: true }));
        const cb = lockRequest.onSuccess;
        closeLockModal();
        cb();
        return;
      }
    }

    const res = await verifyBiometricCredential(security.biometricCredentialId);
    if (res.ok) {
      const cb = lockRequest.onSuccess;
      closeLockModal();
      cb();
    } else {
      setBioStatus('');
      setError(
        lang === 'bn'
          ? 'ফিঙ্গারপ্রিন্ট যাচাই সম্পন্ন হয়নি — নিচে পাসওয়ার্ড/পিন ব্যবহার করুন।'
          : 'Biometric failed or unavailable — please enter your Password / PIN below.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">{titleMap[lockRequest.target]}</h3>
              <p className="text-xs text-slate-400">{t.unlockTitle}</p>
            </div>
          </div>
          <button
            onClick={closeLockModal}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            aria-label={t.cancel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {showBiometricBtn && (
          <div className="mb-4">
            <button
              type="button"
              onClick={handleBiometric}
              className="w-full min-h-[48px] flex items-center justify-center gap-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] font-semibold text-sm transition-colors active:scale-[0.98]"
            >
              <Fingerprint className="w-5 h-5" />
              <span>{t.useBiometric}</span>
            </button>
            {!bioAvailable && (
              <p className="mt-1.5 text-[11px] text-slate-400 text-center">
                {lang === 'bn'
                  ? 'ডিভাইসে বায়োমেট্রিক না থাকলে সরাসরি নিচের পাসওয়ার্ড ব্যবহার করুন'
                  : 'If biometric is unavailable on this browser, use your PIN below'}
              </p>
            )}
            {bioStatus && <p className="mt-2 text-xs text-amber-300 text-center">{bioStatus}</p>}
          </div>
        )}

        {showBiometricBtn && showPinForm && (
          <div className="relative flex items-center py-2 mb-3">
            <div className="flex-grow border-t border-white/10" />
            <span className="mx-3 text-xs text-slate-400">{t.orUsePin}</span>
            <div className="flex-grow border-t border-white/10" />
          </div>
        )}

        {showPinForm && (
          <form onSubmit={handlePinSubmit} className="space-y-3">
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                inputMode="text"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setError('');
                }}
                placeholder={t.enterPin}
                autoFocus
                className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                {isHisab
                  ? lang === 'bn'
                    ? 'সেটিংসে আপনার সেট করা পিন দিন'
                    : 'Enter the PIN you configured in Settings'
                  : lang === 'bn'
                    ? 'ডিফল্ট পিন: 1234 (সেটিংস থেকে যেকোনো সময় বদলানো যাবে)'
                    : 'Default PIN: 1234 (customizable anytime in Settings)'}
              </span>
            </p>

            {error && (
              <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <div className="flex gap-2.5 pt-1 pb-safe">
              <button
                type="button"
                onClick={closeLockModal}
                className="flex-1 min-h-[46px] rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium transition-colors"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07111a] text-sm font-bold transition-colors"
              >
                {t.unlockBtn}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};


// ==================== src/components/HomeDashboard.tsx ====================
export interface ToolCardDef {
  id: ToolId;
  bn: string;
  en: string;
  subBn: string;
  subEn: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
}

export const TOOL_CATALOG: ToolCardDef[] = [
  { id: 'hisab', bn: 'হাদি হিসাব', en: 'Hadi Hisab', subBn: 'আয়-ব্যয়, দেনা ও পাওনা', subEn: 'Ledger & Parties', icon: Wallet, accent: 'text-amber-400' },
  { id: 'faraez', bn: 'ফারায়েজ ও সিরাজী', en: 'Faraez & Siraji', subBn: 'শরয়ী বণ্টন ও PDF', subEn: 'Estate & PDF', icon: Scale, accent: 'text-emerald-400' },
  { id: 'books', bn: 'বুক লাইব্রেরি', en: 'Book Library', subBn: 'খালি লাইব্রেরি / কাস্টম PDF', subEn: 'Empty / Custom PDFs', icon: BookOpen, accent: 'text-amber-300' },
  { id: 'drama', bn: 'ড্রামা ও মুভি', en: 'Drama & Movies', subBn: 'থাম্বনেইল ও এপিসোড প্লেয়ার', subEn: 'Thumbnails & Episodes', icon: Film, accent: 'text-rose-400' },
  { id: 'docs', bn: 'ডকুমেন্ট ও অ্যাপস', en: 'Docs & Apps', subBn: 'প্রয়োজনীয় ফাইল ও অ্যাপ', subEn: 'Files & Apps', icon: Package, accent: 'text-sky-400' },
  { id: 'premium', bn: 'প্রিমিয়াম সাবস্ক্রিপশন', en: 'Premium Plans', subBn: 'মেয়াদ সিলেক্ট ও TrxID', subEn: 'Plans & TrxID', icon: Crown, accent: 'text-amber-400' },
  { id: 'vpn', bn: 'ভিপিএন (VPN)', en: 'VPN', subBn: 'হাই-স্পিড সিকিউর', subEn: 'Fast & Private', icon: Shield, accent: 'text-emerald-400' },
  { id: 'proxy', bn: 'প্রক্সি (Proxy)', en: 'Proxy', subBn: 'ডেডিকেটেড IPv4/SOCKS5', subEn: 'Dedicated Proxy', icon: Globe, accent: 'text-cyan-400' },
  { id: 'ai_prompts', bn: 'এআই প্রম্পট', en: 'AI Prompts', subBn: '১-ক্লিক কপি লাইব্রেরি', subEn: '1-Click Copy', icon: Bot, accent: 'text-violet-400' },
  { id: 'photo_edit', bn: 'ছবি এডিট', en: 'Photo Edit', subBn: 'প্রিসেট ও প্রম্পট গ্রিড', subEn: 'Visual Presets', icon: ImageIcon, accent: 'text-pink-400' },
  { id: 'prayer', bn: 'নামাজের সময় ও নফল', en: 'Prayer & Nafl Times', subBn: 'ফজর, জুমা, নফল ও অ্যালার্ম', subEn: 'Azan, Rules & Alarm', icon: Compass, accent: 'text-emerald-300' },
  { id: 'qr', bn: 'কিউআর স্ক্যান ও মেকার', en: 'QR Scan & Maker', subBn: 'ক্যামেরা/গ্যালারি স্ক্যান', subEn: 'Scan & Generate', icon: QrCode, accent: 'text-amber-400' },
  { id: 'pdf_maker', bn: 'পিডিএফ মেকার', en: 'PDF Maker', subBn: 'মাল্টি-কালার আসল PDF', subEn: 'Real PDF Export', icon: FileText, accent: 'text-orange-400' },
  { id: 'shopping', bn: 'অনলাইন শপিং', en: 'Online Shopping', subBn: 'থাম্বনেইল অফার ও প্রোমো', subEn: 'Deals & Promos', icon: ShoppingBag, accent: 'text-lime-400' },
  { id: 'password_vault', bn: 'পাসওয়ার্ড ভল্ট', en: 'Password Vault', subBn: 'নিরাপদ পাসওয়ার্ড স্টোর', subEn: 'Credential Vault', icon: KeyRound, accent: 'text-amber-300' },
  { id: 'photo_vault', bn: 'পার্সোনাল ফটো ভল্ট', en: 'Photo Vault', subBn: 'ফোল্ডার ও অফলাইন গ্যালারি', subEn: 'Offline Folders', icon: ImageIcon, accent: 'text-teal-400' },
  { id: 'video_vault', bn: 'পার্সোনাল ভিডিও ভল্ট', en: 'Video Vault', subBn: 'ফোল্ডার ও অফলাইন প্লেয়ার', subEn: 'Offline Player', icon: Video, accent: 'text-indigo-400' },
];

export const HomeDashboard: React.FC = () => {
  const {
    lang,
    dateOffsetDays,
    hijriOffsetDays,
    broadcast,
    enabledTools,
    openTool,
    lastEnteredTool,
    siteConfig,
    brandLogo,
  } = useApp();

  const [query, setQuery] = useState('');
  const [pressingId, setPressingId] = useState<ToolId | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<ScheduledEventItem | null>(null);

  const tri = useMemo(() => getTriDates(dateOffsetDays, hijriOffsetDays, lang), [dateOffsetDays, hijriOffsetDays, lang]);

  const visibleTools = TOOL_CATALOG.filter(
    (t) =>
      enabledTools[t.id] &&
      (t.bn.toLowerCase().includes(query.toLowerCase()) ||
        t.en.toLowerCase().includes(query.toLowerCase()) ||
        t.subBn.toLowerCase().includes(query.toLowerCase()))
  );

  const handleTapTool = (id: ToolId) => {
    setPressingId(id);
    setTimeout(() => {
      setPressingId(null);
      openTool(id);
    }, 110);
  };

  const radiusCls =
    siteConfig.cardRadius === 'xl'
      ? 'rounded-xl'
      : siteConfig.cardRadius === '3xl'
        ? 'rounded-3xl'
        : 'rounded-2xl';

  const gridCls =
    siteConfig.gridColumns === 3
      ? 'grid-cols-3 sm:grid-cols-3 lg:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';

  const styleVariant = siteConfig.styleVariant || 'glass_neon';
  const glowOpacity = Math.max(0, Math.min(100, Number(siteConfig.borderGlowIntensity ?? 65))) / 100;
  const catGlowEnabled = !!siteConfig.categoryGlowEnabled;
  const catGlowColors =
    siteConfig.categoryGlowColors && siteConfig.categoryGlowColors.length >= 2
      ? siteConfig.categoryGlowColors
      : ['#10b981', '#06b6d4', '#f59e0b', '#ec4899'];

  // Card styling per layout variant
  const getVariantSurfaceClass = () => {
    if (styleVariant === 'minimal_card') {
      return 'bg-[#0c1a26] border-white/15 shadow-sm';
    }
    if (styleVariant === 'bold_editorial') {
      return 'bg-gradient-to-br from-[#0c1a26] to-[#07111a] border-amber-500/35 shadow-lg';
    }
    // glass_neon
    return 'bg-[#0c1a26]/85 backdrop-blur-md border-white/15 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.6)]';
  };

  return (
    <div className="space-y-4">
      {/* Tri-Date Card */}
      <div className={`${radiusCls} ${getVariantSurfaceClass()} border p-4`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-amber-400 font-semibold">
            {lang === 'bn' ? 'আজকের ত্রি-তারিখ' : 'Today’s Tri-Calendar'}
          </span>
          <span className="text-[10px] text-slate-400">
            {tri.isAfterMaghrib
              ? lang === 'bn'
                ? `মাগরিব পরবর্তী (${tri.maghribTimeStr})`
                : `After Maghrib`
              : lang === 'bn'
                ? `মাগরিব: ${tri.maghribTimeStr}`
                : `Maghrib: ${tri.maghribTimeStr}`}
          </span>
        </div>

        <div className="text-lg sm:text-xl font-extrabold text-slate-100 mt-1 tracking-tight">{tri.gregorian}</div>

        <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span style={{ color: siteConfig.hijriColor || '#34d399' }} className="font-semibold">
            {lang === 'bn' ? 'হিজরি:' : 'Hijri:'} {tri.hijri}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span style={{ color: siteConfig.banglaColor || '#fbbf24' }} className="font-semibold">
            {lang === 'bn' ? 'বঙ্গাব্দ:' : 'Bangla:'} {tri.bangla}
          </span>
        </div>
      </div>

      {/* Interactive 3D Floating Broadcast Banner with 9 Transition Effects + Animated Under-Glow + 90 Scheduled Events */}
      <FloatingBroadcastBanner
        broadcast={broadcast}
        siteConfig={siteConfig}
        brandLogo={brandLogo}
        lang={lang}
        dateOffsetDays={dateOffsetDays}
        hijriOffsetDays={hijriOffsetDays}
        onSelectEvent={(ev) => setSelectedEvent(ev)}
      />

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lang === 'bn' ? '১৭টি টুলস থেকে খুঁজুন...' : 'Search across 17 tools...'}
          className={`w-full min-h-[44px] pl-10 pr-4 ${radiusCls} bg-[#0c1a26] border border-white/10 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 transition-colors`}
        />
      </div>

      {/* Adsterra Native Banner Slot (Hidden for Admin) */}
      <AdsterraBannerSlot slotType="nativeBanner" />

      {/* 17 Tools Grid (Supports Floating Categories, Multi-color Under-Glow, Custom Category Button Colors, and 3 Design Variants) */}
      <div className="relative">
        {catGlowEnabled && (
          <div
            aria-hidden="true"
            className="hadi-under-glow absolute inset-x-4 top-10 -bottom-2 rounded-3xl blur-2xl pointer-events-none opacity-45"
            style={{
              background: `linear-gradient(120deg, ${catGlowColors.join(', ')})`,
            }}
          />
        )}

        <div className="relative z-10 flex items-center justify-between mb-2.5 px-0.5">
          <h2 className="text-sm font-bold text-slate-200">
            {lang === 'bn' ? 'সব টুলস ও ক্যাটাগরি' : 'All Tools & Categories'}
          </h2>
          <span className="text-[11px] text-slate-400 font-mono-num">
            {visibleTools.length} / {TOOL_CATALOG.length}
          </span>
        </div>

        <div className={`relative z-10 grid ${gridCls} gap-2.5`}>
          {visibleTools.map((tool, idx) => {
            const Icon = tool.icon;
            const isGreen = pressingId === tool.id || lastEnteredTool === tool.id;
            const customBgOrAccent = siteConfig.categoryColors?.[tool.id];
            const activeCol = siteConfig.activeCategoryColor || '#10b981';
            const glowStop = catGlowColors[idx % catGlowColors.length];

            const cardStyle: React.CSSProperties = {
              animationDelay: siteConfig.floatingCategories ? `${(idx % 5) * 260}ms` : undefined,
            };

            if (isGreen) {
              cardStyle.borderColor = activeCol;
              cardStyle.backgroundColor = `${activeCol}2a`;
              cardStyle.boxShadow = `0 0 ${Math.round(18 * glowOpacity)}px ${activeCol}55`;
            } else if (customBgOrAccent) {
              cardStyle.borderColor = `${customBgOrAccent}80`;
              cardStyle.background = `linear-gradient(145deg, ${customBgOrAccent}28, rgba(12,26,38,0.92))`;
              if (catGlowEnabled || glowOpacity > 0.4) {
                cardStyle.boxShadow = `0 8px 20px -10px ${customBgOrAccent}80`;
              }
            } else if (catGlowEnabled) {
              cardStyle.boxShadow = `0 10px 22px -12px ${glowStop}66`;
            }

            return (
              <div
                key={tool.id}
                className={`relative ${siteConfig.floatingCategories ? 'hadi-float-tile' : ''}`}
                style={siteConfig.floatingCategories ? { animationDelay: `${(idx % 6) * 220}ms` } : undefined}
              >
                {catGlowEnabled && (
                  <div
                    aria-hidden="true"
                    className="hadi-under-glow absolute inset-x-3 -bottom-1 h-4 rounded-full blur-md pointer-events-none"
                    style={{ backgroundColor: customBgOrAccent || glowStop, opacity: 0.45 * glowOpacity }}
                  />
                )}
                <button
                  onClick={() => handleTapTool(tool.id)}
                  style={cardStyle}
                  className={`relative w-full text-left ${radiusCls} border p-3.5 flex flex-col justify-between gap-2.5 min-h-[108px] transition-all active:scale-[0.97] ${
                    isGreen
                      ? ''
                      : `${getVariantSurfaceClass()} hover:bg-[#112231] hover:border-emerald-500/45`
                  }`}
                >
                  <div
                    style={
                      isGreen
                        ? { backgroundColor: activeCol, borderColor: activeCol, color: '#07111a' }
                        : customBgOrAccent
                          ? { backgroundColor: `${customBgOrAccent}26`, borderColor: `${customBgOrAccent}70`, color: customBgOrAccent }
                          : undefined
                    }
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                      isGreen || customBgOrAccent ? '' : `bg-[#07111a] border-white/10 ${tool.accent}`
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div
                      style={
                        isGreen
                          ? { color: activeCol }
                          : customBgOrAccent
                            ? { color: '#f8fafc' }
                            : undefined
                      }
                      className={`text-xs sm:text-sm font-bold leading-snug ${
                        isGreen ? '' : styleVariant === 'bold_editorial' ? 'text-amber-100' : 'text-slate-100'
                      }`}
                    >
                      {lang === 'bn' ? tool.bn : tool.en}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                      {lang === 'bn' ? tool.subBn : tool.subEn}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Banner Ad Slot (Hidden for Admin) */}
      <AdsterraBannerSlot slotType="banner" />

      {/* Event Islamic/Shariah Analysis Detail Modal */}
      <EventShariahModal event={selectedEvent} lang={lang} onClose={() => setSelectedEvent(null)} />
    </div>
  );
};


// ==================== src/components/MyOrdersView.tsx ====================
function inferProviderFromMethod(label: string): PaymentProvider {
  const lower = label.toLowerCase();
  if (lower.includes('bkash') || lower.includes('বিকাশ')) return 'bkash';
  if (lower.includes('nagad') || lower.includes('নগদ')) return 'nagad';
  if (lower.includes('rocket') || lower.includes('রকেট')) return 'rocket';
  if (lower.includes('binance') || lower.includes('বাইনান্স')) return 'binance';
  if (lower.includes('upay') || lower.includes('উপায়')) return 'upay';
  return 'custom';
}

export const MyOrdersView: React.FC = () => {
  const { uid, lang, serviceOrders, openTool, setActiveModalId } = useApp();
  const [filter, setFilter] = useState<'all' | 'pending' | 'verified'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const myOrders = serviceOrders.filter((o) => o.deviceUid === uid);
  const filtered = myOrders.filter((o) => (filter === 'all' ? true : o.status === filter));

  const pendingCount = myOrders.filter((o) => o.status === 'pending').length;
  const approvedCount = myOrders.filter((o) => o.status === 'verified').length;

  const handleCopy = (val: string) => {
    void navigator.clipboard?.writeText(val);
    setCopiedId(val);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-4">
      {/* Header Summary Card */}
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {lang === 'bn' ? 'মাই অর্ডার ও পারচেজ হিস্ট্রি' : 'My Orders & Purchase History'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {lang === 'bn'
                  ? 'আপনার সব অর্ডারের পেন্ডিং ও অ্যাপ্রুভড স্ট্যাটাস লাইভ দেখুন'
                  : 'Track pending and admin-approved purchases live'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModalId('support')}
            className="h-9 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-amber-300 flex items-center gap-1.5 shrink-0"
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'সাপোর্ট' : 'Support'}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#07111a] border border-white/10 p-2.5 text-center">
            <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'মোট অর্ডার' : 'Total'}</div>
            <div className="text-lg font-bold font-mono-num text-slate-100">{formatNum(myOrders.length, lang)}</div>
          </div>
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2.5 text-center">
            <div className="text-[10px] text-amber-300">{lang === 'bn' ? 'পেন্ডিং' : 'Pending'}</div>
            <div className="text-lg font-bold font-mono-num text-amber-400">{formatNum(pendingCount, lang)}</div>
          </div>
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-2.5 text-center">
            <div className="text-[10px] text-emerald-300">{lang === 'bn' ? 'অ্যাপ্রুভড' : 'Approved'}</div>
            <div className="text-lg font-bold font-mono-num text-emerald-400">{formatNum(approvedCount, lang)}</div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#07111a] p-1 rounded-xl border border-white/10">
          {([
            { id: 'all', bn: 'সব অর্ডার', en: 'All' },
            { id: 'pending', bn: 'পেন্ডিং', en: 'Pending' },
            { id: 'verified', bn: 'অ্যাপ্রুভড', en: 'Approved' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] rounded-lg text-xs font-bold transition-colors ${
                filter === tab.id ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300 hover:text-white'
              }`}
            >
              {lang === 'bn' ? tab.bn : tab.en}
            </button>
          ))}
        </div>
      </div>

      {/* Order Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-6 text-center space-y-3">
          <Package className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-xs text-slate-400">
            {lang === 'bn'
              ? 'এখনো কোনো অর্ডার পাওয়া যায়নি। প্রিমিয়াম, ভিপিএন, প্রক্সি বা ডকুমেন্ট থেকে অর্ডার করতে পারেন।'
              : 'No orders found yet. Order any Premium Plan, VPN, Proxy, or Document to track here.'}
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => openTool('premium')}
              className="min-h-[40px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold"
            >
              {lang === 'bn' ? 'প্রিমিয়াম দেখুন' : 'View Premium'}
            </button>
            <button
              type="button"
              onClick={() => openTool('vpn')}
              className="min-h-[40px] rounded-xl bg-white/10 text-slate-200 text-xs font-bold"
            >
              {lang === 'bn' ? 'ভিপিএন / প্রক্সি' : 'VPN / Proxy'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((o) => {
            const isApproved = o.status === 'verified';
            const prov = inferProviderFromMethod(o.paymentMethod);
            const dateStr = new Date(o.createdAt).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <div
                key={o.id}
                className={`rounded-2xl bg-[#0c1a26] border p-3.5 space-y-2.5 ${
                  isApproved ? 'border-emerald-500/35' : 'border-amber-500/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PaymentLogo provider={prov} className="w-9 h-9 shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-100 truncate">{o.planName}</h3>
                      <p className="text-[11px] text-slate-400">
                        {o.paymentMethod} · {dateStr}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-amber-400 font-mono-num">{formatMoney(o.amount, lang)}</div>
                    <span
                      className={`inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                        isApproved
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/35'
                      }`}
                    >
                      {isApproved ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      <span>
                        {isApproved
                          ? lang === 'bn'
                            ? 'অ্যাপ্রুভড (Verified)'
                            : 'Approved'
                          : lang === 'bn'
                            ? 'পেন্ডিং (অপেক্ষমাণ)'
                            : 'Pending'}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-[#07111a] border border-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <CreditCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-slate-400">TrxID:</span>
                    <span className="font-mono-num font-bold text-slate-200 truncate">{o.trxId}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(o.trxId)}
                    className="inline-flex items-center gap-1 text-amber-400 font-bold"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedId === o.trxId ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : lang === 'bn' ? 'কপি' : 'Copy'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>অর্ডার আইডি: <strong className="font-mono-num text-slate-300">{o.id}</strong></span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className={`w-3.5 h-3.5 ${isApproved ? 'text-emerald-400' : 'text-amber-400'}`} />
                    {isApproved
                      ? lang === 'bn'
                        ? 'সার্ভিস চালু হয়েছে'
                        : 'Service Activated'
                      : lang === 'bn'
                        ? 'অ্যাডমিন যাচাই চলছে'
                        : 'Awaiting Admin Approval'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};


// ==================== src/components/SettingsPage.tsx ====================
const MONTH_NAMES_BN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];
const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const SettingsPage: React.FC = () => {
  const {
    uid,
    lang,
    setLang,
    dateOffsetDays,
    hijriOffsetDays,
    siteConfig,
    security,
    setSecurity,
    setHisabUnlocked,
    openAdminPanel,
    requestUnlock,
  } = useApp();

  const tri = getTriDates(dateOffsetDays, hijriOffsetDays, lang);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);
  const [newHisabPin, setNewHisabPin] = useState(security.hisabPin || '');
  const [newAdminPin, setNewAdminPin] = useState(security.adminPin);
  const [pinSaved, setPinSaved] = useState(false);
  const [pinError, setPinError] = useState('');
  const [bioMsg, setBioMsg] = useState('');

  // Interactive Tri-Calendar state (strictly read-only for Hijri offset — offset is Admin-only!)
  const todayRef = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(() => todayRef.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => todayRef.getMonth());
  const [selectedDay, setSelectedDay] = useState(() => todayRef.getDate());
  const [modalEvent, setModalEvent] = useState<ScheduledEventItem | null>(null);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{
      day: number;
      date: Date;
      tri: ReturnType<typeof getTriDatesForDate>;
      events: ScheduledEventItem[];
      isToday: boolean;
    } | null> = [];

    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(viewYear, viewMonth, d, 12, 0, 0);
      const dayTri = getTriDatesForDate(date, hijriOffsetDays, lang, false);
      const events = getEventsForGregorianDay(date, hijriOffsetDays, lang);
      const isToday =
        d === todayRef.getDate() && viewMonth === todayRef.getMonth() && viewYear === todayRef.getFullYear();
      cells.push({ day: d, date, tri: dayTri, events, isToday });
    }
    return cells;
  }, [viewYear, viewMonth, hijriOffsetDays, lang, todayRef]);

  const selectedDateObj = useMemo(() => {
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const safeDay = Math.min(selectedDay, daysInMonth);
    return new Date(viewYear, viewMonth, safeDay, 12, 0, 0);
  }, [viewYear, viewMonth, selectedDay]);

  const selectedTri = useMemo(
    () => getTriDatesForDate(selectedDateObj, hijriOffsetDays, lang, false),
    [selectedDateObj, hijriOffsetDays, lang]
  );

  const selectedDayEvents = useMemo(
    () => getEventsForGregorianDay(selectedDateObj, hijriOffsetDays, lang),
    [selectedDateObj, hijriOffsetDays, lang]
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  const jumpToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDay(now.getDate());
  };

  const hisabLockOn = security.hisabLockEnabled === true;
  const hisabMode = security.hisabLockMode || 'pin';

  const handleToggleHisabLock = () => {
    setPinError('');
    setBioMsg('');
    if (hisabLockOn) {
      setSecurity((prev) => ({
        ...prev,
        hisabLockEnabled: false,
      }));
      setHisabUnlocked(true);
    } else {
      setSecurity((prev) => ({
        ...prev,
        hisabLockEnabled: true,
        hisabLockMode: prev.hisabLockMode || 'pin',
      }));
      setHisabUnlocked(false);
    }
  };

  const handleRegisterFingerprint = async () => {
    setPinError('');
    const supported = await isBiometricSupported();
    if (!supported) {
      setBioMsg(
        lang === 'bn'
          ? 'এই ব্রাউজার/ডিভাইসে ফিঙ্গারপ্রিন্ট বায়োমেট্রিক সাপোর্ট পাওয়া যায়নি—পিন কোড মোড ব্যবহার করুন।'
          : 'Biometric is not supported on this device/browser — please use PIN mode.'
      );
      return;
    }
    const credId = await registerBiometricCredential(uid);
    if (credId) {
      setSecurity((prev) => ({
        ...prev,
        hisabLockEnabled: true,
        biometricEnabled: true,
        biometricCredentialId: credId,
      }));
      setBioMsg(lang === 'bn' ? 'ফিঙ্গারপ্রিন্ট সফলভাবে সেট হয়েছে!' : 'Fingerprint registered successfully!');
    } else {
      setBioMsg(lang === 'bn' ? 'ফিঙ্গারপ্রিন্ট সেটআপ বাতিল হয়েছে।' : 'Fingerprint setup cancelled.');
    }
  };

  const handleSavePins = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    if (hisabLockOn && (hisabMode === 'pin' || hisabMode === 'both')) {
      const cleanedPin = newHisabPin.trim();
      if (cleanedPin.length < 4) {
        setPinError(
          lang === 'bn'
            ? 'হাদি হিসাব লকের জন্য অন্তত ৪ অক্ষরের একটি পিন দিন।'
            : 'Please set at least a 4-character PIN for Hadi Hisab lock.'
        );
        return;
      }
    }
    setSecurity((prev) => ({
      ...prev,
      hisabPin: newHisabPin.trim() || prev.hisabPin,
      adminPin: newAdminPin.trim() || prev.adminPin,
    }));
    if (hisabLockOn) setHisabUnlocked(false);
    setPinSaved(true);
    setTimeout(() => setPinSaved(false), 1800);
  };

  const handleAdminLogout = () => {
    requestUnlock('admin_logout', () => {
      setSecurity((prev) => ({ ...prev, isAdminLoggedIn: false }));
    });
  };

  return (
    <div className="space-y-4">
      {/* Device UID Card */}
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">{lang === 'bn' ? 'ডিভাইস ইউনিক আইডি (UID)' : 'Device Unique ID (UID)'}</div>
            <div className="text-sm font-bold text-slate-100 font-mono-num">{uid}</div>
          </div>
        </div>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(uid);
            setCopiedUid(true);
            setTimeout(() => setCopiedUid(false), 1500);
          }}
          className="min-h-[40px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-amber-300 flex items-center gap-1.5"
        >
          {copiedUid ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedUid ? (lang === 'bn' ? 'কপি' : 'Copied') : lang === 'bn' ? 'কপি' : 'Copy'}</span>
        </button>
      </div>

      {/* PWA Install Prompt */}
      {!isInstalled && (isInstallable || isIOS) && (
        <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/25 p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-100">
              {lang === 'bn' ? 'ফোনে অ্যাপ হিসেবে ইনস্টল করুন' : 'Install Hadi Assistant App'}
            </div>
            <div className="text-xs text-slate-400">
              {lang === 'bn' ? 'আরও দ্রুত অফলাইন ও ফুল-স্ক্রিন ব্যবহারের জন্য' : 'Faster offline launch & standalone app shell'}
            </div>
          </div>
          <button
            onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07111a] text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'bn' ? 'ইনস্টল' : 'Install'}</span>
          </button>
        </div>
      )}

      {/* Language Switch */}
      <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
          <Globe className="w-4 h-4 text-amber-400" />
          <span>{lang === 'bn' ? 'ভাষা নির্বাচন করুন' : 'App Language'}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setLang('bn')}
            className={`min-h-[44px] rounded-xl text-xs font-bold border transition-colors ${
              lang === 'bn'
                ? 'bg-amber-500 border-amber-500 text-[#07111a]'
                : 'bg-[#07111a] border-white/10 text-slate-300'
            }`}
          >
            বাংলা (ডিফল্ট)
          </button>
          <button
            onClick={() => setLang('en')}
            className={`min-h-[44px] rounded-xl text-xs font-bold border transition-colors ${
              lang === 'en'
                ? 'bg-amber-500 border-amber-500 text-[#07111a]'
                : 'bg-[#07111a] border-white/10 text-slate-300'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Interactive Tri-Calendar & Events Explorer (Hijri date controlled strictly by Admin) */}
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <Calendar className="w-4 h-4 text-amber-400" />
            <span>{lang === 'bn' ? 'ত্রি-ক্যালেন্ডার ও ৯০+ দিবস পঞ্জিকা' : 'Tri-Calendar & Events Explorer'}</span>
          </div>
          <span className="text-[10px] text-slate-400">
            {tri.isAfterMaghrib
              ? lang === 'bn'
                ? 'মাগরিব পরবর্তী'
                : 'After Maghrib'
              : lang === 'bn'
                ? `মাগরিব ${tri.maghribTimeStr}`
                : `Maghrib ${tri.maghribTimeStr}`}
          </span>
        </div>

        {/* Live Today Summary */}
        <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-1">
          <div className="text-[10px] text-slate-400 font-semibold">
            {lang === 'bn' ? 'আজকের নির্ধারিত ত্রি-তারিখ' : "Today's Live Tri-Date"}
          </div>
          <div className="text-base sm:text-lg font-extrabold text-slate-100">{tri.gregorian}</div>
          <div className="text-xs font-semibold flex flex-wrap gap-x-3 gap-y-0.5">
            <span style={{ color: siteConfig.hijriColor || '#34d399' }}>
              {lang === 'bn' ? 'হিজরি:' : 'Hijri:'} {tri.hijri}
            </span>
            <span style={{ color: siteConfig.banglaColor || '#fbbf24' }}>
              {lang === 'bn' ? 'বঙ্গাব্দ:' : 'Bangla:'} {tri.bangla}
            </span>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="min-h-[38px] min-w-[38px] rounded-xl bg-[#07111a] border border-white/15 text-slate-200 flex items-center justify-center hover:bg-[#112231]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="text-center">
            <div className="text-xs sm:text-sm font-extrabold text-amber-300">
              {lang === 'bn'
                ? `${MONTH_NAMES_BN[viewMonth]} ${formatNum(viewYear, 'bn')}`
                : `${MONTH_NAMES_EN[viewMonth]} ${viewYear}`}
            </div>
            <div className="text-[10px] text-slate-400">
              {selectedTri.hijriMonth} · {selectedTri.banglaMonth}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={jumpToday}
              className="min-h-[38px] px-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-bold"
            >
              {lang === 'bn' ? 'আজ' : 'Today'}
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-[#07111a] border border-white/15 text-slate-200 flex items-center justify-center hover:bg-[#112231]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
          {(lang === 'bn' ? WEEKDAYS_BN : WEEKDAYS_EN).map((wd, i) => (
            <div key={wd} className={i === 5 ? 'text-emerald-400' : ''}>
              {wd}
            </div>
          ))}
        </div>

        {/* Tri-Calendar Day Grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="min-h-[54px] rounded-xl bg-[#07111a]/30" />;
            }
            const isSelected = cell.day === selectedDay;
            const hasBn = cell.events.some((e) => e.calendar === 'bn');
            const hasEn = cell.events.some((e) => e.calendar === 'en');
            const hasAr = cell.events.some((e) => e.calendar === 'ar');

            return (
              <button
                key={cell.day}
                type="button"
                onClick={() => setSelectedDay(cell.day)}
                className={`min-h-[54px] p-1 rounded-xl border flex flex-col items-center justify-between transition-all ${
                  isSelected
                    ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.22)]'
                    : cell.isToday
                      ? 'bg-emerald-500/15 border-emerald-400/50'
                      : 'bg-[#07111a] border-white/10 hover:border-white/25'
                }`}
              >
                <span
                  className={`text-xs font-extrabold font-mono-num ${
                    isSelected ? 'text-amber-300' : cell.isToday ? 'text-emerald-300' : 'text-slate-100'
                  }`}
                >
                  {formatNum(cell.day, lang)}
                </span>
                <div className="flex items-center gap-1 text-[9px] font-mono-num leading-none">
                  <span style={{ color: siteConfig.banglaColor || '#fbbf24' }}>
                    {formatNum(cell.tri.banglaDay, lang)}
                  </span>
                  <span className="text-slate-600">/</span>
                  <span style={{ color: siteConfig.hijriColor || '#34d399' }}>
                    {formatNum(cell.tri.hijriDay, lang)}
                  </span>
                </div>
                <div className="h-1.5 flex items-center justify-center gap-0.5">
                  {hasBn && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                  {hasEn && <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />}
                  {hasAr && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Date Details & Event List */}
        <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-100">{selectedTri.gregorian}</span>
            <div className="text-[11px] font-semibold flex gap-2">
              <span style={{ color: siteConfig.hijriColor || '#34d399' }}>{selectedTri.hijri}</span>
              <span className="text-slate-600">·</span>
              <span style={{ color: siteConfig.banglaColor || '#fbbf24' }}>{selectedTri.bangla}</span>
            </div>
          </div>

          {selectedDayEvents.length === 0 ? (
            <p className="text-[11px] text-slate-400 py-1">
              {lang === 'bn'
                ? 'এই তারিখে কোনো নির্ধারিত বিশেষ দিবস নেই। রঙিন বিন্দুযুক্ত তারিখে ট্যাপ করে ৯০টি ইভেন্ট দেখুন।'
                : 'No scheduled special events on this date. Tap any dotted day to view events.'}
            </p>
          ) : (
            <div className="space-y-2 pt-1">
              {selectedDayEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setModalEvent(ev)}
                  className="w-full text-left rounded-xl bg-[#0c1a26] border border-amber-500/25 hover:border-amber-400 p-2.5 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-amber-300 truncate">
                      {lang === 'bn' ? ev.titleBn : ev.titleEn}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      {lang === 'bn' ? ev.shariahLabelBn : ev.shariahLabelEn}
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[10px] font-bold flex items-center gap-1 shrink-0">
                    <Sparkles className="w-3 h-3" />
                    <span>{lang === 'bn' ? 'শরয়ী ব্যাখ্যা' : 'Details'}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Security & Opt-In Hadi Hisab Lock Settings */}
      <form onSubmit={handleSavePins} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{lang === 'bn' ? 'হাদি হিসাব লক ও নিরাপত্তা' : 'Hadi Hisab Lock & Security'}</span>
          </div>
          <button
            type="button"
            onClick={handleToggleHisabLock}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors shrink-0 ${
              hisabLockOn
                ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                : 'bg-white/5 border-white/10 text-slate-300'
            }`}
          >
            {hisabLockOn
              ? lang === 'bn'
                ? 'হিসাব লক চালু'
                : 'Lock ON'
              : lang === 'bn'
                ? 'লক বন্ধ (খোলা)'
                : 'Lock OFF'}
          </button>
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          {hisabLockOn
            ? lang === 'bn'
              ? 'হাদি হিসাবে ঢোকার সময় পিন বা ফিঙ্গারপ্রিন্ট চাইবে। চাইলে যেকোনো সময় বন্ধ করতে পারবেন।'
              : 'Hadi Hisab asks for your PIN or Fingerprint upon entry.'
            : lang === 'bn'
              ? 'ডিফল্টভাবে হাদি হিসাবে কোনো লক নেই — সরাসরি ঢোকা যাবে। প্রয়োজন হলে এখান থেকে পিন বা ফিঙ্গারপ্রিন্ট চালু করুন।'
              : 'No lock by default — opens immediately. Enable PIN or Fingerprint lock here anytime.'}
        </p>

        {hisabLockOn && (
          <div className="rounded-xl bg-[#07111a] border border-amber-500/25 p-3 space-y-3">
            <div className="text-[11px] font-bold text-amber-300">
              {lang === 'bn' ? 'লকের ধরন বাছাই করুন:' : 'Choose Lock Method:'}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'pin', bn: 'পিন কোড', en: 'PIN Code' },
                  { id: 'biometric', bn: 'ফিঙ্গারপ্রিন্ট', en: 'Fingerprint' },
                  { id: 'both', bn: 'দুটোই', en: 'Both' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setSecurity((prev) => ({
                      ...prev,
                      hisabLockMode: m.id,
                      biometricEnabled: m.id === 'biometric' || m.id === 'both' ? true : prev.biometricEnabled,
                    }))
                  }
                  className={`min-h-[38px] rounded-xl text-[11px] font-bold border transition-colors ${
                    hisabMode === m.id
                      ? 'bg-amber-500 border-amber-500 text-[#07111a]'
                      : 'bg-[#0c1a26] border-white/10 text-slate-300'
                  }`}
                >
                  {lang === 'bn' ? m.bn : m.en}
                </button>
              ))}
            </div>

            {(hisabMode === 'pin' || hisabMode === 'both') && (
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  {lang === 'bn' ? 'হাদি হিসাবের পিন সেট করুন (কমপক্ষে ৪ সংখ্যা)' : 'Set Hadi Hisab PIN (min 4 chars)'}
                </label>
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={newHisabPin}
                    onChange={(e) => {
                      setNewHisabPin(e.target.value);
                      setPinError('');
                    }}
                    placeholder={lang === 'bn' ? 'আপনার গোপন পিন লিখুন...' : 'Enter custom PIN...'}
                    className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#0c1a26] border border-white/15 text-xs text-white"
                  />
                </div>
              </div>
            )}

            {(hisabMode === 'biometric' || hisabMode === 'both') && (
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => void handleRegisterFingerprint()}
                  className="w-full min-h-[40px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Fingerprint className="w-4 h-4" />
                  <span>
                    {security.biometricCredentialId
                      ? lang === 'bn'
                        ? 'ফিঙ্গারপ্রিন্ট যুক্ত আছে (পুনরায় সেট করুন)'
                        : 'Fingerprint Linked (Re-register)'
                      : lang === 'bn'
                        ? 'ফিঙ্গারপ্রিন্ট / বায়োমেট্রিক সেট করুন'
                        : 'Register Fingerprint / Biometric'}
                  </span>
                </button>
                {bioMsg && <p className="text-[11px] text-amber-300 text-center">{bioMsg}</p>}
              </div>
            )}
          </div>
        )}

        {security.isAdminLoggedIn && (
          <div className="pt-1 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'অ্যাডমিন পিন/পাসওয়ার্ড' : 'Admin PIN'}
              </label>
              <button
                type="button"
                onClick={() => setSecurity((s) => ({ ...s, biometricEnabled: !s.biometricEnabled }))}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 ${
                  security.biometricEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-400'
                }`}
              >
                <Fingerprint className="w-3 h-3" />
                <span>{security.biometricEnabled ? 'Admin Bio ON' : 'Admin Bio OFF'}</span>
              </button>
            </div>
            <div className="relative">
              <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={newAdminPin}
                onChange={(e) => setNewAdminPin(e.target.value)}
                className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
              />
            </div>
          </div>
        )}

        {pinError && (
          <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
            {pinError}
          </div>
        )}

        {(hisabLockOn || security.isAdminLoggedIn) && (
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-bold text-[#07111a]">
            {pinSaved ? (lang === 'bn' ? 'নিরাপত্তা সেটিংস সেভ হয়েছে!' : 'Security Saved!') : lang === 'bn' ? 'পিন ও লক সেভ করুন' : 'Save Lock Settings'}
          </button>
        )}
      </form>

      {/* Admin Access Box */}
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 space-y-2.5">
        {!security.isAdminLoggedIn ? (
          <button
            onClick={openAdminPanel}
            className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
          >
            <Crown className="w-4 h-4" />
            <span>{lang === 'bn' ? 'অ্যাডমিন প্যানেল লগইন' : 'Admin Panel Login'}</span>
          </button>
        ) : (
          <>
            <button
              onClick={openAdminPanel}
              className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
            >
              <Crown className="w-4 h-4" />
              <span>{lang === 'bn' ? 'অ্যাডমিন কন্ট্রোল সেন্টার খুলুন' : 'Open Admin Control Center'}</span>
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href="/hadi-assistant-cloudflare-pages.zip"
                download="hadi-assistant-cloudflare-pages.zip"
                className="min-h-[44px] px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{lang === 'bn' ? 'Cloudflare Build ZIP' : 'Cloudflare Build ZIP'}</span>
              </a>
              <a
                href="/hadi-assistant-github-source.zip"
                download="hadi-assistant-github-source.zip"
                className="min-h-[44px] px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{lang === 'bn' ? 'GitHub সোর্স কোড ZIP' : 'GitHub Source ZIP'}</span>
              </a>
            </div>
            <button
              onClick={handleAdminLogout}
              className="w-full min-h-[46px] rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>{lang === 'bn' ? 'অ্যাডমিন থেকে লগআউট করুন (বিজ্ঞাপন চালু হবে)' : 'Admin Logout (Resumes User Ads)'}</span>
            </button>
          </>
        )}
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-100">Install on iPhone / iPad</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              1. Tap the <strong>Share</strong> icon in Safari.<br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
            </p>
            <button onClick={() => setShowIOSGuide(false)} className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Event Islamic/Shariah Analysis Modal */}
      <EventShariahModal event={modalEvent} lang={lang} onClose={() => setModalEvent(null)} />
    </div>
  );
};


// ==================== src/components/tools/HadiHisab.tsx ====================
type HisabTab = 'own' | 'creditors' | 'debtors';
type PeriodFilter = 'day' | 'week' | 'month' | 'year';

export const HadiHisab: React.FC = () => {
  const {
    lang,
    ownTransactions,
    setOwnTransactions,
    creditors,
    setCreditors,
    debtors,
    setDebtors,
    subView,
    setSubView,
  } = useApp();

  const [tab, setTab] = useState<HisabTab>('own');
  const [period, setPeriod] = useState<PeriodFilter>('month');

  // Own account form
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txCategory, setTxCategory] = useState('সাধারণ');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Add Member form (Creditors/Debtors)
  const [memberName, setMemberName] = useState('');
  const [memberAmount, setMemberAmount] = useState('');

  // Inline +/- modal inside card action
  const [txModal, setTxModal] = useState<{
    listType: 'creditors' | 'debtors';
    memberId: string;
    memberName: string;
    action: 'add' | 'deduct';
  } | null>(null);
  const [partyDeltaAmount, setPartyDeltaAmount] = useState('');
  const [partyDeltaNote, setPartyDeltaNote] = useState('');

  const now = new Date();
  const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const toLocalISO = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayISO = toLocalISO(localMidnight);
  const currentMonth = todayISO.slice(0, 7);
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = toLocalISO(prevMonthDate).slice(0, 7);

  // Weekly boundary: strictly Saturday (6) to Friday (5)
  const daysSinceSaturday = (localMidnight.getDay() + 1) % 7;
  const weekStartDate = new Date(
    localMidnight.getFullYear(),
    localMidnight.getMonth(),
    localMidnight.getDate() - daysSinceSaturday
  );
  const weekEndDate = new Date(
    weekStartDate.getFullYear(),
    weekStartDate.getMonth(),
    weekStartDate.getDate() + 6
  );
  const weekStartISO = toLocalISO(weekStartDate);
  const weekEndISO = toLocalISO(weekEndDate);

  const stats = useMemo(() => {
    let weekExpense = 0;
    let monthIncome = 0;
    let monthExpense = 0;
    let prevMonthExpense = 0;

    for (const tx of ownTransactions) {
      if (tx.type === 'expense' && tx.dateISO >= weekStartISO && tx.dateISO <= weekEndISO) {
        weekExpense += tx.amount;
      }
      if (tx.dateISO.startsWith(currentMonth)) {
        if (tx.type === 'income') monthIncome += tx.amount;
        else monthExpense += tx.amount;
      }
      if (tx.dateISO.startsWith(prevMonth) && tx.type === 'expense') {
        prevMonthExpense += tx.amount;
      }
    }

    const diffFromLastMonth = monthExpense - prevMonthExpense;
    return { weekExpense, monthIncome, monthExpense, prevMonthExpense, diffFromLastMonth };
  }, [ownTransactions, weekStartISO, weekEndISO, currentMonth, prevMonth]);

  const filteredOwn = useMemo(() => {
    const curYear = todayISO.slice(0, 4);
    return ownTransactions
      .filter((tx) => {
        if (period === 'day') return tx.dateISO === todayISO;
        if (period === 'week') return tx.dateISO >= weekStartISO && tx.dateISO <= weekEndISO;
        if (period === 'month') return tx.dateISO.startsWith(currentMonth);
        return tx.dateISO.startsWith(curYear);
      })
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO) || b.createdAt - a.createdAt);
  }, [ownTransactions, period, todayISO, weekStartISO, weekEndISO, currentMonth]);

  const handleAddOwn = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(txAmount);
    if (!amt || amt <= 0) return;
    const item: OwnTransaction = {
      id: `tx-${Date.now()}`,
      type: txType,
      amount: amt,
      note: txNote.trim() || (txType === 'expense' ? 'খরচ' : 'জমা'),
      category: txCategory,
      dateISO: txDate || todayISO,
      createdAt: Date.now(),
    };
    setOwnTransactions((prev) => [item, ...prev]);
    setTxAmount('');
    setTxNote('');
  };

  const handleBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      ownTransactions,
      creditors,
      debtors,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Hadi_Hisab_Backup_${todayISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetOwn = () => {
    setOwnTransactions([]);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const name = memberName.trim();
    const amt = Number(memberAmount);
    if (!name || isNaN(amt) || amt < 0) return;

    const newMember: PartyMember = {
      id: `pm-${Date.now()}`,
      name,
      balance: amt,
      createdAt: Date.now(),
      history: amt > 0
        ? [
            {
              id: `ph-${Date.now()}`,
              action: 'add',
              amount: amt,
              note: lang === 'bn' ? 'প্রাথমিক হিসাব' : 'Initial balance',
              timestamp: Date.now(),
            },
          ]
        : [],
    };

    if (tab === 'creditors') {
      setCreditors((prev) => [newMember, ...prev]);
    } else {
      setDebtors((prev) => [newMember, ...prev]);
    }
    setMemberName('');
    setMemberAmount('');
  };

  const handlePartyUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txModal) return;
    const amt = Number(partyDeltaAmount);
    if (!amt || amt <= 0) return;

    const updater = (list: PartyMember[]) =>
      list.map((m) => {
        if (m.id !== txModal.memberId) return m;
        const nextBal = txModal.action === 'add' ? m.balance + amt : Math.max(0, m.balance - amt);
        return {
          ...m,
          balance: nextBal,
          history: [
            {
              id: `ph-${Date.now()}`,
              action: txModal.action,
              amount: amt,
              note:
                partyDeltaNote.trim() ||
                (txModal.action === 'add'
                  ? lang === 'bn'
                    ? 'টাকা যোগ করা হয়েছে'
                    : 'Amount added'
                  : lang === 'bn'
                    ? 'টাকা কাটা / পরিশোধ হয়েছে'
                    : 'Amount deducted'),
              timestamp: Date.now(),
            },
            ...m.history,
          ],
        };
      });

    if (txModal.listType === 'creditors') setCreditors(updater);
    else setDebtors(updater);

    setTxModal(null);
    setPartyDeltaAmount('');
    setPartyDeltaNote('');
  };

  // Sub-view: Detailed Transaction History of a clicked Member
  if (subView && subView.startsWith('hisab-member:')) {
    const [, listType, memberId] = subView.split(':') as ['hisab-member', 'creditors' | 'debtors', string];
    const list = listType === 'creditors' ? creditors : debtors;
    const member = list.find((m) => m.id === memberId);

    if (!member) {
      return (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-6 text-center text-sm text-slate-400">
          {lang === 'bn' ? 'মেম্বার পাওয়া যায়নি' : 'Member not found'}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">
              {listType === 'creditors'
                ? lang === 'bn'
                  ? 'যারা টাকা পায় (দেনা)'
                  : 'Creditor (Payable)'
                : lang === 'bn'
                  ? 'যাদের কাছে পাই (পাওনা)'
                  : 'Debtor (Receivable)'}
            </p>
            <h2 className="text-lg font-bold text-slate-100 mt-0.5">{member.name}</h2>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">{lang === 'bn' ? 'বর্তমান ব্যালেন্স' : 'Current Balance'}</div>
            <div className="text-xl font-bold text-amber-400 font-mono-num">{formatMoney(member.balance, lang)}</div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-100">
              {lang === 'bn' ? 'তারিখ ও সময়সহ সম্পূর্ণ হিস্ট্রি' : 'Full Timestamped History'}
            </h3>
            <button
              onClick={() => {
                if (listType === 'creditors') setCreditors((p) => p.filter((x) => x.id !== member.id));
                else setDebtors((p) => p.filter((x) => x.id !== member.id));
                setSubView(null);
              }}
              className="min-h-[38px] px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'কার্ড মুছুন' : 'Delete'}</span>
            </button>
          </div>

          {member.history.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              {lang === 'bn' ? 'এখনো কোনো লেনদেন হিস্ট্রি নেই' : 'No transaction history yet'}
            </p>
          ) : (
            <div className="space-y-2">
              {member.history.map((h) => {
                const dt = new Date(h.timestamp);
                const dateStr = dt.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                });
                return (
                  <div
                    key={h.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#07111a] border border-white/10 p-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-100">{h.note}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{dateStr}</div>
                    </div>
                    <div
                      className={`text-sm font-bold font-mono-num ${
                        h.action === 'add' ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {h.action === 'add' ? '+' : '-'} {formatMoney(h.amount, lang)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  const activePartyList = tab === 'creditors' ? creditors : debtors;
  const totalPartySum = activePartyList.reduce((s, m) => s + m.balance, 0);

  return (
    <div className="space-y-4">
      {/* 3 Sub-tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#0c1a26] border border-white/10">
        <button
          onClick={() => setTab('own')}
          className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors px-2 ${
            tab === 'own' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300 hover:text-white'
          }`}
        >
          {lang === 'bn' ? 'নিজের হিসাব' : 'Own Account'}
        </button>
        <button
          onClick={() => setTab('creditors')}
          className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors px-2 ${
            tab === 'creditors' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300 hover:text-white'
          }`}
        >
          {lang === 'bn' ? 'যারা টাকা পায়' : 'Creditors'}
        </button>
        <button
          onClick={() => setTab('debtors')}
          className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors px-2 ${
            tab === 'debtors' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300 hover:text-white'
          }`}
        >
          {lang === 'bn' ? 'যাদের কাছে পাই' : 'Debtors'}
        </button>
      </div>

      {tab === 'own' && (
        <>
          {/* Summary KPI cards */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-3.5">
              <div className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'এই সপ্তাহে খরচ (শনি–শুক্র)' : 'This Week (Sat–Fri)'}
              </div>
              <div className="text-lg font-bold text-rose-400 font-mono-num mt-1">
                {formatMoney(stats.weekExpense, lang)}
              </div>
            </div>
            <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-3.5">
              <div className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'এই মাসে জমা / খরচ' : 'Month Income / Expense'}
              </div>
              <div className="text-sm font-bold text-emerald-400 font-mono-num mt-1">
                +{formatMoney(stats.monthIncome, lang)}
              </div>
              <div className="text-sm font-bold text-rose-400 font-mono-num">
                -{formatMoney(stats.monthExpense, lang)}
              </div>
            </div>
          </div>

          {/* Monthly Comparison */}
          <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Wallet className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="text-xs text-slate-200">
                {stats.diffFromLastMonth > 0
                  ? lang === 'bn'
                    ? `গত মাসের চেয়ে এই মাসে ${formatMoney(stats.diffFromLastMonth, lang)} বেশি খরচ হয়েছে`
                    : `${formatMoney(stats.diffFromLastMonth, lang)} more spent than last month`
                  : stats.diffFromLastMonth < 0
                    ? lang === 'bn'
                      ? `গত মাসের চেয়ে এই মাসে ${formatMoney(Math.abs(stats.diffFromLastMonth), lang)} কম খরচ হয়েছে`
                      : `${formatMoney(Math.abs(stats.diffFromLastMonth), lang)} less spent than last month`
                    : lang === 'bn'
                      ? 'গত মাসের সাথে খরচের পরিমাণ সমান রয়েছে'
                      : 'Spending matches last month'}
              </div>
            </div>
          </div>

          {/* Add Own Transaction */}
          <form onSubmit={handleAddOwn} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTxType('expense')}
                className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
                  txType === 'expense'
                    ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                    : 'bg-[#07111a] border-white/10 text-slate-400'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>{lang === 'bn' ? 'খরচ' : 'Expense'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTxType('income')}
                className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
                  txType === 'income'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-[#07111a] border-white/10 text-slate-400'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4" />
                <span>{lang === 'bn' ? 'জমা' : 'Income'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <SmartNumberInput
                allowDecimal
                min={0}
                required
                value={txAmount}
                onValueChange={(str) => setTxAmount(str)}
                placeholder={lang === 'bn' ? 'টাকার পরিমাণ' : 'Amount (৳)'}
                className="min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
              />
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                className="min-h-[44px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
              >
                <option value="সাধারণ">{lang === 'bn' ? 'সাধারণ' : 'General'}</option>
                <option value="বাজার">{lang === 'bn' ? 'বাজার' : 'Groceries'}</option>
                <option value="যাতায়াত">{lang === 'bn' ? 'যাতায়াত' : 'Transport'}</option>
                <option value="বিল">{lang === 'bn' ? 'বিল ও ভাড়া' : 'Bills'}</option>
                <option value="আয়">{lang === 'bn' ? 'বেতন / আয়' : 'Salary / Income'}</option>
              </select>
              <input
                type="text"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                placeholder={lang === 'bn' ? 'কী বিবরণে খরচ/জমা...' : 'Note / description...'}
                className="col-span-2 min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold transition-colors"
            >
              {lang === 'bn' ? 'হিসাবে যোগ করুন' : 'Save Transaction'}
            </button>
          </form>

          {/* Period Filter & Backup/Reset */}
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1 bg-[#07111a] p-1 rounded-xl border border-white/10">
                {(['day', 'week', 'month', 'year'] as PeriodFilter[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      period === p ? 'bg-amber-500 text-[#07111a]' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {p === 'day'
                      ? lang === 'bn'
                        ? 'দিন'
                        : 'Day'
                      : p === 'week'
                        ? lang === 'bn'
                          ? 'সপ্তাহ'
                          : 'Week'
                        : p === 'month'
                          ? lang === 'bn'
                            ? 'মাস'
                            : 'Month'
                          : lang === 'bn'
                            ? 'বছর'
                            : 'Year'}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={handleBackupJson}
                  className="min-h-[38px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-200 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>JSON</span>
                </button>
                <button
                  onClick={handleResetOwn}
                  className="min-h-[38px] px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-xs text-rose-300 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
                </button>
              </div>
            </div>

            {filteredOwn.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                {lang === 'bn' ? 'এই সময়ের কোনো লেনদেন পাওয়া যায়নি' : 'No records for this period'}
              </p>
            ) : (
              <div className="space-y-2">
                {filteredOwn.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#07111a] border border-white/10 p-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-100">{tx.note}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {formatNum(tx.dateISO, lang)} · {tx.category}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-bold font-mono-num ${
                          tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'} {formatMoney(tx.amount, lang)}
                      </span>
                      <button
                        onClick={() => setOwnTransactions((p) => p.filter((x) => x.id !== tx.id))}
                        className="p-1.5 text-slate-500 hover:text-rose-400"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {(tab === 'creditors' || tab === 'debtors') && (
        <>
          {/* Prominent Summary KPI Banner: Total Member Count + Grand Total Amount */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-3.5">
              <div className="text-[11px] text-slate-400">
                {tab === 'creditors'
                  ? lang === 'bn'
                    ? 'মোট পাওনাদার (যারা টাকা পায়)'
                    : 'Total Creditors'
                  : lang === 'bn'
                    ? 'মোট দেনাদার (যাদের কাছে পাই)'
                    : 'Total Debtors'}
              </div>
              <div className="text-xl font-bold text-slate-100 font-mono-num mt-1">
                {formatNum(activePartyList.length, lang)} {lang === 'bn' ? 'জন' : 'Members'}
              </div>
            </div>

            <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/25 p-3.5">
              <div className="text-[11px] text-slate-400">
                {tab === 'creditors'
                  ? lang === 'bn'
                    ? 'সবার মিলিয়ে মোট দেনা'
                    : 'Combined Payable'
                  : lang === 'bn'
                    ? 'সবার মিলিয়ে মোট পাওনা'
                    : 'Combined Receivable'}
              </div>
              <div
                className={`text-xl font-bold font-mono-num mt-1 ${
                  tab === 'creditors' ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {formatMoney(totalPartySum, lang)}
              </div>
            </div>
          </div>

          {/* Add New Member */}
          <form onSubmit={handleAddMember} className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <UserPlus className="w-4 h-4 text-amber-400" />
                <span>{lang === 'bn' ? 'নতুন মেম্বার অ্যাড করুন' : 'Add New Member'}</span>
              </div>
              <span className="text-xs font-bold text-amber-400 font-mono-num">
                {formatNum(activePartyList.length, lang)} {lang === 'bn' ? 'জন' : ''} · {formatMoney(totalPartySum, lang)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder={lang === 'bn' ? 'ব্যক্তির নাম লিখুন' : 'Person name'}
                className="min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
              />
              <SmartNumberInput
                allowDecimal
                min={0}
                required
                value={memberAmount}
                onValueChange={(str) => setMemberAmount(str)}
                placeholder={lang === 'bn' ? 'টাকার পরিমাণ' : 'Amount'}
                className="min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold transition-colors"
            >
              {lang === 'bn' ? 'যোগ করুন' : 'Add Member'}
            </button>
          </form>

          {/* Member Cards: Tap middle for full history; strictly 2 buttons at bottom */}
          {activePartyList.length === 0 ? (
            <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-6 text-center text-xs text-slate-400">
              {lang === 'bn' ? 'তালিকায় এখনো কোনো মেম্বার যোগ করা হয়নি' : 'No members added yet'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {activePartyList.map((m) => (
                <div key={m.id} className="rounded-2xl bg-[#0c1a26] border border-white/10 overflow-hidden">
                  {/* Clickable middle area - NO extra buttons in the middle */}
                  <button
                    type="button"
                    onClick={() => setSubView(`hisab-member:${tab}:${m.id}`)}
                    className="w-full text-left px-4 py-4 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors"
                  >
                    <div>
                      <div className="text-base font-bold text-slate-100">{m.name}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {lang === 'bn' ? 'বিস্তারিত হিস্ট্রি দেখতে এখানে চাপুন' : 'Tap here for full transaction history'}
                      </div>
                    </div>
                    <div className="text-lg font-bold text-amber-400 font-mono-num">
                      {formatMoney(m.balance, lang)}
                    </div>
                  </button>

                  {/* Strictly 2 buttons at bottom */}
                  <div className="grid grid-cols-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setTxModal({ listType: tab, memberId: m.id, memberName: m.name, action: 'add' });
                        setPartyDeltaAmount('');
                        setPartyDeltaNote('');
                      }}
                      className="min-h-[46px] flex items-center justify-center gap-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/10 border-r border-white/10 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'টাকা যোগ করুন' : 'Add Amount'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTxModal({ listType: tab, memberId: m.id, memberName: m.name, action: 'deduct' });
                        setPartyDeltaAmount('');
                        setPartyDeltaNote('');
                      }}
                      className="min-h-[46px] flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/10 transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'টাকা কাটুন' : 'Deduct Amount'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Amount Update Modal */}
      {txModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <form
            onSubmit={handlePartyUpdate}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-5 space-y-3 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-100">
              {txModal.memberName} —{' '}
              {txModal.action === 'add'
                ? lang === 'bn'
                  ? '+ টাকা যোগ করুন'
                  : '+ Add Amount'
                : lang === 'bn'
                  ? '- টাকা কাটুন'
                  : '- Deduct Amount'}
            </h3>
            <SmartNumberInput
              allowDecimal
              min={0}
              required
              autoFocus
              value={partyDeltaAmount}
              onValueChange={(str) => setPartyDeltaAmount(str)}
              placeholder={lang === 'bn' ? 'টাকার পরিমাণ লিখুন' : 'Enter amount'}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
            />
            <input
              type="text"
              value={partyDeltaNote}
              onChange={(e) => setPartyDeltaNote(e.target.value)}
              placeholder={lang === 'bn' ? 'নোট / বিবরণ (ঐচ্ছিক)' : 'Note (optional)'}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
            />
            <div className="flex gap-2 pb-safe">
              <button
                type="button"
                onClick={() => setTxModal(null)}
                className="flex-1 min-h-[46px] rounded-xl bg-white/5 text-slate-300 text-sm font-medium"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[46px] rounded-xl bg-amber-500 text-[#07111a] text-sm font-bold"
              >
                {lang === 'bn' ? 'নিশ্চিত করুন' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};


// ==================== src/components/tools/FaraezCalculator.tsx ====================
type UnitType = 'taka' | 'bigha' | 'shotangsho' | 'katha';

const HEIR_FIELDS: { key: keyof HeirCounts; bn: string; en: string; max?: number; isStep?: boolean }[] = [
  { key: 'husband', bn: 'স্বামী', en: 'Husband', max: 1 },
  { key: 'wife', bn: 'স্ত্রী / সহ-স্ত্রী (১–৪ জীবিত)', en: 'Wife / Co-Wives (1-4)', max: 4 },
  { key: 'son', bn: 'আসল ছেলে (রক্তের)', en: 'Biological Son' },
  { key: 'daughter', bn: 'আসল মেয়ে (রক্তের)', en: 'Biological Daughter' },
  { key: 'sonsSon', bn: 'ছেলের ছেলে (পৌত্র)', en: "Son's Son" },
  { key: 'sonsDaughter', bn: 'ছেলের মেয়ে (পৌত্রী)', en: "Son's Daughter" },
  { key: 'father', bn: 'আসল বাবা (জন্মদাতা)', en: 'Biological Father', max: 1 },
  { key: 'mother', bn: 'আসল মা (গর্ভধারিণী)', en: 'Biological Mother', max: 1 },
  { key: 'grandfather', bn: 'দাদা (সহীহ)', en: 'Paternal Grandfather', max: 1 },
  { key: 'paternalGrandmother', bn: 'আসল দাদি (সহীহা)', en: 'Real Paternal Grandmother', max: 1 },
  { key: 'maternalGrandmother', bn: 'আসল নানি (সহীহা)', en: 'Real Maternal Grandmother', max: 1 },
  { key: 'fullBrother', bn: 'আসল ভাই (সহোদর)', en: 'Full Brother (Same Parents)' },
  { key: 'fullSister', bn: 'আসল বোন (সহোদর)', en: 'Full Sister (Same Parents)' },
  { key: 'paternalBrother', bn: 'সৎ ভাই (বৈমাত্রেয় · এক বাবা)', en: 'Paternal Half-Brother (Step Mother)' },
  { key: 'paternalSister', bn: 'সৎ বোন (বৈমাত্রেয় · এক বাবা)', en: 'Paternal Half-Sister (Step Mother)' },
  { key: 'maternalBrother', bn: 'সৎ ভাই (বৈপিত্রেয় · এক মা)', en: 'Maternal Half-Brother (Step Father)' },
  { key: 'maternalSister', bn: 'সৎ বোন (বৈপিত্রেয় · এক মা)', en: 'Maternal Half-Sister (Step Father)' },
  { key: 'fullNephew', bn: 'আপন ভাইয়ের ছেলে', en: "Full Brother's Son" },
  { key: 'fullUncle', bn: 'আপন চাচা', en: 'Full Paternal Uncle' },
  { key: 'fullCousin', bn: 'চাচাতো ভাই', en: 'Paternal Cousin' },
  { key: 'stepFather', bn: 'সৎ বাবা (মায়ের অন্য স্বামী)', en: 'Step-Father', max: 1, isStep: true },
  { key: 'stepMother', bn: 'সৎ মা (বাবার অন্য স্ত্রী)', en: 'Step-Mother(s)', max: 3, isStep: true },
  { key: 'stepGrandmother', bn: 'সৎ দাদি (দাদার অন্য স্ত্রী)', en: 'Step-Grandmother', max: 3, isStep: true },
  { key: 'stepSon', bn: 'সৎ ছেলে (রক্তের নয়)', en: 'Step-Son', isStep: true },
  { key: 'stepDaughter', bn: 'সৎ মেয়ে (রক্তের নয়)', en: 'Step-Daughter', isStep: true },
];

export const FaraezCalculator: React.FC = () => {
  const { lang } = useApp();
  const [unit, setUnit] = useState<UnitType>('taka');
  const [totalEstate, setTotalEstate] = useState<string>('100000');
  const [funeralCost, setFuneralCost] = useState<string>('0');
  const [debtCost, setDebtCost] = useState<string>('0');
  const [heirs, setHeirs] = useState<HeirCounts>(INITIAL_HEIRS);
  const [exporting, setExporting] = useState(false);
  const [exportingImg, setExportingImg] = useState(false);
  const [imgSavedMsg, setImgSavedMsg] = useState('');

  const unitLabelMap: Record<UnitType, { bn: string; en: string }> = {
    taka: { bn: 'টাকা (৳)', en: 'Taka (৳)' },
    bigha: { bn: 'বিঘা', en: 'Bigha' },
    shotangsho: { bn: 'শতাংশ', en: 'Shotangsho' },
    katha: { bn: 'কাঠা', en: 'Katha' },
  };

  const totalNum = Math.max(0, Number(totalEstate) || 0);
  const funeralNum = Math.max(0, Number(funeralCost) || 0);
  const debtNum = Math.max(0, Number(debtCost) || 0);
  const netEstate = Math.max(0, totalNum - funeralNum - debtNum);

  const result = useMemo(() => calculateSirajiFaraez(heirs), [heirs]);

  const updateHeir = (key: keyof HeirCounts, val: number, max?: number) => {
    let n = Math.max(0, Math.floor(Number.isFinite(val) ? val : 0));
    if (max !== undefined) n = Math.min(max, n);
    setHeirs((prev) => ({ ...prev, [key]: n }));
  };

  const formatAmount = (val: number) => {
    const fixed = unit === 'taka' ? Math.round(val * 100) / 100 : Number(val.toFixed(4));
    const s = fixed.toLocaleString('en-IN', { maximumFractionDigits: unit === 'taka' ? 2 : 4 });
    return lang === 'bn' ? `${formatNum(s, 'bn')} ${unitLabelMap[unit].bn}` : `${s} ${unitLabelMap[unit].en}`;
  };

  const buildReceiptHtml = () => {
    const today = new Date().toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' });
    const rowsHtml = result.rows
      .map((r) => {
        const totalShare = netEstate * r.totalRatio;
        const perPerson = netEstate * r.perHeadRatio;
        return `
          <tr>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f172a;">${lang === 'bn' ? r.nameBn : r.nameEn} (${formatNum(r.count, lang)})</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#475569;">${lang === 'bn' ? r.category : r.categoryEn}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#b45309;font-weight:600;">${r.fractionLabel} (${formatNum((r.totalRatio * 100).toFixed(2), lang)}%)</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#047857;">${formatAmount(totalShare)}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${formatAmount(perPerson)}</td>
          </tr>
        `;
      })
      .join('');

    const blockedHtml =
      result.blockedRows.length > 0
        ? `<div style="margin-top:16px;padding:12px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;">
            <h3 style="margin:0 0 6px;font-size:14px;color:#b91c1c;">${lang === 'bn' ? 'মাহজুব (বঞ্চিত) ওয়ারিশগণ:' : 'Mahjub (Blocked) Heirs:'}</h3>
            <ul style="margin:0;font-size:12px;color:#7f1d1d;padding-left:18px;">
              ${result.blockedRows
                .map((b) => `<li><strong>${lang === 'bn' ? b.nameBn : b.nameEn} (${formatNum(b.count, lang)}):</strong> ${lang === 'bn' ? b.reasonBn : b.reasonEn}</li>`)
                .join('')}
            </ul>
          </div>`
        : '';

    return `
      <div style="border:3px double #b45309;border-radius:16px;padding:24px;background:#ffffff;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #f59e0b;padding-bottom:14px;margin-bottom:18px;">
          <div>
            <div style="font-size:11px;font-weight:700;color:#b45309;letter-spacing:0.5px;">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم</div>
            <h1 style="margin:4px 0 0;font-size:21px;color:#07111a;font-weight:800;">Hadi Assistant — ফারায়েজ ও সিরাজী বণ্টন রশিদ</h1>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">ইসলামিক শরয়ী উত্তরাধিকার বণ্টন হিসাব (${today})</p>
          </div>
          <div style="text-align:right;background:#07111a;color:#fbbf24;padding:8px 14px;border-radius:10px;font-size:11px;font-weight:700;">
            শরয়ী বণ্টন সনদ
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;background:#f8fafc;border:1px solid #e2e8f0;padding:14px;border-radius:10px;margin-bottom:16px;font-size:13px;">
          <div><strong>মোট সম্পত্তি:</strong> ${formatAmount(totalNum)}</div>
          <div><strong>কাফন-দাফন খরচ:</strong> ${formatAmount(funeralNum)}</div>
          <div><strong>ঋণ পরিশোধ:</strong> ${formatAmount(debtNum)}</div>
          <div style="color:#047857;font-weight:700;"><strong>নিট বণ্টনযোগ্য সম্পত্তি:</strong> ${formatAmount(netEstate)}</div>
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="background:#07111a;color:#f8fafc;">
              <th style="padding:10px;">ওয়ারিশ (সংখ্যা)</th>
              <th style="padding:10px;">শ্রেণি</th>
              <th style="padding:10px;">অংশ</th>
              <th style="padding:10px;">মোট প্রাপ্য</th>
              <th style="padding:10px;">জনপ্রতি</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <p style="margin-top:14px;font-size:12px;background:#fffbeb;border:1px solid #fcd34d;padding:10px 12px;border-radius:8px;color:#78350f;">
          <strong>নোট:</strong> ${lang === 'bn' ? result.adjustmentNoteBn : result.adjustmentNoteEn}
        </p>
        ${blockedHtml}
        <div style="margin-top:16px;padding-top:10px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;font-size:11px;color:#64748b;">
          <span>Generated by Hadi Assistant</span>
          <span>তারিখ: ${today}</span>
        </div>
      </div>
    `;
  };

  const handleDownloadPdf = async () => {
    setExporting(true);
    try {
      await exportHtmlToPdf(buildReceiptHtml(), `Faraez_Receipt_${Date.now()}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadReceiptImage = async () => {
    setExportingImg(true);
    setImgSavedMsg('');
    try {
      const ok = await exportHtmlToReceiptImage(buildReceiptHtml(), `Faraez_Receipt_${Date.now()}.png`);
      if (ok) {
        setImgSavedMsg(
          lang === 'bn'
            ? 'রশিদের ছবি গ্যালারি / ডাউনলোড ফোল্ডারে সেভ হয়েছে!'
            : 'Receipt image saved to your Gallery / Downloads!'
        );
        setTimeout(() => setImgSavedMsg(''), 3500);
      }
    } finally {
      setExportingImg(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {lang === 'bn' ? 'ফারায়েজ ও সিরাজী হিসাব' : 'Faraez & Siraji Calculator'}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'bn' ? 'শরয়ী বণ্টন, আউল/রদ্দ, মাহজুব ও PDF রশিদ' : 'Complete Islamic estate division & PDF receipt'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setHeirs(INITIAL_HEIRS)}
            className="min-h-[40px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
          </button>
        </div>

        {/* Unit selector */}
        <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#07111a] border border-white/10 mb-3">
          {(['taka', 'bigha', 'shotangsho', 'katha'] as UnitType[]).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                unit === u ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300 hover:text-white'
              }`}
            >
              {lang === 'bn' ? unitLabelMap[u].bn.split(' ')[0] : unitLabelMap[u].en.split(' ')[0]}
            </button>
          ))}
        </div>

        {/* Estate inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {lang === 'bn' ? `মোট সম্পত্তি (${unitLabelMap[unit].bn})` : `Total Estate (${unitLabelMap[unit].en})`}
            </label>
            <SmartNumberInput
              allowDecimal
              min={0}
              defaultDisplayZero
              value={totalEstate}
              onValueChange={(str) => setTotalEstate(str)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {lang === 'bn' ? 'কাফন-দাফন খরচ' : 'Funeral Expenses'}
            </label>
            <SmartNumberInput
              allowDecimal
              min={0}
              defaultDisplayZero
              value={funeralCost}
              onValueChange={(str) => setFuneralCost(str)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {lang === 'bn' ? 'মৃতের ঋণ' : 'Debts'}
            </label>
            <SmartNumberInput
              allowDecimal
              min={0}
              defaultDisplayZero
              value={debtCost}
              onValueChange={(str) => setDebtCost(str)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="mt-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs text-emerald-200 font-medium">
            {lang === 'bn' ? 'নিট বণ্টনযোগ্য সম্পত্তি' : 'Net Distributable Estate'}
          </span>
          <span className="text-sm font-bold text-emerald-400 font-mono-num">{formatAmount(netEstate)}</span>
        </div>
      </div>

      {/* Heirs list */}
      <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4">
        <h3 className="text-sm font-bold text-slate-100 mb-2.5">
          {lang === 'bn' ? 'সিরাজী ওয়ারিশের তালিকা (সংখ্যা লিখুন)' : 'Siraji Heirs List (Enter Count)'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {HEIR_FIELDS.map((field) => (
            <div
              key={field.key}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors ${
                heirs[field.key] > 0
                  ? 'bg-amber-500/10 border-amber-500/35'
                  : 'bg-[#07111a] border-white/10'
              }`}
            >
              <span className="text-xs font-medium text-slate-200">
                {lang === 'bn' ? field.bn : field.en}
              </span>
              <SmartNumberInput
                min={0}
                max={field.max ?? 99}
                defaultDisplayZero
                value={heirs[field.key]}
                onValueChange={(_, num) => updateHeir(field.key, num, field.max)}
                ariaLabel={lang === 'bn' ? field.bn : field.en}
                className="w-16 min-h-[38px] text-center rounded-lg bg-[#0c1a26] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Results */}
      {result.warningBn && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 flex items-center gap-3 text-rose-200 text-xs">
          <ShieldAlert className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{lang === 'bn' ? result.warningBn : result.warningEn}</span>
        </div>
      )}

      {!result.warningBn && (result.rows.length > 0 || result.blockedRows.length > 0) && (
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-amber-400">
              {lang === 'bn' ? 'বণ্টন ফলাফল' : 'Distribution Result'}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadReceiptImage}
                disabled={exportingImg || result.rows.length === 0}
                className="min-h-[42px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#07111a] text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <ImageIcon className="w-4 h-4" />
                <span>
                  {exportingImg
                    ? lang === 'bn'
                      ? 'ছবি তৈরি হচ্ছে...'
                      : 'Saving Image...'
                    : lang === 'bn'
                      ? 'রশিদ ছবি (গ্যালারি)'
                      : 'Receipt Image (Gallery)'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exporting || result.rows.length === 0}
                className="min-h-[42px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#07111a] text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>
                  {exporting
                    ? lang === 'bn'
                      ? 'PDF তৈরি হচ্ছে...'
                      : 'Creating PDF...'
                    : lang === 'bn'
                      ? 'আসল PDF'
                      : 'Download PDF'}
                </span>
              </button>
            </div>
          </div>

          {imgSavedMsg && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs font-bold text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{imgSavedMsg}</span>
            </div>
          )}

          <p className="text-xs text-slate-300 bg-[#07111a] border border-white/10 rounded-xl px-3 py-2">
            {lang === 'bn' ? result.adjustmentNoteBn : result.adjustmentNoteEn}
          </p>

          <div className="space-y-2">
            {result.rows.map((r) => {
              const totalShare = netEstate * r.totalRatio;
              const perHead = netEstate * r.perHeadRatio;
              return (
                <div key={r.key} className="rounded-xl bg-[#07111a] border border-white/10 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-100">
                        {lang === 'bn' ? r.nameBn : r.nameEn} ({formatNum(r.count, lang)})
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {lang === 'bn' ? r.category : r.categoryEn} · {r.fractionLabel} ·{' '}
                        {formatNum((r.totalRatio * 100).toFixed(2), lang)}%
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-emerald-400 font-mono-num">{formatAmount(totalShare)}</div>
                      {r.count > 1 && (
                        <div className="text-[11px] text-slate-400 font-mono-num">
                          {lang === 'bn' ? 'জনপ্রতি: ' : 'Each: '}
                          {formatAmount(perHead)}
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">{lang === 'bn' ? r.reasonBn : r.reasonEn}</p>
                </div>
              );
            })}
          </div>

          {result.blockedRows.length > 0 && (
            <div className="pt-2 border-t border-white/10">
              <h4 className="text-xs font-bold text-rose-400 mb-2">
                {lang === 'bn' ? 'মাহজুব (বঞ্চিত) ওয়ারিশগণ' : 'Mahjub (Blocked) Heirs'}
              </h4>
              <div className="space-y-1.5">
                {result.blockedRows.map((b) => (
                  <div
                    key={b.key}
                    className="flex items-center justify-between text-xs bg-rose-500/5 border border-rose-500/20 rounded-xl px-3 py-2"
                  >
                    <span className="font-medium text-rose-200">
                      {lang === 'bn' ? b.nameBn : b.nameEn} ({formatNum(b.count, lang)})
                    </span>
                    <span className="text-[11px] text-rose-300/90">{lang === 'bn' ? b.reasonBn : b.reasonEn}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};


// ==================== src/components/tools/BookLibrary.tsx ====================
export const BookLibrary: React.FC = () => {
  const { lang, books, fullscreenReaderOpen, setFullscreenReaderOpen } = useApp();

  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [pdfObjectUrl, setPdfObjectUrl] = useState<string | null>(null);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const visibleBooks = books.filter(
    (b) => b.enabled && (!!b.blobKey || !!b.externalUrl || (b.pages && b.pages.length > 0))
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent, nextFn: () => void, prevFn: () => void) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) nextFn();
      else prevFn();
    }
  };

  // Fullscreen reader when an Admin-uploaded book is opened
  if (fullscreenReaderOpen && selectedBook) {
    const textPages = selectedBook.pages && selectedBook.pages.length > 0 ? selectedBook.pages : null;
    if (textPages) {
      const bPage = Math.min(pageIndex, textPages.length - 1);
      const nextBookPage = () => setPageIndex((p) => Math.min(textPages.length - 1, p + 1));
      const prevBookPage = () => setPageIndex((p) => Math.max(0, p - 1));

      return (
        <div className="fixed inset-0 z-50 h-[100dvh] flex flex-col bg-[#07111a] text-slate-100 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#0c1a26] border-b border-white/10 shrink-0">
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">{selectedBook.title}</h3>
              <p className="text-[11px] text-amber-400 font-mono-num">
                {lang === 'bn'
                  ? `পৃষ্ঠা ${formatNum(bPage + 1, 'bn')} / ${formatNum(textPages.length, 'bn')}`
                  : `Page ${bPage + 1} / ${textPages.length}`}
              </p>
            </div>
            <button
              onClick={() => setFullscreenReaderOpen(false)}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-white/10 text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={(e) => handleTouchEnd(e, nextBookPage, prevBookPage)}
            className="flex-1 min-h-0 p-4 flex items-center justify-center overflow-hidden"
          >
            <div className="w-full h-full max-w-2xl rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-5 flex flex-col justify-between overflow-hidden">
              <div className="text-sm leading-relaxed text-slate-200 whitespace-pre-line overflow-y-auto">
                {textPages[bPage]}
              </div>
              <div className="pt-2 border-t border-white/10 flex justify-between text-[10px] text-slate-400">
                <span>{lang === 'bn' ? '← বাম সোয়াইপ: পিছনে' : '← Swipe Left: Prev'}</span>
                <span>{lang === 'bn' ? 'ডান সোয়াইপ: সামনে →' : 'Swipe Right: Next →'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-4 py-2.5 bg-[#0c1a26] border-t border-white/10 pb-safe shrink-0">
            <button
              onClick={prevBookPage}
              disabled={bPage === 0}
              className="min-h-[38px] px-4 rounded-xl bg-white/10 disabled:opacity-35 text-xs font-bold"
            >
              {lang === 'bn' ? 'আগের পৃষ্ঠা' : 'Prev'}
            </button>
            <button
              onClick={nextBookPage}
              disabled={bPage >= textPages.length - 1}
              className="min-h-[38px] px-4 rounded-xl bg-amber-500 text-[#07111a] disabled:opacity-35 text-xs font-bold"
            >
              {lang === 'bn' ? 'পরের পৃষ্ঠা' : 'Next'}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 z-50 h-[100dvh] flex flex-col bg-[#07111a]">
        <div className="flex items-center justify-between px-4 py-3 bg-[#0c1a26] border-b border-white/10 shrink-0">
          <h3 className="text-sm font-bold text-slate-100 truncate">{selectedBook.title}</h3>
          <button
            onClick={() => {
              setFullscreenReaderOpen(false);
              setPdfObjectUrl(null);
            }}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {pdfObjectUrl ? (
          <iframe src={pdfObjectUrl} title={selectedBook.title} className="flex-1 w-full bg-white" />
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-400 p-6">
            {lang === 'bn' ? 'PDF ফাইল পাওয়া যায়নি' : 'PDF file not available'}
          </div>
        )}
      </div>
    );
  }

  // Empty Library state (unless Admin has explicitly uploaded custom files)
  if (visibleBooks.length === 0) {
    return (
      <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2.5">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 mx-auto">
          <BookOpen className="w-5 h-5" />
        </div>
        <h2 className="text-sm font-bold text-slate-100">
          {lang === 'bn' ? 'বুক লাইব্রেরি এখন খালি' : 'Book Library is Empty'}
        </h2>
        <p className="text-xs text-slate-400">
          {lang === 'bn'
            ? 'আপাতত এই লাইব্রেরিতে কোনো বই বা কিতাব রাখা হয়নি।'
            : 'No books are currently listed in this library.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {visibleBooks.map((book) => (
        <div key={book.id} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-100">{book.title}</h3>
              <p className="text-[11px] text-amber-400 mt-0.5">{book.author}</p>
            </div>
            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          {book.description && <p className="text-xs text-slate-300 leading-relaxed">{book.description}</p>}
          <button
            onClick={async () => {
              setSelectedBook(book);
              setPageIndex(0);
              if (book.blobKey) {
                const url = await getBlobObjectUrl(book.blobKey);
                setPdfObjectUrl(url);
              } else {
                setPdfObjectUrl(book.externalUrl || null);
              }
              setFullscreenReaderOpen(true);
            }}
            className="w-full min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center justify-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>{lang === 'bn' ? 'খুলুন ও পড়ুন' : 'Open & Read'}</span>
          </button>
        </div>
      ))}
    </div>
  );
};


// ==================== src/components/tools/DramaMovies.tsx ====================
const PRESET_CATEGORIES = [
  'Bangla',
  'Hindi',
  'English',
  'K-Drama',
  'C-Drama',
  'Japanese',
  'Pakistani',
];

export const DramaMovies: React.FC = () => {
  const { lang, dramas, activeModalId, setActiveModalId, shouldShowAds, adsterra } = useApp();
  const [cat, setCat] = useState<string>('All');
  const [playingItem, setPlayingItem] = useState<DramaItem | null>(null);
  const [activeEpisode, setActiveEpisode] = useState<DramaEpisode | null>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string>('');
  const [preRollDone, setPreRollDone] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerBoxRef = useRef<HTMLDivElement>(null);

  const preRollActive = shouldShowAds && !!adsterra.preRoll?.enabled;

  // Build category tabs dynamically so any custom category created in Admin appears in real time
  const categories = useMemo(() => {
    const enabledCats = dramas.filter((d) => d.enabled).map((d) => d.category).filter(Boolean);
    const merged = Array.from(new Set([...PRESET_CATEGORIES, ...enabledCats]));
    return ['All', ...merged];
  }, [dramas]);

  const items = dramas.filter((d) => d.enabled && (cat === 'All' || d.category === cat));

  const loadSourceForEpisode = async (item: DramaItem, ep?: DramaEpisode | null) => {
    const bKey = ep?.blobKey || item.blobKey;
    const vUrl = ep?.videoUrl || item.videoUrl || '';
    if (bKey) {
      const url = await getBlobObjectUrl(bKey);
      setResolvedSrc(url || vUrl);
    } else {
      setResolvedSrc(vUrl);
    }
  };

  const openPlayer = async (item: DramaItem, episodeNum?: number) => {
    setPlayingItem(item);
    setPlaybackRate(1);
    setPreRollDone(!preRollActive);
    let chosenEp = item.episodes && item.episodes.length > 0 ? item.episodes[0] : null;
    if (episodeNum && item.episodes) {
      chosenEp = item.episodes.find((e) => e.episodeNumber === episodeNum) || chosenEp;
    }
    setActiveEpisode(chosenEp);
    await loadSourceForEpisode(item, chosenEp);
    setActiveModalId(`drama-player:${item.id}`);
  };

  // Keep opened player synchronized in real time if Admin edits or deletes the item
  useEffect(() => {
    if (!playingItem || !activeModalId?.startsWith('drama-player:')) return;
    const liveMatch = dramas.find((d) => d.id === playingItem.id && d.enabled);
    if (!liveMatch) {
      setActiveModalId(null);
      return;
    }
    if (JSON.stringify(liveMatch) !== JSON.stringify(playingItem)) {
      setPlayingItem(liveMatch);
      if (activeEpisode && liveMatch.episodes) {
        const updatedEp = liveMatch.episodes.find((e) => e.id === activeEpisode.id) || liveMatch.episodes[0] || null;
        setActiveEpisode(updatedEp);
        void loadSourceForEpisode(liveMatch, updatedEp);
      } else {
        void loadSourceForEpisode(liveMatch, null);
      }
    }
  }, [dramas, playingItem, activeModalId, activeEpisode, setActiveModalId]);

  // If Pre-Roll gets toggled OFF mid-wait by Admin, unlock playback immediately
  useEffect(() => {
    if (!preRollActive && !preRollDone) {
      setPreRollDone(true);
    }
  }, [preRollActive, preRollDone]);

  // Auto-open specific shared video link (?video=<id>&ep=<num>)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const vidId = params.get('video');
      const epParam = Number(params.get('ep') || 0);
      if (vidId && dramas.length > 0) {
        const match = dramas.find((d) => d.id === vidId && d.enabled);
        if (match) {
          void openPlayer(match, epParam || undefined);
          window.history.replaceState({}, '', window.location.pathname);
        }
      }
    } catch {
      // Ignore URL parse error
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dramas.length]);

  const selectEpisode = async (item: DramaItem, ep: DramaEpisode) => {
    setActiveEpisode(ep);
    setPreRollDone(!preRollActive);
    await loadSourceForEpisode(item, ep);
  };

  const handleCopyShareLink = (item: DramaItem, epNum?: number) => {
    const base = window.location.origin;
    const link = epNum
      ? `${base}/?video=${encodeURIComponent(item.id)}&ep=${epNum}`
      : `${base}/?video=${encodeURIComponent(item.id)}`;
    void navigator.clipboard?.writeText(link);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  useEffect(() => {
    if (!activeModalId) {
      setPlayingItem(null);
      setActiveEpisode(null);
      setResolvedSrc('');
      setPreRollDone(true);
    }
  }, [activeModalId]);

  const parsedSource = useMemo(() => {
    if (!resolvedSrc) return null;
    return parsePlayableVideoSource(resolvedSrc);
  }, [resolvedSrc]);

  // Attach HLS.js for .m3u8 streams when browser doesn't support native HLS (Chrome/Android/Firefox)
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!preRollDone || !videoEl || !parsedSource || parsedSource.kind !== 'video' || !parsedSource.isHls) {
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
      });
      hls.loadSource(parsedSource.src);
      hls.attachMedia(videoEl);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        void videoEl.play().catch(() => {});
      });
      return () => {
        hls.destroy();
      };
    } else if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
      videoEl.src = parsedSource.src;
      void videoEl.play().catch(() => {});
    }
  }, [preRollDone, parsedSource]);

  const handlePreRollComplete = useCallback(() => {
    setPreRollDone(true);
  }, []);

  const handleFullscreen = () => {
    const v = videoRef.current;
    if (v) {
      if (v.requestFullscreen) {
        void v.requestFullscreen();
        return;
      } else if ((v as unknown as { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen) {
        (v as unknown as { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
        return;
      }
    }
    const box = playerBoxRef.current;
    if (box?.requestFullscreen) {
      void box.requestFullscreen();
    }
  };

  const cycleSpeed = () => {
    const speeds = [1, 1.25, 1.5, 2];
    const next = speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length];
    setPlaybackRate(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  };

  // Group episodes by Season when season tags exist
  const episodeGroups = useMemo(() => {
    const eps = playingItem?.episodes || [];
    if (eps.length === 0) return [];
    const hasSeasons = eps.some((e) => !!(e.season || '').trim());
    if (!hasSeasons) {
      return [{ seasonLabel: '', episodes: eps }];
    }
    const map = new Map<string, DramaEpisode[]>();
    for (const ep of eps) {
      const key = (ep.season || '').trim() || (lang === 'bn' ? 'সিজন ১' : 'Season 1');
      const arr = map.get(key) || [];
      arr.push(ep);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([seasonLabel, episodes]) => ({ seasonLabel, episodes }));
  }, [playingItem?.episodes, lang]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              {lang === 'bn' ? 'ড্রামা ও মুভি' : 'Drama & Movies'}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === 'bn'
                ? 'Google Drive, R2, MP4 ও M3U8 লাইভ স্ট্রিমিং প্লেয়ার'
                : 'Google Drive, R2, MP4 & HLS M3U8 Streaming Player'}
            </p>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                cat === c ? 'bg-emerald-500 text-[#07111a]' : 'bg-[#07111a] text-slate-300 border border-white/10'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center text-xs text-slate-400">
          {lang === 'bn' ? 'এই ক্যাটাগরিতে এখনো কোনো ভিডিও নেই' : 'No videos in this category yet'}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#0c1a26] border border-white/10 hover:border-amber-500/45 overflow-hidden flex flex-col transition-all"
            >
              <button
                type="button"
                onClick={() => void openPlayer(item)}
                className="text-left flex-1 flex flex-col active:scale-[0.98]"
              >
                <div className="aspect-[4/3] w-full bg-[#07111a] relative overflow-hidden">
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-amber-400/70">
                      <Film className="w-8 h-8" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-center justify-center">
                    <div className="w-9 h-9 rounded-full bg-amber-500/90 text-[#07111a] flex items-center justify-center shadow-lg">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                  {item.episodes && item.episodes.length > 0 && (
                    <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-bold text-amber-300 font-mono-num">
                      {formatNum(item.episodes.length, lang)} {lang === 'bn' ? 'পর্ব' : 'Ep'}
                    </span>
                  )}
                </div>
                <div className="p-2.5 pb-1.5">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-100 line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                </div>
              </button>
              <div className="px-2.5 pb-2.5 pt-1 flex items-center justify-between gap-1">
                <span className="text-[10px] text-slate-400 truncate">{item.category}</span>
                <button
                  type="button"
                  onClick={() => handleCopyShareLink(item)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#07111a] border border-white/10 text-[10px] font-bold text-amber-400 hover:border-amber-500/40 shrink-0"
                >
                  {copiedId === item.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Share2 className="w-3 h-3" />}
                  <span>
                    {copiedId === item.id
                      ? lang === 'bn'
                        ? 'লিংক কপি হয়েছে'
                        : 'Copied'
                      : lang === 'bn'
                        ? 'শেয়ার লিংক'
                        : 'Share Link'}
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Optional Banner Ad Slot below Drama/Movie list (Strictly hidden when Banner Ad is OFF) */}
      <AdsterraBannerSlot slotType="banner" />

      {/* Video Player + Pre-Roll Ad + Numbered Season/Episode Buttons Modal */}
      {playingItem && activeModalId?.startsWith('drama-player:') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-2 sm:p-4">
          <div className="w-full max-w-3xl max-h-[94vh] overflow-y-auto rounded-2xl bg-[#0c1a26] border border-amber-500/30 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-100 truncate">
                  {playingItem.title}
                  {activeEpisode
                    ? ` — ${activeEpisode.season ? `${activeEpisode.season} · ` : ''}${activeEpisode.title}`
                    : ''}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {playingItem.category} · {playingItem.quality}
                  {parsedSource ? ` · ${parsedSource.label}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => handleCopyShareLink(playingItem, activeEpisode?.episodeNumber)}
                  className="min-h-[38px] px-2.5 rounded-xl bg-amber-500/20 text-amber-300 text-xs font-bold flex items-center gap-1"
                  title="Copy direct video link"
                >
                  {copiedId === playingItem.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">
                    {copiedId === playingItem.id ? (lang === 'bn' ? 'কপি!' : 'Copied') : lang === 'bn' ? 'লিংক কপি' : 'Share'}
                  </span>
                </button>
                {parsedSource?.kind !== 'gdrive-iframe' && (
                  <button
                    onClick={cycleSpeed}
                    className="min-h-[38px] px-2.5 rounded-xl bg-white/10 text-xs font-mono-num text-amber-300 font-bold"
                  >
                    {playbackRate}x
                  </button>
                )}
                <button
                  onClick={handleFullscreen}
                  className="min-h-[38px] px-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold flex items-center gap-1"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{lang === 'bn' ? 'ফুলস্ক্রিন' : 'Fullscreen'}</span>
                </button>
                <button
                  onClick={() => setActiveModalId(null)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-white/10 text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div ref={playerBoxRef} className="bg-black aspect-video relative">
              {!preRollDone && preRollActive ? (
                <PreRollVideoAd
                  key={`${playingItem.id}:${activeEpisode?.id || 'main'}`}
                  videoTitle={playingItem.title}
                  onComplete={handlePreRollComplete}
                />
              ) : parsedSource ? (
                parsedSource.kind === 'gdrive-iframe' ? (
                  <iframe
                    key={parsedSource.src}
                    src={parsedSource.src}
                    title={playingItem.title}
                    className="w-full h-full border-0"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                  />
                ) : parsedSource.isHls ? (
                  <video
                    key={parsedSource.src}
                    ref={videoRef}
                    controls
                    autoPlay
                    playsInline
                    preload="auto"
                    className="w-full h-full"
                  />
                ) : (
                  <video
                    key={parsedSource.src}
                    ref={videoRef}
                    src={parsedSource.src}
                    controls
                    autoPlay
                    playsInline
                    preload="auto"
                    className="w-full h-full"
                  />
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                  {lang === 'bn' ? 'ভিডিও সোর্স লোড হচ্ছে...' : 'Loading video source...'}
                </div>
              )}
            </div>

            {playingItem.episodes && playingItem.episodes.length > 0 && (
              <div className="p-4 space-y-3 border-t border-white/10">
                <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                  <span>
                    {lang === 'bn'
                      ? `সকল এপিসোড (${formatNum(playingItem.episodes.length, lang)}টি পর্ব)`
                      : `Episodes (${playingItem.episodes.length})`}
                  </span>
                  {activeEpisode && (
                    <span className="text-amber-400 font-mono-num">
                      {lang === 'bn'
                        ? `চলছে: ${activeEpisode.season ? `${activeEpisode.season} · ` : ''}পর্ব ${formatNum(activeEpisode.episodeNumber, lang)}`
                        : `Playing ${activeEpisode.season ? `${activeEpisode.season} · ` : ''}Ep ${activeEpisode.episodeNumber}`}
                    </span>
                  )}
                </div>

                {episodeGroups.map((group) => (
                  <div key={group.seasonLabel || 'default'} className="space-y-1.5">
                    {group.seasonLabel && (
                      <div className="text-[11px] font-bold text-emerald-300">{group.seasonLabel}</div>
                    )}
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {group.episodes.map((ep) => {
                        const isActive = activeEpisode?.id === ep.id;
                        return (
                          <button
                            key={ep.id}
                            type="button"
                            onClick={() => void selectEpisode(playingItem, ep)}
                            className={`min-h-[42px] px-2 rounded-xl text-xs font-bold font-mono-num border transition-colors ${
                              isActive
                                ? 'bg-emerald-500 border-emerald-400 text-[#07111a]'
                                : 'bg-[#07111a] border-white/15 text-slate-200 hover:border-amber-500/40'
                            }`}
                          >
                            {lang === 'bn' ? `পর্ব ${formatNum(ep.episodeNumber, lang)}` : `Ep ${ep.episodeNumber}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="px-4 pb-3">
              <AdsterraBannerSlot slotType="banner" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


// ==================== src/components/tools/DocsAndApps.tsx ====================
function toDirectDownloadUrl(rawUrl: string): string {
  const url = rawUrl.trim();
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }
  const driveOpenMatch = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveOpenMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${driveOpenMatch[1]}`;
  }
  if (url.includes('dropbox.com') && url.includes('dl=0')) {
    return url.replace('dl=0', 'dl=1');
  }
  return url;
}

export const DocsAndApps: React.FC = () => {
  const {
    lang,
    docsApps,
    paymentMethods,
    submitCustomerOrder,
    serviceOrders,
    activeModalId,
    setActiveModalId,
  } = useApp();

  const items = docsApps.filter((d) => d.enabled);
  const activeMethods = paymentMethods.filter((m) => m.enabled);
  const docOrders = serviceOrders.filter((o) => o.tool === 'docs');

  const [selectedDoc, setSelectedDoc] = useState<DocAppItem | null>(null);
  const [selectedDurationIdx, setSelectedDurationIdx] = useState<number>(0);
  const [showCheckout, setShowCheckout] = useState(false);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openDetail = (item: DocAppItem) => {
    setSelectedDoc(item);
    setSelectedDurationIdx(0);
    setShowCheckout(false);
    setSelectedMethodId(activeMethods[0]?.id || '');
    setSenderNumber('');
    setTrxId('');
    setScreenshotDataUrl('');
    setActiveModalId(`doc-detail-${item.id}`);
  };

  const triggerDocDownload = async (item: DocAppItem) => {
    if (item.fileDataUrl) {
      const a = document.createElement('a');
      a.href = item.fileDataUrl;
      a.download = item.fileName || `${item.title.replace(/\s+/g, '_')}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    if (item.blobKey) {
      const blobUrl = await getBlobObjectUrl(item.blobKey);
      if (blobUrl) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = item.fileName || `${item.title.replace(/\s+/g, '_')}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        return;
      }
    }
    if (item.downloadUrl && item.downloadUrl.startsWith('http')) {
      const directUrl = toDirectDownloadUrl(item.downloadUrl);
      const a = document.createElement('a');
      a.href = directUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    await exportHtmlToPdf(
      `<div><h1 style="color:#07111a;">${item.title}</h1><p style="color:#334155;font-size:14px;line-height:1.8;">${item.description}</p></div>`,
      `${item.title.replace(/\s+/g, '_')}.pdf`
    );
  };

  const getActivePriceAndLabel = (docItem: DocAppItem) => {
    if (docItem.durationOptions && docItem.durationOptions.length > 0) {
      const opt = docItem.durationOptions[selectedDurationIdx] || docItem.durationOptions[0];
      return { price: opt.price, durationLabel: opt.label };
    }
    return { price: docItem.price || 0, durationLabel: docItem.version };
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc || !trxId.trim() || !senderNumber.trim()) return;
    const methodObj = activeMethods.find((m) => m.id === selectedMethodId) || activeMethods[0];
    const { price, durationLabel } = getActivePriceAndLabel(selectedDoc);
    await submitCustomerOrder({
      planId: selectedDoc.id,
      planName: `${selectedDoc.title} (${durationLabel})`,
      tool: 'docs',
      paymentMethod: methodObj ? `${methodObj.label} (${methodObj.accountNumber})` : 'Manual Payment',
      trxId: trxId.trim().toUpperCase(),
      senderNumber: senderNumber.trim(),
      screenshotDataUrl: screenshotDataUrl || undefined,
      amount: price,
    });
    setActiveModalId(null);
    setSelectedDoc(null);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <Package className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {lang === 'bn' ? 'ডকুমেন্ট ও অ্যাপস' : 'Documents & Apps'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'প্রয়োজনীয় ডকুমেন্ট, ফর্ম ও ইউটিলিটি অ্যাপস' : 'Essential documents, templates & apps'}
          </p>
        </div>
      </div>

      {/* 2-Column Thumbnail Grid or Empty State */}
      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2">
          <Package className="w-8 h-8 text-amber-400/70 mx-auto" />
          <h3 className="text-sm font-bold text-slate-100">
            {lang === 'bn' ? 'ডকুমেন্ট ও অ্যাপস এখন খালি' : 'Documents & Apps is Empty'}
          </h3>
          <p className="text-xs text-slate-400">
            {lang === 'bn'
              ? 'আপাতত এখানে কোনো ডকুমেন্ট বা অ্যাপ রাখা হয়নি। অ্যাডমিন প্যানেল থেকে নতুন ফাইল যোগ করুন।'
              : 'No documents or apps listed yet. Add items from the Admin Panel.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => {
            const isPaid = (item.price || 0) > 0;
            const displayPrice = item.durationOptions?.[0]?.price ?? item.price ?? 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openDetail(item)}
                className="text-left rounded-2xl bg-[#0c1a26] border border-white/10 hover:border-amber-500/40 overflow-hidden flex flex-col transition-all active:scale-[0.98]"
              >
                <div className="aspect-[4/3] w-full bg-[#07111a] relative overflow-hidden">
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-amber-400/70">
                      <Package className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-100 line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  <div className="text-xs font-bold font-mono-num text-amber-400">
                    {isPaid ? formatMoney(displayPrice, lang) : lang === 'bn' ? 'ফ্রি' : 'Free'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* My Orders */}
      {docOrders.length > 0 && (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2">
          <h3 className="text-xs font-bold text-slate-300">
            {lang === 'bn' ? 'আমার অর্ডারসমূহ (My Orders)' : 'My Orders'}
          </h3>
          {docOrders.map((o) => {
            const matchedDoc = docsApps.find((d) => d.id === o.planId);
            return (
              <div key={o.id} className="rounded-xl bg-[#07111a] border border-white/10 p-3 flex items-center justify-between text-xs gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-slate-100 truncate">{o.planName}</div>
                  <div className="text-[11px] text-slate-400 font-mono-num">TrxID: {o.trxId}</div>
                </div>
                {o.status === 'verified' && matchedDoc ? (
                  <button
                    type="button"
                    onClick={() => void triggerDocDownload(matchedDoc)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-[#07111a] font-bold flex items-center gap-1 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'ডাউনলোড' : 'Download'}</span>
                  </button>
                ) : (
                  <span className={o.status === 'verified' ? 'text-emerald-400 font-bold shrink-0' : 'text-amber-300 shrink-0'}>
                    {o.status === 'verified' ? (lang === 'bn' ? 'এপ্রুভড' : 'Approved') : lang === 'bn' ? 'প্রসেসিং' : 'Pending'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Detail + Buy Now Checkout Modal */}
      {selectedDoc && activeModalId === `doc-detail-${selectedDoc.id}` && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] text-amber-400 font-semibold">
                  {selectedDoc.type} · {selectedDoc.version} · {selectedDoc.size}
                </div>
                <h3 className="text-base font-bold text-slate-100 mt-0.5">{selectedDoc.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalId(null)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedDoc.thumbnailUrl && (
              <div className="rounded-xl overflow-hidden bg-[#07111a] aspect-video">
                <img src={selectedDoc.thumbnailUrl} alt={selectedDoc.title} className="w-full h-full object-cover" />
              </div>
            )}

            <p className="text-xs text-slate-300 leading-relaxed">{selectedDoc.description}</p>

            {(selectedDoc.price || 0) === 0 || docOrders.some((o) => o.planId === selectedDoc.id && o.status === 'verified') ? (
              <button
                type="button"
                onClick={() => void triggerDocDownload(selectedDoc)}
                className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2 pb-safe"
              >
                <Download className="w-4 h-4" />
                <span>
                  {(selectedDoc.price || 0) === 0
                    ? lang === 'bn'
                      ? 'ফ্রি ডাউনলোড করুন'
                      : 'Download Free'
                    : lang === 'bn'
                      ? 'ডাউনলোড করুন (পেমেন্ট অনুমোদিত)'
                      : 'Download (Unlocked)'}
                </span>
              </button>
            ) : (
              <>
                {selectedDoc.durationOptions && selectedDoc.durationOptions.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-300">
                      {lang === 'bn' ? 'মেয়াদ / প্যাকেজ বেছে নিন:' : 'Select Validity:'}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {selectedDoc.durationOptions.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedDurationIdx(idx)}
                          className={`rounded-xl p-2 border text-center transition-colors ${
                            selectedDurationIdx === idx
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                              : 'bg-[#07111a] border-white/10 text-slate-300'
                          }`}
                        >
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div className="text-[11px] font-mono-num text-amber-400">{formatMoney(opt.price, lang)}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!showCheckout ? (
                  <button
                    type="button"
                    onClick={() => setShowCheckout(true)}
                    className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2 pb-safe"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>
                      {lang === 'bn'
                        ? `কিনুন (${formatMoney(getActivePriceAndLabel(selectedDoc).price, lang)})`
                        : `Buy Now (${formatMoney(getActivePriceAndLabel(selectedDoc).price, lang)})`}
                    </span>
                  </button>
                ) : (
                  <form onSubmit={handleSubmitOrder} className="space-y-3 pt-1 border-t border-white/10">
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-slate-400 font-semibold">
                        {lang === 'bn' ? 'নাম্বার কপি করে টাকা পাঠান ও TrxID দিন:' : 'Copy number, send money & enter TrxID:'}
                      </div>
                      {activeMethods.map((pm) => (
                        <div
                          key={pm.id}
                          onClick={() => setSelectedMethodId(pm.id)}
                          className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 cursor-pointer ${
                            pm.id === selectedMethodId ? 'bg-emerald-500/10 border-emerald-500/50' : 'bg-[#07111a] border-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PaymentLogo provider={pm.provider} className="w-8 h-8" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100 truncate">
                                {pm.label} · <span className="font-mono-num text-amber-300">{pm.accountNumber}</span>
                              </div>
                              <div className="text-[10px] text-slate-400">{pm.accountType}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              await navigator.clipboard.writeText(pm.accountNumber);
                              setCopiedId(pm.id);
                              setTimeout(() => setCopiedId(null), 1500);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] text-slate-200 flex items-center gap-1 shrink-0"
                          >
                            {copiedId === pm.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedId === pm.id ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      ))}
                    </div>

                    <input
                      type="text"
                      required
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder={lang === 'bn' ? 'আপনার পেমেন্ট নম্বর / আইডি' : 'Sender Number / ID'}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num"
                    />
                    <input
                      type="text"
                      required
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder={lang === 'bn' ? 'পেমেন্ট TrxID লিখুন' : 'Payment TrxID'}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num"
                    />

                    <label className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-2 text-xs text-amber-300 cursor-pointer">
                      <ImagePlus className="w-4 h-4 shrink-0" />
                      <span>
                        {screenshotDataUrl
                          ? lang === 'bn'
                            ? 'স্ক্রিনশট যুক্ত হয়েছে'
                            : 'Screenshot attached'
                          : lang === 'bn'
                            ? 'গ্যালারি থেকে স্ক্রিনশট দিন (ঐচ্ছিক)'
                            : 'Upload Screenshot (Optional)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) setScreenshotDataUrl(await compressScreenshotFile(f));
                        }}
                        className="hidden"
                      />
                    </label>

                    <button type="submit" className="w-full min-h-[46px] rounded-xl bg-amber-500 text-[#07111a] text-sm font-bold pb-safe">
                      {lang === 'bn' ? 'অর্ডার কনফার্ম করুন' : 'Submit Order'}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};


// ==================== src/components/tools/ServicePlansView.tsx ====================
function getDurationChoices(plan: ServicePlanItem): DurationOption[] {
  if (plan.durationOptions && plan.durationOptions.length > 0) {
    return plan.durationOptions;
  }
  return [
    {
      label: plan.validity || 'স্ট্যান্ডার্ড',
      days: 30,
      price: plan.price || 0,
    },
  ];
}

export const ServicePlansView: React.FC<{ tool: 'premium' | 'vpn' | 'proxy' }> = ({ tool }) => {
  const {
    lang,
    servicePlans,
    serviceOrders,
    submitCustomerOrder,
    paymentMethods,
    activeModalId,
    setActiveModalId,
  } = useApp();

  const [selectedPlan, setSelectedPlan] = useState<ServicePlanItem | null>(null);
  const [selectedDurationIdx, setSelectedDurationIdx] = useState<number>(2);
  const [showCheckout, setShowCheckout] = useState<boolean>(false);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [trxId, setTrxId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const plans = servicePlans.filter((p) => p.enabled && p.tool === tool);
  const myOrders = serviceOrders.filter((o) => o.tool === tool);
  const activeMethods = paymentMethods.filter((m) => m.enabled);

  const meta = {
    premium: {
      titleBn: 'প্রিমিয়াম সাবস্ক্রিপশন',
      titleEn: 'Premium Subscriptions',
      subBn: 'যাচাইকৃত প্রিমিয়াম প্যাকেজ ও দ্রুত TrxID অ্যাক্টিভেশন',
      subEn: 'Verified premium plans with instant TrxID order',
      icon: Crown,
    },
    vpn: {
      titleBn: 'হাই-স্পিড ভিপিএন (VPN)',
      titleEn: 'High-Speed VPN',
      subBn: 'সুরক্ষিত ব্রাউজিং ও মেয়াদভিত্তিক প্যাকেজ',
      subEn: 'Private browsing & duration-based plans',
      icon: Shield,
    },
    proxy: {
      titleBn: 'ডেডিকেটেড প্রক্সি (Proxy)',
      titleEn: 'Dedicated Proxy',
      subBn: 'ক্লিন স্ট্যাটিক IPv4 ও SOCKS5 সার্ভার',
      subEn: 'Clean static IPv4 & SOCKS5 servers',
      icon: Globe,
    },
  }[tool];

  const Icon = meta.icon;

  const openDetail = (plan: ServicePlanItem) => {
    const choices = getDurationChoices(plan);
    setSelectedPlan(plan);
    setSelectedDurationIdx(choices.length - 1);
    setShowCheckout(false);
    setSelectedMethodId(activeMethods[0]?.id || '');
    setTrxId('');
    setSenderNumber('');
    setScreenshotDataUrl('');
    setActiveModalId(`order-${plan.id}`);
  };

  const handleScreenshotChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressScreenshotFile(file);
      setScreenshotDataUrl(compressed);
    } catch {
      // Ignore invalid image
    }
  };

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !trxId.trim() || !senderNumber.trim()) return;
    const choices = getDurationChoices(selectedPlan);
    const chosen = choices[selectedDurationIdx] || choices[0];
    setSubmitting(true);
    try {
      const methodObj = activeMethods.find((m) => m.id === selectedMethodId) || activeMethods[0];
      await submitCustomerOrder({
        planId: selectedPlan.id,
        planName: `${selectedPlan.name} (${chosen.label})`,
        tool,
        paymentMethod: methodObj ? `${methodObj.label} (${methodObj.accountNumber})` : 'Manual Payment',
        trxId: trxId.trim().toUpperCase(),
        senderNumber: senderNumber.trim(),
        screenshotDataUrl: screenshotDataUrl || undefined,
        amount: chosen.price,
      });
      setActiveModalId(null);
      setSelectedPlan(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">{lang === 'bn' ? meta.titleBn : meta.titleEn}</h2>
          <p className="text-xs text-slate-400">{lang === 'bn' ? meta.subBn : meta.subEn}</p>
        </div>
      </div>

      {/* 2-Column Thumbnail Grid or Empty State */}
      {plans.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2">
          <Icon className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-bold text-slate-300">
            {lang === 'bn' ? 'এখনো কোনো প্যাকেজ যুক্ত করা হয়নি' : 'No plans available yet'}
          </div>
          <p className="text-xs text-slate-500">
            {lang === 'bn'
              ? 'অ্যাডমিন প্যানেল থেকে নতুন প্যাকেজ যুক্ত করলে এখানে সরাসরি দেখা যাবে।'
              : 'Plans added from the Admin Panel will appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {plans.map((p) => {
            const choices = getDurationChoices(p);
            const minPrice = Math.min(...choices.map((c) => c.price));
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => openDetail(p)}
                className="text-left rounded-2xl bg-[#0c1a26] border border-white/10 hover:border-amber-500/40 overflow-hidden flex flex-col transition-all active:scale-[0.98]"
              >
                <div className="aspect-[4/3] w-full bg-[#07111a] relative overflow-hidden">
                  {p.thumbnailUrl ? (
                    <img src={p.thumbnailUrl} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-lg font-bold text-amber-400 font-mono-num">
                      {p.logoText}
                    </div>
                  )}
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-100 line-clamp-2 leading-snug">{p.name}</h3>
                  <div className="text-xs font-bold text-amber-400 font-mono-num">
                    {choices.length === 1
                      ? `${formatMoney(choices[0].price, lang)} · ${choices[0].label}`
                      : `${formatMoney(minPrice, lang)}+`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* My Orders Section */}
      {myOrders.length > 0 && (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2">
          <h3 className="text-xs font-bold text-slate-300">
            {lang === 'bn' ? 'আমার অর্ডারসমূহ (My Orders)' : 'My Orders'}
          </h3>
          {myOrders.map((o) => (
            <div key={o.id} className="rounded-xl bg-[#07111a] border border-white/10 p-3 flex items-center justify-between text-xs gap-2">
              <div className="min-w-0">
                <div className="font-bold text-slate-100 truncate">{o.planName}</div>
                <div className="text-[11px] text-slate-400 font-mono-num">
                  {o.paymentMethod ? `${o.paymentMethod} · ` : ''}TrxID: {o.trxId}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-bold text-amber-400 font-mono-num">{formatMoney(o.amount, lang)}</div>
                <div className={`text-[11px] font-semibold ${o.status === 'verified' ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {o.status === 'verified'
                    ? lang === 'bn'
                      ? 'এপ্রুভড'
                      : 'Approved'
                    : lang === 'bn'
                      ? 'প্রসেসিং'
                      : 'Pending'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail + Duration Selector + Buy Now Modal */}
      {selectedPlan && activeModalId === `order-${selectedPlan.id}` && (() => {
        const choices = getDurationChoices(selectedPlan);
        const chosen = choices[selectedDurationIdx] || choices[0];

        return (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
            <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-5 space-y-3.5 shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-100">{selectedPlan.name}</h3>
                  <p className="text-xs text-slate-400">{selectedPlan.dataLimit}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModalId(null)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedPlan.thumbnailUrl && (
                <div className="rounded-xl overflow-hidden bg-[#07111a] aspect-video">
                  <img src={selectedPlan.thumbnailUrl} alt={selectedPlan.name} className="w-full h-full object-cover" />
                </div>
              )}

              <ul className="space-y-1 text-xs text-slate-300">
                {selectedPlan.features.map((f, idx) => (
                  <li key={idx} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {/* Step 1: Select Duration (3 days / 7 days / 30 days) */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-200">
                  {lang === 'bn' ? 'মেয়াদ সিলেক্ট করুন:' : 'Select Validity Duration:'}
                </div>
                <div
                  className={`grid gap-2 ${
                    choices.length === 1
                      ? 'grid-cols-1'
                      : choices.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-3'
                  }`}
                >
                  {choices.map((c, idx) => {
                    const active = selectedDurationIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedDurationIdx(idx)}
                        className={`rounded-xl p-2.5 border text-center transition-all ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                            : 'bg-[#07111a] border-white/10 text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{c.label}</div>
                        <div className="text-xs font-bold font-mono-num text-amber-400 mt-0.5">
                          {formatMoney(c.price, lang)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Config file download (if free or order verified) OR Buy Now */}
              {selectedPlan.configFileUrl &&
                (chosen.price === 0 ||
                  myOrders.some((o) => o.planId === selectedPlan.id && o.status === 'verified')) && (
                  <a
                    href={selectedPlan.configFileUrl}
                    download={selectedPlan.configFileName || `${selectedPlan.name}.conf`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07111a] text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {lang === 'bn'
                        ? `কনফিগ ফাইল ডাউনলোড (${selectedPlan.configFileName || 'Config'})`
                        : `Download Config (${selectedPlan.configFileName || 'File'})`}
                    </span>
                  </a>
                )}

              {!showCheckout ? (
                <button
                  type="button"
                  onClick={() => setShowCheckout(true)}
                  className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2 pb-safe"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>
                    {lang === 'bn'
                      ? `কিনুন — ${formatMoney(chosen.price, lang)}`
                      : `Buy Now — ${formatMoney(chosen.price, lang)}`}
                  </span>
                </button>
              ) : (
                <form onSubmit={submitOrder} className="space-y-3 pt-2 border-t border-white/10">
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-400 font-semibold">
                      {lang === 'bn'
                        ? `পেমেন্ট মাধ্যম সিলেক্ট করে ${formatMoney(chosen.price, lang)} পাঠান:`
                        : `Select payment method & send ${formatMoney(chosen.price, lang)}:`}
                    </div>
                    {activeMethods.map((pm) => {
                      const selected = pm.id === selectedMethodId;
                      return (
                        <div
                          key={pm.id}
                          onClick={() => setSelectedMethodId(pm.id)}
                          className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            selected
                              ? 'bg-emerald-500/10 border-emerald-500/50'
                              : 'bg-[#07111a] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PaymentLogo provider={pm.provider} className="w-9 h-9" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100 truncate">
                                {pm.label} · <span className="font-mono-num text-amber-300">{pm.accountNumber}</span>
                              </div>
                              <div className="text-[10px] text-slate-400">{pm.accountType}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              await navigator.clipboard.writeText(pm.accountNumber);
                              setCopiedId(pm.id);
                              setTimeout(() => setCopiedId(null), 1500);
                            }}
                            className="min-h-[34px] px-2.5 rounded-lg bg-white/10 text-[11px] text-slate-200 flex items-center gap-1 shrink-0"
                          >
                            {copiedId === pm.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedId === pm.id ? (lang === 'bn' ? 'কপি' : 'Copied') : lang === 'bn' ? 'কপি' : 'Copy'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    required
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder={lang === 'bn' ? 'আপনার পেমেন্ট নম্বর / আইডি' : 'Sender Number / ID'}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
                  />
                  <input
                    type="text"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder={lang === 'bn' ? 'পেমেন্ট TrxID লিখুন' : 'Payment TrxID'}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
                  />

                  <div className="space-y-2">
                    <label className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-2 text-xs text-amber-300 cursor-pointer hover:bg-amber-500/5">
                      <ImagePlus className="w-4 h-4 shrink-0" />
                      <span>
                        {screenshotDataUrl
                          ? lang === 'bn'
                            ? 'স্ক্রিনশট যুক্ত হয়েছে (বদলাতে চাপুন)'
                            : 'Screenshot attached'
                          : lang === 'bn'
                            ? 'গ্যালারি থেকে স্ক্রিনশট দিন (ঐচ্ছিক)'
                            : 'Upload screenshot (Optional)'}
                      </span>
                      <input type="file" accept="image/*" onChange={handleScreenshotChange} className="hidden" />
                    </label>

                    {screenshotDataUrl && (
                      <div className="relative rounded-xl overflow-hidden bg-[#07111a] border border-white/10 max-h-32 flex items-center justify-center">
                        <img src={screenshotDataUrl} alt="Payment proof" className="max-h-32 object-contain" />
                        <button
                          type="button"
                          onClick={() => setScreenshotDataUrl('')}
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-black/75 text-white flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#07111a] text-sm font-bold pb-safe"
                  >
                    {submitting
                      ? lang === 'bn'
                        ? 'জমা হচ্ছে...'
                        : 'Submitting...'
                      : lang === 'bn'
                        ? 'অর্ডার কনফার্ম করুন'
                        : 'Submit Order'}
                  </button>
                </form>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};


// ==================== src/components/tools/AiPromptsView.tsx ====================
export const AiPromptsView: React.FC = () => {
  const { lang, aiPrompts } = useApp();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const items = aiPrompts.filter(
    (p) =>
      p.enabled &&
      (p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.prompt.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase()))
  );

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              {lang === 'bn' ? 'এআই প্রম্পট লাইব্রেরি' : 'AI Prompt Library'}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === 'bn' ? 'এক ক্লিকে কপি করে ব্যবহার করুন' : 'One-click copy ready prompts'}
            </p>
          </div>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={lang === 'bn' ? 'প্রম্পট খুঁজুন...' : 'Search prompts...'}
          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
        />
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2">
            <Bot className="w-8 h-8 text-slate-500 mx-auto" />
            <div className="text-sm font-bold text-slate-300">
              {lang === 'bn' ? 'এখনো কোনো এআই প্রম্পট যুক্ত করা হয়নি' : 'No AI prompts available'}
            </div>
            <p className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'অ্যাডমিন প্যানেল থেকে নতুন প্রম্পট যোগ করলে এখানে পাওয়া যাবে।'
                : 'AI prompts added by the Admin will show here.'}
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-amber-400 font-medium">{item.category}</div>
                  <h3 className="text-sm font-bold text-slate-100">{item.title}</h3>
                </div>
                <button
                  onClick={() => handleCopy(item.id, item.prompt)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center gap-1.5 shrink-0"
                >
                  {copiedId === item.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === item.id ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : lang === 'bn' ? 'কপি' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-xs text-slate-300 bg-[#07111a] border border-white/10 rounded-xl p-3 font-mono-num leading-relaxed">
                {item.prompt}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};


// ==================== src/components/tools/PhotoEditView.tsx ====================
export const PhotoEditView: React.FC = () => {
  const { lang, photoEdits, activeModalId, setActiveModalId } = useApp();
  const [selected, setSelected] = useState<PhotoEditItem | null>(null);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  const items = photoEdits.filter((p) => p.enabled);

  useEffect(() => {
    items.forEach(async (it) => {
      if (it.blobKey && !resolvedUrls[it.id]) {
        const url = await getBlobObjectUrl(it.blobKey);
        if (url) setResolvedUrls((prev) => ({ ...prev, [it.id]: url }));
      }
    });
  }, [items, resolvedUrls]);

  useEffect(() => {
    if (!activeModalId) setSelected(null);
  }, [activeModalId]);

  const openDetail = (item: PhotoEditItem) => {
    setSelected(item);
    setCopied(false);
    setActiveModalId(`photo-edit:${item.id}`);
  };

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const getImgSrc = (item: PhotoEditItem) => resolvedUrls[item.id] || item.imageUrl;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <ImageIcon className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {lang === 'bn' ? 'ছবি এডিট প্রম্পট' : 'Photo Edit Presets & Prompts'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'যেকোনো ছবিতে চাপ দিলে বড় ছবি ও এডিট প্রম্পট দেখাবে' : 'Tap any card for large preview & copyable edit prompt'}
          </p>
        </div>
      </div>

      {/* 2-Column Thumbnail Grid */}
      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2">
          <ImageIcon className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-bold text-slate-300">
            {lang === 'bn' ? 'এখনো কোনো ছবি এডিট প্রম্পট নেই' : 'No photo edit presets yet'}
          </div>
          <p className="text-xs text-slate-500">
            {lang === 'bn'
              ? 'অ্যাডমিন প্যানেল থেকে নতুন প্রিসেট যুক্ত করলে এখানে দেখা যাবে।'
              : 'Photo edit presets added by the Admin will show here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => openDetail(item)}
              className="text-left rounded-2xl bg-[#0c1a26] border border-white/10 hover:border-amber-500/40 overflow-hidden transition-transform active:scale-[0.98]"
            >
              <div className="aspect-[3/4] w-full bg-[#07111a] overflow-hidden relative">
                <img
                  src={getImgSrc(item)}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5">
                  <div className="text-[10px] text-amber-300 font-medium">{item.style}</div>
                  <div className="text-xs font-bold text-white line-clamp-1">{item.title}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox with Large Image + Edit Prompt + Copy */}
      {selected && activeModalId === `photo-edit:${selected.id}` && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 sticky top-0 bg-[#0c1a26] z-10">
              <div className="min-w-0">
                <div className="text-[11px] text-amber-400">{selected.style}</div>
                <h3 className="text-sm font-bold text-slate-100 truncate">{selected.title}</h3>
              </div>
              <button
                onClick={() => setActiveModalId(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 pb-safe">
              <div className="rounded-xl overflow-hidden bg-[#07111a] max-h-[50vh] flex items-center justify-center">
                <img
                  src={getImgSrc(selected)}
                  alt={selected.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[50vh] w-auto object-contain"
                />
              </div>
              <div className="rounded-xl bg-[#07111a] border border-white/10 p-3">
                <div className="text-[11px] text-slate-400 mb-1">
                  {lang === 'bn' ? 'এডিট লেখা / প্রম্পট:' : 'Edit Prompt:'}
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{selected.prompt}</p>
              </div>
              <button
                onClick={() => handleCopy(selected.prompt)}
                className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>
                  {copied
                    ? lang === 'bn'
                      ? 'প্রম্পট কপি হয়েছে!'
                      : 'Prompt Copied!'
                    : lang === 'bn'
                      ? 'এডিট প্রম্পট কপি করুন'
                      : 'Copy Edit Prompt'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


// ==================== src/components/tools/PrayerTimesView.tsx ====================
interface AlarmTone {
  id: string;
  bn: string;
  en: string;
  notes: number[];
  stepSec: number;
  wave: OscillatorType;
}

const ISLAMIC_RINGTONES: AlarmTone[] = [
  {
    id: 'madina_dawn',
    bn: '১. মদিনা ফজর কল (৩০ সে.)',
    en: '1. Madina Dawn Tone (30s)',
    notes: [440, 493.88, 554.37, 659.25, 554.37, 493.88, 440, 392, 440, 554.37],
    stepSec: 0.6,
    wave: 'sine',
  },
  {
    id: 'hijaz_azan',
    bn: '২. হিজাজ মৃদু আজান সুর (৩০ সে.)',
    en: '2. Hijaz Serenity Melody (30s)',
    notes: [392, 440, 523.25, 587.33, 523.25, 440, 415.3, 392, 349.23, 392],
    stepSec: 0.65,
    wave: 'triangle',
  },
  {
    id: 'noor_durood',
    bn: '৩. নূরানি দরুদ চিম (৩০ সে.)',
    en: '3. Noorani Chime (30s)',
    notes: [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 523.25, 440],
    stepSec: 0.55,
    wave: 'sine',
  },
  {
    id: 'tahajjud_soft',
    bn: '৪. তাহাজ্জুদ প্রশান্তি বেল (৩০ সে.)',
    en: '4. Tahajjud Soft Bell (30s)',
    notes: [329.63, 392, 440, 493.88, 440, 392, 329.63, 293.66, 329.63, 392],
    stepSec: 0.75,
    wave: 'sine',
  },
];

interface PrayerGuideItem {
  key: string;
  bn: string;
  en: string;
  startMin: number;
  endMin: number;
  highlight?: boolean;
  alarmable: boolean;
  rakatBn: string;
  ruleBn: string;
  ruleEn: string;
}

interface NaflItem {
  key: string;
  bn: string;
  en: string;
  timeTextBn: string;
  timeTextEn: string;
  triggerMin?: number;
  alarmable: boolean;
  rakatBn: string;
  ruleBn: string;
  ruleEn: string;
}

export const PrayerTimesView: React.FC = () => {
  const { lang } = useApp();
  const [cityId, setCityId] = useState<string>(() => localStorage.getItem('hadi_prayer_city') || 'dhaka');
  const [customCoords, setCustomCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedToneId, setSelectedToneId] = useState<string>(
    () => localStorage.getItem('hadi_prayer_tone') || 'madina_dawn'
  );
  const [alarms, setAlarms] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(
        localStorage.getItem('hadi_prayer_alarms') ||
          '{"fajr":true,"jummah":true,"dhuhr":true,"asr":true,"maghrib":true,"isha":true,"tahajjud":false,"ishraq":false,"chasht":false,"awwabin":false}'
      );
    } catch {
      return { fajr: true, jummah: true, dhuhr: true, asr: true, maghrib: true, isha: true };
    }
  });

  const [expandedKey, setExpandedKey] = useState<string | null>('fajr');
  const [isPlayingTone, setIsPlayingTone] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const audioCtxRef = useRef<AudioContext | null>(null);
  const loopTimerRef = useRef<number | null>(null);
  const stopTimeoutRef = useRef<number | null>(null);
  const lastTriggeredMinRef = useRef<number>(-1);

  useEffect(() => {
    localStorage.setItem('hadi_prayer_city', cityId);
  }, [cityId]);

  useEffect(() => {
    localStorage.setItem('hadi_prayer_tone', selectedToneId);
  }, [selectedToneId]);

  useEffect(() => {
    localStorage.setItem('hadi_prayer_alarms', JSON.stringify(alarms));
  }, [alarms]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(id);
  }, []);

  const stopRingtone = () => {
    if (loopTimerRef.current) {
      window.clearInterval(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (stopTimeoutRef.current) {
      window.clearTimeout(stopTimeoutRef.current);
      stopTimeoutRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // Ignore
      }
      audioCtxRef.current = null;
    }
    setIsPlayingTone(false);
  };

  useEffect(() => () => stopRingtone(), []);

  const playRingtone30s = (toneId: string) => {
    stopRingtone();
    const tone = ISLAMIC_RINGTONES.find((t) => t.id === toneId) || ISLAMIC_RINGTONES[0];
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      setIsPlayingTone(true);

      const playPhrase = () => {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') return;
        const baseTime = ctx.currentTime;
        tone.notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = tone.wave;
          osc.frequency.value = freq;
          const start = baseTime + i * tone.stepSec;
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.exponentialRampToValueAtTime(0.16, start + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, start + tone.stepSec * 0.92);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + tone.stepSec * 0.95);
        });
      };

      playPhrase();
      const phraseMs = Math.round(tone.notes.length * tone.stepSec * 1000) + 250;
      loopTimerRef.current = window.setInterval(playPhrase, phraseMs);
      stopTimeoutRef.current = window.setTimeout(() => stopRingtone(), 30000);
    } catch {
      setIsPlayingTone(false);
    }
  };

  const city = BD_CITIES.find((c) => c.id === cityId) || BD_CITIES[0];
  const lat = customCoords ? customCoords.lat : city.lat;
  const lng = customCoords ? customCoords.lng : city.lng;

  const times = useMemo(() => computePrayerTimes(now, lat, lng), [now, lat, lng]);
  const curMin = now.getHours() * 60 + now.getMinutes();

  // Fajr & Jummah placed at the very top as requested
  const mainPrayers: PrayerGuideItem[] = [
    {
      key: 'fajr',
      bn: 'ফজরের নামাজ (১ম ওয়াক্ত)',
      en: 'Fajr Prayer (First)',
      startMin: times.fajr,
      endMin: times.sunrise,
      highlight: true,
      alarmable: true,
      rakatBn: '২ রাকাত সুন্নত (মুয়াক্কাদা) + ২ রাকাত ফরজ',
      ruleBn:
        'সুবহে সাদিক থেকে সূর্যোদয়ের আগ পর্যন্ত সময়। প্রথমে ২ রাকাত সুন্নত ও পরে ইমামের পেছনে বা একাকী ২ রাকাত ফরজ আদায় করবেন। ফরজ নামাজে কেরাত উচ্চস্বরে পড়া সুন্নত।',
      ruleEn: '2 Rakat Sunnat Muakkadah followed by 2 Rakat Farz before sunrise.',
    },
    {
      key: 'jummah',
      bn: 'জুমার নামাজ (শুক্রবার)',
      en: 'Jummah Prayer (Friday)',
      startMin: times.dhuhr,
      endMin: times.asr,
      highlight: true,
      alarmable: true,
      rakatBn: '৪ রাকাত কাবলাল জুমা + খুতবা + ২ রাকাত ফরজ + ৪+২ রাকাত বাদাল জুমা',
      ruleBn:
        'প্রতি শুক্রবার যোহরের ওয়াক্তে মসজিদে জামাতের সাথে আদায় করতে হয়। আজানের পর ৪ রাকাত কাবলাল জুমা পড়ে মনোযোগ দিয়ে খুতবা শুনবেন, তারপর ইমামের সাথে ২ রাকাত ফরজ এবং পরে ৪ রাকাত ও ২ রাকাত সুন্নত পড়বেন।',
      ruleEn: 'On Fridays at Dhuhr time: 4 Sunnat before Khutbah, listen to Khutbah, 2 Rakat Farz in congregation, then 4+2 Sunnat.',
    },
    {
      key: 'dhuhr',
      bn: 'যোহরের নামাজ',
      en: 'Dhuhr Prayer',
      startMin: times.dhuhr,
      endMin: times.asr,
      alarmable: true,
      rakatBn: '৪ রাকাত সুন্নত + ৪ রাকাত ফরজ + ২ রাকাত সুন্নত + ২ রাকাত নফল',
      ruleBn:
        'সূর্য মধ্য আকাশ থেকে পশ্চিম দিকে ঢলে পড়লে ওয়াক্ত শুরু হয়। নীরবে কেরাত পাঠ করে ৪ সুন্নত, ৪ ফরজ ও ২ সুন্নত আদায় করবেন।',
      ruleEn: '4 Sunnat, 4 Farz, 2 Sunnat (plus 2 optional Nafl) after solar noon.',
    },
    {
      key: 'asr',
      bn: 'আসরের নামাজ (হানাফি)',
      en: 'Asr Prayer (Hanafi)',
      startMin: times.asr,
      endMin: times.maghrib,
      alarmable: true,
      rakatBn: '৪ রাকাত সুন্নত (গায়রে মুয়াক্কাদা) + ৪ রাকাত ফরজ',
      ruleBn:
        'বস্তুর ছায়া দ্বিগুণ হলে হানাফি মতে আসর শুরু হয়। সুযোগ থাকলে ৪ রাকাত সুন্নত পড়ে ৪ রাকাত ফরজ নামাজ আদায় করবেন। সূর্যাস্তের মাকরুহ সময়ের আগেই পড়া উত্তম।',
      ruleEn: '4 optional Sunnat followed by 4 Rakat Farz before sunset.',
    },
    {
      key: 'maghrib',
      bn: 'মাগরিবের নামাজ (হিজরি দিন শুরু)',
      en: 'Maghrib Prayer',
      startMin: times.maghrib,
      endMin: times.isha,
      alarmable: true,
      rakatBn: '৩ রাকাত ফরজ + ২ রাকাত সুন্নত + ২ রাকাত নফল',
      ruleBn:
        'সূর্য ডোবার সাথে সাথে মাগরিব শুরু এবং এই সময় থেকে নতুন আরবি/হিজরি তারিখ শুরু হয়। ওয়াক্ত হওয়ার পর বিলম্ব না করে ৩ রাকাত ফরজ ও ২ রাকাত সুন্নত পড়বেন।',
      ruleEn: '3 Rakat Farz immediately after sunset followed by 2 Rakat Sunnat. Hijri date changes at Maghrib.',
    },
    {
      key: 'isha',
      bn: 'এশা ও বিতর নামাজ',
      en: 'Isha & Witr Prayer',
      startMin: times.isha,
      endMin: times.fajr,
      alarmable: true,
      rakatBn: '৪ সুন্নত (ঐচ্ছিক) + ৪ ফরজ + ২ সুন্নত + ২ নফল + ৩ রাকাত বিতর ওয়াজিব',
      ruleBn:
        'শফক অদৃশ্য হলে এশা শুরু হয়। ৪ ফরজ, ২ সুন্নত আদায় করে ৩ রাকাত বিতর ওয়াজিব (৩য় রাকাতে তাকবীর বলে দোয়া কুনুত পড়ে) আদায় করবেন।',
      ruleEn: '4 Farz, 2 Sunnat, and 3 Rakat Witr Wajib (with Dua Qunoot in 3rd rakat).',
    },
  ];

  // Daily & Yearly Nafl Prayers
  const dailyNafl: NaflItem[] = [
    {
      key: 'tahajjud',
      bn: 'তাহাজ্জুদ নামাজ (দৈনিক)',
      en: 'Tahajjud Prayer (Daily)',
      timeTextBn: `শেষ রাত (${fmtMinutes((times.isha + 180) % 1440, 'bn')} – ${fmtMinutes(times.fajr - 5, 'bn')})`,
      timeTextEn: 'Last third of night before Fajr',
      triggerMin: Math.round((times.fajr - 45 + 1440) % 1440),
      alarmable: true,
      rakatBn: '২ থেকে ৮ বা ১২ রাকাত (২ রাকাত করে)',
      ruleBn:
        'এশার পর ঘুমিয়ে রাতের শেষ তৃতীয়াংশে উঠে অজু করে ২ রাকাত করে লম্বা কেরাতে ও ধীরস্থিরভাবে আদায় করা হয়। এরপর বিতর না পড়ে থাকলে বিতর পড়বেন।',
      ruleEn: 'Prayed in pairs of 2 rakats during the last third of night before Fajr.',
    },
    {
      key: 'ishraq',
      bn: 'ইশরাক নামাজ (দৈনিক)',
      en: 'Ishraq Prayer (Daily)',
      timeTextBn: `${fmtMinutes(times.sunrise + 20, 'bn')} থেকে সকাল পর্যন্ত`,
      timeTextEn: `${fmtMinutes(times.sunrise + 20, 'en')} onwards`,
      triggerMin: Math.round(times.sunrise + 20),
      alarmable: true,
      rakatBn: '২ বা ৪ রাকাত (২ রাকাত করে)',
      ruleBn:
        'সূর্যোদয়ের প্রায় ২০ মিনিট পর সূর্য ভালোভাবে উঠে গেলে ২ বা ৪ রাকাত নফল পড়লে একটি কবুল হজ ও ওমরাহর সওয়াব পাওয়া যায় (হাদিস)।',
      ruleEn: '2 or 4 Rakat prayed ~20 minutes after sunrise.',
    },
    {
      key: 'chasht',
      bn: 'চাশত / সালাতুদ দুহা (দৈনিক)',
      en: 'Duha / Chasht Prayer (Daily)',
      timeTextBn: `${fmtMinutes(times.sunrise + 90, 'bn')} – ${fmtMinutes(times.dhuhr - 45, 'bn')}`,
      timeTextEn: 'Mid-morning before Zawal',
      triggerMin: Math.round(times.sunrise + 120),
      alarmable: true,
      rakatBn: '২, ৪, ৮ বা ১২ রাকাত (২ রাকাত করে)',
      ruleBn:
        'বেলা বাড়ার পর সূর্যের তাপ বৃদ্ধি পেলে এবং দুপুরের নিষিদ্ধ সময়ের (যোহরের ৪৫ মিনিট আগে) আগেই ২ থেকে ৮ রাকাত আদায় করবেন। এটি শরীরের ৩৬০টি জোড়ার সদকা আদায় করে।',
      ruleEn: '2 to 8 Rakat during mid-morning well before solar noon.',
    },
    {
      key: 'awwabin',
      bn: 'আওয়াবিন নামাজ (দৈনিক)',
      en: 'Awwabin Prayer (Daily)',
      timeTextBn: `মাগরিবের পর (${fmtMinutes(times.maghrib + 15, 'bn')})`,
      timeTextEn: 'Right after Maghrib Sunnat',
      triggerMin: Math.round(times.maghrib + 15),
      alarmable: true,
      rakatBn: '৬ রাকাত (২ রাকাত করে)',
      ruleBn:
        'মাগরিবের ৩ ফরজ ও ২ সুন্নতের পর এশার আগ পর্যন্ত মাঝে কথা না বলে ৬ রাকাত নফল পড়লে ১২ বছরের ইবাদতের সওয়াব লাভের বর্ণনা রয়েছে।',
      ruleEn: '6 Rakat (in sets of 2) immediately after Maghrib prayer.',
    },
    {
      key: 'tasbih',
      bn: 'সালাতুত তাসবিহ',
      en: 'Salatul Tasbih',
      timeTextBn: 'নিষিদ্ধ ৩ সময় ব্যতীত যেকোনো সময়',
      timeTextEn: 'Anytime outside forbidden times',
      alarmable: false,
      rakatBn: '৪ রাকাত (প্রতি রাকাতে ৭৫ বার করে মোট ৩০০ বার তাসবিহ)',
      ruleBn:
        '১ম রাকাতে ছানা, সূরা ফাতিহা ও সূরার পর দাঁড়ানো অবস্থায় ১৫ বার "সুবহানাল্লাহি ওয়াল হামদুলিল্লাহি ওয়া লা ইলাহা ইল্লাল্লাহু ওয়াল্লাহু আকবার" পড়বেন। রুকুতে ১০ বার, রুকু থেকে দাঁড়িয়ে ১০ বার, প্রথম সেজদায় ১০ বার, দুই সেজদার মাঝে বসে ১০ বার, দ্বিতীয় সেজদায় ১০ বার এবং সেজদা থেকে উঠে বসে ১০ বার (মোট ৭৫ বার) পড়বেন। এভাবে ৪ রাকাত সম্পন্ন করবেন।',
      ruleEn: '4 Rakat containing 300 repetitions of the 3rd Kalima tasbih distributed across standing, ruku, and sujood.',
    },
    {
      key: 'hajat_istikhara',
      bn: 'সালাতুল হাজত, তওবা ও ইস্তিখারা',
      en: 'Hajat, Tawbah & Istikhara',
      timeTextBn: 'যেকোনো হালাল প্রয়োজন বা গুনাহ মাফের সময়',
      timeTextEn: 'Whenever seeking help, forgiveness, or guidance',
      alarmable: false,
      rakatBn: '২ রাকাত করে নফল নামাজ',
      ruleBn:
        'উত্তমরূপে অজু করে ২ রাকাত নফল পড়ে আল্লাহর প্রশংসা ও দরুদ পাঠ করে কাঙ্ক্ষিত حاجত/তওবা/ইস্তিখারার দোয়া পড়ে মুনাজাত করবেন।',
      ruleEn: '2 Rakat Nafl followed by praising Allah, Durood, and specific dua.',
    },
  ];

  const yearlyNafl: NaflItem[] = [
    {
      key: 'tarawih',
      bn: 'তারাবিহ নামাজ (রমজান মাসব্যাপী)',
      en: 'Tarawih Prayer (Ramadan)',
      timeTextBn: 'রমজানের প্রতি রাতে এশার ফরজ ও সুন্নতের পর',
      timeTextEn: 'Every night of Ramadan after Isha',
      alarmable: false,
      rakatBn: '২০ রাকাত (২ রাকাত করে, প্রতি ৪ রাকাত পর তাসবিহ ও দোয়া)',
      ruleBn:
        'রমজান মাসে এশার ফরজ ও সুন্নত পড়ে ২ রাকাত করে ১০ সালামে ২০ রাকাত তারাবিহ পড়ে বিতর আদায় করতে হয়।',
      ruleEn: '20 Rakat in sets of 2 after Isha during Ramadan, followed by Witr.',
    },
    {
      key: 'qadr',
      bn: 'শবে কদর / লাইলাতুল কদরের নামাজ',
      en: 'Laylatul Qadr Prayer',
      timeTextBn: 'রমজানের শেষ ১০ দিনের বেজোড় রাত (২১, ২৩, ২৫, ২৭, ২৯)',
      timeTextEn: 'Odd nights of the last 10 days of Ramadan',
      alarmable: false,
      rakatBn: '২ রাকাত করে যথাসাধ্য নফল, কোরআন তিলাওয়াত ও দোয়া',
      ruleBn:
        'নীরব ও একাগ্রচিত্তে ২ রাকাত করে নফল নামাজ পড়বেন এবং বেশি বেশি "আল্লাহুম্মা ইন্নাকা আফুউন তুহিব্বুল আফওয়া ফা‘ফু আন্নি" পড়বেন।',
      ruleEn: 'Pray 2 Rakat sets at night with Quran recitation and forgiveness dua.',
    },
    {
      key: 'barat_miraj',
      bn: 'শবে বরাত ও শবে মেরাজের নফল ইবাদত',
      en: 'Mid-Shaban & Miraj Night',
      timeTextBn: '১৫ শাবান রাত ও ২৭ রজব রাত',
      timeTextEn: '15th Shaban & 27th Rajab nights',
      alarmable: false,
      rakatBn: 'একাকী ২ রাকাত করে নফল, ইস্তিগফার ও তওবা',
      ruleBn:
        'কোনো বিশেষ জামাত বা নির্দিষ্ট রাকাত বাধ্যতামূলক নয়; ঘরে একাকী ২ রাকাত করে যতটুকু সহজ হয় নফল নামাজ ও ইস্তিগফার করবেন।',
      ruleEn: 'Individual 2-rakat voluntary prayers, dhikr, and repentance at night.',
    },
    {
      key: 'ashura',
      bn: 'আশুরার নফল ও রোজা (১০ মহররম)',
      en: 'Ashura Prayer & Fast (10 Muharram)',
      timeTextBn: '৯-১০ অথবা ১০-১১ মহররম',
      timeTextEn: '9th-10th or 10th-11th Muharram',
      alarmable: false,
      rakatBn: '২ রাকাত করে নফল ও নফল রোজা',
      ruleBn:
        '১০ মহররমের সাথে ৯ অথবা ১১ মহররম মিলিয়ে ২টি রোজা রাখা সুন্নত এবং সাধারণ নিয়মে ২ রাকাত করে নফল পড়া মুস্তাহাব।',
      ruleEn: 'Fast two consecutive days (9-10 or 10-11 Muharram) and offer Nafl prayers.',
    },
    {
      key: 'eid',
      bn: 'ঈদুল ফিতর ও ঈদুল আজহার নামাজ (ওয়াজিব)',
      en: 'Eid-ul-Fitr & Eid-ul-Adha (Wajib)',
      timeTextBn: 'ঈদের দিন সূর্য ওঠার ২০ মিনিট পর থেকে যোহরের আগ পর্যন্ত',
      timeTextEn: 'Morning after sunrise on Eid days',
      alarmable: false,
      rakatBn: '২ রাকাত ওয়াজিব (অতিরিক্ত ৬ তাকবীরসহ)',
      ruleBn:
        '১ম রাকাতে তাকবীরে তাহরিমা ও ছানার পর অতিরিক্ত ৩ তাকবীর (হাত তুলে কানের লতি পর্যন্ত, ৩য় তাকবীরের পর হাত বেঁধে কেরাত); ২য় রাকাতে কেরাতের পর রুকুর আগে অতিরিক্ত ৩ তাকবীর এবং ৪র্থ তাকবীরে রুকুতে যাবেন।',
      ruleEn: '2 Rakat Wajib with 6 extra Takbeers (3 in 1st before Qiraat, 3 in 2nd before Ruku).',
    },
    {
      key: 'wudu_masjid',
      bn: 'তাহিয়্যাতুল অজু ও দুখুলুল মাসজিদ',
      en: 'Tahiyyatul Wudu & Masjid Entry',
      timeTextBn: 'প্রতিবার অজু করার পর ও মসজিদে প্রবেশের পর',
      timeTextEn: 'After ablution & upon entering a mosque',
      alarmable: false,
      rakatBn: '২ রাকাত নফল',
      ruleBn:
        'অজু শেষ করে অথবা মসজিদে প্রবেশ করে বসার আগেই ২ রাকাত নফল পড়া অত্যন্ত ফজিলতপূর্ণ সুন্নত।',
      ruleEn: 'Pray 2 Rakat Nafl after completing Wudu or before sitting in a mosque.',
    },
  ];

  // Auto-trigger 30-second alarm when current minute hits any enabled prayer/nafl alarm
  useEffect(() => {
    const roundedCur = curMin;
    if (lastTriggeredMinRef.current === roundedCur) return;

    const allTimed = [
      ...mainPrayers.map((p) => ({ key: p.key, min: Math.round(p.startMin) })),
      ...dailyNafl.filter((n) => typeof n.triggerMin === 'number').map((n) => ({ key: n.key, min: n.triggerMin! })),
    ];

    const hit = allTimed.find((t) => alarms[t.key] && Math.abs(t.min - roundedCur) === 0);
    if (hit) {
      lastTriggeredMinRef.current = roundedCur;
      playRingtone30s(selectedToneId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curMin, alarms, selectedToneId]);

  const scheduleCheckOrder = [
    { key: 'fajr', bn: 'ফজর', en: 'Fajr', min: times.fajr },
    { key: 'dhuhr', bn: now.getDay() === 5 ? 'জুমা' : 'যোহর', en: now.getDay() === 5 ? 'Jummah' : 'Dhuhr', min: times.dhuhr },
    { key: 'asr', bn: 'আসর', en: 'Asr', min: times.asr },
    { key: 'maghrib', bn: 'মাগরিব', en: 'Maghrib', min: times.maghrib },
    { key: 'isha', bn: 'এশা', en: 'Isha', min: times.isha },
  ];
  const nextWaqt = scheduleCheckOrder.find((w) => w.min > curMin) || scheduleCheckOrder[0];
  const diffMin = nextWaqt.min > curMin ? Math.round(nextWaqt.min - curMin) : Math.round(1440 - curMin + nextWaqt.min);
  const remH = Math.floor(diffMin / 60);
  const remM = diffMin % 60;

  const detectGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setCustomCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  };

  return (
    <div className="space-y-4">
      {/* Header + Next Waqt + City Selector */}
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {lang === 'bn' ? 'নামাজের সময়, নিয়ম ও অ্যালার্ম' : 'Prayer Times, Rules & Alarm'}
              </h2>
              <p className="text-xs text-slate-400">
                {customCoords
                  ? lang === 'bn'
                    ? 'জিপিএস অবস্থান সক্রিয়'
                    : 'GPS Location Active'
                  : lang === 'bn'
                    ? `${city.bn} · হানাফি সময়সূচি`
                    : `${city.en} · Hanafi Schedule`}
              </p>
            </div>
          </div>
          {isPlayingTone ? (
            <button
              type="button"
              onClick={stopRingtone}
              className="min-h-[40px] px-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{lang === 'bn' ? 'থামান' : 'Stop'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => playRingtone30s(selectedToneId)}
              className="min-h-[40px] px-3 rounded-xl bg-amber-500/15 text-amber-300 text-xs font-semibold flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" />
              <span>{lang === 'bn' ? '৩০ সে. টেস্ট' : '30s Test'}</span>
            </button>
          )}
        </div>

        <div className="rounded-xl bg-[#07111a] border border-emerald-500/25 p-3.5 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-emerald-300">
              {lang === 'bn' ? 'পরবর্তী ওয়াক্ত' : 'Upcoming Prayer'}
            </div>
            <div className="text-lg font-bold text-white">{lang === 'bn' ? nextWaqt.bn : nextWaqt.en}</div>
          </div>
          <div className="text-right">
            <div className="text-base font-bold text-amber-400 font-mono-num">{fmtMinutes(nextWaqt.min, lang)}</div>
            <div className="text-[11px] text-slate-400 font-mono-num">
              {lang === 'bn'
                ? `বাকি ${formatNum(remH, 'bn')} ঘণ্টা ${formatNum(remM, 'bn')} মিনিট`
                : `in ${remH}h ${remM}m`}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <select
            value={cityId}
            onChange={(e) => {
              setCustomCoords(null);
              setCityId(e.target.value);
            }}
            className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs"
          >
            {BD_CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'bn' ? c.bn : c.en}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={detectGps}
            className="min-h-[42px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span>GPS</span>
          </button>
        </div>
      </div>

      {/* Islamic 30-Second Alarm Ringtone Picker */}
      <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
            <Music className="w-4 h-4" />
            <span>{lang === 'bn' ? 'ইসলামিক অ্যালার্ম রিংটোন (৩০ সেকেন্ড)' : 'Islamic Alarm Ringtones (30s)'}</span>
          </div>
          {isPlayingTone && (
            <span className="text-[11px] text-emerald-400 font-semibold animate-pulse">
              {lang === 'bn' ? 'বাজছে...' : 'Playing...'}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ISLAMIC_RINGTONES.map((tone) => {
            const active = selectedToneId === tone.id;
            return (
              <div
                key={tone.id}
                onClick={() => setSelectedToneId(tone.id)}
                className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  active ? 'bg-emerald-500/15 border-emerald-500/50' : 'bg-[#07111a] border-white/10'
                }`}
              >
                <span className={`text-xs font-semibold truncate ${active ? 'text-emerald-300' : 'text-slate-200'}`}>
                  {lang === 'bn' ? tone.bn : tone.en}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedToneId(tone.id);
                    if (isPlayingTone && active) stopRingtone();
                    else playRingtone30s(tone.id);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-bold shrink-0"
                >
                  {isPlayingTone && active ? (lang === 'bn' ? 'থামান' : 'Stop') : lang === 'bn' ? 'শুনুন' : 'Play'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Farz & Jummah Schedule (Fajr & Jummah first) with Side Alarm & Reading Rules */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-amber-400 px-1">
          {lang === 'bn' ? 'ফজর, জুমা ও দৈনিক ওয়াক্তসমূহ (সময় ও পড়ার নিয়ম)' : 'Fajr, Jummah & Daily Prayers'}
        </div>
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 divide-y divide-white/10 overflow-hidden">
          {mainPrayers.map((w) => {
            const alarmOn = !!alarms[w.key];
            const isOpen = expandedKey === w.key;
            return (
              <div key={w.key} className={w.highlight ? 'bg-amber-500/[0.06]' : ''}>
                <div className="flex items-center justify-between px-4 py-3.5 gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isOpen ? null : w.key)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className={`text-sm font-bold ${w.highlight ? 'text-amber-300' : 'text-slate-100'}`}>
                        {lang === 'bn' ? w.bn : w.en}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <div className="text-xs text-slate-300 font-mono-num mt-0.5">
                      {lang === 'bn'
                        ? `শুরু: ${fmtMinutes(w.startMin, lang)} · শেষ: ${fmtMinutes(w.endMin, lang)}`
                        : `Start: ${fmtMinutes(w.startMin, lang)} · End: ${fmtMinutes(w.endMin, lang)}`}
                    </div>
                    <div className="text-[11px] text-emerald-400 mt-0.5">{w.rakatBn}</div>
                  </button>

                  {w.alarmable && (
                    <button
                      type="button"
                      onClick={() => setAlarms((prev) => ({ ...prev, [w.key]: !prev[w.key] }))}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors ${
                        alarmOn
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-white/5 text-slate-400 border border-white/10'
                      }`}
                    >
                      {alarmOn ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                      <span>{alarmOn ? (lang === 'bn' ? 'অ্যালার্ম' : 'On') : lang === 'bn' ? 'বন্ধ' : 'Off'}</span>
                    </button>
                  )}
                </div>

                {isOpen && (
                  <div className="px-4 pb-3.5 pt-1 text-xs text-slate-300 bg-[#07111a]/60 border-t border-white/5 leading-relaxed">
                    <span className="font-bold text-amber-300">{lang === 'bn' ? 'পড়ার নিয়ম: ' : 'How to Pray: '}</span>
                    {lang === 'bn' ? w.ruleBn : w.ruleEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Daily Nafl Prayers with Rules & Side Alarms */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-emerald-300 px-1">
          {lang === 'bn' ? 'সারাদিনের নফল নামাজসমূহ (সময়, নিয়ম ও অ্যালার্ম)' : 'Daily Nafl Prayers'}
        </div>
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 divide-y divide-white/10 overflow-hidden">
          {dailyNafl.map((n) => {
            const alarmOn = !!alarms[n.key];
            const isOpen = expandedKey === n.key;
            return (
              <div key={n.key}>
                <div className="flex items-center justify-between px-4 py-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isOpen ? null : n.key)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-bold text-slate-100">{lang === 'bn' ? n.bn : n.en}</span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] text-amber-300 mt-0.5">{lang === 'bn' ? n.timeTextBn : n.timeTextEn}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{n.rakatBn}</div>
                  </button>

                  {n.alarmable && (
                    <button
                      type="button"
                      onClick={() => setAlarms((prev) => ({ ...prev, [n.key]: !prev[n.key] }))}
                      className={`min-h-[38px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors ${
                        alarmOn
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-white/5 text-slate-400 border border-white/10'
                      }`}
                    >
                      {alarmOn ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                      <span>{alarmOn ? (lang === 'bn' ? 'চালু' : 'On') : lang === 'bn' ? 'অফ' : 'Off'}</span>
                    </button>
                  )}
                </div>

                {isOpen && (
                  <div className="px-4 pb-3.5 pt-1 text-xs text-slate-300 bg-[#07111a]/60 border-t border-white/5 leading-relaxed">
                    <span className="font-bold text-emerald-300">{lang === 'bn' ? 'পড়ার নিয়ম: ' : 'Procedure: '}</span>
                    {lang === 'bn' ? n.ruleBn : n.ruleEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Yearly & Special Nafl Prayers */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-amber-300 px-1">
          {lang === 'bn' ? 'সারা বছরের বিশেষ ও মৌসুমি নফল নামাজ (নিয়ম ও পদ্ধতি)' : 'Yearly & Special Nafl Prayers'}
        </div>
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 divide-y divide-white/10 overflow-hidden">
          {yearlyNafl.map((n) => {
            const isOpen = expandedKey === n.key;
            return (
              <div key={n.key}>
                <button
                  type="button"
                  onClick={() => setExpandedKey(isOpen ? null : n.key)}
                  className="w-full text-left px-4 py-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-100">{lang === 'bn' ? n.bn : n.en}</div>
                    <div className="text-[11px] text-amber-300 mt-0.5">{lang === 'bn' ? n.timeTextBn : n.timeTextEn}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{n.rakatBn}</div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-3.5 pt-1 text-xs text-slate-300 bg-[#07111a]/60 border-t border-white/5 leading-relaxed">
                    <span className="font-bold text-amber-300">{lang === 'bn' ? 'পড়ার নিয়ম: ' : 'Procedure: '}</span>
                    {lang === 'bn' ? n.ruleBn : n.ruleEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};


// ==================== src/components/tools/QrToolsView.tsx ====================
export const QrToolsView: React.FC = () => {
  const { lang } = useApp();
  const [tab, setTab] = useState<'scan' | 'make'>('make');

  // Maker state
  const [qrInput, setQrInput] = useState('https://hadi-assistant.pages.dev');
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Scanner state
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState('');
  const [scanError, setScanError] = useState('');
  const [copied, setCopied] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!qrInput.trim()) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(qrInput, {
      width: 400,
      margin: 2,
      color: { dark: '#07111a', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [qrInput]);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCameraScan = async () => {
    setScanError('');
    setScanResult('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScanning(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
          tickScan();
        }
      });
    } catch {
      setScanError(
        lang === 'bn'
          ? 'ক্যামেরা চালু করা যায়নি — অনুগ্রহ করে গ্যালারি থেকে QR ছবি আপলোড করুন।'
          : 'Camera permission unavailable — please upload a QR image from gallery.'
      );
    }
  };

  const tickScan = () => {
    const video = videoRef.current;
    if (!video || !streamRef.current) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code?.data) {
          setScanResult(code.data);
          stopCamera();
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(tickScan);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code?.data) {
          setScanResult(code.data);
        } else {
          setScanError(lang === 'bn' ? 'ছবিতে কোনো বৈধ QR কোড পাওয়া যায়নি।' : 'No valid QR code found in image.');
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `Hadi_QR_${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              {lang === 'bn' ? 'কিউআর কোড স্ক্যানার ও মেকার' : 'QR Code Scanner & Maker'}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === 'bn' ? 'ক্যামেরা/গ্যালারি স্ক্যান ও তাৎক্ষণিক QR তৈরি' : 'Camera/Gallery scanner & instant generator'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#07111a] border border-white/10">
          <button
            onClick={() => {
              stopCamera();
              setTab('make');
            }}
            className={`min-h-[42px] rounded-lg text-xs font-bold ${
              tab === 'make' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300'
            }`}
          >
            {lang === 'bn' ? 'QR তৈরি করুন' : 'QR Maker'}
          </button>
          <button
            onClick={() => setTab('scan')}
            className={`min-h-[42px] rounded-lg text-xs font-bold ${
              tab === 'scan' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300'
            }`}
          >
            {lang === 'bn' ? 'QR স্ক্যান করুন' : 'QR Scanner'}
          </button>
        </div>
      </div>

      {tab === 'make' && (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-4">
          <textarea
            rows={3}
            value={qrInput}
            onChange={(e) => setQrInput(e.target.value)}
            placeholder={lang === 'bn' ? 'লিংক, টেক্সট, ফোন বা মেসেজ লিখুন...' : 'Enter URL, text, or contact...'}
            className="w-full p-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
          />

          {qrDataUrl && (
            <div className="flex flex-col items-center gap-3">
              <div className="p-3 rounded-2xl bg-white shadow-lg">
                <img src={qrDataUrl} alt="Generated QR Code" className="w-52 h-52" />
              </div>
              <button
                onClick={downloadQr}
                className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{lang === 'bn' ? 'QR কোড PNG ডাউনলোড' : 'Download QR PNG'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'scan' && (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {!scanning ? (
              <button
                onClick={startCameraScan}
                className="min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>{lang === 'bn' ? 'ক্যামেরা দিয়ে স্ক্যান' : 'Camera Scan'}</span>
              </button>
            ) : (
              <button
                onClick={stopCamera}
                className="min-h-[46px] rounded-xl bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                <StopCircle className="w-4 h-4" />
                <span>{lang === 'bn' ? 'ক্যামেরা বন্ধ' : 'Stop Camera'}</span>
              </button>
            )}

            <label className="min-h-[46px] rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer">
              <ImagePlus className="w-4 h-4 text-amber-400" />
              <span>{lang === 'bn' ? 'গ্যালারি থেকে স্ক্যান' : 'Scan from Gallery'}</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          {scanning && (
            <div className="rounded-xl overflow-hidden bg-black aspect-square max-h-72 mx-auto">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            </div>
          )}

          {scanError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">
              {scanError}
            </div>
          )}

          {scanResult && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 space-y-2">
              <div className="text-xs font-bold text-emerald-300">
                {lang === 'bn' ? 'স্ক্যান ফলাফল:' : 'Decoded Result:'}
              </div>
              <p className="text-sm text-white break-all font-mono-num">{scanResult}</p>
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(scanResult);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-500 text-[#07111a] text-xs font-bold inline-flex items-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : lang === 'bn' ? 'কপি করুন' : 'Copy'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};


// ==================== src/components/tools/PdfMakerView.tsx ====================
const TITLE_COLORS = [
  { id: 'gold', labelBn: 'সোনালী', hex: '#b45309' },
  { id: 'emerald', labelBn: 'এমারেল্ড', hex: '#047857' },
  { id: 'navy', labelBn: 'নেভি ব্লু', hex: '#1e3a8a' },
  { id: 'crimson', labelBn: 'লালচে', hex: '#be123c' },
  { id: 'slate', labelBn: 'ডার্ক স্লেট', hex: '#0f172a' },
];

export const PdfMakerView: React.FC = () => {
  const { lang } = useApp();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [titleColor, setTitleColor] = useState('#047857');
  const [body, setBody] = useState('');
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    setGenerating(true);
    try {
      const safeBody = body
        .split('\n')
        .map((line) => `<p style="margin:0 0 10px;font-size:14px;line-height:1.75;color:#1e293b;">${line || '&nbsp;'}</p>`)
        .join('');

      const html = `
        <div style="border-top:5px solid ${titleColor};padding-top:16px;">
          <h1 style="margin:0;font-size:24px;color:${titleColor};">${title || 'Document'}</h1>
          ${subtitle ? `<p style="margin:6px 0 0;font-size:13px;color:#64748b;">${subtitle}</p>` : ''}
          <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;" />
          <div>${safeBody}</div>
        </div>
      `;
      await exportHtmlToPdf(html, `${(title || 'Hadi_Document').replace(/\s+/g, '_')}.pdf`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <FileText className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {lang === 'bn' ? 'পিডিএফ মেকার' : 'PDF Maker'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'মাল্টি-টাইটেল কালারসহ বাংলা/ইংরেজি আসল PDF তৈরি করুন' : 'Multi-color heading & real downloadable PDF'}
          </p>
        </div>
      </div>

      <form onSubmit={handleGenerate} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
        <div>
          <label className="block text-xs text-slate-300 mb-1.5">
            {lang === 'bn' ? 'টাইটেল কালার বেছে নিন' : 'Choose Title Color'}
          </label>
          <div className="flex flex-wrap gap-2">
            {TITLE_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setTitleColor(c.hex)}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                  titleColor === c.hex ? 'border-amber-400 bg-white/10 text-white' : 'border-white/10 bg-[#07111a] text-slate-400'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c.hex }} />
                <span>{c.labelBn}</span>
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={lang === 'bn' ? 'ডকুমেন্টের শিরোনাম লিখুন' : 'Document Title'}
          className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
        />

        <input
          type="text"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder={lang === 'bn' ? 'উপ-শিরোনাম বা তারিখ (ঐচ্ছিক)' : 'Subtitle / Date (optional)'}
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
        />

        <textarea
          rows={7}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={lang === 'bn' ? 'মূল লেখা বা তথ্য এখানে লিখুন...' : 'Write your document content here...'}
          className="w-full p-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm leading-relaxed focus:outline-none focus:border-amber-500"
        />

        <button
          type="submit"
          disabled={generating}
          className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4" />
          <span>
            {generating
              ? lang === 'bn'
                ? 'PDF তৈরি হচ্ছে...'
                : 'Creating PDF...'
              : lang === 'bn'
                ? 'আসল PDF ডাউনলোড করুন'
                : 'Download Real PDF'}
          </span>
        </button>
      </form>
    </div>
  );
};


// ==================== src/components/tools/ShoppingView.tsx ====================
export const ShoppingView: React.FC = () => {
  const { lang, shoppingItems } = useApp();
  const items = shoppingItems.filter((s) => s.enabled);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <ShoppingBag className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {lang === 'bn' ? 'অনলাইন শপিং অফার' : 'Online Shopping Deals'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'পছন্দের পণ্যে চাপ দিলেই সরাসরি অফার লিংকে যাবে' : 'Tap any product thumbnail to open deal link'}
          </p>
        </div>
      </div>

      {/* 2-Column Thumbnail Grid linking directly to configured buyUrl */}
      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2">
          <ShoppingBag className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-bold text-slate-300">
            {lang === 'bn' ? 'এখনো কোনো শপিং অফার নেই' : 'No shopping deals yet'}
          </div>
          <p className="text-xs text-slate-500">
            {lang === 'bn'
              ? 'অ্যাডমিন নতুন পণ্য বা অফার যুক্ত করলে এখানে দেখা যাবে।'
              : 'New product deals added by the Admin will show here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => (
            <a
              key={item.id}
              href={item.buyUrl || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl bg-[#0c1a26] border border-white/10 hover:border-amber-500/45 overflow-hidden flex flex-col transition-all active:scale-[0.98]"
            >
              <div className="aspect-[4/3] w-full bg-[#07111a] relative overflow-hidden">
                {item.thumbnailUrl ? (
                  <img src={item.thumbnailUrl} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-amber-400/70">
                    <ShoppingBag className="w-8 h-8" />
                  </div>
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-emerald-500 text-[#07111a] text-[10px] font-bold font-mono-num">
                  -{formatNum(item.discountPercent, lang)}%
                </span>
                <span className="absolute top-2 right-2 w-6 h-6 rounded-md bg-black/60 text-white flex items-center justify-center">
                  <ExternalLink className="w-3 h-3" />
                </span>
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                <h3 className="text-xs sm:text-sm font-bold text-slate-100 line-clamp-2 leading-snug">
                  {item.title}
                </h3>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold text-emerald-400 font-mono-num">
                    {formatMoney(item.discountPrice, lang)}
                  </span>
                  <span className="text-[10px] text-slate-500 line-through font-mono-num">
                    {formatMoney(item.originalPrice, lang)}
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};


// ==================== src/components/tools/VaultsView.tsx ====================
export const PasswordVaultView: React.FC = () => {
  const { lang, passwords, setPasswords } = useApp();
  const [service, setService] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [notes, setNotes] = useState('');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const generateStrongPass = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let out = '';
    for (let i = 0; i < 14; i++) out += chars[Math.floor(Math.random() * chars.length)];
    setPassword(out);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!service.trim() || !password.trim()) return;
    const entry: PasswordEntry = {
      id: `pw-${Date.now()}`,
      service: service.trim(),
      username: username.trim(),
      password: password.trim(),
      notes: notes.trim(),
      updatedAt: Date.now(),
    };
    setPasswords((prev) => [entry, ...prev]);
    setService('');
    setUsername('');
    setPassword('');
    setNotes('');
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <KeyRound className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {lang === 'bn' ? 'পাসওয়ার্ড ভল্ট' : 'Password Vault'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'লোকাল ডিভাইসে নিরাপদ পাসওয়ার্ড সংরক্ষণ' : 'Offline encrypted-local credential store'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
        <input
          type="text"
          required
          value={service}
          onChange={(e) => setService(e.target.value)}
          placeholder={lang === 'bn' ? 'অ্যাপ / ওয়েবসাইটের নাম (যেমন: Gmail)' : 'Service / Site name'}
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
        />
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder={lang === 'bn' ? 'ইউজারনেম / ইমেইল / নম্বর' : 'Username / Email'}
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
        />
        <div className="flex gap-2">
          <input
            type="text"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={lang === 'bn' ? 'পাসওয়ার্ড লিখুন' : 'Password'}
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
          />
          <button
            type="button"
            onClick={generateStrongPass}
            className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-amber-300 shrink-0"
          >
            {lang === 'bn' ? 'জেনারেট' : 'Generate'}
          </button>
        </div>
        <button
          type="submit"
          className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'bn' ? 'ভল্টে সেভ করুন' : 'Save to Vault'}</span>
        </button>
      </form>

      <div className="space-y-2.5">
        {passwords.map((p) => {
          const isOpen = !!revealed[p.id];
          return (
            <div key={p.id} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-slate-100">{p.service}</div>
                  {p.username && <div className="text-xs text-slate-400">{p.username}</div>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setRevealed((r) => ({ ...r, [p.id]: !r[p.id] }))}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/5 text-slate-300"
                  >
                    {isOpen ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={async () => {
                      await navigator.clipboard.writeText(p.password);
                      setCopiedId(p.id);
                      setTimeout(() => setCopiedId(null), 1500);
                    }}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-amber-500/15 text-amber-300"
                  >
                    {copiedId === p.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => setPasswords((prev) => prev.filter((x) => x.id !== p.id))}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-rose-500/10 text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="text-xs font-mono-num bg-[#07111a] border border-white/10 rounded-xl px-3 py-2 text-slate-200">
                {isOpen ? p.password : '••••••••••••'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const MediaVaultView: React.FC<{ type: 'photo' | 'video' }> = ({ type }) => {
  const {
    lang,
    vaultFolders,
    setVaultFolders,
    vaultMedia,
    setVaultMedia,
    vaultFolderId,
    setVaultFolderId,
    activeModalId,
    setActiveModalId,
  } = useApp();

  const [folderName, setFolderName] = useState('');
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [previewItem, setPreviewItem] = useState<VaultMediaItem | null>(null);

  const folders = vaultFolders.filter((f) => f.type === type);
  const currentFolder = folders.find((f) => f.id === vaultFolderId) || null;
  const folderItems = vaultMedia.filter((m) => m.type === type && m.folderId === vaultFolderId);

  useEffect(() => {
    folderItems.forEach(async (item) => {
      if (!blobUrls[item.id]) {
        const url = await getBlobObjectUrl(item.blobKey);
        if (url) setBlobUrls((prev) => ({ ...prev, [item.id]: url }));
      }
    });
  }, [folderItems, blobUrls]);

  useEffect(() => {
    if (!activeModalId) setPreviewItem(null);
  }, [activeModalId]);

  const createFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    const f: VaultFolder = {
      id: `vf-${Date.now()}`,
      type,
      name: folderName.trim(),
      createdAt: Date.now(),
    };
    setVaultFolders((prev) => [f, ...prev]);
    setFolderName('');
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !vaultFolderId) return;

    const added: VaultMediaItem[] = [];
    for (const file of files) {
      const blobKey = `vault_${type}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await saveBlob(blobKey, file);
      added.push({
        id: `vm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        folderId: vaultFolderId,
        type,
        name: file.name,
        blobKey,
        mimeType: file.type,
        sizeBytes: file.size,
        createdAt: Date.now(),
      });
    }
    setVaultMedia((prev) => [...added, ...prev]);
    e.target.value = '';
  };

  const handleDeleteMedia = async (item: VaultMediaItem) => {
    await deleteBlob(item.blobKey);
    setVaultMedia((prev) => prev.filter((x) => x.id !== item.id));
  };

  const handleDeleteFolder = async (fid: string) => {
    const inside = vaultMedia.filter((m) => m.folderId === fid);
    for (const m of inside) await deleteBlob(m.blobKey);
    setVaultMedia((prev) => prev.filter((m) => m.folderId !== fid));
    setVaultFolders((prev) => prev.filter((f) => f.id !== fid));
    if (vaultFolderId === fid) setVaultFolderId(null);
  };

  // Inside Folder
  if (currentFolder) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-amber-400">
              {type === 'photo'
                ? lang === 'bn'
                  ? 'পার্সোনাল ফটো ভল্ট'
                  : 'Personal Photo Vault'
                : lang === 'bn'
                  ? 'পার্সোনাল ভিডিও ভল্ট'
                  : 'Personal Video Vault'}
            </div>
            <h2 className="text-base font-bold text-slate-100">{currentFolder.name}</h2>
          </div>

          <label className="min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0">
            <Upload className="w-4 h-4" />
            <span>{lang === 'bn' ? 'ফাইল যোগ করুন' : 'Upload Offline'}</span>
            <input
              type="file"
              multiple
              accept={type === 'photo' ? 'image/*' : 'video/*'}
              onChange={handleUploadFiles}
              className="hidden"
            />
          </label>
        </div>

        {folderItems.length === 0 ? (
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center text-xs text-slate-400">
            {lang === 'bn'
              ? 'এই ফোল্ডারে এখনো কোনো ফাইল নেই — উপরে "ফাইল যোগ করুন" চাপুন (অফলাইনে IndexedDB-তে সেভ হবে)।'
              : 'Folder is empty — tap Upload Offline above.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {folderItems.map((item) => {
              const url = blobUrls[item.id];
              return (
                <div key={item.id} className="rounded-xl bg-[#0c1a26] border border-white/10 overflow-hidden relative group">
                  <button
                    onClick={() => {
                      setPreviewItem(item);
                      setActiveModalId(`vault-preview:${item.id}`);
                    }}
                    className="w-full aspect-square bg-[#07111a] flex items-center justify-center overflow-hidden"
                  >
                    {type === 'photo' && url ? (
                      <img src={url} alt={item.name} className="w-full h-full object-cover" />
                    ) : type === 'video' && url ? (
                      <video src={url} className="w-full h-full object-cover" muted />
                    ) : (
                      <span className="text-xs text-slate-500">Loading...</span>
                    )}
                  </button>
                  <div className="p-2 flex items-center justify-between gap-1">
                    <span className="text-[11px] text-slate-300 truncate">{item.name}</span>
                    <button
                      onClick={() => handleDeleteMedia(item)}
                      className="p-1 text-slate-400 hover:text-rose-400 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {previewItem && activeModalId === `vault-preview:${previewItem.id}` && (
          <div className="fixed inset-0 z-50 flex flex-col bg-black/95 p-3">
            <div className="flex items-center justify-between py-2 px-1">
              <span className="text-xs text-slate-200 truncate">{previewItem.name}</span>
              <button
                onClick={() => setActiveModalId(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center overflow-hidden">
              {type === 'photo' ? (
                <img src={blobUrls[previewItem.id]} alt={previewItem.name} className="max-h-full max-w-full object-contain" />
              ) : (
                <video src={blobUrls[previewItem.id]} controls autoPlay playsInline className="max-h-full max-w-full" />
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Folder List View
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          {type === 'photo' ? <ImageIcon className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {type === 'photo'
              ? lang === 'bn'
                ? 'পার্সোনাল ফটো ভল্ট'
                : 'Personal Photo Vault'
              : lang === 'bn'
                ? 'পার্সোনাল ভিডিও ভল্ট'
                : 'Personal Video Vault'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'ফোল্ডার তৈরি করে অফলাইনে নিরাপদ রাখুন' : 'Create folders & store media offline'}
          </p>
        </div>
      </div>

      <form onSubmit={createFolder} className="flex gap-2">
        <input
          type="text"
          required
          value={folderName}
          onChange={(e) => setFolderName(e.target.value)}
          placeholder={lang === 'bn' ? 'নতুন ফোল্ডারের নাম...' : 'New folder name...'}
          className="flex-1 min-h-[46px] px-3.5 rounded-xl bg-[#0c1a26] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          className="min-h-[46px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center gap-1.5 shrink-0"
        >
          <FolderPlus className="w-4 h-4" />
          <span>{lang === 'bn' ? 'ফোল্ডার' : 'Create'}</span>
        </button>
      </form>

      {folders.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center text-xs text-slate-400">
          {lang === 'bn' ? 'এখনো কোনো ফোল্ডার তৈরি হয়নি' : 'No folders yet'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {folders.map((f) => {
            const count = vaultMedia.filter((m) => m.folderId === f.id).length;
            return (
              <div
                key={f.id}
                className="rounded-2xl bg-[#0c1a26] border border-white/10 p-3.5 flex items-center justify-between gap-2"
              >
                <button
                  onClick={() => setVaultFolderId(f.id)}
                  className="flex-1 flex items-center gap-3 text-left min-w-0"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                    <Folder className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-100 truncate">{f.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono-num">
                      {formatNum(count, lang)} {lang === 'bn' ? 'টি ফাইল' : 'files'}
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => handleDeleteFolder(f.id)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};


// ==================== src/components/AdminStorageSettings.tsx ====================
const OnOffSwitch: React.FC<{
  enabled: boolean;
  disabled?: boolean;
  onToggle: () => void;
}> = ({ enabled, disabled, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={enabled}
    disabled={disabled}
    onClick={onToggle}
    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] font-extrabold transition-colors disabled:opacity-50 ${
      enabled
        ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
        : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
    }`}
  >
    <span
      className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
        enabled ? 'bg-emerald-500 justify-end' : 'bg-slate-600 justify-start'
      }`}
    >
      <span className="w-3 h-3 rounded-full bg-white shadow-sm" />
    </span>
    <span>{enabled ? 'ON' : 'OFF'}</span>
  </button>
);

export const StorageSummaryDashboardCard: React.FC<{ onOpen?: () => void }> = ({ onOpen }) => {
  const { lang, driveAccounts, r2Accounts, r2Storage } = useApp();

  const stats = useMemo(() => {
    const activeR2List = r2Accounts.length > 0 ? r2Accounts : r2Storage.connected ? [r2Storage] : [];
    const connectedDrives = driveAccounts.filter((d) => d.connected);
    const connectedR2s = activeR2List.filter((r) => r.connected);

    const driveLimit = connectedDrives.reduce((sum, d) => sum + (d.limitBytes || 15 * 1024 * 1024 * 1024), 0);
    const driveUsed = connectedDrives.reduce((sum, d) => sum + (d.usedBytes || 0), 0);

    const r2Limit = connectedR2s.reduce((sum, r) => sum + (r.limitBytes || 10 * 1024 * 1024 * 1024), 0);
    const r2Used = connectedR2s.reduce((sum, r) => sum + (r.usedBytes || 0), 0);

    const totalLimit = driveLimit + r2Limit;
    const totalUsed = driveUsed + r2Used;
    const totalFree = Math.max(0, totalLimit - totalUsed);
    const usedPct = totalLimit > 0 ? Math.min(100, Math.round((totalUsed / totalLimit) * 100)) : 0;
    const freePct = totalLimit > 0 ? Math.max(0, 100 - usedPct) : 0;

    const enabledDrivesCount = connectedDrives.filter((d) => d.enabled !== false).length;
    const enabledR2Count = connectedR2s.filter((r) => r.enabled !== false).length;

    return {
      connectedDrivesCount: connectedDrives.length,
      connectedR2Count: connectedR2s.length,
      enabledCount: enabledDrivesCount + enabledR2Count,
      totalConnectedCount: connectedDrives.length + connectedR2s.length,
      driveLimit,
      driveUsed,
      r2Limit,
      r2Used,
      totalLimit,
      totalUsed,
      totalFree,
      usedPct,
      freePct,
    };
  }, [driveAccounts, r2Accounts, r2Storage]);

  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-emerald-300 flex items-center gap-2 flex-wrap">
              <span>{lang === 'bn' ? 'লাইভ মোট স্টোরেজ ওভারভিউ' : 'Live Total Storage Overview'}</span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35">
                {stats.enabledCount}/{stats.totalConnectedCount} {lang === 'bn' ? 'চালু (ON)' : 'Active'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'সব সংযুক্ত Google Drive ও Cloudflare R2-এর সম্মিলিত লাইভ হিসাব'
                : 'Combined live capacity across all connected Google Drives & R2 buckets'}
            </div>
          </div>
        </div>
        {onOpen && (
          <div className="flex items-center gap-1 text-[11px] font-bold text-amber-300 shrink-0 pt-1">
            <span>{lang === 'bn' ? 'ম্যানেজ' : 'Manage'}</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* 3 Big Live Metric Tiles: Total / Used / Free */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-[#07111a]/90 border border-white/10 p-2.5">
          <div className="text-[10px] font-semibold text-slate-400">
            {lang === 'bn' ? 'মোট স্টোরেজ' : 'Total Capacity'}
          </div>
          <div className="text-sm sm:text-base font-extrabold font-mono-num text-white mt-0.5">
            {stats.totalLimit > 0 ? formatStorageBytes(stats.totalLimit) : '0.00 GB'}
          </div>
          <div className="text-[10px] text-emerald-400 font-semibold">
            {stats.connectedDrivesCount} Drive + {stats.connectedR2Count} R2
          </div>
        </div>

        <div className="rounded-xl bg-[#07111a]/90 border border-white/10 p-2.5">
          <div className="text-[10px] font-semibold text-slate-400">
            {lang === 'bn' ? 'ব্যবহৃত (Used)' : 'Used Space'}
          </div>
          <div className="text-sm sm:text-base font-extrabold font-mono-num text-amber-300 mt-0.5">
            {formatStorageBytes(stats.totalUsed)}
          </div>
          <div className="text-[10px] text-amber-400/90 font-mono-num font-bold">{stats.usedPct}% Used</div>
        </div>

        <div className="rounded-xl bg-[#07111a]/90 border border-white/10 p-2.5">
          <div className="text-[10px] font-semibold text-slate-400">
            {lang === 'bn' ? 'ফাঁকা (Free)' : 'Free Space'}
          </div>
          <div className="text-sm sm:text-base font-extrabold font-mono-num text-emerald-300 mt-0.5">
            {formatStorageBytes(stats.totalFree)}
          </div>
          <div className="text-[10px] text-emerald-400 font-mono-num font-bold">{stats.freePct}% Free</div>
        </div>
      </div>

      {/* Progress Bar + Dynamic Breakdown */}
      <div className="space-y-1.5">
        <div className="h-2.5 rounded-full bg-slate-800/90 overflow-hidden border border-white/5">
          <div
            className={`h-full transition-all duration-500 ${
              stats.usedPct > 85 ? 'bg-rose-500' : stats.usedPct > 65 ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
            style={{ width: `${Math.max(stats.totalLimit > 0 ? 2 : 0, stats.usedPct)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400 flex-wrap gap-1.5">
          <span>
            Drive: <strong className="text-slate-200">{formatStorageBytes(stats.driveLimit)}</strong> (
            {formatStorageBytes(stats.driveUsed)} used)
          </span>
          <span>
            Cloudflare R2: <strong className="text-sky-300">{formatStorageBytes(stats.r2Limit)}</strong> (
            {formatStorageBytes(stats.r2Used)} used)
          </span>
        </div>
      </div>
    </>
  );

  if (onOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="w-full text-left rounded-2xl bg-gradient-to-br from-[#0c1e2e] via-[#0c1a26] to-[#081620] border border-emerald-500/40 hover:border-emerald-400 p-4 space-y-3 transition-all shadow-lg"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="w-full rounded-2xl bg-gradient-to-br from-[#0c1e2e] via-[#0c1a26] to-[#081620] border border-emerald-500/40 p-4 space-y-3">
      {content}
    </div>
  );
};

export const StorageDestinationPicker: React.FC = () => {
  const {
    lang,
    driveAccounts,
    r2Storage,
    r2Accounts,
    preferredStorageTarget,
    setPreferredStorageTarget,
    setAdminSubSection,
  } = useApp();

  const allR2 = r2Accounts.length > 0 ? r2Accounts : r2Storage.connected ? [r2Storage] : [];
  const activeDrives = driveAccounts.filter((a) => a.connected && a.enabled !== false);
  const activeR2s = allR2.filter((r) => r.connected && r.enabled !== false);

  return (
    <div className="rounded-xl bg-[#07111a] border border-emerald-500/25 p-2.5 flex items-center justify-between gap-2 flex-wrap">
      <div className="flex items-center gap-2 min-w-0">
        <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
        <span className="text-[11px] font-bold text-slate-200">
          {lang === 'bn' ? 'আপলোড স্টোরেজ:' : 'Upload Storage:'}
        </span>
      </div>
      <div className="flex items-center gap-1.5 flex-1 min-w-[200px] justify-end">
        <select
          value={preferredStorageTarget}
          onChange={(e) => setPreferredStorageTarget(e.target.value as StorageDestination)}
          className="min-h-[34px] max-w-[260px] w-full px-2.5 rounded-lg bg-[#0c1a26] border border-white/15 text-[11px] font-semibold text-amber-300"
        >
          <option value="auto">
            {lang === 'bn' ? 'অটো সিলেক্ট (সবচেয়ে খালি ও ON স্টোরেজ)' : 'Auto-Select (Lowest Usage & ON)'}
          </option>
          {driveAccounts.map((acc) => {
            const disabled = !acc.connected || acc.enabled === false;
            const statusSuffix = !acc.connected ? ' - Disconnected' : acc.enabled === false ? ' - OFF' : '';
            return (
              <option key={acc.id} value={`gdrive:${acc.id}`} disabled={disabled}>
                Drive: {acc.gmail} ({formatStorageBytes(acc.usedBytes)} / {formatStorageBytes(acc.limitBytes)}
                {statusSuffix})
              </option>
            );
          })}
          {allR2.length > 0 ? (
            allR2.map((r) => {
              const disabled = !r.connected || r.enabled === false;
              const statusSuffix = !r.connected ? ' - Disconnected' : r.enabled === false ? ' - OFF' : '';
              return (
                <option key={r.id} value={`r2:${r.id}`} disabled={disabled}>
                  R2: {r.label || r.bucketName} ({formatStorageBytes(r.usedBytes)} / {formatStorageBytes(r.limitBytes)}
                  {statusSuffix})
                </option>
              );
            })
          ) : (
            <option value="r2" disabled>
              Cloudflare R2 (Not Connected)
            </option>
          )}
          <option value="firebase">Firebase Storage (Fallback)</option>
        </select>
        <button
          type="button"
          onClick={() => setAdminSubSection('storage')}
          className="min-h-[34px] px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold shrink-0"
        >
          {activeDrives.length > 0 || activeR2s.length > 0
            ? lang === 'bn'
              ? 'সেটিংস'
              : 'Manage'
            : lang === 'bn'
              ? 'কানেক্ট'
              : 'Connect'}
        </button>
      </div>
    </div>
  );
};

interface DriveDraftState {
  gmail: string;
  clientId: string;
  clientSecret: string;
  folderInput: string;
  refreshToken: string;
}

export const AdminStorageSettings: React.FC = () => {
  const {
    lang,
    isCloudAdminVerified,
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
  } = useApp();

  const [drafts, setDrafts] = useState<Record<string, DriveDraftState>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedRedirect, setCopiedRedirect] = useState(false);

  // Add New Gmail Drive Account form state
  const [addDriveMode, setAddDriveMode] = useState<'oauth' | 'token'>('oauth');
  const [newGmail, setNewGmail] = useState('');
  const [newClientId, setNewClientId] = useState('');
  const [newClientSecret, setNewClientSecret] = useState('');
  const [newRefreshToken, setNewRefreshToken] = useState('');
  const [newFolderInput, setNewFolderInput] = useState('');

  // Add New / Connect Cloudflare R2 Bucket form state
  const [r2Label, setR2Label] = useState('');
  const [r2LimitGb, setR2LimitGb] = useState('10');
  const [r2AccId, setR2AccId] = useState('');
  const [r2KeyId, setR2KeyId] = useState('');
  const [r2Secret, setR2Secret] = useState('');
  const [r2Bucket, setR2Bucket] = useState('');
  const [r2PubUrl, setR2PubUrl] = useState('');

  useEffect(() => {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const acc of driveAccounts) {
        if (!next[acc.id]) {
          next[acc.id] = {
            gmail: acc.gmail,
            clientId: acc.clientId,
            clientSecret: '',
            folderInput: acc.folderInput || acc.folderId,
            refreshToken: '',
          };
        }
      }
      return next;
    });
  }, [driveAccounts]);

  const showStatus = (msg: string) => {
    setErrorMsg('');
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 5500);
  };

  const showError = (msg: string) => {
    setStatusMsg('');
    setErrorMsg(msg);
  };

  const getDraft = (acc: DriveStorageAccountSummary): DriveDraftState =>
    drafts[acc.id] || {
      gmail: acc.gmail,
      clientId: acc.clientId,
      clientSecret: '',
      folderInput: acc.folderInput || acc.folderId,
      refreshToken: '',
    };

  const updateDraft = (id: string, patch: Partial<DriveDraftState>, base: DriveStorageAccountSummary) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || getDraft(base)), ...patch },
    }));
  };

  const handleToggleDrive = async (acc: DriveStorageAccountSummary) => {
    const nextEnabled = !(acc.enabled !== false);
    setBusyId(`toggle-drive-${acc.id}`);
    setErrorMsg('');
    try {
      const res = await toggleDriveAccountEnabled(acc.id, nextEnabled);
      setDriveAccounts(res.driveAccounts);
      showStatus(
        nextEnabled
          ? `✅ ${acc.gmail} আপলোডের জন্য চালু (ON) করা হয়েছে`
          : `⏸️ ${acc.gmail} আপলোড বন্ধ (OFF) করা হয়েছে (আগের ফাইল প্লে হবে)`
      );
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Toggle failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveDriveDraft = async (acc: DriveStorageAccountSummary) => {
    if (!isCloudAdminVerified) {
      showError(lang === 'bn' ? 'প্রথমে উপরে Google Sync (mdabhadi2@gmail.com) কানেক্ট করুন।' : 'Connect Admin Google Sync first.');
      return;
    }
    const d = getDraft(acc);
    setBusyId(`save-${acc.id}`);
    setErrorMsg('');
    try {
      const res = await saveDriveAccountConfig({
        id: acc.id,
        gmail: d.gmail.trim(),
        clientId: d.clientId.trim(),
        clientSecret: d.clientSecret.trim() || undefined,
        folderInput: d.folderInput.trim(),
      });
      setDriveAccounts(res.driveAccounts);
      updateDraft(acc.id, { clientSecret: '' }, acc);
      showStatus(`✅ ${d.gmail} সেটিংস সেভ হয়েছে!`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifyExistingDriveWithToken = async (acc: DriveStorageAccountSummary) => {
    if (!isCloudAdminVerified) {
      showError(lang === 'bn' ? 'প্রথমে উপরে Google Sync (mdabhadi2@gmail.com) কানেক্ট করুন।' : 'Connect Admin Google Sync first.');
      return;
    }
    const d = getDraft(acc);
    setBusyId(`token-${acc.id}`);
    setErrorMsg('');
    try {
      const res = await verifyAndAddDriveByToken({
        id: acc.id,
        gmail: d.gmail.trim(),
        clientId: d.clientId.trim(),
        clientSecret: d.clientSecret.trim(),
        refreshToken: d.refreshToken.trim(),
        folderInput: d.folderInput.trim(),
      });
      setDriveAccounts(res.driveAccounts);
      updateDraft(acc.id, { clientSecret: '', refreshToken: '' }, acc);
      showStatus(`✅ সঠিকভাবে অ্যাড হয়েছে — ${d.gmail} যাচাই সম্পন্ন!`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'অ্যাড হয় নাই, সমস্যা আছে');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveDriveOAuth = async (acc: DriveStorageAccountSummary) => {
    if (!isCloudAdminVerified) {
      showError(lang === 'bn' ? 'প্রথমে উপরে Google Sync (mdabhadi2@gmail.com) কানেক্ট করুন।' : 'Connect Admin Google Sync first.');
      return;
    }
    const d = getDraft(acc);
    if (!d.clientSecret.trim() && !acc.hasClientSecret) {
      showError('অ্যাড হয় নাই, সমস্যা আছে: Client Secret ফাঁকা আছে। প্রথমে OAuth Client Secret দিন।');
      return;
    }
    setBusyId(`auth-${acc.id}`);
    setErrorMsg('');
    try {
      const overview = await connectDriveAccountWithPopup({
        id: acc.id,
        gmail: d.gmail.trim(),
        clientId: d.clientId.trim(),
        clientSecret: d.clientSecret.trim() || undefined,
        folderInput: d.folderInput.trim(),
      });
      setDriveAccounts(overview.driveAccounts);
      setR2Storage(overview.r2);
      setR2Accounts(overview.r2Accounts || []);
      updateDraft(acc.id, { clientSecret: '' }, acc);
      showStatus(`✅ সঠিকভাবে অ্যাড হয়েছে — ${d.gmail} কানেক্ট ও সিঙ্ক সম্পন্ন!`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'অ্যাড হয় নাই, সমস্যা আছে: Google Drive OAuth ব্যর্থ');
    } finally {
      setBusyId(null);
    }
  };

  const handleRefreshQuota = async (acc: DriveStorageAccountSummary) => {
    setBusyId(`quota-${acc.id}`);
    setErrorMsg('');
    try {
      const updated = await refreshDriveAccountQuota(acc.id);
      setDriveAccounts((prev) => prev.map((x) => (x.id === acc.id ? updated : x)));
      showStatus(`✅ ${acc.gmail} স্টোরেজ কোটা আপডেট হয়েছে!`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Quota check failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveDrive = async (acc: DriveStorageAccountSummary) => {
    setBusyId(`del-${acc.id}`);
    setErrorMsg('');
    try {
      const list = await deleteDriveAccountConfig(acc.id);
      setDriveAccounts(list);
      showStatus(acc.isPreset ? 'অ্যাকাউন্ট ডিসকানেক্ট করা হয়েছে' : 'অ্যাকাউন্ট মুছে ফেলা হয়েছে');
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddVerifiedNewDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCloudAdminVerified) {
      showError(lang === 'bn' ? 'প্রথমে উপরে Google Sync কানেক্ট করুন।' : 'Connect Admin Google Sync first.');
      return;
    }
    if (!newGmail.trim() || !newClientId.trim() || !newClientSecret.trim()) {
      showError('অ্যাড হয় নাই, সমস্যা আছে: Gmail, OAuth Client ID ও Client Secret সবগুলো পূরণ করুন।');
      return;
    }
    setBusyId('add-new');
    setErrorMsg('');
    try {
      if (addDriveMode === 'oauth') {
        const overview = await connectDriveAccountWithPopup({
          gmail: newGmail.trim(),
          clientId: newClientId.trim(),
          clientSecret: newClientSecret.trim(),
          folderInput: newFolderInput.trim(),
        });
        setDriveAccounts(overview.driveAccounts);
        setR2Storage(overview.r2);
        setR2Accounts(overview.r2Accounts || []);
      } else {
        if (!newRefreshToken.trim()) {
          showError('অ্যাড হয় নাই, সমস্যা আছে: Refresh Token দিতে হবে।');
          setBusyId(null);
          return;
        }
        const res = await verifyAndAddDriveByToken({
          gmail: newGmail.trim(),
          clientId: newClientId.trim(),
          clientSecret: newClientSecret.trim(),
          refreshToken: newRefreshToken.trim(),
          folderInput: newFolderInput.trim(),
        });
        setDriveAccounts(res.driveAccounts);
      }
      showStatus(`✅ সঠিকভাবে অ্যাড হয়েছে — ${newGmail.trim()} (+15 GB মোট স্টোরেজে যুক্ত)`);
      setNewGmail('');
      setNewClientId('');
      setNewClientSecret('');
      setNewRefreshToken('');
      setNewFolderInput('');
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'অ্যাড হয় নাই, সমস্যা আছে');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddVerifiedR2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCloudAdminVerified) {
      showError(lang === 'bn' ? 'প্রথমে উপরে Google Sync কানেক্ট করুন।' : 'Connect Admin Google Sync first.');
      return;
    }
    setBusyId('r2-connect');
    setErrorMsg('');
    try {
      const targetId = r2Accounts.length === 0 ? 'r2-primary' : undefined;
      const res = await connectR2StorageConfig({
        id: targetId,
        label: r2Label.trim() || r2Bucket.trim() || 'Cloudflare R2',
        limitGb: Number(r2LimitGb) || 10,
        accountId: r2AccId.trim(),
        accessKeyId: r2KeyId.trim(),
        secretAccessKey: r2Secret.trim(),
        bucketName: r2Bucket.trim(),
        publicUrl: r2PubUrl.trim(),
      });
      setR2Storage(res.r2);
      setR2Accounts(res.r2Accounts);
      setR2Label('');
      setR2LimitGb('10');
      setR2AccId('');
      setR2KeyId('');
      setR2Secret('');
      setR2Bucket('');
      setR2PubUrl('');
      showStatus(`✅ সঠিকভাবে অ্যাড হয়েছে — ${res.r2.label} (${formatStorageBytes(res.r2.limitBytes)} যুক্ত হয়েছে)`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'অ্যাড হয় নাই, সমস্যা আছে: Cloudflare R2 যাচাই ব্যর্থ হয়েছে');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleR2 = async (r2Item: R2StorageAccountSummary) => {
    const nextEnabled = !(r2Item.enabled !== false);
    setBusyId(`toggle-r2-${r2Item.id}`);
    setErrorMsg('');
    try {
      const res = await toggleR2AccountEnabled(r2Item.id, nextEnabled);
      setR2Accounts(res.r2Accounts);
      if (r2Storage.id === res.r2.id) setR2Storage(res.r2);
      showStatus(
        nextEnabled
          ? `✅ ${r2Item.label} আপলোডের জন্য চালু (ON) করা হয়েছে`
          : `⏸️ ${r2Item.label} আপলোড বন্ধ (OFF) করা হয়েছে (পুরোনো ফাইল চলবে)`
      );
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'R2 toggle failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleSyncR2Bucket = async (r2Item: R2StorageAccountSummary) => {
    setBusyId(`sync-r2-${r2Item.id}`);
    setErrorMsg('');
    try {
      const res = await refreshR2BucketUsage(r2Item.id);
      setR2Accounts(res.r2Accounts);
      if (r2Storage.id === res.r2.id) setR2Storage(res.r2);
      showStatus(`✅ ${r2Item.label} কোটা ও ফাইল সংখ্যা সিঙ্ক হয়েছে!`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'R2 sync failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteR2Bucket = async (r2Item: R2StorageAccountSummary) => {
    setBusyId(`del-r2-${r2Item.id}`);
    setErrorMsg('');
    try {
      const res = await disconnectR2StorageConfig(r2Item.id);
      setR2Accounts(res.r2Accounts);
      setR2Storage(res.r2);
      showStatus(`🗑️ ${r2Item.label} রিমুভ করা হয়েছে`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'R2 remove failed');
    } finally {
      setBusyId(null);
    }
  };

  const visibleR2List = r2Accounts.length > 0 ? r2Accounts : r2Storage.connected ? [r2Storage] : [];

  return (
    <div className="space-y-4">
      {/* Live Aggregate Storage Dashboard Card */}
      <StorageSummaryDashboardCard />

      {/* Header + Redirect URI + Target Picker + Strict Validation Alerts */}
      <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/30 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-emerald-400">
              {lang === 'bn'
                ? 'মাল্টি-ড্রাইভ ও Cloudflare R2 স্টোরেজ ম্যানেজমেন্ট'
                : 'Multi-Drive & Cloudflare R2 Storage Management'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {lang === 'bn'
                ? 'যেকোনো Drive বা R2 আলাদাভাবে ON/OFF করুন। কেবল যাচাই ও আপলোড পারমিশন সফল হলেই স্টোরেজ যুক্ত হয়।'
                : 'Toggle any Drive or R2 ON/OFF anytime. Accounts save only after live credential & write verification.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshStorageOverview()}
            className="min-h-[36px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-bold text-amber-300 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'কোটা রিফ্রেশ' : 'Sync Quotas'}</span>
          </button>
        </div>

        {/* OAuth Redirect URI Helper */}
        <div className="rounded-xl bg-[#07111a] border border-amber-500/30 p-3 space-y-1.5">
          <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'bn'
                ? 'Google Cloud Console → Authorized Redirect URI-তে এটি যুক্ত রাখুন:'
                : 'Google Cloud Console Authorized Redirect URI:'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-[11px] font-mono-num text-emerald-300 bg-black/40 px-2.5 py-1.5 rounded-lg truncate">
              {storageRedirectUri}
            </code>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(storageRedirectUri);
                setCopiedRedirect(true);
                setTimeout(() => setCopiedRedirect(false), 1500);
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-amber-500 text-[#07111a] text-[11px] font-bold flex items-center gap-1 shrink-0"
            >
              {copiedRedirect ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedRedirect ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <StorageDestinationPicker />

        {statusMsg && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/45 px-3 py-2.5 text-xs font-bold text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/45 px-3 py-2.5 text-xs font-bold text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Individual Google Drive Accounts */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-slate-200 px-1 flex items-center justify-between">
          <span>
            {lang === 'bn'
              ? `Google Drive অ্যাকাউন্টসমূহ (${driveAccounts.length}টি)`
              : `Google Drive Accounts (${driveAccounts.length})`}
          </span>
          <span className="text-[10px] text-slate-400">
            {driveAccounts.filter((d) => d.connected).length} Connected
          </span>
        </div>

        {driveAccounts.map((acc, idx) => {
          const d = getDraft(acc);
          const limit = Math.max(1, acc.limitBytes || 15 * 1024 * 1024 * 1024);
          const used = Math.max(0, acc.usedBytes || 0);
          const free = Math.max(0, limit - used);
          const pct = Math.min(100, Math.round((used / limit) * 100));
          const extractedPreview = extractDriveFolderId(d.folderInput);
          const isSelectedTarget = preferredStorageTarget === `gdrive:${acc.id}`;
          const isEnabled = acc.enabled !== false;

          return (
            <div
              key={acc.id}
              className={`rounded-2xl bg-[#0c1a26] border p-4 space-y-3 ${
                !isEnabled
                  ? 'border-rose-500/30 opacity-90'
                  : acc.connected
                    ? 'border-emerald-500/35'
                    : 'border-amber-500/25'
              }`}
            >
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-100">
                      {acc.isPreset ? `Account ${idx + 1}: ` : ''}
                      {acc.gmail}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        acc.connected
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {acc.connected ? 'Connected' : 'Ready to Connect'}
                    </span>
                    {!isEnabled && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                        আপলোড বন্ধ (OFF)
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono-num mt-0.5 truncate">
                    Folder ID: <span className="text-amber-300">{extractedPreview || 'Root Drive'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <OnOffSwitch
                    enabled={isEnabled}
                    disabled={busyId === `toggle-drive-${acc.id}`}
                    onToggle={() => void handleToggleDrive(acc)}
                  />
                  {acc.connected && isEnabled && (
                    <button
                      type="button"
                      onClick={() => setPreferredStorageTarget(`gdrive:${acc.id}`)}
                      className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-bold border ${
                        isSelectedTarget
                          ? 'bg-emerald-500 text-[#07111a] border-emerald-500'
                          : 'bg-[#07111a] text-slate-300 border-white/15'
                      }`}
                    >
                      {isSelectedTarget ? 'Active Target' : 'Use Default'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === `del-${acc.id}`}
                    onClick={() => void handleRemoveDrive(acc)}
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"
                    title={acc.isPreset ? 'Disconnect' : 'Remove Account'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Total / Used / Free Quota Bar */}
              <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] flex-wrap gap-1">
                  <span className="text-slate-300 font-semibold">
                    Total: <strong className="text-white">{formatStorageBytes(limit)}</strong> · Used:{' '}
                    <strong className="text-amber-300">{formatStorageBytes(used)}</strong> · Free:{' '}
                    <strong className="text-emerald-300">{formatStorageBytes(free)}</strong>
                  </span>
                  <span className="font-mono-num font-bold text-emerald-400">{pct}% Used</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      pct > 88 ? 'bg-rose-500' : pct > 65 ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.max(acc.connected ? 2 : 0, pct)}%` }}
                  />
                </div>
              </div>

              {/* Credentials & Folder Editor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="email"
                  value={d.gmail}
                  onChange={(e) => updateDraft(acc.id, { gmail: e.target.value }, acc)}
                  placeholder="Gmail Address"
                  className="min-h-[38px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
                />
                <input
                  type="text"
                  value={d.folderInput}
                  onChange={(e) => updateDraft(acc.id, { folderInput: e.target.value }, acc)}
                  placeholder="Google Drive Folder Link or ID"
                  className="min-h-[38px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
                />
                <input
                  type="text"
                  value={d.clientId}
                  onChange={(e) => updateDraft(acc.id, { clientId: e.target.value }, acc)}
                  placeholder="OAuth Client ID"
                  className="min-h-[38px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
                />
                <input
                  type="password"
                  value={d.clientSecret}
                  onChange={(e) => updateDraft(acc.id, { clientSecret: e.target.value }, acc)}
                  placeholder={
                    acc.hasClientSecret
                      ? 'Client Secret saved (leave blank to keep)'
                      : 'Enter OAuth Client Secret (GOCSPX-...)'
                  }
                  className="min-h-[38px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
                />
              </div>

              <input
                type="password"
                value={d.refreshToken}
                onChange={(e) => updateDraft(acc.id, { refreshToken: e.target.value }, acc)}
                placeholder="ঐচ্ছিক: সরাসরি Refresh Token বসিয়ে যাচাই করতে চাইলে এখানে দিন (1//0...)"
                className="w-full min-h-[36px] px-3 rounded-xl bg-[#07111a] border border-white/10 text-[11px] font-mono-num text-slate-200"
              />

              {acc.lastError && <div className="text-[11px] text-rose-400">{acc.lastError}</div>}

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={busyId === `auth-${acc.id}`}
                  onClick={() => void handleApproveDriveOAuth(acc)}
                  className="flex-1 min-w-[150px] min-h-[40px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#07111a] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {busyId === `auth-${acc.id}`
                      ? lang === 'bn'
                        ? 'কানেক্ট হচ্ছে...'
                        : 'Connecting...'
                      : acc.connected
                        ? 'Reconnect OAuth'
                        : 'Approve & Connect'}
                  </span>
                </button>
                {d.refreshToken.trim() && (
                  <button
                    type="button"
                    disabled={busyId === `token-${acc.id}`}
                    onClick={() => void handleVerifyExistingDriveWithToken(acc)}
                    className="min-h-[40px] px-3 rounded-xl bg-emerald-500 text-[#07111a] text-xs font-bold flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{busyId === `token-${acc.id}` ? 'যাচাই হচ্ছে...' : 'Token দিয়ে কানেক্ট'}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === `save-${acc.id}`}
                  onClick={() => void handleSaveDriveDraft(acc)}
                  className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200"
                >
                  {lang === 'bn' ? 'সেভ' : 'Save'}
                </button>
                {acc.connected && (
                  <button
                    type="button"
                    disabled={busyId === `quota-${acc.id}`}
                    onClick={() => void handleRefreshQuota(acc)}
                    className="min-h-[40px] px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center gap-1"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${busyId === `quota-${acc.id}` ? 'animate-spin' : ''}`} />
                    <span>{lang === 'bn' ? 'কোটা চেক' : 'Quota'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Unlimited Verified Google Drive Accounts (Strict Check Before Save!) */}
      <form
        onSubmit={(e) => void handleAddVerifiedNewDrive(e)}
        className="rounded-2xl bg-[#0c1a26] border border-amber-500/35 p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
            <Plus className="w-4 h-4" />
            <span>
              {lang === 'bn'
                ? 'নতুন Google Drive অ্যাকাউন্ট যোগ করুন (+15 GB মোট স্টোরেজ বাড়বে)'
                : 'Add Verified Gmail Drive Account (+15 GB Capacity)'}
            </span>
          </div>
          <div className="flex items-center gap-1 bg-[#07111a] p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setAddDriveMode('oauth')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                addDriveMode === 'oauth' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300'
              }`}
            >
              OAuth Popup
            </button>
            <button
              type="button"
              onClick={() => setAddDriveMode('token')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                addDriveMode === 'token' ? 'bg-emerald-500 text-[#07111a]' : 'text-slate-300'
              }`}
            >
              Refresh Token
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="email"
            required
            value={newGmail}
            onChange={(e) => setNewGmail(e.target.value)}
            placeholder="Gmail Address (e.g. store3@gmail.com)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <input
            type="text"
            value={newFolderInput}
            onChange={(e) => setNewFolderInput(e.target.value)}
            placeholder="Drive Folder Link or Folder ID (ঐচ্ছিক)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="text"
            required
            value={newClientId}
            onChange={(e) => setNewClientId(e.target.value)}
            placeholder="OAuth Client ID (.apps.googleusercontent.com)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="password"
            required
            value={newClientSecret}
            onChange={(e) => setNewClientSecret(e.target.value)}
            placeholder="OAuth Client Secret (GOCSPX-...)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
        </div>

        {addDriveMode === 'token' && (
          <input
            type="password"
            required
            value={newRefreshToken}
            onChange={(e) => setNewRefreshToken(e.target.value)}
            placeholder="Google OAuth Refresh Token (1//0...)"
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-emerald-500/35 text-xs font-mono-num text-white"
          />
        )}

        {newFolderInput.trim() && (
          <div className="text-[11px] text-emerald-300 flex items-center gap-1">
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Extracted Folder ID: {extractDriveFolderId(newFolderInput)}</span>
          </div>
        )}

        <div className="text-[11px] text-slate-400">
          {lang === 'bn'
            ? 'নিরাপত্তা যাচাই: ক্রেডেন্সিয়াল, টোকেন এবং ফোল্ডার আপলোড পারমিশন সঠিক না হলে অ্যাড হবে না।'
            : 'Strict validation: credentials, quota, and folder upload permission are verified before saving.'}
        </div>

        <button
          type="submit"
          disabled={busyId === 'add-new'}
          className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#07111a] text-xs font-bold flex items-center justify-center gap-1.5"
        >
          {addDriveMode === 'oauth' ? <ExternalLink className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
          <span>
            {busyId === 'add-new'
              ? lang === 'bn'
                ? 'ক্রেডেন্সিয়াল যাচাই ও কানেক্ট হচ্ছে...'
                : 'Verifying & Connecting...'
              : addDriveMode === 'oauth'
                ? lang === 'bn'
                  ? 'Approve & Connect নতুন ড্রাইভ'
                  : 'Approve & Connect New Drive'
                : lang === 'bn'
                  ? 'যাচাই করে নতুন ড্রাইভ অ্যাড করুন'
                  : 'Verify & Add Drive by Token'}
          </span>
        </button>
      </form>

      {/* Connected Cloudflare R2 Buckets List (Individual Control + ON/OFF Switch) */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-slate-200 px-1 flex items-center justify-between">
          <span>
            {lang === 'bn'
              ? `সংযুক্ত Cloudflare R2 বাকেটসমূহ (${visibleR2List.length}টি)`
              : `Connected Cloudflare R2 Buckets (${visibleR2List.length})`}
          </span>
          <span className="text-[10px] text-sky-400">S3 Multipart + Range Stream Ready</span>
        </div>

        {visibleR2List.length === 0 ? (
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 text-xs text-slate-400 text-center">
            {lang === 'bn'
              ? 'এখনও কোনো Cloudflare R2 বাকেট যুক্ত করা হয়নি। নিচের ফর্ম থেকে যুক্ত করুন।'
              : 'No Cloudflare R2 bucket connected yet. Add one below.'}
          </div>
        ) : (
          visibleR2List.map((r2Item) => {
            const limit = Math.max(1, r2Item.limitBytes || 10 * 1024 * 1024 * 1024);
            const used = Math.max(0, r2Item.usedBytes || 0);
            const free = Math.max(0, limit - used);
            const pct = Math.min(100, Math.round((used / limit) * 100));
            const isEnabled = r2Item.enabled !== false;
            const isSelectedTarget = preferredStorageTarget === `r2:${r2Item.id}`;

            return (
              <div
                key={r2Item.id}
                className={`rounded-2xl bg-[#0c1a26] border p-4 space-y-3 ${
                  !isEnabled ? 'border-rose-500/35 opacity-90' : 'border-sky-500/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <Cloud className="w-5 h-5 text-sky-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-sky-300 flex items-center gap-2 flex-wrap">
                        <span>{r2Item.label || r2Item.bucketName}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                          Connected
                        </span>
                        {!isEnabled && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            আপলোড বন্ধ (OFF)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num truncate">
                        Bucket: {r2Item.bucketName} · {r2Item.objectCount} files
                        {r2Item.publicUrl ? ` · ${r2Item.publicUrl}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <OnOffSwitch
                      enabled={isEnabled}
                      disabled={busyId === `toggle-r2-${r2Item.id}`}
                      onToggle={() => void handleToggleR2(r2Item)}
                    />
                    {isEnabled && (
                      <button
                        type="button"
                        onClick={() => setPreferredStorageTarget(`r2:${r2Item.id}`)}
                        className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-bold border ${
                          isSelectedTarget
                            ? 'bg-sky-400 text-[#07111a] border-sky-400'
                            : 'bg-[#07111a] text-slate-300 border-white/15'
                        }`}
                      >
                        {isSelectedTarget ? 'Active Target' : 'Use Default'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === `sync-r2-${r2Item.id}`}
                      onClick={() => void handleSyncR2Bucket(r2Item)}
                      className="p-1.5 rounded-lg text-sky-300 hover:bg-sky-500/10"
                      title="Sync R2 Usage"
                    >
                      <RefreshCw className={`w-4 h-4 ${busyId === `sync-r2-${r2Item.id}` ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === `del-r2-${r2Item.id}`}
                      onClick={() => void handleDeleteR2Bucket(r2Item)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"
                      title="Remove R2 Bucket"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Total / Used / Free Bar */}
                <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] flex-wrap gap-1">
                    <span className="text-slate-300 font-semibold">
                      Total: <strong className="text-white">{formatStorageBytes(limit)}</strong> · Used:{' '}
                      <strong className="text-amber-300">{formatStorageBytes(used)}</strong> · Free:{' '}
                      <strong className="text-emerald-300">{formatStorageBytes(free)}</strong>
                    </span>
                    <span className="font-mono-num font-bold text-sky-400">{pct}% Used</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        pct > 88 ? 'bg-rose-500' : pct > 65 ? 'bg-amber-400' : 'bg-sky-400'
                      }`}
                      style={{ width: `${Math.max(2, pct)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Unlimited Verified Cloudflare R2 Bucket Form */}
      <form
        onSubmit={(e) => void handleAddVerifiedR2(e)}
        className="rounded-2xl bg-[#0c1a26] border border-sky-500/35 p-4 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Cloud className="w-5 h-5 text-sky-400 shrink-0" />
          <div>
            <div className="text-sm font-bold text-sky-300">
              {lang === 'bn'
                ? 'নতুন Cloudflare R2 বাকেট যোগ করুন (+10 GB বা কাস্টম ক্যাপাসিটি)'
                : 'Add New Verified Cloudflare R2 Bucket'}
            </div>
            <div className="text-[11px] text-slate-400">
              {lang === 'bn'
                ? 'বাকেট কানেকশন ও রাইট/আপলোড পারমিশন লাইভ টেস্ট সফল হলেই কেবল সেভ ও মোট স্টোরেজে যুক্ত হবে।'
                : 'Performs a live list + write/delete permission probe before saving to storage pool.'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={r2Label}
            onChange={(e) => setR2Label(e.target.value)}
            placeholder="Storage Label (e.g. R2 Movies Bucket 1)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <SmartNumberInput
            min={1}
            max={10000}
            value={r2LimitGb}
            onValueChange={(str) => setR2LimitGb(str)}
            placeholder="Capacity Limit in GB (Default 10)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="text"
            required
            value={r2AccId}
            onChange={(e) => setR2AccId(e.target.value)}
            placeholder="Cloudflare Account ID"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="text"
            required
            value={r2Bucket}
            onChange={(e) => setR2Bucket(e.target.value)}
            placeholder="R2 Bucket Name (lowercase-hyphen)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="text"
            required
            value={r2KeyId}
            onChange={(e) => setR2KeyId(e.target.value)}
            placeholder="R2 Access Key ID"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="password"
            required
            value={r2Secret}
            onChange={(e) => setR2Secret(e.target.value)}
            placeholder="R2 Secret Access Key"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
        </div>
        <input
          type="url"
          value={r2PubUrl}
          onChange={(e) => setR2PubUrl(e.target.value)}
          placeholder="Public Bucket URL (Optional: https://pub-xxxx.r2.dev)"
          className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
        />

        <button
          type="submit"
          disabled={busyId === 'r2-connect'}
          className="w-full min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-[#07111a] text-xs font-bold flex items-center justify-center gap-2"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>
            {busyId === 'r2-connect'
              ? lang === 'bn'
                ? 'R2 কানেকশন ও আপলোড পারমিশন যাচাই হচ্ছে...'
                : 'Verifying R2 Connection & Write Permission...'
              : lang === 'bn'
                ? 'যাচাই করে R2 বাকেট অ্যাড করুন'
                : 'Verify & Add R2 Bucket'}
          </span>
        </button>
      </form>
    </div>
  );
};


// ==================== src/components/AdminPanel.tsx ====================
const ALL_TOOL_LIST: { id: ToolId; bn: string; en: string }[] = [
  { id: 'hisab', bn: 'হাদি হিসাব', en: 'Hadi Hisab' },
  { id: 'faraez', bn: 'ফারায়েজ ও সিরাজী', en: 'Faraez & Siraji' },
  { id: 'books', bn: 'বুক লাইব্রেরি', en: 'Book Library' },
  { id: 'drama', bn: 'ড্রামা ও মুভি', en: 'Drama & Movies' },
  { id: 'docs', bn: 'ডকুমেন্ট ও অ্যাপস', en: 'Docs & Apps' },
  { id: 'premium', bn: 'প্রিমিয়াম সাবস্ক্রিপশন', en: 'Premium Subscriptions' },
  { id: 'vpn', bn: 'ভিপিএন (VPN)', en: 'VPN' },
  { id: 'proxy', bn: 'প্রক্সি (Proxy)', en: 'Proxy' },
  { id: 'ai_prompts', bn: 'এআই প্রম্পট', en: 'AI Prompts' },
  { id: 'photo_edit', bn: 'ছবি এডিট', en: 'Photo Edit' },
  { id: 'prayer', bn: 'নামাজের সময় ও নফল', en: 'Prayer & Nafl Times' },
  { id: 'qr', bn: 'কিউআর স্ক্যানার ও মেকার', en: 'QR Scanner & Maker' },
  { id: 'pdf_maker', bn: 'পিডিএফ মেকার', en: 'PDF Maker' },
  { id: 'shopping', bn: 'অনলাইন শপিং', en: 'Online Shopping' },
  { id: 'password_vault', bn: 'পাসওয়ার্ড ভল্ট', en: 'Password Vault' },
  { id: 'photo_vault', bn: 'পার্সোনাল ফটো ভল্ট', en: 'Personal Photo Vault' },
  { id: 'video_vault', bn: 'পার্সোনাল ভিডিও ভল্ট', en: 'Personal Video Vault' },
];

const PAYMENT_PROVIDERS: { id: PaymentProvider; label: string }[] = [
  { id: 'bkash', label: 'bKash (বিকাশ)' },
  { id: 'nagad', label: 'Nagad (নগদ)' },
  { id: 'rocket', label: 'Rocket (রকেট)' },
  { id: 'binance', label: 'Binance Pay ID' },
  { id: 'upay', label: 'Upay (উপায়)' },
  { id: 'custom', label: 'Custom / Other' },
];

const SITE_THEME_PRESETS = [
  {
    name: 'এমারেল্ড গোল্ড (ডিফল্ট)',
    bgColor: '#07111a',
    cardColor: '#0c1a26',
    textColor: '#f1f5f9',
    primaryColor: '#f59e0b',
    hijriColor: '#34d399',
    banglaColor: '#fbbf24',
    activeCategoryColor: '#10b981',
    defaultTheme: 'dark' as const,
  },
  {
    name: 'রয়্যাল মিডনাইট ব্লু',
    bgColor: '#060c1f',
    cardColor: '#0e1736',
    textColor: '#f8fafc',
    primaryColor: '#38bdf8',
    hijriColor: '#4ade80',
    banglaColor: '#facc15',
    activeCategoryColor: '#10b981',
    defaultTheme: 'dark' as const,
  },
  {
    name: 'ক্রিমসন অবসিডিয়ান',
    bgColor: '#14090d',
    cardColor: '#211018',
    textColor: '#fdf2f8',
    primaryColor: '#fb7185',
    hijriColor: '#34d399',
    banglaColor: '#fbbf24',
    activeCategoryColor: '#10b981',
    defaultTheme: 'dark' as const,
  },
  {
    name: 'ডিপ ওশান টিল',
    bgColor: '#041414',
    cardColor: '#092222',
    textColor: '#ecfeff',
    primaryColor: '#2dd4bf',
    hijriColor: '#6ee7b7',
    banglaColor: '#fde047',
    activeCategoryColor: '#10b981',
    defaultTheme: 'dark' as const,
  },
  {
    name: 'ক্লিন হোয়াইট লাইট',
    bgColor: '#f1f5f9',
    cardColor: '#ffffff',
    textColor: '#0f172a',
    primaryColor: '#d97706',
    hijriColor: '#059669',
    banglaColor: '#b45309',
    activeCategoryColor: '#10b981',
    defaultTheme: 'light' as const,
  },
];

export const AdminPanel: React.FC = () => {
  const {
    lang,
    adminSubSection,
    setAdminSubSection,
    enabledTools,
    toggleToolEnabled,
    dramas,
    setDramas,
    docsApps,
    setDocsApps,
    books,
    setBooks,
    servicePlans,
    setServicePlans,
    serviceOrders,
    toggleOrderVerified,
    aiPrompts,
    setAiPrompts,
    photoEdits,
    setPhotoEdits,
    shoppingItems,
    setShoppingItems,
    broadcast,
    setBroadcast,
    supportConfig,
    setSupportConfig,
    paymentMethods,
    setPaymentMethods,
    brandLogo,
    setBrandLogo,
    siteConfig,
    setSiteConfig,
    setThemeMode,
    notifications,
    setNotifications,
    adsterra,
    setAdsterra,
    deviceUsers,
    toggleDeviceBlock,
    refreshAdminCloudLists,
    isCloudAdminVerified,
    firebaseUser,
    connectAdminCloud,
    disconnectAdminCloud,
    syncAllToCloud,
    manualCloudSync,
    saveGlobalConfigNow,
    saveCatalogItemCloud,
    deleteCatalogItemCloud,
    purgeCloudCatalogNow,
    syncState,
    lastSyncedAt,
    publishGlobalBroadcast,
    cloudSyncStatus,
    security,
    setSecurity,
    driveAccounts,
    r2Storage,
    r2Accounts,
    preferredStorageTarget,
    refreshStorageOverview,
    dateOffsetDays,
    hijriOffsetDays,
    setHijriOffsetDays,
  } = useApp();

  // Drama form state (with thumbnail + multi-episodes + inline edit)
  const [editingDramaId, setEditingDramaId] = useState<string | null>(null);
  const [dTitle, setDTitle] = useState('');
  const [dCat, setDCat] = useState<DramaItem['category']>('Bangla');
  const [dCustomCat, setDCustomCat] = useState('');
  const [dDur, setDDur] = useState('45:00');
  const [dQual, setDQual] = useState('1080p HD');
  const [dThumbUrl, setDThumbUrl] = useState('');
  const [dUrl, setDUrl] = useState('');
  const [dDesc, setDDesc] = useState('');
  const [dFile, setDFile] = useState<File | null>(null);
  const [dEpisodes, setDEpisodes] = useState<DramaEpisode[]>([]);
  const [epSeasonInput, setEpSeasonInput] = useState('');
  const [epTitleInput, setEpTitleInput] = useState('');
  const [epUrlInput, setEpUrlInput] = useState('');
  const [savingMsg, setSavingMsg] = useState('');
  const [cloudErr, setCloudErr] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadLabel, setUploadLabel] = useState('');
  const [purgeArm, setPurgeArm] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [adminStorageModalOpen, setAdminStorageModalOpen] = useState(false);

  // Book upload / text pages state
  const [bTitle, setBTitle] = useState('');
  const [bAuthor, setBAuthor] = useState('');
  const [bFile, setBFile] = useState<File | null>(null);
  const [bTextPages, setBTextPages] = useState('');

  // Doc form
  const [docTitle, setDocTitle] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [docThumbUrl, setDocThumbUrl] = useState('');
  const [docDesc, setDocDesc] = useState('');
  const [docPrice, setDocPrice] = useState('0');
  const [docFileDataUrl, setDocFileDataUrl] = useState('');
  const [docFileName, setDocFileName] = useState('');
  const [docFileSizeLabel, setDocFileSizeLabel] = useState('');
  const [docLargeFile, setDocLargeFile] = useState<File | null>(null);

  // Prompt form
  const [pTitle, setPTitle] = useState('');
  const [pCat, setPCat] = useState('General');
  const [pBody, setPBody] = useState('');

  // Photo Edit form
  const [peTitle, setPeTitle] = useState('');
  const [peStyle, setPeStyle] = useState('Cinematic');
  const [pePrompt, setPePrompt] = useState('');
  const [peUrl, setPeUrl] = useState('');
  const [peFile, setPeFile] = useState<File | null>(null);

  // Shopping form
  const [sTitle, setSTitle] = useState('');
  const [sStore, setSStore] = useState('');
  const [sThumbUrl, setSThumbUrl] = useState('');
  const [sOrig, setSOrig] = useState('');
  const [sDisc, setSDisc] = useState('');
  const [sCode, setSCode] = useState('');
  const [sUrl, setSUrl] = useState('');

  // Plan form (flexible: ONLY save durations where price > 0)
  const [plTool, setPlTool] = useState<'premium' | 'vpn' | 'proxy'>('premium');
  const [plName, setPlName] = useState('');
  const [plLogo, setPlLogo] = useState('PRO');
  const [plThumbUrl, setPlThumbUrl] = useState('');
  const [plData, setPlData] = useState('Unlimited');
  const [plPrice24h, setPlPrice24h] = useState('');
  const [plPrice3, setPlPrice3] = useState('');
  const [plPrice7, setPlPrice7] = useState('');
  const [plPrice12, setPlPrice12] = useState('');
  const [plPrice14, setPlPrice14] = useState('');
  const [plPrice30, setPlPrice30] = useState('');
  const [plCustomLabel, setPlCustomLabel] = useState('');
  const [plCustomPrice, setPlCustomPrice] = useState('');
  const [plConfigUrl, setPlConfigUrl] = useState('');
  const [plConfigName, setPlConfigName] = useState('');
  const [plConfigFile, setPlConfigFile] = useState<File | null>(null);

  // Screenshot preview modal state
  const [previewShot, setPreviewShot] = useState<string | null>(null);

  // Notification push
  const [nTitle, setNTitle] = useState('');
  const [nBody, setNBody] = useState('');

  // Payment method add form
  const [pmProvider, setPmProvider] = useState<PaymentProvider>('rocket');
  const [pmLabel, setPmLabel] = useState('Rocket');
  const [pmNumber, setPmNumber] = useState('');
  const [pmType, setPmType] = useState('Personal');

  // Custom Logo URL
  const [customLogoInput, setCustomLogoInput] = useState(brandLogo.customUrl || '');

  // Floating broadcast slide form (with auto 1280x720 16:9 framing)
  const [bSlideType, setBSlideType] = useState<'image' | 'video'>('image');
  const [bSlideTitle, setBSlideTitle] = useState('');
  const [bSlideMsg, setBSlideMsg] = useState('');
  const [bSlideUrl, setBSlideUrl] = useState('');
  const [bSlideLinkUrl, setBSlideLinkUrl] = useState('');
  const [bSlideFile, setBSlideFile] = useState<File | null>(null);
  const [bSlidePreviewUrl, setBSlidePreviewUrl] = useState('');
  const [bSlideCroppedDataUrl, setBSlideCroppedDataUrl] = useState('');
  const [bSlideVideoMeta, setBSlideVideoMeta] = useState<{ width: number; height: number; durationSec: number } | null>(null);
  const [bSlideBusy, setBSlideBusy] = useState(false);
  const [bSlideSound, setBSlideSound] = useState(true);
  const [copiedDramaId, setCopiedDramaId] = useState<string | null>(null);
  const [transitionDemoTick, setTransitionDemoTick] = useState(0);
  const [eventSearch, setEventSearch] = useState('');
  const [eventFilterCal, setEventFilterCal] = useState<'all' | 'bn' | 'en' | 'ar'>('all');
  const [previewEventModal, setPreviewEventModal] = useState<ScheduledEventItem | null>(null);

  // Website Customizer local helper state
  const [selectedCatTarget, setSelectedCatTarget] = useState<ToolId | 'ALL'>('hisab');
  const [catColorInput, setCatColorInput] = useState('#10b981');
  const [customPresetName, setCustomPresetName] = useState('');

  useEffect(() => {
    return () => {
      if (bSlidePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(bSlidePreviewUrl);
      }
    };
  }, [bSlidePreviewUrl]);

  const flashSaved = (msg: string) => {
    setSavingMsg(msg);
    setTimeout(() => setSavingMsg(''), 2600);
  };

  const requireVerifiedAdmin = (): boolean => {
    if (isCloudAdminVerified) return true;
    const msg =
      lang === 'bn'
        ? '⚠️ ক্লাউডে স্থায়ীভাবে সেভ করতে উপরে "Google Sync চালু করুন" দিয়ে mdabhadi2@gmail.com-এ লগইন করুন!'
        : '⚠️ Sign in with mdabhadi2@gmail.com via Google Sync above before saving!';
    setCloudErr(msg);
    flashSaved(msg);
    return false;
  };

  const handleConnectGoogle = async () => {
    setCloudErr('');
    try {
      await connectAdminCloud();
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      if (code === 'auth/unauthorized-domain') {
        setCloudErr(
          lang === 'bn'
            ? `এই ডোমেইন (${host}) Firebase-এ অনুমোদিত নয়। Firebase Console → Authentication → Settings → Authorized domains-এ গিয়ে "${host}" যোগ করুন।`
            : `Domain "${host}" is not authorized in Firebase Auth. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/popup-blocked') {
        setCloudErr(
          lang === 'bn'
            ? 'ব্রাউজারে পপ-আপ ব্লক করা আছে। সাইট সেটিংস থেকে Pop-ups Allow করে আবার চেষ্টা করুন।'
            : 'Sign-in popup was blocked by the browser. Allow pop-ups for this site and try again.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setCloudErr(
          lang === 'bn'
            ? 'গুগল সাইন-ইন উইন্ডো বন্ধ হয়ে গেছে। অনুগ্রহ করে mdabhadi2@gmail.com দিয়ে লগইন সম্পূর্ণ করুন।'
            : 'Google sign-in popup was closed. Please complete sign-in with mdabhadi2@gmail.com.'
        );
      } else {
        setCloudErr(
          lang === 'bn'
            ? `গুগল সাইন-ইন সম্পন্ন হয়নি (${code || 'unknown'})। অনুগ্রহ করে mdabhadi2@gmail.com দিয়ে লগইন করুন।`
            : `Google sign-in failed (${code || 'unknown'}). Please sign in with mdabhadi2@gmail.com.`
        );
      }
    }
  };

  const handleImagePickToUrl = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const dataUrl = await compressScreenshotFile(f);
      setter(dataUrl);
    } catch {
      // Ignore invalid image
    }
  };

  const uploadToActiveStorage = async (file: File, folder: UploadFolder) => {
    setUploadLabel(file.name);
    setUploadProgress(1);
    try {
      return await uploadFileViaMultiStorage({
        file,
        folder,
        destination: preferredStorageTarget,
        driveAccounts,
        r2: r2Storage,
        r2Accounts,
        onProgress: (pct) => setUploadProgress(pct),
        onStorageUpdated: refreshStorageOverview,
      });
    } finally {
      setTimeout(() => {
        setUploadProgress(null);
        setUploadLabel('');
      }, 650);
    }
  };

  const CloudSyncBar = () => {
    const syncTimeLabel = lastSyncedAt
      ? new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : '';
    return (
      <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/30 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            {isCloudAdminVerified ? (
              <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <CloudOff className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100 truncate flex items-center gap-2 flex-wrap">
                <span>
                  {isCloudAdminVerified
                    ? lang === 'bn'
                      ? `ক্লাউড সিঙ্ক সক্রিয় (${firebaseUser?.email})`
                      : `Cloud Sync Active (${firebaseUser?.email})`
                    : lang === 'bn'
                      ? 'সব ইউজারের ফোনে লাইভ সেভ বন্ধ আছে'
                      : 'Admin Cloud Write Disconnected'}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    syncState === 'syncing'
                      ? 'bg-amber-500/20 text-amber-300'
                      : syncState === 'error'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {syncState === 'syncing'
                    ? lang === 'bn'
                      ? 'Syncing...'
                      : 'Syncing...'
                    : syncState === 'error'
                      ? lang === 'bn'
                        ? 'Error'
                        : 'Sync Error'
                      : syncTimeLabel
                        ? `Synced · ${syncTimeLabel}`
                        : lang === 'bn'
                          ? 'Live Sync ON'
                          : 'Synced'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                {isCloudAdminVerified
                  ? lang === 'bn'
                    ? 'অটো-সিঙ্ক চালু: প্রতিটি পরিবর্তন সাথে সাথে সব ডিভাইসে আপডেট হয়'
                    : 'Auto-sync active: every change updates all devices in real time'
                  : lang === 'bn'
                    ? 'স্থায়ীভাবে ক্লাউডে সেভ করতে mdabhadi2@gmail.com দিয়ে কানেক্ট করুন'
                    : 'Sign in with mdabhadi2@gmail.com to save permanently to Firebase'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <button
              type="button"
              disabled={syncState === 'syncing'}
              onClick={() => void manualCloudSync()}
              className="min-h-[36px] px-3 rounded-xl bg-[#07111a] border border-emerald-500/40 hover:border-emerald-400 disabled:opacity-60 text-emerald-300 text-xs font-bold flex items-center gap-1.5"
              title={lang === 'bn' ? 'Firebase থেকে ডাটা রিফ্রেশ করুন' : 'Fetch latest data from Firebase'}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`} />
              <span>{syncState === 'syncing' ? (lang === 'bn' ? 'সিঙ্ক হচ্ছে...' : 'Syncing...') : 'Sync'}</span>
            </button>

            {isCloudAdminVerified ? (
              <>
                <button
                  type="button"
                  onClick={() => void syncAllToCloud()}
                  className="min-h-[36px] px-3 rounded-xl bg-emerald-500 text-[#07111a] text-xs font-bold flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'সব পুশ করুন' : 'Push All'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!purgeArm) {
                      setPurgeArm(true);
                      setTimeout(() => setPurgeArm(false), 4000);
                      return;
                    }
                    setPurgeArm(false);
                    void purgeCloudCatalogNow();
                  }}
                  className={`min-h-[36px] px-2.5 rounded-xl text-xs font-bold flex items-center gap-1 border ${
                    purgeArm
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                  }`}
                  title={lang === 'bn' ? 'ক্লাউডের সব পুরোনো আইটেম মুছুন' : 'Purge all old cloud catalog items'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {purgeArm
                      ? lang === 'bn'
                        ? 'নিশ্চিত মুছুন?'
                        : 'Confirm Purge?'
                      : lang === 'bn'
                        ? 'পুরোনো মুছুন'
                        : 'Purge Old'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void disconnectAdminCloud()}
                  className="min-h-[36px] px-2.5 rounded-xl bg-white/10 text-slate-200 text-xs font-semibold flex items-center gap-1"
                  title="Disconnect Cloud"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void handleConnectGoogle()}
                className="min-h-[38px] px-3.5 rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold"
              >
                {lang === 'bn' ? 'Google Sync চালু করুন' : 'Connect Google Sync'}
              </button>
            )}
          </div>
        </div>

        {!isCloudAdminVerified && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {lang === 'bn'
                  ? 'AdSense, মুভি বা সেটিংস স্থায়ীভাবে সেভ করতে Google Sync (mdabhadi2@gmail.com) কানেক্ট থাকা আবশ্যক।'
                  : 'Google Sync (mdabhadi2@gmail.com) is required so saved settings & deletes never vanish on refresh.'}
              </span>
            </div>
          </div>
        )}

        {cloudSyncStatus && (
          <div
            className={`text-[11px] font-semibold ${
              cloudSyncStatus.includes('⚠️') || cloudSyncStatus.includes('ব্যর্থ') || cloudSyncStatus.includes('Failed')
                ? 'text-rose-400'
                : 'text-emerald-400'
            }`}
          >
            {cloudSyncStatus}
          </div>
        )}
        {uploadProgress !== null && (
          <div className="rounded-xl bg-[#07111a] border border-emerald-500/35 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-emerald-300 truncate max-w-[75%]">
                ⬆️ {lang === 'bn' ? 'আপলোড হচ্ছে:' : 'Uploading:'} {uploadLabel}
              </span>
              <span className="font-mono-num text-amber-300">{uploadProgress}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-200"
                style={{ width: `${Math.max(3, uploadProgress)}%` }}
              />
            </div>
          </div>
        )}
        {cloudErr && <div className="text-[11px] text-rose-400">{cloudErr}</div>}
        {firebaseUser && !isCloudAdminVerified && (
          <div className="text-[11px] text-rose-300">
            {lang === 'bn'
              ? `সতর্কতা: (${firebaseUser.email}) অ্যাডমিন নয়। দয়া করে mdabhadi2@gmail.com দিয়ে লগইন করুন।`
              : `Signed in as ${firebaseUser.email}, which is not mdabhadi2@gmail.com.`}
          </div>
        )}
      </div>
    );
  };

  // Sub-section: Multi-Gmail Drive & Cloudflare R2 Storage Settings
  if (adminSubSection === 'storage') {
    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <AdminStorageSettings />
      </div>
    );
  }

  // Sub-section: Complete Website Customizer (3 Variants, Fonts, Floating Categories, Category Glow, Custom Button Colors, Dock/Header, Ticker, Presets)
  if (adminSubSection === 'customizer') {
    const glowColors =
      siteConfig.categoryGlowColors && siteConfig.categoryGlowColors.length >= 2
        ? siteConfig.categoryGlowColors
        : ['#10b981', '#06b6d4', '#f59e0b', '#ec4899'];

    const applyBatchOrSingleCategoryColor = (colorHex: string) => {
      setSiteConfig((prev) => {
        const nextMap = { ...(prev.categoryColors || {}) };
        if (selectedCatTarget === 'ALL') {
          ALL_TOOL_LIST.forEach((t) => {
            nextMap[t.id] = colorHex;
          });
        } else {
          nextMap[selectedCatTarget] = colorHex;
        }
        return { ...prev, categoryColors: nextMap };
      });
    };

    const clearCategoryColors = () => {
      setSiteConfig((prev) => {
        if (selectedCatTarget === 'ALL') {
          return { ...prev, categoryColors: {} };
        }
        const nextMap = { ...(prev.categoryColors || {}) };
        delete nextMap[selectedCatTarget];
        return { ...prev, categoryColors: nextMap };
      });
    };

    const handleSaveCustomPreset = () => {
      const name = customPresetName.trim();
      if (!name) return;
      const newPreset: SavedThemePreset = {
        id: `preset-${Date.now()}`,
        name,
        config: {
          bgColor: siteConfig.bgColor,
          cardColor: siteConfig.cardColor,
          textColor: siteConfig.textColor,
          primaryColor: siteConfig.primaryColor,
          hijriColor: siteConfig.hijriColor,
          banglaColor: siteConfig.banglaColor,
          activeCategoryColor: siteConfig.activeCategoryColor,
          defaultTheme: siteConfig.defaultTheme,
          styleVariant: siteConfig.styleVariant,
          fontFamily: siteConfig.fontFamily,
          headerBannerColor: siteConfig.headerBannerColor,
          dockBgColor: siteConfig.dockBgColor,
          dockActiveColor: siteConfig.dockActiveColor,
          floatingCategories: siteConfig.floatingCategories,
          categoryGlowEnabled: siteConfig.categoryGlowEnabled,
          categoryGlowColors: siteConfig.categoryGlowColors,
          borderGlowIntensity: siteConfig.borderGlowIntensity,
        },
      };
      setSiteConfig((prev) => ({
        ...prev,
        savedCustomPresets: [newPreset, ...(prev.savedCustomPresets || [])],
      }));
      setCustomPresetName('');
      flashSaved(lang === 'bn' ? `"${name}" কাস্টম প্রিসেট সেভ হয়েছে!` : `Saved preset "${name}"!`);
    };

    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-amber-400">
              {lang === 'bn' ? 'সম্পূর্ণ ওয়েবসাইট কাস্টমাইজেশন' : 'Full Website Customizer'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'ডিজাইন ভ্যারিয়েন্ট, ভাসমান ক্যাটাগরি, আন্ডার-গ্লো লাইট, বাটন কালার, ফন্ট ও থিম সিঙ্ক করুন।'
                : 'Customize design variants, floating categories, under-glow lights, fonts, and live colors.'}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!requireVerifiedAdmin()) return;
              setSiteConfig(DEFAULT_SITE_CONFIG);
              setThemeMode(DEFAULT_SITE_CONFIG.defaultTheme);
              const ok = await saveGlobalConfigNow({ siteConfig: DEFAULT_SITE_CONFIG });
              if (ok) flashSaved(lang === 'bn' ? 'ডিফল্ট স্টাইল রিসেট ও সেভ হয়েছে!' : 'Reset & saved!');
            }}
            className="min-h-[38px] px-3 rounded-xl bg-white/10 text-xs font-bold text-slate-200 flex items-center gap-1.5 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
          </button>
        </div>

        {/* 3 Multi-Style Layout Variants */}
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-200">
            {lang === 'bn' ? '৩টি ডিজাইন স্টাইল ভ্যারিয়েন্ট' : '3 Layout Style Variants'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'glass_neon' as UiStyleVariant,
                  bn: 'গ্লাসমরফিজম নিওন',
                  en: 'Glassmorphism Neon',
                  desc: lang === 'bn' ? 'ব্লার গ্লাস + নিওন গ্লো' : 'Frosted blur + glow depth',
                },
                {
                  id: 'minimal_card' as UiStyleVariant,
                  bn: 'ক্লিন মিনিমালিস্ট কার্ড',
                  en: 'Clean Minimalist Card',
                  desc: lang === 'bn' ? 'সলিড পরিচ্ছন্ন কর্পোরেট কার্ড' : 'Crisp structured cards',
                },
                {
                  id: 'bold_editorial' as UiStyleVariant,
                  bn: 'বোল্ড এডিটোরিয়াল',
                  en: 'Bold Editorial',
                  desc: lang === 'bn' ? 'প্রিমিয়াম কনট্রাস্ট ও অ্যাম্বার রিং' : 'Rich contrast & editorial border',
                },
              ]
            ).map((v) => {
              const active = (siteConfig.styleVariant || 'glass_neon') === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSiteConfig((s) => ({ ...s, styleVariant: v.id }))}
                  className={`text-left rounded-xl p-3 border transition-all ${
                    active
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-[#07111a] border-white/15 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <div className="text-xs font-extrabold">{lang === 'bn' ? v.bn : v.en}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{v.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ready Theme Presets & Saved Custom Presets */}
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
          <div className="text-xs font-bold text-slate-200">
            {lang === 'bn' ? '১-ক্লিক রেডি থিম প্রিসেট' : '1-Click Theme Presets'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SITE_THEME_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={async () => {
                  const nextSite = {
                    ...siteConfig,
                    bgColor: preset.bgColor,
                    cardColor: preset.cardColor,
                    textColor: preset.textColor,
                    primaryColor: preset.primaryColor,
                    hijriColor: preset.hijriColor,
                    banglaColor: preset.banglaColor,
                    activeCategoryColor: preset.activeCategoryColor,
                    defaultTheme: preset.defaultTheme,
                  };
                  setSiteConfig(nextSite);
                  setThemeMode(preset.defaultTheme);
                  const ok = await saveGlobalConfigNow({ siteConfig: nextSite });
                  if (ok) flashSaved(`${preset.name} ক্লাউডে সেভ হয়েছে!`);
                }}
                className="rounded-xl bg-[#07111a] border border-white/15 hover:border-amber-500/50 p-3 flex items-center justify-between gap-2 text-left"
              >
                <span className="text-xs font-bold text-slate-100">{preset.name}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: preset.bgColor }} />
                  <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: preset.primaryColor }} />
                  <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: preset.hijriColor }} />
                </div>
              </button>
            ))}
          </div>

          {/* Save Custom Preset */}
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="text-[11px] font-bold text-emerald-300">
              {lang === 'bn' ? 'বর্তমান ডিজাইন কাস্টম প্রিসেট হিসেবে সংরক্ষণ করুন' : 'Save Current Look as Custom Preset'}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customPresetName}
                onChange={(e) => setCustomPresetName(e.target.value)}
                placeholder={lang === 'bn' ? 'প্রিসেটের নাম দিন (যেমন: ঈদ থিম)' : 'Preset name'}
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleSaveCustomPreset}
                className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500 text-[#07111a] text-xs font-bold shrink-0"
              >
                {lang === 'bn' ? 'সংরক্ষণ' : 'Save'}
              </button>
            </div>
            {(siteConfig.savedCustomPresets || []).length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {(siteConfig.savedCustomPresets || []).map((cp) => (
                  <div
                    key={cp.id}
                    className="rounded-xl bg-[#07111a] border border-emerald-500/25 p-2.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSiteConfig((s) => ({
                          ...s,
                          ...cp.config,
                        }));
                        if (cp.config.defaultTheme) {
                          setThemeMode(cp.config.defaultTheme);
                        }
                      }}
                      className="flex-1 text-left text-xs font-bold text-emerald-300 truncate"
                    >
                      {cp.name}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSiteConfig((s) => ({
                          ...s,
                          savedCustomPresets: (s.savedCustomPresets || []).filter((x) => x.id !== cp.id),
                        }))
                      }
                      className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Floating Categories & Category Under-Glow Lighting */}
        <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/25 p-4 space-y-3">
          <div className="text-xs font-bold text-emerald-300">
            {lang === 'bn' ? 'ভাসমান ক্যাটাগরি ও আন্ডার-গ্লো লাইট (Categories Mode)' : 'Floating Categories & Under-Glow Lighting'}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#07111a] border border-white/10 p-3">
            <div>
              <div className="text-xs font-bold text-slate-100">
                {lang === 'bn' ? 'ভাসমান ক্যাটাগরি মোড (Floating Tiles)' : 'Floating Categories Mode'}
              </div>
              <div className="text-[10px] text-slate-400">
                {lang === 'bn' ? 'হোম পেজের ১৭টি ক্যাটাগরি বাটন মৃদু ভাসমান অবস্থায় থাকবে' : 'Gentle floating levitation on Home categories'}
              </div>
            </div>
            <ToggleSwitch
              checked={!!siteConfig.floatingCategories}
              onChange={() => setSiteConfig((s) => ({ ...s, floatingCategories: !s.floatingCategories }))}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#07111a] border border-white/10 p-3">
            <div>
              <div className="text-xs font-bold text-slate-100">
                {lang === 'bn' ? 'ক্যাটাগরি আন্ডার-গ্লো লাইটিং (৩-৪ রং)' : 'Category Multi-Color Under-Glow'}
              </div>
              <div className="text-[10px] text-slate-400">
                {lang === 'bn' ? 'ক্যাটাগরি বাটনের নিচে অ্যানিমেটেড নিওন গ্লো চালু/বন্ধ করুন' : 'Animated neon under-glow under tool cards'}
              </div>
            </div>
            <ToggleSwitch
              checked={!!siteConfig.categoryGlowEnabled}
              onChange={() => setSiteConfig((s) => ({ ...s, categoryGlowEnabled: !s.categoryGlowEnabled }))}
            />
          </div>

          {siteConfig.categoryGlowEnabled && (
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((idx) => (
                <label
                  key={idx}
                  className="rounded-xl bg-[#07111a] border border-white/15 p-2 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span className="text-[10px] text-slate-400">গ্লো #{idx + 1}</span>
                  <input
                    type="color"
                    value={glowColors[idx] || '#10b981'}
                    onChange={(e) => {
                      const next = [...glowColors];
                      next[idx] = e.target.value;
                      setSiteConfig((s) => ({ ...s, categoryGlowColors: next }));
                    }}
                    className="w-9 h-7 rounded bg-transparent border-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          )}

          {/* Border / Glow Intensity Slider */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
              <span>{lang === 'bn' ? 'বর্ডার ও গ্লো তীব্রতা (Glow Intensity)' : 'Border & Glow Intensity'}</span>
              <span className="font-mono-num text-amber-300">{siteConfig.borderGlowIntensity ?? 65}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={siteConfig.borderGlowIntensity ?? 65}
              onChange={(e) => setSiteConfig((s) => ({ ...s, borderGlowIntensity: Number(e.target.value) }))}
              className="w-full accent-amber-500"
            />
          </div>
        </div>

        {/* Individual / Group Category Button Color Customizer */}
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
          <div className="text-xs font-bold text-slate-200">
            {lang === 'bn' ? 'ক্যাটাগরি বাটনের কাস্টম রং (সবুজ / লাল / গোলাপী / যেকোনো)' : 'Individual & Group Category Button Colors'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={selectedCatTarget}
              onChange={(e) => {
                const val = e.target.value as ToolId | 'ALL';
                setSelectedCatTarget(val);
                if (val !== 'ALL' && siteConfig.categoryColors?.[val]) {
                  setCatColorInput(siteConfig.categoryColors[val]);
                }
              }}
              className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            >
              <option value="ALL">{lang === 'bn' ? 'সব ১৭টি ক্যাটাগরিতে একসাথে প্রয়োগ' : 'Apply to ALL 17 Categories'}</option>
              {ALL_TOOL_LIST.map((t) => (
                <option key={t.id} value={t.id}>
                  {lang === 'bn' ? t.bn : t.en}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <input
                type="color"
                value={catColorInput}
                onChange={(e) => {
                  setCatColorInput(e.target.value);
                  applyBatchOrSingleCategoryColor(e.target.value);
                }}
                className="w-12 h-[42px] rounded-xl bg-[#07111a] border border-white/15 p-1 cursor-pointer shrink-0"
              />
              <button
                type="button"
                onClick={() => applyBatchOrSingleCategoryColor(catColorInput)}
                className="flex-1 min-h-[42px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold"
              >
                {lang === 'bn' ? 'প্রয়োগ করুন' : 'Apply'}
              </button>
              <button
                type="button"
                onClick={clearCategoryColors}
                className="min-h-[42px] px-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-bold"
              >
                {lang === 'bn' ? 'মুছুন' : 'Reset'}
              </button>
            </div>
          </div>

          {/* Quick Color Swatches (Green / Red / Pink / Gold / Cyan / Violet) */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: 'সবুজ', hex: '#10b981' },
              { label: 'লাল', hex: '#f43f5e' },
              { label: 'গোলাপী', hex: '#ec4899' },
              { label: 'সোনালি', hex: '#f59e0b' },
              { label: 'আকাশি', hex: '#06b6d4' },
              { label: 'বেগুনি', hex: '#8b5cf6' },
            ].map((sw) => (
              <button
                key={sw.hex}
                type="button"
                onClick={() => {
                  setCatColorInput(sw.hex);
                  applyBatchOrSingleCategoryColor(sw.hex);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#07111a] border border-white/15 text-[11px] font-bold text-slate-200 flex items-center gap-1.5"
              >
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: sw.hex }} />
                <span>{sw.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* App Name & Tagline */}
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-200">
            {lang === 'bn' ? 'ব্র্যান্ড নাম ও শিরোনাম' : 'Brand Name & Tagline'}
          </div>
          <input
            type="text"
            value={siteConfig.appName}
            onChange={(e) => setSiteConfig((s) => ({ ...s, appName: e.target.value }))}
            placeholder="App Name"
            className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={siteConfig.taglineBn}
              onChange={(e) => setSiteConfig((s) => ({ ...s, taglineBn: e.target.value }))}
              placeholder="Bengali Splash Tagline"
              className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            />
            <input
              type="text"
              value={siteConfig.taglineEn}
              onChange={(e) => setSiteConfig((s) => ({ ...s, taglineEn: e.target.value }))}
              placeholder="English Splash Tagline"
              className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            />
          </div>
        </div>

        {/* Custom Color Pickers (Background, Cards, Text, Hijri, Bangla, Header Banner, Bottom Dock) */}
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
          <div className="text-xs font-bold text-slate-200">
            {lang === 'bn' ? 'সম্পূর্ণ রং, হেডার ব্যানার ও বটম ডক কালার' : 'Surface, Header & Dock Colors'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {(
              [
                { key: 'bgColor', label: lang === 'bn' ? 'ব্যাকগ্রাউন্ড রং' : 'Background' },
                { key: 'cardColor', label: lang === 'bn' ? 'কার্ডের রং' : 'Card Surface' },
                { key: 'textColor', label: lang === 'bn' ? 'লেখার রং' : 'Text Color' },
                { key: 'primaryColor', label: lang === 'bn' ? 'প্রধান অ্যাকসেন্ট' : 'Primary Accent' },
                { key: 'hijriColor', label: lang === 'bn' ? 'হিজরি তারিখ রং' : 'Hijri Date Color' },
                { key: 'banglaColor', label: lang === 'bn' ? 'বাংলা তারিখ রং' : 'Bangla Date Color' },
                { key: 'activeCategoryColor', label: lang === 'bn' ? 'সক্রিয় বাটন রং' : 'Active Category' },
                { key: 'headerBannerColor', label: lang === 'bn' ? 'টপ হেডার ব্যানার' : 'Header Banner' },
                { key: 'dockBgColor', label: lang === 'bn' ? 'বটম ন্যাভ ব্যাকগ্রাউন্ড' : 'Bottom Dock BG' },
                { key: 'dockActiveColor', label: lang === 'bn' ? 'বটম ন্যাভ সক্রিয় রং' : 'Dock Active Tab' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="rounded-xl bg-[#07111a] border border-white/15 p-2.5 flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-200 truncate">{item.label}</span>
                <input
                  type="color"
                  value={siteConfig[item.key] || '#07111a'}
                  onChange={(e) => setSiteConfig((s) => ({ ...s, [item.key]: e.target.value }))}
                  className="w-8 h-7 rounded bg-transparent border-0 cursor-pointer shrink-0"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Quick Announcement / Maintenance Ticker Banner */}
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200">
              {lang === 'bn' ? 'টপ স্ক্রলিং অ্যানাউন্সমেন্ট / মেইনটেন্যান্স টিকার' : 'Quick Announcement / Maintenance Ticker'}
            </span>
            <ToggleSwitch
              checked={!!siteConfig.quickTickerEnabled}
              onChange={() => setSiteConfig((s) => ({ ...s, quickTickerEnabled: !s.quickTickerEnabled }))}
            />
          </div>
          <input
            type="text"
            value={siteConfig.quickTickerText || ''}
            onChange={(e) => setSiteConfig((s) => ({ ...s, quickTickerText: e.target.value }))}
            placeholder={lang === 'bn' ? 'স্ক্রলিং নোটিশ লিখুন (সব পেজে দেখাবে)...' : 'Ticker banner text...'}
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <input
            type="url"
            value={siteConfig.quickTickerUrl || ''}
            onChange={(e) => setSiteConfig((s) => ({ ...s, quickTickerUrl: e.target.value }))}
            placeholder={lang === 'bn' ? 'ক্লিক লিংক (ঐচ্ছিক)' : 'Click URL (optional)'}
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
        </div>

        {/* Layout, Font Family, Font Scale, Theme Mode, Splash */}
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
          <div className="text-xs font-bold text-slate-200">
            {lang === 'bn' ? 'ফন্ট ফ্যামিলি, কর্নার, গ্রিড ও থিম মোড' : 'Typography, Radius, Grid & Theme'}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'sans' as CustomFontFamily, label: lang === 'bn' ? 'ডিফল্ট (Hind)' : 'Clean Sans' },
                { id: 'modern' as CustomFontFamily, label: lang === 'bn' ? 'মডার্ন (Outfit)' : 'Modern Outfit' },
                { id: 'editorial' as CustomFontFamily, label: lang === 'bn' ? 'এডিটোরিয়াল' : 'Editorial Serif' },
              ]
            ).map((ff) => (
              <button
                key={ff.id}
                type="button"
                onClick={() => setSiteConfig((s) => ({ ...s, fontFamily: ff.id }))}
                className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                  (siteConfig.fontFamily || 'sans') === ff.id
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-[#07111a] border-white/10 text-slate-300'
                }`}
              >
                {ff.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setSiteConfig((s) => ({ ...s, defaultTheme: 'dark' }));
                setThemeMode('dark');
              }}
              className={`min-h-[42px] rounded-xl text-xs font-bold border ${
                siteConfig.defaultTheme === 'dark'
                  ? 'bg-amber-500 text-[#07111a] border-amber-500'
                  : 'bg-[#07111a] text-slate-300 border-white/10'
              }`}
            >
              {lang === 'bn' ? 'কালো / ডার্ক মোড' : 'Dark / Black Mode'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSiteConfig((s) => ({ ...s, defaultTheme: 'light' }));
                setThemeMode('light');
              }}
              className={`min-h-[42px] rounded-xl text-xs font-bold border ${
                siteConfig.defaultTheme === 'light'
                  ? 'bg-amber-500 text-[#07111a] border-amber-500'
                  : 'bg-[#07111a] text-slate-300 border-white/10'
              }`}
            >
              {lang === 'bn' ? 'সাদা / লাইট মোড' : 'Light / White Mode'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['compact', 'normal', 'large'] as const).map((fs) => (
              <button
                key={fs}
                type="button"
                onClick={() => setSiteConfig((s) => ({ ...s, fontScale: fs }))}
                className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                  siteConfig.fontScale === fs
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-[#07111a] border-white/10 text-slate-300'
                }`}
              >
                {fs === 'compact' ? 'ছোট ফন্ট' : fs === 'large' ? 'বড় ফন্ট' : 'স্বাভাবিক'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['xl', '2xl', '3xl'] as const).map((rad) => (
              <button
                key={rad}
                type="button"
                onClick={() => setSiteConfig((s) => ({ ...s, cardRadius: rad }))}
                className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                  siteConfig.cardRadius === rad
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-[#07111a] border-white/10 text-slate-300'
                }`}
              >
                {rad === 'xl' ? 'স্লিক কর্নার' : rad === '3xl' ? 'সফট রাউন্ড' : 'মিডিয়াম'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSiteConfig((s) => ({ ...s, gridColumns: 2 }))}
              className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                siteConfig.gridColumns === 2
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                  : 'bg-[#07111a] border-white/10 text-slate-300'
              }`}
            >
              {lang === 'bn' ? 'হোম গ্রিড: ২ কলাম' : 'Home Grid: 2 Cols'}
            </button>
            <button
              type="button"
              onClick={() => setSiteConfig((s) => ({ ...s, gridColumns: 3 }))}
              className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                siteConfig.gridColumns === 3
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                  : 'bg-[#07111a] border-white/10 text-slate-300'
              }`}
            >
              {lang === 'bn' ? 'হোম গ্রিড: ৩ কলাম' : 'Home Grid: 3 Cols'}
            </button>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-semibold text-slate-200">
              {lang === 'bn' ? 'ওপেনিং স্প্ল্যাশ লোগো অ্যানিমেশন' : 'App Opening Splash Animation'}
            </span>
            <ToggleSwitch
              checked={siteConfig.splashEnabled}
              onChange={() => setSiteConfig((s) => ({ ...s, splashEnabled: !s.splashEnabled }))}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={async () => {
            if (!requireVerifiedAdmin()) return;
            const ok = await saveGlobalConfigNow({ siteConfig });
            if (ok) {
              flashSaved(lang === 'bn' ? 'ওয়েবসাইট কাস্টমাইজেশন স্থায়ীভাবে সেভ ও সিঙ্ক হয়েছে!' : 'Customization Saved Permanently!');
            }
          }}
          className="w-full min-h-[46px] rounded-xl bg-amber-500 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>{lang === 'bn' ? 'সব কাস্টমাইজেশন সেভ ও সিঙ্ক করুন' : 'Save & Sync Customization'}</span>
        </button>
        {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}
      </div>
    );
  }

  // Sub-section: Registered User UIDs & Block/Unblock Only
  if (adminSubSection === 'users') {
    const blockedCount = deviceUsers.filter((u) => u.blocked).length;
    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-amber-400">
              {lang === 'bn' ? 'ইউজার UID ও ব্লক কন্ট্রোল' : 'User UIDs & Block Control'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'শুধুমাত্র ইউজার সংখ্যা দেখা এবং ব্লক/আনব্লক করা যাবে — কারো ভেতরের ডেটা দেখা যাবে না।'
                : 'View total user UIDs and block or unblock access only.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshAdminCloudLists()}
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-bold text-amber-300 flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/30 p-3.5">
            <div className="text-[11px] text-slate-400">{lang === 'bn' ? 'মোট ইউজার (UID)' : 'Total Registered UIDs'}</div>
            <div className="text-2xl font-bold font-mono-num text-emerald-400 mt-1">{deviceUsers.length}</div>
          </div>
          <div className="rounded-2xl bg-[#0c1a26] border border-rose-500/30 p-3.5">
            <div className="text-[11px] text-slate-400">{lang === 'bn' ? 'ব্লকড ইউজার' : 'Blocked UIDs'}</div>
            <div className="text-2xl font-bold font-mono-num text-rose-400 mt-1">{blockedCount}</div>
          </div>
        </div>

        {!isCloudAdminVerified ? (
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-6 text-center text-xs text-slate-400">
            {lang === 'bn'
              ? 'সব ডিভাইসের UID তালিকা দেখতে ও ব্লক/আনব্লক করতে উপরে Google Sync (mdabhadi2@gmail.com) কানেক্ট করুন।'
              : 'Connect Google Sync (mdabhadi2@gmail.com) above to load all device UIDs.'}
          </div>
        ) : deviceUsers.length === 0 ? (
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-6 text-center text-xs text-slate-400">
            {lang === 'bn' ? 'এখনো কোনো ইউজার UID পাওয়া যায়নি।' : 'No registered device UIDs yet.'}
          </div>
        ) : (
          <div className="space-y-2">
            {deviceUsers.map((u) => (
              <div
                key={u.uid}
                className="rounded-xl bg-[#0c1a26] border border-white/10 px-4 py-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold font-mono-num text-slate-100">{u.uid}</div>
                  <div className={`text-[11px] font-semibold ${u.blocked ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {u.blocked ? (lang === 'bn' ? 'ব্লকড' : 'Blocked') : lang === 'bn' ? 'সক্রিয়' : 'Active'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleDeviceBlock(u.uid, !u.blocked)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 ${
                    u.blocked
                      ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-500/20 border border-rose-500/40 text-rose-300'
                  }`}
                >
                  {u.blocked ? <ShieldCheck className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                  <span>
                    {u.blocked
                      ? lang === 'bn'
                        ? 'আনব্লক করুন'
                        : 'Unblock'
                      : lang === 'bn'
                        ? 'ব্লক করুন'
                        : 'Block'}
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Sub-section: Payment Methods Manager
  if (adminSubSection === 'payments') {
    const handleAddPayment = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!pmLabel.trim() || !pmNumber.trim()) return;
      if (!requireVerifiedAdmin()) return;
      const nextList = [
        ...paymentMethods,
        {
          id: `pm-${Date.now()}`,
          provider: pmProvider,
          label: pmLabel.trim(),
          accountNumber: pmNumber.trim(),
          accountType: pmType.trim() || 'Personal',
          enabled: true,
        },
      ];
      setPaymentMethods(nextList);
      const ok = await saveGlobalConfigNow({ paymentMethods: nextList });
      if (ok) {
        setPmNumber('');
        flashSaved(lang === 'bn' ? 'নতুন পেমেন্ট মেথড ক্লাউডে সেভ হয়েছে!' : 'Payment method saved!');
      }
    };

    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4">
          <h2 className="text-base font-bold text-amber-400">
            {lang === 'bn' ? 'পেমেন্ট মেথড ও লোগো ম্যানেজার' : 'Payment Methods & Logos'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'bn'
              ? 'বিকাশ, নগদ পরিবর্তন করুন অথবা রকেট, বাইনান্স, উপায় যুক্ত করুন — অর্ডারের সময় লোগো সহ দেখাবে।'
              : 'Edit bKash/Nagad or add Rocket, Binance, Upay with official icons.'}
          </p>
        </div>

        <form onSubmit={handleAddPayment} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-200">
            {lang === 'bn' ? 'নতুন পেমেন্ট মেথড যোগ করুন' : 'Add Payment Method'}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={pmProvider}
              onChange={(e) => {
                const prov = e.target.value as PaymentProvider;
                setPmProvider(prov);
                const found = PAYMENT_PROVIDERS.find((x) => x.id === prov);
                if (found && prov !== 'custom') setPmLabel(found.label.split(' ')[0]);
              }}
              className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            >
              {PAYMENT_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={pmLabel}
              onChange={(e) => setPmLabel(e.target.value)}
              placeholder={lang === 'bn' ? 'নাম (যেমন: Rocket)' : 'Label'}
              className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={pmNumber}
              onChange={(e) => setPmNumber(e.target.value)}
              placeholder={lang === 'bn' ? 'নাম্বার / Binance Pay ID' : 'Number / Pay ID'}
              className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white font-mono-num"
            />
            <input
              type="text"
              value={pmType}
              onChange={(e) => setPmType(e.target.value)}
              placeholder={lang === 'bn' ? 'ধরণ (Personal/Agent)' : 'Type (Personal/Pay ID)'}
              className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            />
          </div>
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold">
            {lang === 'bn' ? 'পেমেন্ট মেথড যোগ করুন' : 'Add Payment Method'}
          </button>
          {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}
        </form>

        <div className="space-y-2.5">
          {paymentMethods.map((pm) => (
            <div key={pm.id} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PaymentLogo provider={pm.provider} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{pm.label}</div>
                    <div className="text-[11px] text-slate-400">{pm.accountType}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <ToggleSwitch
                    checked={pm.enabled}
                    onChange={() => {
                      if (!requireVerifiedAdmin()) return;
                      const nextList = paymentMethods.map((x) =>
                        x.id === pm.id ? { ...x, enabled: !x.enabled } : x
                      );
                      setPaymentMethods(nextList);
                      void saveGlobalConfigNow({ paymentMethods: nextList });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!requireVerifiedAdmin()) return;
                      const nextList = paymentMethods.filter((x) => x.id !== pm.id);
                      setPaymentMethods(nextList);
                      void saveGlobalConfigNow({ paymentMethods: nextList });
                    }}
                    className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={pm.accountNumber}
                  onChange={(e) =>
                    setPaymentMethods((prev) =>
                      prev.map((x) => (x.id === pm.id ? { ...x, accountNumber: e.target.value } : x))
                    )
                  }
                  placeholder="Number / ID"
                  className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-amber-300"
                />
                <input
                  type="text"
                  value={pm.accountType}
                  onChange={(e) =>
                    setPaymentMethods((prev) =>
                      prev.map((x) => (x.id === pm.id ? { ...x, accountType: e.target.value } : x))
                    )
                  }
                  placeholder="Account Type"
                  className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-slate-200"
                />
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={async () => {
            if (!requireVerifiedAdmin()) return;
            const ok = await saveGlobalConfigNow({ paymentMethods });
            if (ok) {
              flashSaved(lang === 'bn' ? 'সব পেমেন্ট মেথড ক্লাউডে সেভ হয়েছে!' : 'All payment methods saved!');
            }
          }}
          className="w-full min-h-[46px] rounded-xl bg-amber-500 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>{lang === 'bn' ? 'সব পেমেন্ট মেথড সেভ করুন' : 'Save Payment Methods'}</span>
        </button>
      </div>
    );
  }

  // Sub-section: Brand Logo & Splash Intro Selector
  if (adminSubSection === 'branding') {
    const handleUploadCustomLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (!f) return;
      if (!requireVerifiedAdmin()) return;
      try {
        const compressed = await compressScreenshotFile(f);
        const nextLogo = { presetId: 'custom' as const, customUrl: compressed };
        setCustomLogoInput(compressed);
        setBrandLogo(nextLogo);
        const ok = await saveGlobalConfigNow({ brandLogo: nextLogo });
        if (ok) flashSaved(lang === 'bn' ? 'কাস্টম লোগো ক্লাউডে সেভ হয়েছে!' : 'Custom logo saved!');
      } catch {
        // Ignore invalid image
      }
    };

    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center gap-3.5">
          <div className="w-16 h-16 rounded-2xl border-2 border-amber-500 overflow-hidden bg-[#07111a] shrink-0">
            <BrandLogo config={brandLogo} />
          </div>
          <div>
            <h2 className="text-base font-bold text-amber-400">
              {lang === 'bn' ? 'অ্যাপ লোগো ও স্প্ল্যাশ অ্যানিমেশন' : 'App Logo & Splash Intro'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'অ্যাপ ওপেন হওয়ার সাথে সাথে এই লোগো দিয়ে অ্যানিমেটেড ইন্ট্রো প্লে হবে।'
                : 'Selected logo appears in the header and animated app launch splash.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {LOGO_PRESETS.map((preset) => {
            const active = brandLogo.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={async () => {
                  if (!requireVerifiedAdmin()) return;
                  const nextLogo = { presetId: preset.id, customUrl: brandLogo.customUrl };
                  setBrandLogo(nextLogo);
                  const ok = await saveGlobalConfigNow({ brandLogo: nextLogo });
                  if (ok) flashSaved(lang === 'bn' ? 'লোগো ক্লাউডে সেভ হয়েছে!' : 'Logo saved!');
                }}
                className={`rounded-2xl p-3 border text-left flex flex-col items-center gap-2 transition-all ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-500'
                    : 'bg-[#0c1a26] border-white/10 hover:border-amber-500/40'
                }`}
              >
                <div className="w-16 h-16 rounded-xl border border-amber-500/60 overflow-hidden bg-[#07111a]">
                  <BrandLogo config={{ presetId: preset.id }} />
                </div>
                <span className={`text-xs font-bold text-center ${active ? 'text-emerald-300' : 'text-slate-200'}`}>
                  {lang === 'bn' ? preset.bn : preset.en}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-200">
            {lang === 'bn' ? 'অথবা নিজস্ব কাস্টম লোগো ব্যবহার করুন' : 'Or Use Custom Logo Image'}
          </div>
          <input
            type="url"
            value={customLogoInput}
            onChange={(e) => setCustomLogoInput(e.target.value)}
            placeholder="https://... (Logo URL)"
            className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <label className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-1.5 text-xs text-amber-300 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{lang === 'bn' ? 'গ্যালারি থেকে লোগো' : 'Upload Logo'}</span>
              <input type="file" accept="image/*" onChange={(e) => void handleUploadCustomLogo(e)} className="hidden" />
            </label>
            <button
              type="button"
              onClick={async () => {
                if (!customLogoInput.trim()) return;
                if (!requireVerifiedAdmin()) return;
                const nextLogo = { presetId: 'custom' as const, customUrl: customLogoInput.trim() };
                setBrandLogo(nextLogo);
                const ok = await saveGlobalConfigNow({ brandLogo: nextLogo });
                if (ok) flashSaved(lang === 'bn' ? 'কাস্টম লোগো ক্লাউডে সেভ হয়েছে!' : 'Saved!');
              }}
              className="min-h-[42px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold"
            >
              {lang === 'bn' ? 'লিংক সেভ করুন' : 'Apply URL'}
            </button>
          </div>
          {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}
        </div>
      </div>
    );
  }

  // Sub-section: Drama & Movies Admin (with Thumbnail, Custom Category, Seasons & Drive/R2/M3U8 Support)
  if (adminSubSection === 'drama') {
    const presetDramaCategories = ['Bangla', 'Hindi', 'English', 'K-Drama', 'C-Drama', 'Japanese', 'Pakistani'];
    const isCustomCat = !presetDramaCategories.includes(dCat);
    const detectedSingleFormat = dUrl.trim() ? parsePlayableVideoSource(dUrl).label : '';
    const detectedEpFormat = epUrlInput.trim() ? parsePlayableVideoSource(epUrlInput).label : '';

    const handleAddEpisodeDraft = () => {
      if (!epUrlInput.trim()) return;
      const nextNum = dEpisodes.length + 1;
      setDEpisodes((prev) => [
        ...prev,
        {
          id: `ep-${Date.now()}-${nextNum}`,
          episodeNumber: nextNum,
          season: epSeasonInput.trim() || undefined,
          title: epTitleInput.trim() || `পর্ব ${nextNum}`,
          videoUrl: epUrlInput.trim(),
          duration: dDur,
        },
      ]);
      setEpTitleInput('');
      setEpUrlInput('');
    };

    const handleAddDrama = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!dTitle.trim()) return;
      if (!requireVerifiedAdmin()) return;

      const resolvedCategory = (isCustomCat ? dCustomCat.trim() || dCat : dCat).trim() || 'Bangla';
      let uploadedVideoUrl = dUrl.trim() || dEpisodes[0]?.videoUrl || undefined;
      if (dFile) {
        try {
          flashSaved(lang === 'bn' ? 'ভিডিও ক্লাউড স্টোরেজে আপলোড হচ্ছে...' : 'Uploading video to storage...');
          const res = await uploadToActiveStorage(dFile, 'movies');
          uploadedVideoUrl = res.url;
        } catch (err) {
          if (!uploadedVideoUrl) {
            setCloudErr(
              lang === 'bn'
                ? `ভিডিও ক্লাউডে আপলোড হয়নি (${err instanceof Error ? err.message : 'Storage Error'})। অনুগ্রহ করে সরাসরি MP4 URL দিন অথবা Firebase Storage চালু করুন।`
                : `Video upload failed (${err instanceof Error ? err.message : 'Storage Error'}). Paste a direct MP4 URL or enable Firebase Storage.`
            );
            return;
          }
        }
      }

      if (editingDramaId) {
        const existing = dramas.find((x) => x.id === editingDramaId);
        if (!existing) return;
        const updatedItem: DramaItem = {
          ...existing,
          title: dTitle.trim(),
          category: resolvedCategory,
          duration: dDur,
          quality: dQual,
          thumbnailUrl: dThumbUrl.trim() || undefined,
          videoUrl: uploadedVideoUrl ?? existing.videoUrl,
          episodes: dEpisodes.length > 0 ? dEpisodes : undefined,
          description: dDesc.trim() || 'Hadi Cinema Showcase',
        };
        const ok = await saveCatalogItemCloud('drama', updatedItem);
        if (!ok) return;
        setEditingDramaId(null);
        flashSaved(lang === 'bn' ? 'মুভি/ড্রামা ক্লাউডে স্থায়ীভাবে আপডেট হয়েছে!' : 'Updated in cloud!');
      } else {
        const newItem: DramaItem = {
          id: `dr-${Date.now()}`,
          title: dTitle.trim(),
          category: resolvedCategory,
          duration: dDur,
          quality: dQual,
          thumbnailUrl: dThumbUrl.trim() || undefined,
          videoUrl: uploadedVideoUrl,
          episodes: dEpisodes.length > 0 ? dEpisodes : undefined,
          description: dDesc.trim() || 'Hadi Cinema Showcase',
          enabled: true,
          createdAt: Date.now(),
        };
        const ok = await saveCatalogItemCloud('drama', newItem);
        if (!ok) return;
        flashSaved(lang === 'bn' ? 'ভিডিও/সিরিজ সবার জন্য লাইভ পাবলিশ হয়েছে!' : 'Published permanently!');
      }
      setDTitle('');
      setDCat('Bangla');
      setDCustomCat('');
      setDThumbUrl('');
      setDUrl('');
      setDDesc('');
      setDFile(null);
      setDEpisodes([]);
      setEpSeasonInput('');
    };

    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-amber-400">
            {lang === 'bn' ? 'ড্রামা ও মুভি ম্যানেজার' : 'Drama & Movies Manager'}
          </h2>
          <ToggleSwitch checked={enabledTools.drama} onChange={() => void toggleToolEnabled('drama')} />
        </div>
        <StorageDestinationPicker />

        <form onSubmit={handleAddDrama} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-slate-200">
              {editingDramaId
                ? lang === 'bn'
                  ? 'মুভি / ড্রামা এডিট করুন'
                  : 'Edit Movie / Drama'
                : lang === 'bn'
                  ? 'নতুন মুভি বা এপিসোডভিত্তিক ড্রামা যোগ করুন'
                  : 'Add Movie or Episode Drama'}
            </div>
            {editingDramaId && (
              <button
                type="button"
                onClick={() => {
                  setEditingDramaId(null);
                  setDTitle('');
                  setDCat('Bangla');
                  setDCustomCat('');
                  setDThumbUrl('');
                  setDUrl('');
                  setDDesc('');
                  setDEpisodes([]);
                  setEpSeasonInput('');
                }}
                className="text-[11px] text-rose-400 font-semibold"
              >
                {lang === 'bn' ? 'বাতিল করুন' : 'Cancel'}
              </button>
            )}
          </div>
          <input
            type="text"
            required
            value={dTitle}
            onChange={(e) => setDTitle(e.target.value)}
            placeholder={lang === 'bn' ? 'মুভি / ড্রামার নাম' : 'Title'}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-sm text-white"
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={isCustomCat ? '__custom__' : dCat}
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setDCat(dCustomCat || 'Other');
                } else {
                  setDCat(e.target.value);
                  setDCustomCat('');
                }
              }}
              className="min-h-[42px] px-2 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            >
              {presetDramaCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              <option value="__custom__">{lang === 'bn' ? '+ কাস্টম ক্যাটাগরি' : '+ Custom Category'}</option>
            </select>
            <input
              type="text"
              value={dDur}
              onChange={(e) => setDDur(e.target.value)}
              placeholder="Duration"
              className="min-h-[42px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            />
            <input
              type="text"
              value={dQual}
              onChange={(e) => setDQual(e.target.value)}
              placeholder="Quality"
              className="min-h-[42px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            />
          </div>

          {isCustomCat && (
            <input
              type="text"
              value={dCustomCat}
              onChange={(e) => {
                setDCustomCat(e.target.value);
                setDCat(e.target.value || 'Other');
              }}
              placeholder={lang === 'bn' ? 'নতুন ক্যাটাগরির নাম লিখুন (যেমন: Turkish, Anime)' : 'Custom category name'}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-amber-500/40 text-xs text-white"
            />
          )}

          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={dThumbUrl}
              onChange={(e) => setDThumbUrl(e.target.value)}
              placeholder={lang === 'bn' ? 'থাম্বনেইল ছবির URL' : 'Thumbnail Image URL'}
              className="col-span-2 min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            />
            <label className="min-h-[42px] px-2 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-1 text-[11px] text-amber-300 cursor-pointer">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ছবি দিন' : 'Pick'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleImagePickToUrl(e, setDThumbUrl)}
                className="hidden"
              />
            </label>
          </div>

          <div className="space-y-1">
            <input
              type="text"
              value={dUrl}
              onChange={(e) => setDUrl(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'Google Drive শেয়ার লিংক (/view), R2, MP4 অথবা M3U8 লিংক দিন'
                  : 'Paste Google Drive share link, R2, MP4, or .m3u8 URL'
              }
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            />
            {detectedSingleFormat && (
              <div className="text-[10px] text-emerald-300 px-1">
                ✓ {lang === 'bn' ? 'শনাক্তকৃত ফরম্যাট:' : 'Detected:'} {detectedSingleFormat}
              </div>
            )}
          </div>

          {/* Multi-Season & Multi-Episode Builder */}
          <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-2">
            <div className="text-[11px] font-bold text-amber-300">
              {lang === 'bn' ? `এপিসোড ও সিজন লিস্ট (${dEpisodes.length}টি পর্ব যুক্ত)` : `Seasons & Episodes (${dEpisodes.length})`}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={epSeasonInput}
                onChange={(e) => setEpSeasonInput(e.target.value)}
                placeholder={lang === 'bn' ? 'সিজন (ঐচ্ছিক, যেমন: Season 1)' : 'Season (optional, e.g. Season 1)'}
                className="min-h-[38px] px-2.5 rounded-lg bg-[#0c1a26] border border-white/15 text-xs text-white"
              />
              <input
                type="text"
                value={epTitleInput}
                onChange={(e) => setEpTitleInput(e.target.value)}
                placeholder={lang === 'bn' ? 'পর্বের নাম (যেমন: পর্ব ১)' : 'Episode title'}
                className="min-h-[38px] px-2.5 rounded-lg bg-[#0c1a26] border border-white/15 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={epUrlInput}
                onChange={(e) => setEpUrlInput(e.target.value)}
                placeholder={lang === 'bn' ? 'Drive লিংক / R2 / MP4 / M3U8 URL' : 'Drive / R2 / MP4 / M3U8 URL'}
                className="sm:col-span-2 min-h-[38px] px-2.5 rounded-lg bg-[#0c1a26] border border-white/15 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddEpisodeDraft}
                className="min-h-[38px] rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'পর্ব যোগ করুন' : 'Add Episode'}</span>
              </button>
            </div>
            {detectedEpFormat && (
              <div className="text-[10px] text-emerald-300">
                ✓ {detectedEpFormat}
              </div>
            )}
            {dEpisodes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {dEpisodes.map((ep) => (
                  <span
                    key={ep.id}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-bold"
                  >
                    {ep.season ? `${ep.season} · ` : ''}#{ep.episodeNumber} {ep.title}
                    <button
                      type="button"
                      onClick={() => setDEpisodes((p) => p.filter((x) => x.id !== ep.id))}
                      className="text-rose-400 ml-1"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <label className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-2 text-xs text-amber-300 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{dFile ? dFile.name : lang === 'bn' ? 'অফলাইন গ্যালারি থেকে ভিডিও সিলেক্ট (ঐচ্ছিক)' : 'Select Local Video'}</span>
            <input type="file" accept="video/*" onChange={(e) => setDFile(e.target.files?.[0] || null)} className="hidden" />
          </label>
          <input
            type="text"
            value={dDesc}
            onChange={(e) => setDDesc(e.target.value)}
            placeholder={lang === 'bn' ? 'সংক্ষিপ্ত বিবরণ' : 'Description'}
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <button type="submit" className="w-full min-h-[46px] rounded-xl bg-amber-500 text-[#07111a] text-sm font-bold">
            {lang === 'bn' ? 'পাবলিশ করুন' : 'Publish Video'}
          </button>
          {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}
        </form>

        <div className="space-y-2">
          {dramas.map((d) => (
            <div key={d.id} className="rounded-xl bg-[#0c1a26] border border-white/10 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{d.title}</div>
                <div className="text-[11px] text-slate-400">
                  {d.category} · {d.episodes?.length ? `${d.episodes.length} পর্ব` : d.videoUrl ? parsePlayableVideoSource(d.videoUrl).label : 'Local File'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/?video=${encodeURIComponent(d.id)}`;
                    void navigator.clipboard.writeText(url);
                    setCopiedDramaId(d.id);
                    setTimeout(() => setCopiedDramaId(null), 1800);
                  }}
                  title={lang === 'bn' ? 'ডিরেক্ট লিংক কপি' : 'Copy Share Link'}
                  className="px-2 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-bold flex items-center gap-1"
                >
                  {copiedDramaId === d.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Share2 className="w-3 h-3" />}
                  <span>{copiedDramaId === d.id ? (lang === 'bn' ? 'কপিড' : 'Copied') : lang === 'bn' ? 'লিংক' : 'Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingDramaId(d.id);
                    setDTitle(d.title);
                    setDCat(d.category);
                    setDCustomCat(presetDramaCategories.includes(d.category) ? '' : d.category);
                    setDDur(d.duration);
                    setDQual(d.quality);
                    setDThumbUrl(d.thumbnailUrl || '');
                    setDUrl(d.videoUrl || '');
                    setDDesc(d.description || '');
                    setDEpisodes(d.episodes || []);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  title={lang === 'bn' ? 'এডিট' : 'Edit'}
                  className="p-2 text-amber-300 hover:bg-amber-500/10 rounded-lg"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <ToggleSwitch
                  checked={d.enabled}
                  onChange={() => {
                    if (!requireVerifiedAdmin()) return;
                    setDramas((p) => p.map((x) => (x.id === d.id ? { ...x, enabled: !x.enabled } : x)));
                  }}
                />
                <button
                  onClick={() => {
                    if (!requireVerifiedAdmin()) return;
                    setDramas((p) => p.filter((x) => x.id !== d.id));
                  }}
                  className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Sub-section: Book Library Admin
  if (adminSubSection === 'books') {
    const handleAddBook = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!bTitle.trim()) return;
      if (!requireVerifiedAdmin()) return;
      const pages = bTextPages
        .split(/\n---+\n/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (!bFile && pages.length === 0) return;

      let externalUrl: string | undefined;
      if (bFile) {
        try {
          flashSaved(lang === 'bn' ? 'PDF ক্লাউড স্টোরেজে আপলোড হচ্ছে...' : 'Uploading PDF to storage...');
          const res = await uploadToActiveStorage(bFile, 'books');
          externalUrl = res.url;
        } catch (err) {
          if (pages.length === 0) {
            setCloudErr(
              lang === 'bn'
                ? `PDF ক্লাউডে আপলোড হয়নি (${err instanceof Error ? err.message : 'Storage Error'})। অনুগ্রহ করে Firebase Storage চালু করুন অথবা টেক্সট বই হিসেবে যোগ করুন।`
                : `PDF upload failed (${err instanceof Error ? err.message : 'Storage Error'}). Enable Firebase Storage or paste text pages.`
            );
            return;
          }
        }
      }

      const newBook = {
        id: `bk-${Date.now()}`,
        title: bTitle.trim(),
        author: bAuthor.trim() || 'Admin Upload',
        category: 'uploaded' as const,
        isPublicDomain: true,
        description: pages.length ? 'সোয়াইপ-রিডার বই' : 'অ্যাডমিন প্যানেল থেকে আপলোডকৃত PDF বই।',
        pages: pages.length ? pages : undefined,
        externalUrl,
        enabled: true,
      };
      const ok = await saveCatalogItemCloud('books', newBook);
      if (!ok) return;
      setBTitle('');
      setBAuthor('');
      setBFile(null);
      setBTextPages('');
      flashSaved(lang === 'bn' ? 'বই স্থায়ীভাবে ক্লাউডে যুক্ত হয়েছে!' : 'Book Published Permanently!');
    };

    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-amber-400">{lang === 'bn' ? 'বুক লাইব্রেরি ম্যানেজার' : 'Book Library Manager'}</h2>
          <ToggleSwitch checked={enabledTools.books} onChange={() => void toggleToolEnabled('books')} />
        </div>
        <StorageDestinationPicker />

        <form onSubmit={handleAddBook} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          <input
            type="text"
            required
            value={bTitle}
            onChange={(e) => setBTitle(e.target.value)}
            placeholder={lang === 'bn' ? 'বইয়ের নাম' : 'Book Title'}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-sm text-white"
          />
          <input
            type="text"
            value={bAuthor}
            onChange={(e) => setBAuthor(e.target.value)}
            placeholder={lang === 'bn' ? 'লেখক / প্রকাশক' : 'Author / Publisher'}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <textarea
            rows={4}
            value={bTextPages}
            onChange={(e) => setBTextPages(e.target.value)}
            placeholder={lang === 'bn' ? 'টেক্সট বইয়ের পাতা লিখুন (নতুন পাতার জন্য আলাদা লাইনে --- দিন) অথবা নিচে PDF দিন' : 'Optional text pages (separate with ---) OR upload PDF'}
            className="w-full p-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <label className="w-full min-h-[46px] px-3 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-2 text-xs text-amber-300 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{bFile ? bFile.name : lang === 'bn' ? 'বৈধ PDF ফাইল সিলেক্ট করুন (ঐচ্ছিক যদি টেক্সট দেন)' : 'Select PDF File (optional)'}</span>
            <input type="file" accept="application/pdf" onChange={(e) => setBFile(e.target.files?.[0] || null)} className="hidden" />
          </label>
          <button type="submit" className="w-full min-h-[46px] rounded-xl bg-amber-500 text-[#07111a] text-sm font-bold">
            {lang === 'bn' ? 'বই প্রকাশ করুন' : 'Publish Book'}
          </button>
          {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}
        </form>

        <div className="space-y-2">
          {books.map((b) => (
            <div key={b.id} className="rounded-xl bg-[#0c1a26] border border-white/10 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{b.title}</div>
                <div className="text-[11px] text-slate-400">{b.author}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <ToggleSwitch
                  checked={b.enabled}
                  onChange={() => {
                    if (!requireVerifiedAdmin()) return;
                    setBooks((p) => p.map((x) => (x.id === b.id ? { ...x, enabled: !x.enabled } : x)));
                  }}
                />
                {b.category !== 'quran' && (
                  <button
                    onClick={() => {
                      if (!requireVerifiedAdmin()) return;
                      setBooks((p) => p.filter((x) => x.id !== b.id));
                    }}
                    className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Sub-section: Docs & Apps (with Thumbnail + Direct File Manager Upload)
  if (adminSubSection === 'docs') {
    const handleDocFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (!f) return;
      if (f.type.startsWith('image/')) {
        try {
          const dataUrl = await compressScreenshotFile(f);
          setDocFileDataUrl(dataUrl);
          setDocFileName(f.name);
          setDocFileSizeLabel(`${Math.max(1, Math.round((dataUrl.length * 0.75) / 1024))} KB`);
          return;
        } catch {
          // Fallback to raw reader below
        }
      }
      if (f.size > 620 * 1024) {
        const sizeMb = (f.size / (1024 * 1024)).toFixed(1);
        setDocLargeFile(f);
        setDocFileDataUrl('');
        setDocFileName(f.name);
        setDocFileSizeLabel(`${sizeMb} MB`);
        return;
      }
      setDocLargeFile(null);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setDocFileDataUrl(reader.result);
          setDocFileName(f.name);
          setDocFileSizeLabel(`${Math.max(1, Math.round(f.size / 1024))} KB`);
        }
      };
      reader.readAsDataURL(f);
    };

    const handleAddDocItem = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!docTitle.trim()) return;
      if (!requireVerifiedAdmin()) return;

      let resolvedDownloadUrl = docUrl.trim() || '#doc';
      if (docLargeFile) {
        try {
          flashSaved(lang === 'bn' ? 'ফাইল ক্লাউড স্টোরেজে আপলোড হচ্ছে...' : 'Uploading file to storage...');
          const res = await uploadToActiveStorage(docLargeFile, 'docs');
          resolvedDownloadUrl = res.url;
        } catch (err) {
          if (resolvedDownloadUrl === '#doc') {
            setCloudErr(
              lang === 'bn'
                ? `বড় ফাইল ক্লাউডে আপলোড হয়নি (${err instanceof Error ? err.message : 'Storage Error'})। অনুগ্রহ করে সরাসরি Google Drive/Direct URL দিন অথবা Firebase Storage চালু করুন।`
                : `Large file upload failed (${err instanceof Error ? err.message : 'Storage Error'}). Paste a direct URL or enable Firebase Storage.`
            );
            return;
          }
        }
      }

      if (editingDocId) {
        const existing = docsApps.find((x) => x.id === editingDocId);
        if (!existing) return;
        const updatedDoc = {
          ...existing,
          title: docTitle.trim(),
          size: docFileSizeLabel || existing.size,
          price: Number(docPrice) || 0,
          thumbnailUrl: docThumbUrl.trim() || undefined,
          downloadUrl: resolvedDownloadUrl !== '#doc' ? resolvedDownloadUrl : existing.downloadUrl,
          fileDataUrl: docFileDataUrl || existing.fileDataUrl,
          fileName: docFileName || existing.fileName,
          description: docDesc.trim() || 'Added by Admin',
        };
        const ok = await saveCatalogItemCloud('docs', updatedDoc);
        if (!ok) return;
        setEditingDocId(null);
        flashSaved(lang === 'bn' ? 'ডকুমেন্ট / অ্যাপ ক্লাউডে আপডেট হয়েছে!' : 'Updated permanently!');
      } else {
        const newDoc = {
          id: `doc-${Date.now()}`,
          title: docTitle.trim(),
          type: (docFileName.toLowerCase().endsWith('.apk') ? 'App' : 'Document') as 'App' | 'Document',
          version: '1.0',
          size: docFileSizeLabel || (docUrl.trim() ? 'Direct Link' : 'PDF'),
          price: Number(docPrice) || 0,
          thumbnailUrl: docThumbUrl.trim() || undefined,
          downloadUrl: resolvedDownloadUrl,
          fileDataUrl: docFileDataUrl || undefined,
          fileName: docFileName || undefined,
          description: docDesc.trim() || 'Added by Admin',
          enabled: true,
        };
        const ok = await saveCatalogItemCloud('docs', newDoc);
        if (!ok) return;
        flashSaved(lang === 'bn' ? 'ডকুমেন্ট / অ্যাপ ক্লাউডে যুক্ত হয়েছে!' : 'Added permanently!');
      }
      setDocTitle('');
      setDocUrl('');
      setDocThumbUrl('');
      setDocDesc('');
      setDocPrice('0');
      setDocFileDataUrl('');
      setDocFileName('');
      setDocFileSizeLabel('');
      setDocLargeFile(null);
    };

    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-amber-400">{lang === 'bn' ? 'ডকুমেন্ট ও অ্যাপস' : 'Docs & Apps'}</h2>
          <ToggleSwitch checked={enabledTools.docs} onChange={() => void toggleToolEnabled('docs')} />
        </div>
        <StorageDestinationPicker />
        <form onSubmit={(e) => void handleAddDocItem(e)} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          {editingDocId && (
            <div className="flex items-center justify-between text-xs text-amber-300 font-bold">
              <span>{lang === 'bn' ? 'ডকুমেন্ট / অ্যাপ এডিট হচ্ছে' : 'Editing Doc/App'}</span>
              <button
                type="button"
                onClick={() => {
                  setEditingDocId(null);
                  setDocTitle('');
                  setDocUrl('');
                  setDocThumbUrl('');
                  setDocDesc('');
                  setDocPrice('0');
                }}
                className="text-rose-400"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
            </div>
          )}
          <input type="text" required value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder={lang === 'bn' ? 'ডকুমেন্ট / APK ফাইলের নাম' : 'Title'} className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <div className="grid grid-cols-3 gap-2">
            <input type="text" value={docThumbUrl} onChange={(e) => setDocThumbUrl(e.target.value)} placeholder="Thumbnail Image URL" className="col-span-2 min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            <label className="min-h-[42px] px-2 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-1 text-[11px] text-amber-300 cursor-pointer">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'থাম্বনেইল' : 'Pick'}</span>
              <input type="file" accept="image/*" onChange={(e) => void handleImagePickToUrl(e, setDocThumbUrl)} className="hidden" />
            </label>
          </div>
          <label className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-dashed border-emerald-500/45 flex items-center justify-center gap-2 text-xs text-emerald-300 cursor-pointer">
            <Upload className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {docFileName
                ? `${docFileName} (${docFileSizeLabel})`
                : lang === 'bn'
                  ? 'ফাইল ম্যানেজার থেকে যেকোনো ফাইল / APK / PDF দিন'
                  : 'Upload Any File / APK / PDF from File Manager'}
            </span>
            <input
              type="file"
              onChange={(e) => void handleDocFilePick(e)}
              className="hidden"
            />
          </label>
          {docLargeFile && (
            <p className="text-[11px] text-amber-300 leading-relaxed">
              {lang === 'bn'
                ? `বড় ফাইল (${docFileSizeLabel}) Firebase Storage-এ আপলোডের জন্য প্রস্তুত (অথবা সরাসরি Google Drive লিংক নিচে দিতে পারেন)।`
                : `Large file (${docFileSizeLabel}) ready to upload to Firebase Storage (or paste direct URL below).`}
            </p>
          )}
          <div className="grid grid-cols-3 gap-2">
            <input type="text" value={docUrl} onChange={(e) => setDocUrl(e.target.value)} placeholder={lang === 'bn' ? 'ডাউনলোড লিংক (বড় APK হলে Drive/Direct URL)' : 'Download URL (Drive / Direct URL)'} className="col-span-2 min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            <SmartNumberInput allowDecimal min={0} value={docPrice} onValueChange={(str) => setDocPrice(str)} placeholder="দাম ৳ (0=ফ্রি)" className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          </div>
          <input type="text" value={docDesc} onChange={(e) => setDocDesc(e.target.value)} placeholder={lang === 'bn' ? 'বিবরণ' : 'Description'} className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold">
            {editingDocId ? (lang === 'bn' ? 'আপডেট সেভ করুন' : 'Save Update') : lang === 'bn' ? 'যোগ করুন' : 'Add Item'}
          </button>
          {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}
        </form>
        <div className="space-y-2">
          {docsApps.map((d) => (
            <div key={d.id} className="rounded-xl bg-[#0c1a26] border border-white/10 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{d.title}</div>
                <div className="text-[11px] text-slate-400">
                  {d.price && d.price > 0 ? `৳${d.price} Paid Order` : 'Free'}
                  {d.fileName ? ` · 📁 ${d.fileName}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingDocId(d.id);
                    setDocTitle(d.title);
                    setDocUrl(d.downloadUrl === '#doc' ? '' : d.downloadUrl);
                    setDocThumbUrl(d.thumbnailUrl || '');
                    setDocDesc(d.description || '');
                    setDocPrice(String(d.price || 0));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="p-2 text-amber-300 hover:bg-amber-500/10 rounded-lg"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <ToggleSwitch
                  checked={d.enabled}
                  onChange={() => {
                    if (!requireVerifiedAdmin()) return;
                    setDocsApps((p) => p.map((x) => (x.id === d.id ? { ...x, enabled: !x.enabled } : x)));
                  }}
                />
                <button
                  onClick={() => {
                    if (!requireVerifiedAdmin()) return;
                    setDocsApps((p) => p.filter((x) => x.id !== d.id));
                  }}
                  className="p-2 text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Sub-section: Photo Edit Admin
  if (adminSubSection === 'photo_edit') {
    const handleAddPhotoEdit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!peTitle.trim() || !pePrompt.trim()) return;
      if (!requireVerifiedAdmin()) return;
      let resolvedImageUrl = peUrl.trim();
      if (peFile) {
        try {
          const res = await uploadToActiveStorage(peFile, 'photo_edits');
          resolvedImageUrl = res.url;
        } catch {
          try {
            resolvedImageUrl = await compressScreenshotFile(peFile);
          } catch {
            setCloudErr(lang === 'bn' ? 'ছবিটি প্রসেস করা যায়নি।' : 'Could not process image file.');
            return;
          }
        }
      }
      if (!resolvedImageUrl) {
        flashSaved(lang === 'bn' ? 'ছবির URL দিন অথবা গ্যালারি থেকে ছবি আপলোড করুন!' : 'Provide an Image URL or upload a photo!');
        return;
      }
      const newPe = {
        id: `pe-${Date.now()}`,
        title: peTitle.trim(),
        style: peStyle.trim(),
        imageUrl: resolvedImageUrl,
        prompt: pePrompt.trim(),
        enabled: true,
      };
      const ok = await saveCatalogItemCloud('photoEdits', newPe);
      if (!ok) return;
      setPeTitle('');
      setPePrompt('');
      setPeUrl('');
      setPeFile(null);
      flashSaved(lang === 'bn' ? 'ছবি এডিট আইটেম ক্লাউডে যুক্ত হয়েছে!' : 'Photo Edit published!');
    };

    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-amber-400">{lang === 'bn' ? 'ছবি এডিট ম্যানেজার' : 'Photo Edit Manager'}</h2>
          <ToggleSwitch checked={enabledTools.photo_edit} onChange={() => void toggleToolEnabled('photo_edit')} />
        </div>
        <StorageDestinationPicker />
        <form onSubmit={handleAddPhotoEdit} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          <input type="text" required value={peTitle} onChange={(e) => setPeTitle(e.target.value)} placeholder={lang === 'bn' ? 'শিরোনাম' : 'Title'} className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <input type="text" value={peStyle} onChange={(e) => setPeStyle(e.target.value)} placeholder="Style (e.g. Cinematic)" className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <input type="url" value={peUrl} onChange={(e) => setPeUrl(e.target.value)} placeholder="Image URL" className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <label className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-2 text-xs text-amber-300 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{peFile ? peFile.name : lang === 'bn' ? 'গ্যালারি থেকে ছবি আপলোড (অথবা উপরে URL দিন)' : 'Upload Image from Gallery'}</span>
            <input type="file" accept="image/*" onChange={(e) => setPeFile(e.target.files?.[0] || null)} className="hidden" />
          </label>
          <textarea rows={3} required value={pePrompt} onChange={(e) => setPePrompt(e.target.value)} placeholder={lang === 'bn' ? 'এডিট প্রম্পট / লেখা' : 'Edit Prompt'} className="w-full p-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold">{lang === 'bn' ? 'যোগ করুন' : 'Add Photo Edit'}</button>
          {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}
        </form>
        <div className="space-y-2">
          {photoEdits.map((p) => (
            <div key={p.id} className="rounded-xl bg-[#0c1a26] border border-white/10 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white truncate">{p.title}</span>
              <div className="flex items-center gap-2 shrink-0">
                <ToggleSwitch
                  checked={p.enabled}
                  onChange={() => {
                    if (!requireVerifiedAdmin()) return;
                    setPhotoEdits((prev) => prev.map((x) => (x.id === p.id ? { ...x, enabled: !x.enabled } : x)));
                  }}
                />
                <button
                  onClick={() => {
                    if (!requireVerifiedAdmin()) return;
                    setPhotoEdits((prev) => prev.filter((x) => x.id !== p.id));
                  }}
                  className="p-2 text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Sub-section: AI Prompts
  if (adminSubSection === 'ai_prompts') {
    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-amber-400">{lang === 'bn' ? 'এআই প্রম্পট ম্যানেজার' : 'AI Prompts Manager'}</h2>
          <ToggleSwitch checked={enabledTools.ai_prompts} onChange={() => void toggleToolEnabled('ai_prompts')} />
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!pTitle.trim() || !pBody.trim()) return;
            if (!requireVerifiedAdmin()) return;
            const newPrompt = { id: `pr-${Date.now()}`, title: pTitle.trim(), category: pCat, prompt: pBody.trim(), enabled: true };
            const ok = await saveCatalogItemCloud('aiPrompts', newPrompt);
            if (!ok) return;
            setPTitle('');
            setPBody('');
            flashSaved(lang === 'bn' ? 'প্রম্পট ক্লাউডে যুক্ত হয়েছে!' : 'Prompt saved!');
          }}
          className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5"
        >
          <input type="text" required value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="Prompt Title" className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <input type="text" value={pCat} onChange={(e) => setPCat(e.target.value)} placeholder="Category" className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <textarea rows={3} required value={pBody} onChange={(e) => setPBody(e.target.value)} placeholder="Prompt Text" className="w-full p-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold">{lang === 'bn' ? 'প্রম্পট যোগ করুন' : 'Add Prompt'}</button>
        </form>
        <div className="space-y-2">
          {aiPrompts.map((p) => (
            <div key={p.id} className="rounded-xl bg-[#0c1a26] border border-white/10 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white truncate">{p.title}</span>
              <div className="flex items-center gap-2 shrink-0">
                <ToggleSwitch
                  checked={p.enabled}
                  onChange={() => {
                    if (!requireVerifiedAdmin()) return;
                    setAiPrompts((prev) => prev.map((x) => (x.id === p.id ? { ...x, enabled: !x.enabled } : x)));
                  }}
                />
                <button
                  onClick={() => {
                    if (!requireVerifiedAdmin()) return;
                    setAiPrompts((prev) => prev.filter((x) => x.id !== p.id));
                  }}
                  className="p-2 text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Sub-section: Shopping Admin (with Thumbnail)
  if (adminSubSection === 'shopping') {
    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-amber-400">{lang === 'bn' ? 'অনলাইন শপিং ম্যানেজার' : 'Shopping Offers Manager'}</h2>
          <ToggleSwitch checked={enabledTools.shopping} onChange={() => void toggleToolEnabled('shopping')} />
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!sTitle.trim()) return;
            if (!requireVerifiedAdmin()) return;
            const orig = Number(sOrig) || 1000;
            const disc = Number(sDisc) || 750;
            const pct = Math.max(0, Math.round(((orig - disc) / orig) * 100));
            const newShop = {
              id: `sh-${Date.now()}`,
              title: sTitle.trim(),
              store: sStore.trim() || 'Partner Store',
              thumbnailUrl: sThumbUrl.trim() || undefined,
              originalPrice: orig,
              discountPrice: disc,
              discountPercent: pct,
              promoCode: sCode.trim().toUpperCase() || 'HADI',
              buyUrl: sUrl.trim() || 'https://example.com',
              enabled: true,
            };
            const ok = await saveCatalogItemCloud('shopping', newShop);
            if (!ok) return;
            setSTitle('');
            setSStore('');
            setSThumbUrl('');
            setSOrig('');
            setSDisc('');
            setSCode('');
            setSUrl('');
            flashSaved(lang === 'bn' ? 'অফার ক্লাউডে যুক্ত হয়েছে!' : 'Offer saved!');
          }}
          className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5"
        >
          <input type="text" required value={sTitle} onChange={(e) => setSTitle(e.target.value)} placeholder="Product Title" className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <div className="grid grid-cols-3 gap-2">
            <input type="text" value={sThumbUrl} onChange={(e) => setSThumbUrl(e.target.value)} placeholder="Thumbnail Image URL" className="col-span-2 min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            <label className="min-h-[42px] px-2 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-1 text-[11px] text-amber-300 cursor-pointer">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'থাম্বনেইল' : 'Pick'}</span>
              <input type="file" accept="image/*" onChange={(e) => void handleImagePickToUrl(e, setSThumbUrl)} className="hidden" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type="text" value={sStore} onChange={(e) => setSStore(e.target.value)} placeholder="Store Name" className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            <input type="text" value={sCode} onChange={(e) => setSCode(e.target.value)} placeholder="Promo Code" className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <SmartNumberInput allowDecimal min={0} value={sOrig} onValueChange={(str) => setSOrig(str)} placeholder="Original Price" className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            <SmartNumberInput allowDecimal min={0} value={sDisc} onValueChange={(str) => setSDisc(str)} placeholder="Discount Price" className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          </div>
          <input type="url" value={sUrl} onChange={(e) => setSUrl(e.target.value)} placeholder="Target Product Link URL" className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold">{lang === 'bn' ? 'অফার যোগ করুন' : 'Add Offer'}</button>
        </form>
        <div className="space-y-2">
          {shoppingItems.map((s) => (
            <div key={s.id} className="rounded-xl bg-[#0c1a26] border border-white/10 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white truncate">{s.title}</span>
              <div className="flex items-center gap-2 shrink-0">
                <ToggleSwitch
                  checked={s.enabled}
                  onChange={() => {
                    if (!requireVerifiedAdmin()) return;
                    setShoppingItems((p) => p.map((x) => (x.id === s.id ? { ...x, enabled: !x.enabled } : x)));
                  }}
                />
                <button
                  onClick={() => {
                    if (!requireVerifiedAdmin()) return;
                    setShoppingItems((p) => p.filter((x) => x.id !== s.id));
                  }}
                  className="p-2 text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Sub-section: Premium / VPN / Proxy Plans & TrxID Orders
  if (adminSubSection === 'services') {
    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-amber-400">
            {lang === 'bn' ? 'প্রিমিয়াম, ভিপিএন, প্রক্সি ও অর্ডার' : 'Services & TrxID Orders'}
          </h2>
          {isCloudAdminVerified && (
            <button
              type="button"
              onClick={() => void refreshAdminCloudLists()}
              className="min-h-[36px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-bold text-amber-300 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
            </button>
          )}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!plName.trim()) return;
            if (!requireVerifiedAdmin()) return;
            const durationOptions: { label: string; days: number; price: number }[] = [];
            const candidates: { label: string; days: number; val: string }[] = [
              { label: '২৪ ঘণ্টা', days: 1, val: plPrice24h },
              { label: '৩ দিন', days: 3, val: plPrice3 },
              { label: '৭ দিন', days: 7, val: plPrice7 },
              { label: '১২ দিন', days: 12, val: plPrice12 },
              { label: '১৪ দিন', days: 14, val: plPrice14 },
              { label: '৩০ দিন', days: 30, val: plPrice30 },
            ];
            candidates.forEach((c) => {
              const num = Number(c.val);
              if (c.val.trim() !== '' && num > 0) {
                durationOptions.push({ label: c.label, days: c.days, price: num });
              }
            });
            if (plCustomLabel.trim() && Number(plCustomPrice) > 0) {
              durationOptions.push({
                label: plCustomLabel.trim(),
                days: parseInt(plCustomLabel, 10) || 1,
                price: Number(plCustomPrice),
              });
            }
            if (durationOptions.length === 0) {
              flashSaved(lang === 'bn' ? 'কমপক্ষে একটি মেয়াদের দাম লিখুন!' : 'Enter at least one duration price!');
              return;
            }

            let resolvedConfigUrl = plConfigUrl.trim() || undefined;
            let resolvedConfigName = plConfigName.trim() || undefined;
            if (plConfigFile) {
              try {
                flashSaved(lang === 'bn' ? 'কনফিগ ফাইল আপলোড হচ্ছে...' : 'Uploading config file...');
                const uploadedCfg = await uploadToActiveStorage(plConfigFile, 'services');
                resolvedConfigUrl = uploadedCfg.url;
                resolvedConfigName = plConfigFile.name;
              } catch (err) {
                setCloudErr(
                  lang === 'bn'
                    ? `কনফিগ ফাইল আপলোড হয়নি (${err instanceof Error ? err.message : 'Storage Error'})`
                    : `Config upload failed (${err instanceof Error ? err.message : 'Storage Error'})`
                );
                return;
              }
            }

            const firstOpt = durationOptions[0];
            if (editingPlanId) {
              const existing = servicePlans.find((x) => x.id === editingPlanId);
              if (!existing) return;
              const updatedPlan = {
                ...existing,
                tool: plTool,
                name: plName.trim(),
                logoText: plLogo.trim().toUpperCase() || 'PRO',
                thumbnailUrl: plThumbUrl.trim() || undefined,
                configFileUrl: resolvedConfigUrl ?? existing.configFileUrl,
                configFileName: resolvedConfigName ?? existing.configFileName,
                validity: firstOpt.label,
                dataLimit: plData,
                price: firstOpt.price,
                durationOptions,
              };
              const ok = await saveCatalogItemCloud('servicePlans', updatedPlan);
              if (!ok) return;
              setEditingPlanId(null);
              flashSaved(lang === 'bn' ? 'প্যাকেজ ক্লাউডে আপডেট হয়েছে!' : 'Plan Updated!');
            } else {
              const newPlan = {
                id: `srv-${Date.now()}`,
                tool: plTool,
                name: plName.trim(),
                logoText: plLogo.trim().toUpperCase() || 'PRO',
                thumbnailUrl: plThumbUrl.trim() || undefined,
                configFileUrl: resolvedConfigUrl,
                configFileName: resolvedConfigName,
                validity: firstOpt.label,
                dataLimit: plData,
                price: firstOpt.price,
                durationOptions,
                features: ['Instant Delivery', '24/7 Support'],
                enabled: true,
              };
              const ok = await saveCatalogItemCloud('servicePlans', newPlan);
              if (!ok) return;
              flashSaved(lang === 'bn' ? 'প্যাকেজ ক্লাউডে যুক্ত হয়েছে! (শুধু নির্ধারিত মেয়াদগুলোই দেখাবে)' : 'Plan Added!');
            }
            setPlName('');
            setPlThumbUrl('');
            setPlConfigUrl('');
            setPlConfigName('');
            setPlConfigFile(null);
            setPlPrice24h('');
            setPlPrice3('');
            setPlPrice7('');
            setPlPrice12('');
            setPlPrice14('');
            setPlPrice30('');
            setPlCustomLabel('');
            setPlCustomPrice('');
          }}
          className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5"
        >
          {editingPlanId && (
            <div className="flex items-center justify-between text-xs text-amber-300 font-bold">
              <span>{lang === 'bn' ? 'সার্ভিস প্যাকেজ এডিট হচ্ছে' : 'Editing Service Plan'}</span>
              <button
                type="button"
                onClick={() => {
                  setEditingPlanId(null);
                  setPlName('');
                  setPlThumbUrl('');
                  setPlPrice24h('');
                  setPlPrice3('');
                  setPlPrice7('');
                  setPlPrice12('');
                  setPlPrice14('');
                  setPlPrice30('');
                  setPlCustomLabel('');
                  setPlCustomPrice('');
                }}
                className="text-rose-400"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
            </div>
          )}
          <select value={plTool} onChange={(e) => setPlTool(e.target.value as 'premium' | 'vpn' | 'proxy')} className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white">
            <option value="premium">Premium Subscription</option>
            <option value="vpn">VPN</option>
            <option value="proxy">Proxy</option>
          </select>
          <div className="grid grid-cols-3 gap-2">
            <input type="text" required value={plName} onChange={(e) => setPlName(e.target.value)} placeholder="Plan Name" className="col-span-2 min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            <input type="text" value={plLogo} onChange={(e) => setPlLogo(e.target.value)} maxLength={4} placeholder="LOGO" className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input type="text" value={plThumbUrl} onChange={(e) => setPlThumbUrl(e.target.value)} placeholder="Thumbnail URL" className="col-span-2 min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            <label className="min-h-[42px] px-2 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-1 text-[11px] text-amber-300 cursor-pointer">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'থাম্বনেইল' : 'Pick'}</span>
              <input type="file" accept="image/*" onChange={(e) => void handleImagePickToUrl(e, setPlThumbUrl)} className="hidden" />
            </label>
          </div>
          <input type="text" value={plData} onChange={(e) => setPlData(e.target.value)} placeholder="Data / Features Summary" className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <StorageDestinationPicker />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={plConfigUrl}
              onChange={(e) => setPlConfigUrl(e.target.value)}
              placeholder={lang === 'bn' ? 'VPN/Proxy কনফিগ URL (ঐচ্ছিক)' : 'VPN/Proxy Config URL (Optional)'}
              className="col-span-2 min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            />
            <label className="min-h-[40px] px-2 rounded-xl bg-[#07111a] border border-dashed border-emerald-500/45 flex items-center justify-center gap-1 text-[11px] text-emerald-300 cursor-pointer">
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{plConfigFile ? plConfigFile.name : lang === 'bn' ? 'কনফিগ ফাইল' : 'Config File'}</span>
              <input
                type="file"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setPlConfigFile(f);
                  if (f) setPlConfigName(f.name);
                }}
                className="hidden"
              />
            </label>
          </div>
          <div className="text-[11px] text-amber-300 font-semibold">
            {lang === 'bn'
              ? 'শুধু যেসব মেয়াদ চালু রাখবেন তার দাম দিন (বাকিগুলো ফাঁকা রাখুন — ইউজার শুধু আপনার দেওয়া মেয়াদই দেখবে):'
              : 'Enter prices ONLY for available durations (leave others blank):'}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <span className="text-[10px] text-slate-400">২৪ ঘণ্টা ৳</span>
              <SmartNumberInput allowDecimal min={0} placeholder="ফাঁকা" value={plPrice24h} onValueChange={(str) => setPlPrice24h(str)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400">৩ দিন ৳</span>
              <SmartNumberInput allowDecimal min={0} placeholder="ফাঁকা" value={plPrice3} onValueChange={(str) => setPlPrice3(str)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400">৭ দিন ৳</span>
              <SmartNumberInput allowDecimal min={0} placeholder="ফাঁকা" value={plPrice7} onValueChange={(str) => setPlPrice7(str)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400">১২ দিন ৳</span>
              <SmartNumberInput allowDecimal min={0} placeholder="ফাঁকা" value={plPrice12} onValueChange={(str) => setPlPrice12(str)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400">১৪ দিন ৳</span>
              <SmartNumberInput allowDecimal min={0} placeholder="ফাঁকা" value={plPrice14} onValueChange={(str) => setPlPrice14(str)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400">৩০ দিন ৳</span>
              <SmartNumberInput allowDecimal min={0} placeholder="ফাঁকা" value={plPrice30} onValueChange={(str) => setPlPrice30(str)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type="text" value={plCustomLabel} onChange={(e) => setPlCustomLabel(e.target.value)} placeholder={lang === 'bn' ? 'কাস্টম মেয়াদ (যেমন: ১৫ দিন)' : 'Custom label'} className="min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            <SmartNumberInput allowDecimal min={0} value={plCustomPrice} onValueChange={(str) => setPlCustomPrice(str)} placeholder={lang === 'bn' ? 'কাস্টম দাম ৳' : 'Custom price ৳'} className="min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          </div>
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold">
            {editingPlanId ? (lang === 'bn' ? 'প্যাকেজ আপডেট সেভ করুন' : 'Update Plan') : lang === 'bn' ? 'প্যাকেজ যোগ করুন' : 'Add Plan'}
          </button>
          {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}
        </form>

        {serviceOrders.length > 0 && (
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-slate-300">
              {lang === 'bn' ? `সকল TrxID অর্ডার (${serviceOrders.length})` : `TrxID Orders (${serviceOrders.length})`}
            </h3>
            {serviceOrders.map((o) => (
              <div key={o.id} className="rounded-xl bg-[#07111a] border border-white/10 p-3 flex items-start justify-between gap-2.5 text-xs">
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-white">
                    {o.planName} (৳{o.amount}) · <span className="text-amber-300">{o.paymentMethod}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono-num">
                    TrxID: {o.trxId} · {o.senderNumber}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono-num">UID: {o.deviceUid}</div>
                  {o.screenshotDataUrl ? (
                    <button
                      type="button"
                      onClick={() => setPreviewShot(o.screenshotDataUrl || null)}
                      className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[11px] font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'স্ক্রিনশট দেখুন' : 'View Screenshot'}</span>
                    </button>
                  ) : (
                    <span className="inline-block text-[10px] text-slate-500">
                      {lang === 'bn' ? 'স্ক্রিনশট ছাড়া সাবমিট করা' : 'Submitted without screenshot'}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void toggleOrderVerified(o.id)}
                  className={`px-3 py-2 rounded-lg text-[11px] font-bold shrink-0 ${
                    o.status === 'verified' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500 text-[#07111a]'
                  }`}
                >
                  {o.status === 'verified' ? 'Verified' : 'Approve'}
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-2">
          {servicePlans.map((p) => (
            <div key={p.id} className="rounded-xl bg-[#0c1a26] border border-white/10 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{p.name}</div>
                <div className="text-[11px] text-slate-400">
                  {p.tool.toUpperCase()} ·{' '}
                  {p.durationOptions && p.durationOptions.length > 0
                    ? p.durationOptions.map((d) => `${d.label}: ৳${d.price}`).join(' | ')
                    : `৳${p.price}`}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPlanId(p.id);
                    setPlTool(p.tool);
                    setPlName(p.name);
                    setPlLogo(p.logoText);
                    setPlThumbUrl(p.thumbnailUrl || '');
                    setPlConfigUrl(p.configFileUrl || '');
                    setPlConfigName(p.configFileName || '');
                    setPlConfigFile(null);
                    setPlData(p.dataLimit || 'Unlimited');
                    const opts = p.durationOptions || [];
                    setPlPrice24h(String(opts.find((d) => d.days === 1)?.price || ''));
                    setPlPrice3(String(opts.find((d) => d.days === 3)?.price || ''));
                    setPlPrice7(String(opts.find((d) => d.days === 7)?.price || ''));
                    setPlPrice12(String(opts.find((d) => d.days === 12)?.price || ''));
                    setPlPrice14(String(opts.find((d) => d.days === 14)?.price || ''));
                    setPlPrice30(String(opts.find((d) => d.days === 30)?.price || ''));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="p-2 text-amber-300 hover:bg-amber-500/10 rounded-lg"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <ToggleSwitch
                  checked={p.enabled}
                  onChange={() => {
                    if (!requireVerifiedAdmin()) return;
                    setServicePlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, enabled: !x.enabled } : x)));
                  }}
                />
                <button
                  onClick={() => {
                    if (!requireVerifiedAdmin()) return;
                    setServicePlans((prev) => prev.filter((x) => x.id !== p.id));
                  }}
                  className="p-2 text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {previewShot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400">
                  {lang === 'bn' ? 'পেমেন্ট স্ক্রিনশট' : 'Payment Screenshot'}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewShot(null)}
                  className="p-1.5 rounded-lg bg-white/10 text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img src={previewShot} alt="Order Screenshot" className="w-full max-h-[70vh] object-contain rounded-xl bg-black" />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Sub-section: Smart Broadcast (Floating Card, Auto 1280x720 16:9 Framing, 7-Day Auto-Expiry Media)
  if (adminSubSection === 'broadcast') {
    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    const activeSlides = (broadcast.slides || []).filter((s) => s.expiresAt > Date.now());

    const clearBroadcastMediaDraft = () => {
      if (bSlidePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(bSlidePreviewUrl);
      }
      setBSlideFile(null);
      setBSlidePreviewUrl('');
      setBSlideCroppedDataUrl('');
      setBSlideVideoMeta(null);
    };

    const handleBroadcastFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (!f) return;
      clearBroadcastMediaDraft();
      setBSlideBusy(true);
      try {
        if (bSlideType === 'image') {
          const formatted = await formatBroadcastImageToBanner(f);
          setBSlideFile(formatted.file);
          setBSlideCroppedDataUrl(formatted.dataUrl);
          setBSlidePreviewUrl(formatted.dataUrl);
          flashSaved(
            lang === 'bn'
              ? `ছবি স্বয়ংক্রিয়ভাবে ${BROADCAST_BANNER_WIDTH}×${BROADCAST_BANNER_HEIGHT} (১৬:৯) ব্যানারে ফিট করা হয়েছে!`
              : `Auto-framed to exact ${BROADCAST_BANNER_WIDTH}×${BROADCAST_BANNER_HEIGHT} (16:9) banner!`
          );
        } else {
          const objUrl = URL.createObjectURL(f);
          setBSlideFile(f);
          setBSlidePreviewUrl(objUrl);
          const meta = await inspectBroadcastVideoMeta(f);
          setBSlideVideoMeta(meta);
        }
      } catch {
        setCloudErr(lang === 'bn' ? 'মিডিয়া ফাইলটি পড়া যায়নি।' : 'Could not read selected media file.');
      } finally {
        setBSlideBusy(false);
      }
    };

    const handleAddBroadcastSlide = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!bSlideTitle.trim() && !bSlideUrl.trim() && !bSlideFile) return;
      if (!requireVerifiedAdmin()) return;

      let finalUrl = bSlideUrl.trim();

      if (bSlideFile) {
        try {
          flashSaved(lang === 'bn' ? 'মিডিয়া ক্লাউড স্টোরেজে আপলোড হচ্ছে...' : 'Uploading media to storage...');
          const res = await uploadToActiveStorage(bSlideFile, 'broadcast');
          finalUrl = res.url;
        } catch (err) {
          if (bSlideType === 'image' && bSlideCroppedDataUrl) {
            // Exact 1200x600 JPEG already compressed <= 550KB so Firestore global sync works cleanly across all users
            finalUrl = bSlideCroppedDataUrl;
          } else {
            setCloudErr(
              lang === 'bn'
                ? `ভিডিও ক্লাউডে আপলোড হয়নি (${err instanceof Error ? err.message : 'Storage Error'})। সরাসরি MP4 লিংক দিন অথবা Firebase Storage চালু করুন।`
                : `Video upload failed (${err instanceof Error ? err.message : 'Storage Error'}). Paste an MP4 URL or enable Firebase Storage.`
            );
            return;
          }
        }
      }

      if (!finalUrl) return;

      const now = Date.now();
      const newSlide: BroadcastMediaSlide = {
        id: `bcs-${now}`,
        mediaType: bSlideType,
        url: finalUrl,
        title: bSlideTitle.trim(),
        message: bSlideMsg.trim() || undefined,
        linkUrl: bSlideLinkUrl.trim() || undefined,
        withSound: bSlideType === 'video' ? bSlideSound : undefined,
        createdAt: now,
        expiresAt: now + SEVEN_DAYS_MS,
      };

      const updatedBroadcast = {
        ...broadcast,
        enabled: true,
        imageUrl: bSlideType === 'image' ? finalUrl : broadcast.imageUrl,
        slides: [newSlide, ...(broadcast.slides || []).filter((s) => s.expiresAt > now)],
      };

      const ok = await publishGlobalBroadcast(updatedBroadcast);
      if (!ok) return;

      setBSlideTitle('');
      setBSlideMsg('');
      setBSlideUrl('');
      setBSlideLinkUrl('');
      clearBroadcastMediaDraft();
      flashSaved(
        lang === 'bn'
          ? 'ব্যানার সবার ডিভাইসে লাইভ পাবলিশ হয়েছে (মেয়াদ ৭ দিন)!'
          : 'Broadcast banner published live globally!'
      );
    };

    const liveBannerPreviewSrc = bSlidePreviewUrl || bSlideUrl.trim();
    const transitionOptions: { id: BroadcastTransitionType; bn: string; en: string }[] = [
      { id: 'side_swipe', bn: '১. সাইড সোয়াইপ (ডিফল্ট)', en: '1. Side Swipe' },
      { id: 'center_fire', bn: '২. মাঝখান থেকে আগুন জ্বলে যাওয়া', en: '2. Center Fire Burn' },
      { id: 'freeze_shatter', bn: '৩. বরফ জমে টুকরো হয়ে ভেঙে যাওয়া', en: '3. Freeze & Shatter Ice' },
      { id: 'center_rip', bn: '৪. মাঝখান থেকে ছিঁড়ে দু’দিকে পড়া', en: '4. Center Rip Apart' },
      { id: 'paper_crumple', bn: '৫. কাগজের মতো মোচড়ে পড়ে যাওয়া', en: '5. Paper Crumple & Drop' },
      { id: 'right_roll', bn: '৬. ডান পাশে গোল হয়ে মুড়িয়ে যাওয়া', en: '6. Right-Side Paper Roll' },
      { id: 'lightning_burn', bn: '৭. বজ্রপাত পড়ে পুড়ে যাওয়া', en: '7. Lightning Strike & Burn' },
      { id: 'venetian_blinds', bn: '৮. ভেনিশিয়ান ব্লাইন্ড স্লাইস', en: '8. Venetian Blinds Slice' },
      { id: 'pixel_dissolve', bn: '৯. পিক্সেল ভ্যানিশ / ডিজলভ', en: '9. Pixel Dissolve' },
      { id: 'rotate_all', bn: '★ অটো-রোটেট (সব ইফেক্ট ঘুরে ঘুরে)', en: '★ Auto-Rotate All Effects' },
    ];
    const bcGlowColors =
      broadcast.underGlowColors && broadcast.underGlowColors.length >= 2
        ? broadcast.underGlowColors
        : ['#f59e0b', '#10b981', '#06b6d4', '#ec4899'];

    const demoPreviewSlides: FloatingSlideItem[] = [
      {
        id: 'demo-ev-1',
        mediaType: 'event',
        url: '',
        title: EVENTS_90[60].titleBn,
        subtitle: EVENTS_90[60].subtitleBn,
        eventItem: EVENTS_90[60],
      },
      {
        id: 'demo-ev-2',
        mediaType: 'event',
        url: '',
        title: EVENTS_90[61].titleBn,
        subtitle: EVENTS_90[61].subtitleBn,
        eventItem: EVENTS_90[61],
      },
      {
        id: 'demo-ev-3',
        mediaType: 'event',
        url: '',
        title: EVENTS_90[0].titleBn,
        subtitle: EVENTS_90[0].subtitleBn,
        eventItem: EVENTS_90[0],
      },
    ];

    const filtered90Events = EVENTS_90.filter((ev) => {
      if (eventFilterCal !== 'all' && ev.calendar !== eventFilterCal) return false;
      const q = eventSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        ev.titleBn.toLowerCase().includes(q) ||
        ev.titleEn.toLowerCase().includes(q) ||
        ev.shariahLabelBn.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-amber-400">
              {lang === 'bn' ? 'ভাসমান কার্ড ব্রডকাস্ট, অ্যানিমেশন ও ৯০ ইভেন্ট' : 'Broadcast Studio, Transitions & 90 Events'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {lang === 'bn'
                ? `৯+১ ইফেক্ট, আন্ডার-গ্লো লাইট, ডিফল্ট লোগো/খালি মোড এবং বাংলা-ইংরেজি-আরবি অটো ইভেন্ট।`
                : `9+1 transitions, animated under-glow, blank/logo controls, and 90 scheduled events.`}
            </p>
          </div>
          <ToggleSwitch
            checked={broadcast.enabled}
            onChange={() => void publishGlobalBroadcast({ ...broadcast, enabled: !broadcast.enabled })}
          />
        </div>

        {/* Transition Animation Selector + Under-Glow + Live Preview Demo */}
        <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/25 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>{lang === 'bn' ? 'ব্যানার পরিবর্তন ইফেক্ট (৯টি অ্যানিমেশন + Rotate All)' : 'Banner Transition Effect (9+1)'}</span>
            </div>
            <button
              type="button"
              onClick={() => setTransitionDemoTick((t) => t + 1)}
              className="min-h-[34px] px-3 rounded-xl bg-amber-500 text-[#07111a] text-[11px] font-extrabold flex items-center gap-1 shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ইফেক্ট টেস্ট করুন' : 'Test Effect'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {transitionOptions.map((opt) => {
              const selected = (broadcast.transitionType || 'side_swipe') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void publishGlobalBroadcast({ ...broadcast, transitionType: opt.id })}
                  className={`min-h-[38px] px-3 rounded-xl border text-left text-[11px] font-bold transition-colors ${
                    selected
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-[#07111a] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {lang === 'bn' ? opt.bn : opt.en}
                </button>
              );
            })}
          </div>

          {/* Live Transition Preview */}
          <div className="pt-1">
            <FloatingBroadcastBanner
              broadcast={broadcast}
              siteConfig={siteConfig}
              brandLogo={brandLogo}
              lang={lang}
              dateOffsetDays={dateOffsetDays}
              hijriOffsetDays={hijriOffsetDays}
              previewSlides={demoPreviewSlides}
              manualTriggerTick={transitionDemoTick}
              onSelectEvent={(ev) => setPreviewEventModal(ev)}
            />
          </div>

          {/* Under-Glow Lighting Controls */}
          <div className="pt-2 border-t border-white/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">
                {lang === 'bn' ? 'ব্যানারের নিচে অ্যানিমেটেড মাল্টি-কালার গ্লো লাইট' : 'Animated Under-Glow Lighting'}
              </span>
              <ToggleSwitch
                checked={broadcast.underGlowEnabled !== false}
                onChange={() =>
                  void publishGlobalBroadcast({
                    ...broadcast,
                    underGlowEnabled: broadcast.underGlowEnabled === false,
                  })
                }
              />
            </div>

            {broadcast.underGlowEnabled !== false && (
              <div className="grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((idx) => (
                  <label
                    key={idx}
                    className="rounded-xl bg-[#07111a] border border-white/15 p-2 flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span className="text-[10px] text-slate-400">লাইট #{idx + 1}</span>
                    <input
                      type="color"
                      value={bcGlowColors[idx] || '#f59e0b'}
                      onChange={(e) => {
                        const next = [...bcGlowColors];
                        next[idx] = e.target.value;
                        setBroadcast((b) => ({ ...b, underGlowColors: next }));
                      }}
                      className="w-9 h-7 rounded bg-transparent border-0 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Empty State Control: Default Brand Logo vs Completely Blank */}
          <div className="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={async () => {
                const ok = await publishGlobalBroadcast({
                  ...broadcast,
                  enabled: true,
                  showDefaultLogoWhenEmpty: true,
                });
                if (ok) flashSaved(lang === 'bn' ? 'ফাঁকা অবস্থায় ডিফল্ট ব্র্যান্ড লোগো চালু হয়েছে!' : 'Default logo restored!');
              }}
              className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                broadcast.showDefaultLogoWhenEmpty !== false
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                  : 'bg-[#07111a] border-white/15 text-slate-300'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{lang === 'bn' ? 'ডিফল্ট লোগো দেখান (ফাঁকা থাকলে)' : 'Show Default Brand Logo'}</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                const ok = await publishGlobalBroadcast({
                  ...DEFAULT_BROADCAST,
                  ...broadcast,
                  enabled: true,
                  showDefaultLogoWhenEmpty: false,
                  title: '',
                  message: '',
                  imageUrl: '',
                  slides: [],
                });
                if (ok) flashSaved(lang === 'bn' ? 'সব ব্রডকাস্ট মুছে সম্পূর্ণ খালি করা হয়েছে!' : 'Broadcast cleared to blank!');
              }}
              className="min-h-[42px] px-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সব ব্রডকাস্ট মুছুন (সম্পূর্ণ খালি রাখুন)' : 'Delete Broadcast (Make Blank)'}</span>
            </button>
          </div>
        </div>

        {/* 90 Scheduled Events Toggle & Browser */}
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-100">
                {lang === 'bn' ? '৯০টি স্বয়ংক্রিয় দিবস ব্রডকাস্ট (বাংলা ৩০ + ইংরেজি ৩০ + আরবি ৩০)' : '90 Auto-Broadcast Calendar Events'}
              </div>
              <div className="text-[10px] text-slate-400">
                {lang === 'bn'
                  ? 'বাংলা/ইংরেজি রাত ১২টায় এবং আরবি দিবস মাগরিব থেকে ২৪ ঘণ্টার জন্য চালু হয়।'
                  : 'Bangla/English active 12AM-12AM; Hijri active Maghrib-to-Maghrib 24h.'}
              </div>
            </div>
            <ToggleSwitch
              checked={broadcast.autoEventsEnabled !== false}
              onChange={() =>
                void publishGlobalBroadcast({
                  ...broadcast,
                  autoEventsEnabled: broadcast.autoEventsEnabled === false,
                })
              }
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `সব (৯০)` },
                { id: 'bn', label: `বাংলা (৩০)` },
                { id: 'en', label: `ইংরেজি (৩০)` },
                { id: 'ar', label: `আরবি হিজরি (৩০)` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setEventFilterCal(f.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  eventFilterCal === f.id
                    ? 'bg-amber-500 text-[#07111a] border-amber-500'
                    : 'bg-[#07111a] text-slate-300 border-white/10'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={eventSearch}
            onChange={(e) => setEventSearch(e.target.value)}
            placeholder={lang === 'bn' ? '৯০টি ইভেন্ট থেকে খুঁজুন (যেমন: ঈদ, রমজান, বৈশাখ)...' : 'Search 90 events...'}
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />

          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {filtered90Events.slice(0, 30).map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setPreviewEventModal(ev)}
                className="w-full text-left rounded-xl bg-[#07111a] border border-white/10 hover:border-amber-400/50 px-3 py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 truncate">{ev.titleBn}</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {ev.calendar.toUpperCase()} · {ev.month}/{ev.day} · {ev.shariahLabelBn}
                  </div>
                </div>
                <Eye className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        <StorageDestinationPicker />

        {/* Add Floating Photo / Video Slide (Auto 1280x720 16:9 Framing, 7-Day Auto Expiry) */}
        <form onSubmit={handleAddBroadcastSlide} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-200">
            {lang === 'bn' ? 'নতুন ফটো বা ভিডিও স্লাইড যোগ করুন (মেয়াদ: ৭ দিন)' : 'Add Floating Photo/Video Slide (7-Day Auto-Expiry)'}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setBSlideType('image');
                clearBroadcastMediaDraft();
              }}
              className={`min-h-[40px] rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 ${
                bSlideType === 'image'
                  ? 'bg-amber-500 text-[#07111a] border-amber-500'
                  : 'bg-[#07111a] text-slate-300 border-white/10'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>{lang === 'bn' ? 'ফটো (ছবি)' : 'Photo'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBSlideType('video');
                clearBroadcastMediaDraft();
              }}
              className={`min-h-[40px] rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 ${
                bSlideType === 'video'
                  ? 'bg-amber-500 text-[#07111a] border-amber-500'
                  : 'bg-[#07111a] text-slate-300 border-white/10'
              }`}
            >
              <Video className="w-4 h-4" />
              <span>{lang === 'bn' ? 'ভিডিও' : 'Video'}</span>
            </button>
          </div>

          <input
            type="text"
            value={bSlideTitle}
            onChange={(e) => setBSlideTitle(e.target.value)}
            placeholder={lang === 'bn' ? 'স্লাইডের শিরোনাম (ঐচ্ছিক — খালি রাখলে কোনো লেখা দেখাবে না)' : 'Slide Title (optional — leave blank for clean media)'}
            className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <input
            type="text"
            value={bSlideMsg}
            onChange={(e) => setBSlideMsg(e.target.value)}
            placeholder={lang === 'bn' ? 'সংক্ষিপ্ত বার্তা (ঐচ্ছিক)' : 'Short subtitle (optional)'}
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <input
            type="url"
            value={bSlideUrl}
            onChange={(e) => setBSlideUrl(e.target.value)}
            placeholder={bSlideType === 'video' ? 'MP4 Video URL (সকল ডিভাইসের জন্য)' : 'Image URL (সকল ডিভাইসের জন্য)'}
            className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <input
            type="url"
            value={bSlideLinkUrl}
            onChange={(e) => setBSlideLinkUrl(e.target.value)}
            placeholder={lang === 'bn' ? 'ট্যাপ করলে খোলার লিংক (ঐচ্ছিক URL)' : 'Tap Target URL (Optional)'}
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />

          <label className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-2 text-xs text-amber-300 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>
              {bSlideBusy
                ? lang === 'bn'
                  ? 'ব্যানার সাইজে (1280×720) ক্রপ হচ্ছে...'
                  : 'Auto-cropping to 1280×720 banner...'
                : bSlideFile
                  ? `${bSlideFile.name}`
                  : bSlideType === 'video'
                    ? lang === 'bn'
                      ? 'গ্যালারি থেকে ভিডিও দিন (অটো ১৬:৯ ব্যানার ফিট)'
                      : 'Pick Video (Auto 16:9 Banner Fit)'
                    : lang === 'bn'
                      ? 'গ্যালারি থেকে ছবি দিন (অটো ১২৮০×৭২০ ব্যানার ক্রপ)'
                      : 'Pick Photo (Auto 1280×720 Banner Crop)'}
            </span>
            <input
              type="file"
              accept={bSlideType === 'video' ? 'video/*' : 'image/*'}
              onChange={(e) => void handleBroadcastFilePick(e)}
              className="hidden"
            />
          </label>

          {liveBannerPreviewSrc && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-emerald-300 font-semibold">
                <span>
                  {lang === 'bn'
                    ? `ব্যানার লাইভ প্রিভিউ (${BROADCAST_BANNER_WIDTH}×${BROADCAST_BANNER_HEIGHT} · অটো ১৬:৯ ফ্রেম)`
                    : `Live Banner Preview (${BROADCAST_BANNER_WIDTH}×${BROADCAST_BANNER_HEIGHT} · Auto 16:9 Fit)`}
                </span>
                {bSlideVideoMeta && (
                  <span className="text-[10px] text-slate-400">
                    {bSlideVideoMeta.width}×{bSlideVideoMeta.height}
                    {bSlideVideoMeta.durationSec > 0 ? ` · ${bSlideVideoMeta.durationSec}s` : ''}
                  </span>
                )}
              </div>
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-amber-500/35 bg-[#07111a]">
                {bSlideType === 'video' ? (
                  (() => {
                    const isNonWideVideo =
                      !!bSlideVideoMeta &&
                      bSlideVideoMeta.height > 0 &&
                      Math.abs(bSlideVideoMeta.width / bSlideVideoMeta.height - 16 / 9) > 0.14;
                    return isNonWideVideo ? (
                      <>
                        <video
                          src={liveBannerPreviewSrc}
                          muted
                          autoPlay
                          loop
                          playsInline
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover blur-2xl scale-125 brightness-50 pointer-events-none"
                        />
                        <video
                          src={liveBannerPreviewSrc}
                          muted
                          autoPlay
                          loop
                          playsInline
                          className="relative z-10 w-full h-full object-contain object-center block"
                        />
                      </>
                    ) : (
                      <video
                        src={liveBannerPreviewSrc}
                        muted
                        autoPlay
                        loop
                        playsInline
                        className="w-full h-full object-cover object-center block"
                      />
                    );
                  })()
                ) : (
                  <img
                    src={liveBannerPreviewSrc}
                    alt="Broadcast Banner Preview"
                    className="w-full h-full object-cover object-center block"
                  />
                )}
                {bSlideTitle.trim() && (
                  <div className="absolute z-20 inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/80 to-transparent">
                    <div className="text-xs font-bold text-white truncate">{bSlideTitle.trim()}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {bSlideType === 'video' && (
            <div className="flex items-center justify-between rounded-xl bg-[#07111a] border border-white/10 px-3 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                {bSlideSound ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
                <span>{bSlideSound ? (lang === 'bn' ? 'সাউন্ডসহ ভিডিও চলবে' : 'Play With Sound') : lang === 'bn' ? 'নীরব / মিউট ভিডিও' : 'Muted / Silent Video'}</span>
              </div>
              <ToggleSwitch checked={bSlideSound} onChange={() => setBSlideSound((s) => !s)} />
            </div>
          )}

          <button
            type="submit"
            disabled={bSlideBusy}
            className="w-full min-h-[44px] rounded-xl bg-amber-500 disabled:opacity-60 text-[#07111a] text-xs font-bold"
          >
            {lang === 'bn' ? 'ব্যানারে যুক্ত করে লাইভ করুন (৭ দিন মেয়াদ)' : 'Publish Banner Slide (7 Days)'}
          </button>
          {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}

          {activeSlides.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-[11px] font-bold text-amber-300">
                {lang === 'bn' ? `সক্রিয় ভাসমান স্লাইড (${activeSlides.length}টি)` : `Active Slides (${activeSlides.length})`}
              </div>
              {activeSlides.map((s) => {
                const daysLeft = Math.max(1, Math.ceil((s.expiresAt - Date.now()) / (24 * 60 * 60 * 1000)));
                return (
                  <div key={s.id} className="rounded-xl bg-[#07111a] border border-white/10 p-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        [{s.mediaType === 'video' ? 'ভিডিও' : 'ছবি'}]{' '}
                        {s.title || (lang === 'bn' ? '(শিরোনামহীন মিডিয়া)' : '(Untitled Media)')}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {s.mediaType === 'video' ? (s.withSound ? 'সাউন্ড চালু · ' : 'নীরব · ') : ''}
                        {daysLeft} দিন বাকি
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {s.mediaType === 'video' && (
                        <button
                          type="button"
                          onClick={() =>
                            void publishGlobalBroadcast({
                              ...broadcast,
                              slides: (broadcast.slides || []).map((x) =>
                                x.id === s.id ? { ...x, withSound: !x.withSound } : x
                              ),
                            })
                          }
                          className={`p-1.5 rounded-lg border ${
                            s.withSound
                              ? 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10'
                              : 'border-white/10 text-slate-400 bg-white/5'
                          }`}
                          title={lang === 'bn' ? 'সাউন্ড অন/অফ' : 'Toggle Sound'}
                        >
                          {s.withSound ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void publishGlobalBroadcast({
                            ...broadcast,
                            slides: (broadcast.slides || []).filter((x) => x.id !== s.id),
                          })
                        }
                        className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </form>

        <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/25 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-emerald-300">
              {lang === 'bn' ? 'সাপোর্ট টিম (টেলিগ্রাম ও হোয়াটসঅ্যাপ পরিবর্তন)' : 'Support Desk (Telegram & WhatsApp)'}
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!requireVerifiedAdmin()) return;
                const ok = await saveGlobalConfigNow({ supportConfig });
                if (ok) flashSaved(lang === 'bn' ? 'সাপোর্ট লিংক ক্লাউডে সেভ হয়েছে!' : 'Support links saved!');
              }}
              className="min-h-[34px] px-3 rounded-xl bg-emerald-500 text-[#07111a] text-[11px] font-bold flex items-center gap-1 shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'সাপোর্ট লিংক সেভ করুন' : 'Save Support'}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                {lang === 'bn' ? 'Telegram ইউজারনেম' : 'Telegram Username'}
              </label>
              <input
                type="text"
                value={supportConfig.telegramUsername}
                onChange={(e) => setSupportConfig((s) => ({ ...s, telegramUsername: e.target.value }))}
                placeholder="HadiSupport"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                {lang === 'bn' ? 'WhatsApp নাম্বার (দেশের কোড সহ)' : 'WhatsApp Number'}
              </label>
              <input
                type="text"
                value={supportConfig.whatsappNumber}
                onChange={(e) => setSupportConfig((s) => ({ ...s, whatsappNumber: e.target.value }))}
                placeholder="+8801700000000"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-200">{lang === 'bn' ? 'গ্লোবাল ব্রডকাস্ট বার্তা ও ব্যানার (সবার ফোনে দেখাবে)' : 'Global Broadcast Notice & Banner'}</div>
          <input
            type="text"
            value={broadcast.title}
            onChange={(e) => setBroadcast((b) => ({ ...b, title: e.target.value }))}
            placeholder={lang === 'bn' ? 'ব্রডকাস্ট শিরোনাম' : 'Banner Title'}
            className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <textarea
            rows={3}
            value={broadcast.message}
            onChange={(e) => setBroadcast((b) => ({ ...b, message: e.target.value }))}
            placeholder={lang === 'bn' ? 'সব ইউজারদের জন্য ঘোষণা / বার্তা লিখুন...' : 'Announcement Message for all users...'}
            className="w-full p-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={broadcast.imageUrl}
              onChange={(e) => setBroadcast((b) => ({ ...b, imageUrl: e.target.value }))}
              placeholder="Banner Image URL (ঐচ্ছিক)"
              className="col-span-2 min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
            />
            <label className="min-h-[42px] px-2 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-1 text-[11px] text-amber-300 cursor-pointer">
              <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{lang === 'bn' ? 'ব্যানার ছবি (16:9)' : 'Auto-Crop 16:9'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (!requireVerifiedAdmin()) return;
                  setBSlideBusy(true);
                  try {
                    const formatted = await formatBroadcastImageToBanner(f);
                    let finalImgUrl = formatted.dataUrl;
                    try {
                      const res = await uploadToActiveStorage(formatted.file, 'broadcast');
                      finalImgUrl = res.url;
                    } catch {
                      // Use exact 1280x720 compressed JPEG fallback
                    }
                    setBroadcast((b) => ({ ...b, imageUrl: finalImgUrl }));
                    flashSaved(
                      lang === 'bn'
                        ? `ছবি স্বয়ংক্রিয়ভাবে ${BROADCAST_BANNER_WIDTH}×${BROADCAST_BANNER_HEIGHT} ব্যানারে ফিট হয়েছে!`
                        : `Auto-cropped to ${BROADCAST_BANNER_WIDTH}×${BROADCAST_BANNER_HEIGHT} banner!`
                    );
                  } catch {
                    setCloudErr(lang === 'bn' ? 'ছবিটি প্রসেস করা যায়নি।' : 'Could not process image.');
                  } finally {
                    setBSlideBusy(false);
                  }
                }}
                className="hidden"
              />
            </label>
          </div>
          {broadcast.imageUrl && (
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-amber-500/30 bg-[#07111a]">
              <img
                src={broadcast.imageUrl}
                alt="Global Banner Preview"
                className="w-full h-full object-cover object-center block"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={async () => {
                if (!requireVerifiedAdmin()) return;
                const stamped = {
                  ...broadcast,
                  enabled: true,
                  updatedAt: Date.now(),
                };
                setBroadcast(stamped);
                const ok = await saveGlobalConfigNow({ broadcast: stamped, supportConfig });
                flashSaved(
                  ok
                    ? lang === 'bn'
                      ? 'ব্রডকাস্ট ও সাপোর্ট লিংক সবার ফোনে পাবলিশ হয়েছে!'
                      : 'Global broadcast & support published!'
                    : lang === 'bn'
                      ? 'ক্লাউডে পাঠাতে উপরে Google Sync চালু করুন'
                      : 'Sign in with Google Sync above to publish!'
                );
              }}
              className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Megaphone className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সবার ফোনে পাবলিশ করুন' : 'Publish Globally'}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const ok = await publishGlobalBroadcast({
                  ...broadcast,
                  enabled: false,
                  title: '',
                  message: '',
                  imageUrl: '',
                  slides: [],
                });
                flashSaved(ok ? (lang === 'bn' ? 'সব ব্রডকাস্ট মুছে ফেলা হয়েছে!' : 'Broadcast cleared!') : '');
              }}
              className="min-h-[44px] rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>{lang === 'bn' ? 'ব্রডকাস্ট মুছুন' : 'Clear Broadcast'}</span>
            </button>
          </div>
          {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!nTitle.trim() || !nBody.trim()) return;
            if (!requireVerifiedAdmin()) return;
            const newNotif = { id: `n-${Date.now()}`, title: nTitle.trim(), body: nBody.trim(), time: 'এখনই', read: false };
            const ok = await saveCatalogItemCloud('notifications', newNotif);
            if (!ok) return;
            setNTitle('');
            setNBody('');
            flashSaved(lang === 'bn' ? 'নোটিফিকেশন সবার জন্য পাবলিশ হয়েছে!' : 'Notification sent!');
          }}
          className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5"
        >
          <div className="text-xs font-bold text-slate-200">{lang === 'bn' ? 'নতুন নোটিফিকেশন পাঠান' : 'Push Notification'}</div>
          <input type="text" required value={nTitle} onChange={(e) => setNTitle(e.target.value)} placeholder="Notification Title" className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <input type="text" required value={nBody} onChange={(e) => setNBody(e.target.value)} placeholder="Notification Body" className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold">
            {lang === 'bn' ? 'নোটিফিকেশন যোগ করুন' : 'Send Notification'}
          </button>
          <div className="space-y-1.5 pt-2">
            {notifications.map((n) => (
              <div key={n.id} className="flex items-center justify-between text-xs bg-[#07111a] rounded-xl px-3 py-2">
                <span className="truncate text-slate-200">{n.title}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (!requireVerifiedAdmin()) return;
                    setNotifications((p) => p.filter((x) => x.id !== n.id));
                  }}
                  className="text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </form>

        <EventShariahModal event={previewEventModal} lang={lang} onClose={() => setPreviewEventModal(null)} />
      </div>
    );
  }

  // Sub-section: Google AdSense & Adsterra Ad Manager (Granular ON/OFF Toggles)
  if (adminSubSection === 'adsterra') {
    const adFields: { key: 'nativeBanner' | 'socialBar' | 'popunder' | 'interstitial'; label: string }[] = [
      { key: 'nativeBanner', label: 'Native / In-Feed Ad Unit' },
      { key: 'socialBar', label: 'Social Bar / Anchor Script' },
      { key: 'popunder', label: 'Popunder Script' },
      { key: 'interstitial', label: 'Interstitial Ad Code' },
    ];
    const autoAds = adsterra.adsenseAuto || DEFAULT_ADSTERRA.adsenseAuto!;
    const topTicker = adsterra.topTicker || { enabled: false, text: '', linkUrl: '' };
    const preRoll = adsterra.preRoll || {
      enabled: false,
      countdownSeconds: 3,
      directLinkUrl: '',
      adTitle: '',
      adCode: '',
    };

    const persistAdConfigNow = async (nextAd: typeof adsterra, msgBn: string, msgEn: string) => {
      setAdsterra(nextAd);
      if (!requireVerifiedAdmin()) return;
      const ok = await saveGlobalConfigNow({ adsterra: nextAd });
      if (ok) flashSaved(lang === 'bn' ? msgBn : msgEn);
    };

    return (
      <div className="space-y-4">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-amber-400">
              {lang === 'bn' ? 'AdSense & Adsterra অ্যাড ম্যানেজার' : 'AdSense & Adsterra Ad Manager'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {lang === 'bn'
                ? 'চালু করলে সব ইউজারের জন্য অ্যাড লাইভ হবে; যেকোনো অ্যাড OFF করলে সম্পূর্ণ হাইড থাকবে।'
                : 'Master switch + individual toggles synced in real time to Firebase.'}
            </p>
          </div>
          <ToggleSwitch
            checked={adsterra.masterEnabled}
            onChange={() =>
              void persistAdConfigNow(
                { ...adsterra, masterEnabled: !adsterra.masterEnabled },
                !adsterra.masterEnabled ? 'ইউজার অ্যাড চালু ও ক্লাউডে সেভ হয়েছে!' : 'ইউজার অ্যাড বন্ধ ও ক্লাউডে সেভ হয়েছে!',
                !adsterra.masterEnabled ? 'User Ads Enabled & Saved!' : 'User Ads Paused & Saved!'
              )
            }
          />
        </div>

        <div className="space-y-3">
          {/* 1) Top Scroller / Ticker Bar Ad */}
          <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-amber-300">
                  {lang === 'bn' ? '১) টপ স্ক্রলার / টিকার বার অ্যাড (Top Ticker)' : '1) Top Scroller / Ticker Bar Ad'}
                </span>
                <p className="text-[10px] text-slate-400">
                  {lang === 'bn'
                    ? 'ওয়েবসাইটের একদম উপরে স্ক্রলিং বিজ্ঞাপন বার; OFF থাকলে একদম হাইড থাকবে।'
                    : 'Scrolling ticker bar at top of app; completely hidden when OFF.'}
                </p>
              </div>
              <ToggleSwitch
                checked={topTicker.enabled}
                onChange={() =>
                  void persistAdConfigNow(
                    { ...adsterra, topTicker: { ...topTicker, enabled: !topTicker.enabled } },
                    !topTicker.enabled ? 'টপ টিকার অ্যাড চালু হয়েছে!' : 'টপ টিকার অ্যাড বন্ধ হয়েছে!',
                    !topTicker.enabled ? 'Top Ticker Enabled!' : 'Top Ticker Paused!'
                  )
                }
              />
            </div>
            <input
              type="text"
              value={topTicker.text}
              onChange={(e) =>
                setAdsterra((a) => ({
                  ...a,
                  topTicker: { ...(a.topTicker || topTicker), text: e.target.value },
                }))
              }
              placeholder={lang === 'bn' ? 'স্ক্রলিং বিজ্ঞাপন টেক্সট লিখুন...' : 'Scrolling ticker ad message...'}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-slate-200"
            />
            <input
              type="url"
              value={topTicker.linkUrl || ''}
              onChange={(e) =>
                setAdsterra((a) => ({
                  ...a,
                  topTicker: { ...(a.topTicker || topTicker), linkUrl: e.target.value },
                }))
              }
              placeholder={lang === 'bn' ? 'ক্লিক লিংক URL (ঐচ্ছিক, https://...)' : 'Optional click URL (https://...)'}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-slate-200"
            />
            <textarea
              rows={2}
              value={topTicker.code || ''}
              onChange={(e) =>
                setAdsterra((a) => ({
                  ...a,
                  topTicker: { ...(a.topTicker || topTicker), code: e.target.value },
                }))
              }
              placeholder={
                lang === 'bn'
                  ? 'অথবা উপরের জন্য AdSense / Adsterra Banner HTML/JS কোড পেস্ট করুন (ঐচ্ছিক)...'
                  : 'Or paste Top Bar AdSense / Adsterra HTML/JS ad code (optional)...'
              }
              className="w-full p-2.5 rounded-xl bg-[#07111a] border border-white/15 text-[11px] font-mono-num text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* 2) Banner Ad (Supports Image+Link OR HTML/Script) */}
          <div className="rounded-2xl bg-[#0c1a26] border border-sky-500/30 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-sky-300">
                  {lang === 'bn' ? '২) ব্যানার অ্যাড (Banner Ad — Image / HTML)' : '2) Banner Ad (Image / HTML Script)'}
                </span>
                <p className="text-[10px] text-slate-400">
                  {lang === 'bn'
                    ? 'ব্যানার ছবি + লিংক অথবা Adsterra/AdSense HTML স্ক্রিপ্ট ব্যবহার করুন।'
                    : 'Supports responsive Banner Image + Link or HTML/JS ad unit code.'}
                </p>
              </div>
              <ToggleSwitch
                checked={adsterra.banner.enabled}
                onChange={() =>
                  void persistAdConfigNow(
                    { ...adsterra, banner: { ...adsterra.banner, enabled: !adsterra.banner.enabled } },
                    !adsterra.banner.enabled ? 'ব্যানার অ্যাড চালু হয়েছে!' : 'ব্যানার অ্যাড বন্ধ হয়েছে!',
                    !adsterra.banner.enabled ? 'Banner Ad Enabled!' : 'Banner Ad Paused!'
                  )
                }
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="url"
                value={adsterra.banner.imageUrl || ''}
                onChange={(e) =>
                  setAdsterra((a) => ({ ...a, banner: { ...a.banner, imageUrl: e.target.value } }))
                }
                placeholder={lang === 'bn' ? 'ব্যানার ইমেজ URL (ঐচ্ছিক)' : 'Banner Image URL (optional)'}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-slate-200"
              />
              <input
                type="url"
                value={adsterra.banner.linkUrl || ''}
                onChange={(e) =>
                  setAdsterra((a) => ({ ...a, banner: { ...a.banner, linkUrl: e.target.value } }))
                }
                placeholder={lang === 'bn' ? 'ব্যানার ক্লিক লিংক URL (ঐচ্ছিক)' : 'Banner Target Link URL (optional)'}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-slate-200"
              />
            </div>
            <textarea
              rows={3}
              value={adsterra.banner.code}
              onChange={(e) =>
                setAdsterra((a) => ({ ...a, banner: { ...a.banner, code: e.target.value } }))
              }
              placeholder="Paste AdSense / Adsterra Banner HTML/JS code here (optional if using Image URL)..."
              className="w-full p-2.5 rounded-xl bg-[#07111a] border border-white/15 text-[11px] font-mono-num text-slate-200 focus:outline-none focus:border-sky-400"
            />
          </div>

          {/* 3) Pre-Roll Video Ad (Countdown + Direct Link before Video Playback) */}
          <div className="rounded-2xl bg-[#0c1a26] border border-rose-500/30 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-rose-300">
                  {lang === 'bn' ? '৩) প্রি-রোল ভিডিও অ্যাড (Pre-Roll Ad)' : '3) Pre-Roll Video Ad'}
                </span>
                <p className="text-[10px] text-slate-400">
                  {lang === 'bn'
                    ? 'মুভি/ড্রামা প্লে হওয়ার আগে কাউন্টডাউন + Adsterra Direct Link দেখাবে।'
                    : 'Displays countdown + Direct Link sponsor screen before video playback starts.'}
                </p>
              </div>
              <ToggleSwitch
                checked={preRoll.enabled}
                onChange={() =>
                  void persistAdConfigNow(
                    { ...adsterra, preRoll: { ...preRoll, enabled: !preRoll.enabled } },
                    !preRoll.enabled ? 'প্রি-রোল ভিডিও অ্যাড চালু হয়েছে!' : 'প্রি-রোল ভিডিও অ্যাড বন্ধ হয়েছে!',
                    !preRoll.enabled ? 'Pre-Roll Video Ad Enabled!' : 'Pre-Roll Video Ad Paused!'
                  )
                }
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400">
                  {lang === 'bn' ? 'কাউন্টডাউন (সেকেন্ড)' : 'Countdown (sec)'}
                </label>
                <SmartNumberInput
                  min={1}
                  max={30}
                  defaultDisplayZero
                  value={preRoll.countdownSeconds}
                  onValueChange={(_, num) =>
                    setAdsterra((a) => ({
                      ...a,
                      preRoll: {
                        ...(a.preRoll || preRoll),
                        countdownSeconds: Math.max(1, Math.min(30, num || 3)),
                      },
                    }))
                  }
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[10px] text-slate-400">
                  {lang === 'bn' ? 'Adsterra Direct Link URL' : 'Adsterra Direct Link URL'}
                </label>
                <input
                  type="url"
                  value={preRoll.directLinkUrl}
                  onChange={(e) =>
                    setAdsterra((a) => ({
                      ...a,
                      preRoll: { ...(a.preRoll || preRoll), directLinkUrl: e.target.value },
                    }))
                  }
                  placeholder="https://..."
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-slate-200"
                />
              </div>
            </div>
            <input
              type="text"
              value={preRoll.adTitle || ''}
              onChange={(e) =>
                setAdsterra((a) => ({
                  ...a,
                  preRoll: { ...(a.preRoll || preRoll), adTitle: e.target.value },
                }))
              }
              placeholder={lang === 'bn' ? 'প্রি-রোল টাইটেল / মেসেজ (ঐচ্ছিক)' : 'Pre-roll title/message (optional)'}
              className="w-full min-h-[38px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-slate-200"
            />
            <textarea
              rows={2}
              value={preRoll.adCode || ''}
              onChange={(e) =>
                setAdsterra((a) => ({
                  ...a,
                  preRoll: { ...(a.preRoll || preRoll), adCode: e.target.value },
                }))
              }
              placeholder="Optional HTML/JS ad code inside Pre-Roll box..."
              className="w-full p-2.5 rounded-xl bg-[#07111a] border border-white/15 text-[11px] font-mono-num text-slate-200"
            />
          </div>

          {/* Google AdSense Auto-Ads / Head Verification Script */}
          <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/30 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-300">
                  {lang === 'bn' ? 'Google AdSense Auto-Ads / Head স্ক্রিপ্ট' : 'Google AdSense Auto-Ads / Head Script'}
                </span>
                <p className="text-[10px] text-slate-400">
                  {lang === 'bn'
                    ? 'আপনার <script async src="https://pagead2.googlesyndication.com/..."></script> কোডটি এখানে পেস্ট করুন।'
                    : 'Paste your Google AdSense publisher verification / Auto Ads script tag here.'}
                </p>
              </div>
              <ToggleSwitch
                checked={autoAds.enabled}
                onChange={() =>
                  void persistAdConfigNow(
                    { ...adsterra, adsenseAuto: { ...autoAds, enabled: !autoAds.enabled } },
                    'AdSense Auto-Ads স্টেট ক্লাউডে সেভ হয়েছে!',
                    'AdSense Auto-Ads status saved!'
                  )
                }
              />
            </div>
            <textarea
              rows={3}
              value={autoAds.code}
              onChange={(e) =>
                setAdsterra((a) => ({
                  ...a,
                  adsenseAuto: { ...(a.adsenseAuto || { enabled: true, code: '' }), code: e.target.value },
                }))
              }
              placeholder='<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-..." crossorigin="anonymous"></script>'
              className="w-full p-2.5 rounded-xl bg-[#07111a] border border-white/15 text-[11px] font-mono-num text-slate-200 focus:outline-none focus:border-emerald-400"
            />
          </div>

          {adFields.map(({ key, label }) => {
            const slot = adsterra[key];
            return (
              <div key={key} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-100">{label}</span>
                  <ToggleSwitch
                    checked={slot.enabled}
                    onChange={() =>
                      void persistAdConfigNow(
                        { ...adsterra, [key]: { ...adsterra[key], enabled: !adsterra[key].enabled } },
                        `${label} ক্লাউডে আপডেট হয়েছে!`,
                        `${label} saved!`
                      )
                    }
                  />
                </div>
                <textarea
                  rows={3}
                  value={slot.code}
                  onChange={(e) =>
                    setAdsterra((a) => ({ ...a, [key]: { ...a[key], code: e.target.value } }))
                  }
                  placeholder={`Paste AdSense / Adsterra ${label} HTML/JS script here...`}
                  className="w-full p-2.5 rounded-xl bg-[#07111a] border border-white/15 text-[11px] font-mono-num text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>
            );
          })}

          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-100">Direct Link URL</span>
              <ToggleSwitch
                checked={adsterra.directLink.enabled}
                onChange={() =>
                  void persistAdConfigNow(
                    { ...adsterra, directLink: { ...adsterra.directLink, enabled: !adsterra.directLink.enabled } },
                    'Direct Link স্টেট ক্লাউডে সেভ হয়েছে!',
                    'Direct Link status saved!'
                  )
                }
              />
            </div>
            <input
              type="url"
              value={adsterra.directLink.url}
              onChange={(e) =>
                setAdsterra((a) => ({ ...a, directLink: { ...a.directLink, url: e.target.value } }))
              }
              placeholder="https://..."
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-slate-200"
            />
          </div>

          <button
            type="button"
            onClick={async () => {
              if (!requireVerifiedAdmin()) return;
              const ok = await saveGlobalConfigNow({ adsterra });
              if (ok) {
                flashSaved(
                  lang === 'bn'
                    ? 'সব AdSense & Adsterra সেটিংস স্থায়ীভাবে ক্লাউডে সেভ হয়েছে!'
                    : 'All AdSense & Adsterra Settings Saved Permanently!'
                );
              }
            }}
            className="w-full min-h-[46px] rounded-xl bg-amber-500 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>{lang === 'bn' ? 'সব AdSense & Adsterra সেটিংস সেভ করুন' : 'Save AdSense & Adsterra Config'}</span>
          </button>
          {savingMsg && <p className="text-xs text-emerald-400 text-center">{savingMsg}</p>}
        </div>
      </div>
    );
  }

  // Sub-section: All 17 Tools Visibility Toggles
  if (adminSubSection === 'tools_visibility') {
    return (
      <div className="space-y-3">
        <CloudSyncBar />
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4">
          <h2 className="text-base font-bold text-amber-400">
            {lang === 'bn' ? 'সব ১৭টি টুলস অন/অফ নিয়ন্ত্রণ' : 'All 17 Tools Visibility Control'}
          </h2>
        </div>
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 divide-y divide-white/10">
          {ALL_TOOL_LIST.map((t) => (
            <div key={t.id} className="flex items-center justify-between px-4 py-3">
              <span className="text-xs font-bold text-slate-100">{lang === 'bn' ? t.bn : t.en}</span>
              <ToggleSwitch checked={enabledTools[t.id]} onChange={() => void toggleToolEnabled(t.id)} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Sub-section: Cloudflare Pages Free Hosting ZIP & Full GitHub Source ZIP
  if (adminSubSection === 'hosting') {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/35 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-emerald-400">
                {lang === 'bn' ? 'Cloudflare Pages এবং GitHub সোর্স ZIP' : 'Cloudflare Pages & GitHub Source ZIP'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {lang === 'bn'
                  ? 'সরাসরি লাইভ করার Cloudflare Build ZIP অথবা GitHub-এ তোলার ফুল সোর্স কোড ZIP ডাউনলোড করুন।'
                  : 'Download static production build for Cloudflare Pages or full source code for GitHub.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href="/hadi-assistant-cloudflare-pages.zip"
              download="hadi-assistant-cloudflare-pages.zip"
              className="w-full min-h-[48px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07111a] text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'bn'
                  ? 'Cloudflare Build ZIP (৪ ফাইল)'
                  : 'Cloudflare Build ZIP'}
              </span>
            </a>

            <a
              href="/hadi-assistant-github-source.zip"
              download="hadi-assistant-github-source.zip"
              className="w-full min-h-[48px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'bn'
                  ? 'GitHub Full Source ZIP'
                  : 'GitHub Full Source ZIP'}
              </span>
            </a>
          </div>

          <div className="rounded-xl bg-[#07111a] border border-white/10 p-3.5 space-y-2 text-xs text-slate-300 leading-relaxed">
            <div className="font-bold text-amber-400">
              {lang === 'bn' ? 'Cloudflare Pages-এ ফ্রি হোস্ট করার নিয়ম:' : 'How to deploy on Cloudflare Pages:'}
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[11px]">
              <li>উপরের <strong>Cloudflare Build ZIP</strong> বাটন থেকে <code className="text-amber-300">hadi-assistant-cloudflare-pages.zip</code> ডাউনলোড করুন।</li>
              <li><strong>dash.cloudflare.com</strong>-এ লগইন করে <strong>Workers &amp; Pages</strong> &rarr; <strong>Create</strong> &rarr; <strong>Pages</strong> &rarr; <strong>Upload assets</strong>-এ যান।</li>
              <li>ZIP ফাইলটি ড্র্যাগ করে আপলোড করুন এবং <strong>Deploy site</strong> চাপুন!</li>
              <li>আর GitHub-এ প্রোজেক্ট রাখতে চাইলে <strong>GitHub Full Source ZIP</strong> আনজিপ করে রিপোজিটরিতে পুশ করুন (<code className="text-emerald-300">npm install &amp;&amp; npm run build</code> &rarr; Output dir: <code className="text-emerald-300">dist</code>)।</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  // Main Admin Control Center Menu
  const menuCards = [
    { id: 'storage', icon: HardDrive, bn: 'স্টোরেজ সেটিংস (Drive & R2)', en: 'Storage Settings (Drive & R2)', desc: 'একাধিক Gmail ড্রাইভ, R2 (10GB) এবং রিয়েল-টাইম কোটা' },
    { id: 'customizer', icon: Sliders, bn: 'ওয়েবসাইট কাস্টমাইজেশন', en: 'Website Customizer', desc: 'রং, থিম, হিজরি/বাংলা কালার, ফন্ট ও লেআউট পরিবর্তন' },
    { id: 'hosting', icon: Cloud, bn: 'Cloudflare ফ্রি হোস্টিং ZIP', en: 'Cloudflare Hosting ZIP', desc: 'হোস্টিংয়ের জন্য ফাইনাল ZIP ফাইল ডাউনলোড ও গাইড' },
    { id: 'adsterra', icon: Crown, bn: 'AdSense & Adsterra অ্যাড ম্যানেজার', en: 'AdSense & Adsterra Ad Manager', desc: 'সবুজ বাতি = অ্যাড চালু, লাল বাতি = অ্যাড বন্ধ' },
    { id: 'users', icon: Users, bn: 'ইউজার UID ও ব্লক কন্ট্রোল', en: 'User UIDs & Block Control', desc: 'মোট ইউজার সংখ্যা ও শুধুমাত্র ব্লক/আনব্লক' },
    { id: 'payments', icon: CreditCard, bn: 'পেমেন্ট মেথড ও লোগো', en: 'Payment Methods & Logos', desc: 'বিকাশ, নগদ, রকেট, বাইনান্স, উপায় পরিবর্তন/যুক্ত' },
    { id: 'branding', icon: Palette, bn: 'অ্যাপ লোগো ও স্প্ল্যাশ', en: 'App Logo & Splash', desc: 'প্রিমিয়াম লোগো প্রিসেট বা কাস্টম লোগো' },
    { id: 'services', icon: Shield, bn: 'প্রিমিয়াম, VPN, Proxy ও অর্ডার', en: 'Premium, VPN, Proxy & Orders', desc: 'থাম্বনেইল, মেয়াদ দাম, TrxID ও অর্ডার এপ্রুভাল' },
    { id: 'broadcast', icon: Megaphone, bn: 'ব্রডকাস্ট, সাপোর্ট ও অ্যালার্ট', en: 'Broadcast & Support Links', desc: 'টেলিগ্রাম/হোয়াটসঅ্যাপ, ব্যানার ও নোটিফিকেশন' },
    { id: 'drama', icon: Film, bn: 'ড্রামা ও মুভি আপলোড', en: 'Drama & Movies Upload', desc: 'থাম্বনেইল ও এপিসোড লিস্টসহ ভিডিও যোগ' },
    { id: 'books', icon: BookOpen, bn: 'বুক লাইব্রেরি (PDF/সোয়াইপ)', en: 'Book Library', desc: 'টেক্সট বই ও PDF আপলোড' },
    { id: 'docs', icon: Package, bn: 'ডকুমেন্ট ও অ্যাপস', en: 'Docs & Apps', desc: 'থাম্বনেইলসহ ফ্রি/পেইড ডকুমেন্ট ও অ্যাপস' },
    { id: 'photo_edit', icon: ImageIcon, bn: 'ছবি এডিট ম্যানেজার', en: 'Photo Edit Manager', desc: 'নতুন ছবি ও এডিট প্রম্পট যোগ/ডিলিট' },
    { id: 'ai_prompts', icon: Bot, bn: 'এআই প্রম্পট ম্যানেজার', en: 'AI Prompts Manager', desc: 'প্রম্পট যোগ, ডিলিট ও অন/অফ' },
    { id: 'shopping', icon: ShoppingBag, bn: 'অনলাইন শপিং অফার', en: 'Shopping Offers', desc: 'থাম্বনেইল, দাম ও ডিরেক্ট অফার লিংক' },
    { id: 'tools_visibility', icon: FileText, bn: 'সব ১৭টি টুলস অন/অফ সুইচ', en: 'All 17 Tools On/Off', desc: 'হোম পেজের যেকোনো টুলস লুকান বা চালু করুন' },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-amber-400">
              {lang === 'bn' ? 'অ্যাডমিন কন্ট্রোল সেন্টার' : 'Admin Control Center'}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === 'bn' ? 'অ্যাডমিন মোড সক্রিয় — আপনার স্ক্রিনে সব বিজ্ঞাপন বন্ধ আছে' : 'Admin active — ads are paused on your screen'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold shrink-0">
            <span className={`w-3 h-3 rounded-full ${adsterra.masterEnabled ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-rose-500 shadow-[0_0_8px_#f43f5e]'}`} />
            <span className={adsterra.masterEnabled ? 'text-emerald-400' : 'text-rose-400'}>
              {adsterra.masterEnabled ? (lang === 'bn' ? 'ইউজার অ্যাড চালু' : 'User Ads ON') : lang === 'bn' ? 'ইউজার অ্যাড বন্ধ' : 'User Ads OFF'}
            </span>
          </div>
        </div>

        {/* Admin Bottom Tab Quick-Lock Switch */}
        <div className="rounded-xl bg-[#07111a] border border-white/10 px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100">
                {lang === 'bn' ? 'অ্যাডমিন বাটন লক (পাসওয়ার্ড / ফিঙ্গারপ্রিন্ট)' : 'Admin Tab Lock (PIN / Biometric)'}
              </div>
              <div className="text-[10px] text-slate-400">
                {security.adminQuickLockEnabled !== false
                  ? lang === 'bn'
                    ? 'চালু: অ্যাডমিন বাটনে চাপ দিলে পিন/ফিঙ্গারপ্রিন্ট চাইবে'
                    : 'ON: Prompts PIN/Biometric on Admin tab'
                  : lang === 'bn'
                    ? 'বন্ধ: চাপ দিলেই সাথে সাথে অ্যাডমিন ওপেন হবে'
                    : 'OFF: Opens Admin immediately'}
              </div>
            </div>
          </div>
          <ToggleSwitch
            checked={security.adminQuickLockEnabled !== false}
            onChange={() =>
              setSecurity((s) => ({
                ...s,
                adminQuickLockEnabled: !(s.adminQuickLockEnabled !== false),
              }))
            }
          />
        </div>
      </div>

      <CloudSyncBar />

      {/* Admin-Only Live Arabic / Hijri Date Offset Control (Syncs to ALL User Devices Instantly) */}
      {(() => {
        const liveTri = getTriDates(dateOffsetDays, hijriOffsetDays, lang);
        return (
          <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/35 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
                <Calendar className="w-4 h-4" />
                <span>
                  {lang === 'bn'
                    ? 'আরবি / হিজরি তারিখ সমন্বয় (শুধুমাত্র অ্যাডমিন — সবার ডিভাইসে সিঙ্ক হবে)'
                    : 'Admin-Only Hijri Date Offset (Live Global Sync)'}
                </span>
              </div>
              <span className="text-[11px] font-mono-num text-amber-300 font-bold">
                {hijriOffsetDays > 0 ? `+${formatNum(hijriOffsetDays, lang)}` : formatNum(hijriOffsetDays, lang)} {lang === 'bn' ? 'দিন' : 'days'}
              </span>
            </div>

            <div className="rounded-xl bg-[#07111a] border border-white/10 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-emerald-300 font-bold">{liveTri.hijri}</span>
              <span className="text-[11px] text-slate-400">
                {liveTri.isAfterMaghrib ? (lang === 'bn' ? 'মাগরিব পরবর্তী' : 'After Maghrib') : `${lang === 'bn' ? 'মাগরিব:' : 'Maghrib:'} ${liveTri.maghribTimeStr}`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setHijriOffsetDays(hijriOffsetDays - 1)}
                className="min-h-[40px] rounded-xl bg-[#07111a] border border-white/15 hover:border-amber-400 text-xs font-bold text-slate-100"
              >
                {lang === 'bn' ? '-১ দিন কমান' : '-1 Day'}
              </button>
              <button
                type="button"
                onClick={() => setHijriOffsetDays(0)}
                className="min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-amber-300"
              >
                {lang === 'bn' ? 'রিসেট (০)' : 'Reset (0)'}
              </button>
              <button
                type="button"
                onClick={() => setHijriOffsetDays(hijriOffsetDays + 1)}
                className="min-h-[40px] rounded-xl bg-[#07111a] border border-white/15 hover:border-emerald-400 text-xs font-bold text-slate-100"
              >
                {lang === 'bn' ? '+১ দিন বাড়ান' : '+1 Day'}
              </button>
            </div>
          </div>
        );
      })()}

      <StorageSummaryDashboardCard onOpen={() => setAdminStorageModalOpen(true)} />
      <LiveStorageModal open={adminStorageModalOpen} onClose={() => setAdminStorageModalOpen(false)} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {menuCards.map((c) => {
          const Icon = c.icon;
          const isFeatured = c.id === 'customizer';
          return (
            <button
              key={c.id}
              onClick={() => setAdminSubSection(c.id)}
              className={`text-left rounded-2xl p-4 flex items-start gap-3 transition-colors border ${
                isFeatured
                  ? 'sm:col-span-2 bg-amber-500/10 hover:bg-amber-500/15 border-amber-500/45'
                  : 'bg-[#0c1a26] hover:bg-[#112231] border-white/10 hover:border-amber-500/35'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isFeatured
                    ? 'bg-amber-500 text-[#07111a]'
                    : 'bg-amber-500/15 border border-amber-500/30 text-amber-400'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-100">{lang === 'bn' ? c.bn : c.en}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{c.desc}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const ToggleSwitch: React.FC<{ checked: boolean; onChange: () => void }> = ({ checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onChange}
    className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
      checked ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
    }`}
  >
    <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
  </button>
);
