import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  BookOpen,
  Bot,
  Calendar,
  Check,
  Cloud,
  CloudOff,
  CreditCard,
  Crown,
  Download,
  Edit3,
  Eye,
  FileText,
  Film,
  HardDrive,
  Image as ImageIcon,
  Lock,
  LogOut,
  Megaphone,
  Package,
  Palette,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Share2,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_ADSTERRA, DEFAULT_BROADCAST, DEFAULT_SITE_CONFIG } from '../data/defaults';
import { EVENTS_90, ScheduledEventItem } from '../data/events90';
import { UploadFolder, uploadFileViaMultiStorage } from '../services/multiStorageService';
import {
  BroadcastMediaSlide,
  BroadcastTransitionType,
  CustomFontFamily,
  DramaEpisode,
  DramaItem,
  PaymentProvider,
  SavedThemePreset,
  ToolId,
  UiStyleVariant,
} from '../types';
import {
  BROADCAST_BANNER_HEIGHT,
  BROADCAST_BANNER_WIDTH,
  formatBroadcastImageToBanner,
  inspectBroadcastVideoMeta,
} from '../utils/broadcastMedia';
import { getTriDates } from '../utils/dates';
import { formatNum } from '../utils/i18n';
import { compressScreenshotFile } from '../utils/imageCompress';
import { parsePlayableVideoSource } from '../utils/videoUrl';
import {
  AdminStorageSettings,
  StorageDestinationPicker,
  StorageSummaryDashboardCard,
} from './AdminStorageSettings';
import { BrandLogo, LOGO_PRESETS } from './BrandLogo';
import { EventShariahModal } from './EventShariahModal';
import { FloatingBroadcastBanner, FloatingSlideItem } from './FloatingBroadcastBanner';
import { LiveStorageModal } from './LiveStorageModal';
import { PaymentLogo } from './PaymentLogo';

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
            <input type="number" min="0" value={docPrice} onChange={(e) => setDocPrice(e.target.value)} placeholder="দাম ৳ (0=ফ্রি)" className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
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
            <input type="number" value={sOrig} onChange={(e) => setSOrig(e.target.value)} placeholder="Original Price" className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            <input type="number" value={sDisc} onChange={(e) => setSDisc(e.target.value)} placeholder="Discount Price" className="min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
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
              <input type="number" min="0" placeholder="ফাঁকা" value={plPrice24h} onChange={(e) => setPlPrice24h(e.target.value)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400">৩ দিন ৳</span>
              <input type="number" min="0" placeholder="ফাঁকা" value={plPrice3} onChange={(e) => setPlPrice3(e.target.value)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400">৭ দিন ৳</span>
              <input type="number" min="0" placeholder="ফাঁকা" value={plPrice7} onChange={(e) => setPlPrice7(e.target.value)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400">১২ দিন ৳</span>
              <input type="number" min="0" placeholder="ফাঁকা" value={plPrice12} onChange={(e) => setPlPrice12(e.target.value)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400">১৪ দিন ৳</span>
              <input type="number" min="0" placeholder="ফাঁকা" value={plPrice14} onChange={(e) => setPlPrice14(e.target.value)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400">৩০ দিন ৳</span>
              <input type="number" min="0" placeholder="ফাঁকা" value={plPrice30} onChange={(e) => setPlPrice30(e.target.value)} className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type="text" value={plCustomLabel} onChange={(e) => setPlCustomLabel(e.target.value)} placeholder={lang === 'bn' ? 'কাস্টম মেয়াদ (যেমন: ১৫ দিন)' : 'Custom label'} className="min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
            <input type="number" min="0" value={plCustomPrice} onChange={(e) => setPlCustomPrice(e.target.value)} placeholder={lang === 'bn' ? 'কাস্টম দাম ৳' : 'Custom price ৳'} className="min-h-[38px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white" />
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
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={preRoll.countdownSeconds}
                  onChange={(e) =>
                    setAdsterra((a) => ({
                      ...a,
                      preRoll: {
                        ...(a.preRoll || preRoll),
                        countdownSeconds: Math.max(1, Math.min(30, Number(e.target.value) || 3)),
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
