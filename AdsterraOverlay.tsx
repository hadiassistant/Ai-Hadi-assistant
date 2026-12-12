import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Megaphone, Play, Timer, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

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
