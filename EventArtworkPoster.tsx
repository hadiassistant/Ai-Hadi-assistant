import React from 'react';
import { Calendar, Sparkles } from 'lucide-react';
import { ScheduledEventItem } from '../data/events90';
import { Language } from '../types';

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
