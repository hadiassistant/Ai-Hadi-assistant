import React, { useEffect, useState } from 'react';
import { Check, Copy, Image as ImageIcon, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PhotoEditItem } from '../../types';
import { getBlobObjectUrl } from '../../utils/idb';

export const PhotoEditView: React.FC = () => {
  const { lang, photoEdits, activeModalId, setActiveModalId } = useApp();
  const [selected, setSelected] = useState<PhotoEditItem | null>(null);
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  const items = photoEdits.filter((p) => p.enabled);

  useEffect(() => {
    items.forEach(async (it) => {
      if (it.blobKey && !resolvedUrls[it.id]) {
        const url = await getBlobObjectUrl(it.blobKey);
        if (url) setResolvedUrls((prev) => ({ ...prev, [it.id]: url }));
      }
    });
  }, [items, resolvedUrls]);

  useEffect(() => {
    if (!activeModalId) setSelected(null);
  }, [activeModalId]);

  const openDetail = (item: PhotoEditItem) => {
    setSelected(item);
    setCopied(false);
    setActiveModalId(`photo-edit:${item.id}`);
  };

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const getImgSrc = (item: PhotoEditItem) => resolvedUrls[item.id] || item.imageUrl;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <ImageIcon className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {lang === 'bn' ? 'ছবি এডিট প্রম্পট' : 'Photo Edit Presets & Prompts'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'যেকোনো ছবিতে চাপ দিলে বড় ছবি ও এডিট প্রম্পট দেখাবে' : 'Tap any card for large preview & copyable edit prompt'}
          </p>
        </div>
      </div>

      {/* 2-Column Thumbnail Grid */}
      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2">
          <ImageIcon className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-bold text-slate-300">
            {lang === 'bn' ? 'এখনো কোনো ছবি এডিট প্রম্পট নেই' : 'No photo edit presets yet'}
          </div>
          <p className="text-xs text-slate-500">
            {lang === 'bn'
              ? 'অ্যাডমিন প্যানেল থেকে নতুন প্রিসেট যুক্ত করলে এখানে দেখা যাবে।'
              : 'Photo edit presets added by the Admin will show here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => openDetail(item)}
              className="text-left rounded-2xl bg-[#0c1a26] border border-white/10 hover:border-amber-500/40 overflow-hidden transition-transform active:scale-[0.98]"
            >
              <div className="aspect-[3/4] w-full bg-[#07111a] overflow-hidden relative">
                <img
                  src={getImgSrc(item)}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5">
                  <div className="text-[10px] text-amber-300 font-medium">{item.style}</div>
                  <div className="text-xs font-bold text-white line-clamp-1">{item.title}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox with Large Image + Edit Prompt + Copy */}
      {selected && activeModalId === `photo-edit:${selected.id}` && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 sticky top-0 bg-[#0c1a26] z-10">
              <div className="min-w-0">
                <div className="text-[11px] text-amber-400">{selected.style}</div>
                <h3 className="text-sm font-bold text-slate-100 truncate">{selected.title}</h3>
              </div>
              <button
                onClick={() => setActiveModalId(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 pb-safe">
              <div className="rounded-xl overflow-hidden bg-[#07111a] max-h-[50vh] flex items-center justify-center">
                <img
                  src={getImgSrc(selected)}
                  alt={selected.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[50vh] w-auto object-contain"
                />
              </div>
              <div className="rounded-xl bg-[#07111a] border border-white/10 p-3">
                <div className="text-[11px] text-slate-400 mb-1">
                  {lang === 'bn' ? 'এডিট লেখা / প্রম্পট:' : 'Edit Prompt:'}
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{selected.prompt}</p>
              </div>
              <button
                onClick={() => handleCopy(selected.prompt)}
                className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>
                  {copied
                    ? lang === 'bn'
                      ? 'প্রম্পট কপি হয়েছে!'
                      : 'Prompt Copied!'
                    : lang === 'bn'
                      ? 'এডিট প্রম্পট কপি করুন'
                      : 'Copy Edit Prompt'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
