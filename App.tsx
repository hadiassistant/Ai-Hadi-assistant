import React, { Suspense, lazy, useState } from 'react';
import {
  Ban,
  Bell,
  Headphones,
  Home,
  Megaphone,
  MessageCircle,
  Moon,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { AdsterraGlobalScripts, TopTickerAdBanner } from './components/AdsterraOverlay';
import { BrandLogo } from './components/BrandLogo';
import { HomeDashboard } from './components/HomeDashboard';
import { LockModal } from './components/LockModal';
import { SplashIntro } from './components/SplashIntro';
import { AppProvider, useApp } from './context/AppContext';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { NavTab } from './types';
import { TEXT } from './utils/i18n';

// Lazy-load all tool modules for instant initial load speed
const HadiHisab = lazy(() => import('./components/tools/HadiHisab').then((m) => ({ default: m.HadiHisab })));
const FaraezCalculator = lazy(() => import('./components/tools/FaraezCalculator').then((m) => ({ default: m.FaraezCalculator })));
const BookLibrary = lazy(() => import('./components/tools/BookLibrary').then((m) => ({ default: m.BookLibrary })));
const DramaMovies = lazy(() => import('./components/tools/DramaMovies').then((m) => ({ default: m.DramaMovies })));
const DocsAndApps = lazy(() => import('./components/tools/DocsAndApps').then((m) => ({ default: m.DocsAndApps })));
const ServicePlansView = lazy(() => import('./components/tools/ServicePlansView').then((m) => ({ default: m.ServicePlansView })));
const AiPromptsView = lazy(() => import('./components/tools/AiPromptsView').then((m) => ({ default: m.AiPromptsView })));
const PhotoEditView = lazy(() => import('./components/tools/PhotoEditView').then((m) => ({ default: m.PhotoEditView })));
const PrayerTimesView = lazy(() => import('./components/tools/PrayerTimesView').then((m) => ({ default: m.PrayerTimesView })));
const QrToolsView = lazy(() => import('./components/tools/QrToolsView').then((m) => ({ default: m.QrToolsView })));
const PdfMakerView = lazy(() => import('./components/tools/PdfMakerView').then((m) => ({ default: m.PdfMakerView })));
const ShoppingView = lazy(() => import('./components/tools/ShoppingView').then((m) => ({ default: m.ShoppingView })));
const PasswordVaultView = lazy(() => import('./components/tools/VaultsView').then((m) => ({ default: m.PasswordVaultView })));
const MediaVaultView = lazy(() => import('./components/tools/VaultsView').then((m) => ({ default: m.MediaVaultView })));
const MyOrdersView = lazy(() => import('./components/MyOrdersView').then((m) => ({ default: m.MyOrdersView })));
const SettingsPage = lazy(() => import('./components/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AdminPanel = lazy(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })));

const Loader: React.FC = () => (
  <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 flex items-center justify-center">
    <div className="w-6 h-6 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
  </div>
);

const AppShell: React.FC = () => {
  const {
    uid,
    isCurrentDeviceBlocked,
    lang,
    themeMode,
    toggleThemeMode,
    siteConfig,
    activeTab,
    activeTool,
    navigateTab,
    isAdminPanelOpen,
    openAdminPanel,
    security,
    adsterra,
    brandLogo,
    supportConfig,
    notifications,
    markAllNotificationsRead,
    broadcast,
    enabledTools,
    activeModalId,
    setActiveModalId,
  } = useApp();

  const [dismissedBroadcastKey, setDismissedBroadcastKey] = useState<string>('');
  const isOnline = useOnlineStatus();
  const t = TEXT[lang];

  const unreadCount = notifications.filter((n) => !n.read).length;

  const nowMs = Date.now();
  const activeSlides = (broadcast.slides || []).filter((s) => s.expiresAt > nowMs);
  const broadcastTitle = activeSlides[0]?.title || broadcast.title;
  const broadcastMsg = activeSlides[0]?.message || broadcast.message;
  const hasActiveBroadcast =
    broadcast.enabled && (activeSlides.length > 0 || !!broadcast.title.trim() || !!broadcast.message.trim() || !!broadcast.imageUrl.trim());
  const broadcastVersionKey = `${broadcast.updatedAt || 0}:${activeSlides[0]?.id || ''}:${broadcastTitle}:${broadcastMsg}`;
  const showGlobalBroadcastBar =
    hasActiveBroadcast &&
    dismissedBroadcastKey !== broadcastVersionKey &&
    (!!activeTool || activeTab !== 'home' || isAdminPanelOpen);

  const telegramHref = `https://t.me/${supportConfig.telegramUsername.replace(/^@/, '').trim()}`;
  const whatsappHref = `https://wa.me/${supportConfig.whatsappNumber.replace(/[^0-9]/g, '')}`;

  const navItems: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'hisab', label: t.hisab, icon: Wallet },
    { id: 'orders', label: t.orders, icon: ShoppingBag },
    { id: 'settings', label: t.settings, icon: Settings },
    ...(security.isAdminLoggedIn
      ? [{ id: 'admin' as NavTab, label: t.admin, icon: ShieldCheck }]
      : []),
  ];

  const splashTagline = lang === 'bn' ? siteConfig.taglineBn : siteConfig.taglineEn;

  if (isCurrentDeviceBlocked && !security.isAdminLoggedIn) {
    return (
      <div className="app-shell-root min-h-screen bg-[#07111a] text-slate-100 flex items-center justify-center p-5">
        <SplashIntro
          logo={brandLogo}
          lang={lang}
          appName={siteConfig.appName}
          tagline={splashTagline}
          enabled={siteConfig.splashEnabled}
        />
        <div className="w-full max-w-md rounded-3xl bg-[#0c1a26] border border-rose-500/35 p-6 text-center space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400">
            <Ban className="w-8 h-8" />
          </div>
          <h1 className="text-lg font-bold text-rose-300">
            {lang === 'bn' ? 'অ্যাক্সেস সীমাবদ্ধ করা হয়েছে' : 'Access Restricted'}
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            {lang === 'bn'
              ? 'অ্যাডমিন আপনার ডিভাইসটি সাময়িকভাবে ব্লক করেছেন। পুনরায় চালু করতে সাপোর্ট টিমের সাথে যোগাযোগ করুন।'
              : 'Your device access has been blocked by the administrator. Please contact Support to restore access.'}
          </p>
          <div className="rounded-xl bg-[#07111a] border border-white/10 py-2.5 px-3 text-xs font-mono-num text-amber-300">
            UID: {uid}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={telegramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] rounded-xl bg-sky-500/20 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Telegram</span>
            </a>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
          </div>
          <button
            type="button"
            onClick={openAdminPanel}
            className="text-[11px] text-slate-500 hover:text-amber-400 inline-flex items-center gap-1 pt-2"
          >
            <Shield className="w-3 h-3" />
            <span>{lang === 'bn' ? 'অ্যাডমিন আনলক' : 'Admin Unlock'}</span>
          </button>
        </div>
        <LockModal />
      </div>
    );
  }

  const renderMainContent = () => {
    if ((isAdminPanelOpen || activeTab === 'admin') && security.isAdminLoggedIn) {
      return <AdminPanel />;
    }
    if (activeTool && enabledTools[activeTool]) {
      switch (activeTool) {
        case 'faraez':
          return <FaraezCalculator />;
        case 'books':
          return <BookLibrary />;
        case 'drama':
          return <DramaMovies />;
        case 'docs':
          return <DocsAndApps />;
        case 'premium':
          return <ServicePlansView tool="premium" />;
        case 'vpn':
          return <ServicePlansView tool="vpn" />;
        case 'proxy':
          return <ServicePlansView tool="proxy" />;
        case 'ai_prompts':
          return <AiPromptsView />;
        case 'photo_edit':
          return <PhotoEditView />;
        case 'prayer':
          return <PrayerTimesView />;
        case 'qr':
          return <QrToolsView />;
        case 'pdf_maker':
          return <PdfMakerView />;
        case 'shopping':
          return <ShoppingView />;
        case 'password_vault':
          return <PasswordVaultView />;
        case 'photo_vault':
          return <MediaVaultView type="photo" />;
        case 'video_vault':
          return <MediaVaultView type="video" />;
        default:
          return <HomeDashboard />;
      }
    }
    switch (activeTab) {
      case 'hisab':
        return <HadiHisab />;
      case 'orders':
        return <MyOrdersView />;
      case 'settings':
        return <SettingsPage />;
      case 'home':
      default:
        return <HomeDashboard />;
    }
  };

  return (
    <div className="app-shell-root min-h-screen bg-[#07111a] text-slate-100 flex flex-col">
      <SplashIntro
        logo={brandLogo}
        lang={lang}
        appName={siteConfig.appName}
        tagline={splashTagline}
        enabled={siteConfig.splashEnabled}
      />

      {/* Top Header */}
      <header
        style={
          siteConfig.headerBannerColor
            ? { backgroundColor: siteConfig.headerBannerColor }
            : undefined
        }
        className="sticky top-0 z-30 bg-[#07111a]/90 backdrop-blur-md border-b border-white/10"
      >
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-14 flex items-center justify-between gap-2">
          {/* Left: Golden-framed Dynamic Brand Logo + Admin Ad Indicator Lamp + Online/Offline */}
          <button
            onClick={() => navigateTab('home')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <div className="relative w-10 h-10 rounded-xl border-2 border-amber-500/80 bg-[#0c1a26] overflow-hidden shrink-0 flex items-center justify-center">
              <BrandLogo config={brandLogo} />
              {/* Admin Ad Status Lamp on Logo Corner: Green = User Ads ON, Red = User Ads OFF */}
              {security.isAdminLoggedIn && (
                <span
                  title={adsterra.masterEnabled ? t.adsActive : t.adsPaused}
                  className={`absolute top-0.5 right-0.5 w-3 h-3 rounded-full border-2 border-[#07111a] ${
                    adsterra.masterEnabled
                      ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]'
                      : 'bg-rose-500 shadow-[0_0_8px_#f43f5e]'
                  }`}
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold text-slate-100 truncate leading-tight">
                {siteConfig.appName || t.appName}
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 leading-tight">
                <span className={isOnline ? 'text-emerald-400' : 'text-amber-400'}>
                  {isOnline ? t.online : t.offline}
                </span>
                {security.isAdminLoggedIn && (
                  <span className={adsterra.masterEnabled ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                    · {adsterra.masterEnabled ? (lang === 'bn' ? 'অ্যাড চালু' : 'Ads ON') : lang === 'bn' ? 'অ্যাড বন্ধ' : 'Ads OFF'}
                  </span>
                )}
              </div>
            </div>
          </button>

          {/* Right: Black/White Theme Toggle + Support + Notification Bell */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleThemeMode}
              className="min-h-[40px] min-w-[40px] px-2.5 flex items-center justify-center gap-1 rounded-xl bg-[#0c1a26] hover:bg-[#112231] border border-white/10 text-slate-200 transition-colors"
              title={themeMode === 'dark' ? (lang === 'bn' ? 'সাদা মোড' : 'Light Mode') : lang === 'bn' ? 'কালো মোড' : 'Dark Mode'}
              aria-label="Toggle Light/Dark Mode"
            >
              {themeMode === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            <button
              onClick={() => setActiveModalId('support')}
              className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#0c1a26] hover:bg-[#112231] border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
              aria-label={t.support}
            >
              <Headphones className="w-4 h-4 text-amber-400" />
              <span className="hidden xs:inline">{t.support}</span>
            </button>

            <button
              onClick={() => {
                markAllNotificationsRead();
                setActiveModalId('notifications');
              }}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#0c1a26] hover:bg-[#112231] border border-white/10 text-slate-200 transition-colors"
              aria-label={t.notifications}
            >
              <Bell className="w-4 h-4 text-amber-400" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center font-mono-num">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Real-Time Top Scroller / Ticker Ad Bar (strictly hidden when toggled OFF) */}
      <TopTickerAdBanner />

      {/* Admin Quick Announcement / Maintenance Ticker Banner */}
      {siteConfig.quickTickerEnabled && siteConfig.quickTickerText?.trim() && (
        <div className="bg-amber-500/15 border-b border-amber-500/35 overflow-hidden hadi-ticker-wrap">
          <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-1.5 overflow-hidden">
            {siteConfig.quickTickerUrl ? (
              <a
                href={
                  siteConfig.quickTickerUrl.startsWith('http')
                    ? siteConfig.quickTickerUrl
                    : `https://${siteConfig.quickTickerUrl}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="hadi-ticker-track text-xs font-semibold text-amber-300 hover:underline gap-8"
              >
                <span>✦ {siteConfig.quickTickerText}</span>
                <span aria-hidden="true">✦ {siteConfig.quickTickerText}</span>
              </a>
            ) : (
              <div className="hadi-ticker-track text-xs font-semibold text-amber-300 gap-8">
                <span>✦ {siteConfig.quickTickerText}</span>
                <span aria-hidden="true">✦ {siteConfig.quickTickerText}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Real-Time Global Broadcast Banner (visible across tools/tabs whenever Admin publishes an active broadcast) */}
      {showGlobalBroadcastBar && (
        <div className="bg-amber-500/12 border-b border-amber-500/30">
          <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigateTab('home')}
              className="flex items-center gap-2 min-w-0 text-left flex-1"
            >
              <Megaphone className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="min-w-0 text-xs">
                <span className="font-bold text-amber-300">{broadcastTitle || (lang === 'bn' ? 'গ্লোবাল ঘোষণা' : 'Announcement')}</span>
                {broadcastMsg && <span className="text-slate-200 ml-1.5 truncate">— {broadcastMsg}</span>}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setDismissedBroadcastKey(broadcastVersionKey)}
              aria-label="Dismiss announcement"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-white/10 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Responsive Workspace */}
      <div className="flex-1 w-full max-w-6xl mx-auto flex gap-6 px-3.5 sm:px-6 pt-4 pb-24 lg:pb-8">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:flex flex-col w-60 shrink-0 gap-1.5 sticky top-20 self-start">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.id === 'admin'
                ? isAdminPanelOpen || activeTab === 'admin'
                : !activeTool && !isAdminPanelOpen && activeTab === item.id;
            const dockActive = siteConfig.dockActiveColor || siteConfig.activeCategoryColor || '#10b981';
            return (
              <button
                key={item.id}
                onClick={() => navigateTab(item.id)}
                style={
                  active && item.id !== 'admin'
                    ? { backgroundColor: dockActive, color: '#07111a' }
                    : undefined
                }
                className={`min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                  active
                    ? item.id === 'admin'
                      ? 'bg-amber-500 text-[#07111a]'
                      : 'text-[#07111a]'
                    : 'bg-[#0c1a26]/60 hover:bg-[#0c1a26] text-slate-300 border border-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Mobile 480px App Column / Desktop Main Content */}
        <main className="flex-1 min-w-0 max-w-[480px] lg:max-w-none mx-auto w-full">
          <Suspense fallback={<Loader />}>{renderMainContent()}</Suspense>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (4 default items; 5th Admin tab shown beside Settings after Admin Login) */}
      <nav
        style={
          siteConfig.dockBgColor
            ? { backgroundColor: siteConfig.dockBgColor }
            : undefined
        }
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#07111a]/95 backdrop-blur-md border-t border-white/10 pb-safe"
        aria-label="Mobile Navigation"
      >
        <div
          className={`max-w-[480px] mx-auto grid ${
            navItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
          } h-15 items-center`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.id === 'admin'
                ? isAdminPanelOpen || activeTab === 'admin'
                : !activeTool && !isAdminPanelOpen && activeTab === item.id;
            const dockActive = siteConfig.dockActiveColor || siteConfig.activeCategoryColor || '#10b981';
            return (
              <button
                key={item.id}
                onClick={() => navigateTab(item.id)}
                style={
                  active && item.id !== 'admin'
                    ? { color: dockActive }
                    : undefined
                }
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
                  active
                    ? item.id === 'admin'
                      ? 'text-amber-400'
                      : ''
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold tracking-tight truncate max-w-[72px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Support Modal */}
      {activeModalId === 'support' && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100">
                {lang === 'bn' ? 'সাপোর্ট ও যোগাযোগ' : 'Support & Help'}
              </h3>
              <button
                onClick={() => setActiveModalId(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              {lang === 'bn'
                ? 'যেকোনো সহায়তা, অর্ডার ভেরিফিকেশন বা পরামর্শের জন্য সরাসরি আমাদের টেলিগ্রাম বা হোয়াটসঅ্যাপে যোগাযোগ করুন।'
                : 'Contact our support desk directly on Telegram or WhatsApp for quick assistance.'}
            </p>
            <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-1 text-[11px] text-slate-300">
              <div>
                Telegram: <span className="text-sky-300 font-semibold">@{supportConfig.telegramUsername.replace(/^@/, '')}</span>
              </div>
              <div>
                WhatsApp: <span className="text-emerald-300 font-mono-num font-semibold">{supportConfig.whatsappNumber}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pb-safe">
              <a
                href={telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] rounded-xl bg-sky-500/20 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>Telegram</span>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Notification Drawer Modal */}
      {activeModalId === 'notifications' && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-md max-h-[80vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100">{t.notifications}</h3>
              <button
                onClick={() => setActiveModalId(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 pb-safe">
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  {lang === 'bn' ? 'কোনো নতুন নোটিফিকেশন নেই' : 'No notifications'}
                </p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="rounded-xl bg-[#07111a] border border-white/10 p-3">
                    <div className="flex items-center justify-between text-xs font-bold text-amber-400">
                      <span>{n.title}</span>
                      <span className="text-[10px] text-slate-400">{n.time}</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Biometric + Password Security Lock Modal */}
      <LockModal />

      {/* Adsterra Runtime Ads (strictly off when Admin logged in) */}
      <AdsterraGlobalScripts />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
