import React from 'react';
import { ExternalLink, ShoppingBag } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatMoney, formatNum } from '../../utils/i18n';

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
