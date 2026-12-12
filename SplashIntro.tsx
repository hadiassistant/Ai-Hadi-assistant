import React, { useEffect, useState } from 'react';
import { BrandLogoConfig, Language } from '../types';
import { BrandLogo } from './BrandLogo';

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
