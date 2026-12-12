import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Check, Film, Maximize2, Play, Share2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DramaEpisode, DramaItem } from '../../types';
import { formatNum } from '../../utils/i18n';
import { getBlobObjectUrl } from '../../utils/idb';
import { parsePlayableVideoSource } from '../../utils/videoUrl';
import { AdsterraBannerSlot, PreRollVideoAd } from '../AdsterraOverlay';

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
