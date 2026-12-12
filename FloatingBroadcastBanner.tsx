import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { ScheduledEventItem } from '../data/events90';
import { BroadcastConfig, BroadcastTransitionType, BrandLogoConfig, Language, SiteCustomizationConfig } from '../types';
import { getActiveScheduledEvents } from '../utils/dates';
import { getBlobObjectUrl } from '../utils/idb';
import { BrandLogo } from './BrandLogo';
import { EventArtworkPoster } from './EventArtworkPoster';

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
