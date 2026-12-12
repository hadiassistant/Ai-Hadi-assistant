import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Bot,
  Compass,
  Crown,
  FileText,
  Film,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Package,
  QrCode,
  Scale,
  Search,
  Shield,
  ShoppingBag,
  Video,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ScheduledEventItem } from '../data/events90';
import { ToolId } from '../types';
import { getTriDates } from '../utils/dates';
import { AdsterraBannerSlot } from './AdsterraOverlay';
import { EventShariahModal } from './EventShariahModal';
import { FloatingBroadcastBanner } from './FloatingBroadcastBanner';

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
