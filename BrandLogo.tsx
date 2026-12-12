import React, { useState } from 'react';
import { BUNDLED_IMAGES } from '../data/bundledAssets';
import { BrandLogoConfig, BrandLogoPreset } from '../types';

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
