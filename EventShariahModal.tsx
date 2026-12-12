import React from 'react';
import { BookOpen, CheckCircle2, Info, Scale, ShieldAlert, X } from 'lucide-react';
import { ScheduledEventItem, ShariahStatus } from '../data/events90';
import { Language } from '../types';
import { EventArtworkPoster } from './EventArtworkPoster';

interface EventShariahModalProps {
  event: ScheduledEventItem | null;
  lang: Language;
  onClose: () => void;
}

const STATUS_STYLE: Record<
  ShariahStatus,
  { border: string; bg: string; text: string; icon: React.FC<{ className?: string }> }
> = {
  obligatory: {
    border: 'border-emerald-500/45',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-300',
    icon: CheckCircle2,
  },
  sunnah: {
    border: 'border-emerald-500/45',
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-300',
    icon: CheckCircle2,
  },
  recommended: {
    border: 'border-sky-500/45',
    bg: 'bg-sky-500/15',
    text: 'text-sky-300',
    icon: CheckCircle2,
  },
  permissible: {
    border: 'border-amber-500/45',
    bg: 'bg-amber-500/15',
    text: 'text-amber-300',
    icon: Info,
  },
  caution: {
    border: 'border-orange-500/45',
    bg: 'bg-orange-500/15',
    text: 'text-orange-300',
    icon: ShieldAlert,
  },
  prohibited: {
    border: 'border-rose-500/45',
    bg: 'bg-rose-500/15',
    text: 'text-rose-300',
    icon: ShieldAlert,
  },
};

export const EventShariahModal: React.FC<EventShariahModalProps> = ({ event, lang, onClose }) => {
  if (!event) return null;

  const st = STATUS_STYLE[event.shariahStatus] || STATUS_STYLE.permissible;
  const StatusIcon = st.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 shadow-2xl">
        {/* Hero Artwork Header */}
        <div className="relative aspect-video w-full overflow-hidden bg-[#07111a]">
          <EventArtworkPoster event={event} lang={lang} hidePromptHint />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="absolute top-3 right-3 z-20 w-10 h-10 rounded-xl bg-[#07111a]/85 backdrop-blur-md border border-white/20 text-slate-100 flex items-center justify-center hover:bg-[#07111a]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 sm:p-6 space-y-4 pb-safe">
          {/* Shariah Classification Bar */}
          <div className={`rounded-xl border ${st.border} ${st.bg} p-3 flex items-start gap-2.5`}>
            <StatusIcon className={`w-5 h-5 shrink-0 mt-0.5 ${st.text}`} />
            <div className="min-w-0 flex-1">
              <div className={`text-xs font-bold ${st.text}`}>
                {lang === 'bn' ? 'শরয়ী বিধান ও অবস্থান:' : 'Islamic / Shariah Ruling:'}{' '}
                {lang === 'bn' ? event.shariahLabelBn : event.shariahLabelEn}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {event.titleEn} {event.titleAr ? `· ${event.titleAr}` : ''}
              </div>
            </div>
          </div>

          {/* 1. Background & Origin */}
          <section className="rounded-xl bg-[#07111a] border border-white/10 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
              <Info className="w-4 h-4 shrink-0" />
              <span>{lang === 'bn' ? 'দিবসটির পটভূমি ও উৎপত্তি' : 'Background & Historical Origin'}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {lang === 'bn' ? event.originBn : event.originEn}
            </p>
          </section>

          {/* 2. Islamic / Shariah Analysis */}
          <section className="rounded-xl bg-[#07111a] border border-white/10 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <Scale className="w-4 h-4 shrink-0" />
              <span>{lang === 'bn' ? 'ইসলামী ও শরয়ী বিশ্লেষণ (করণীয় ও বর্জনীয়)' : 'Islamic / Shariah Analysis & Guidance'}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {lang === 'bn' ? event.shariahAnalysisBn : event.shariahAnalysisEn}
            </p>
          </section>

          {/* 3. Quran & Hadith Evidence */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-400 px-0.5">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>{lang === 'bn' ? 'কুরআন ও সহীহ হাদীসের দলিল' : 'Quran & Authentic Hadith Evidence'}</span>
            </div>

            <div className="rounded-xl bg-emerald-950/30 border border-emerald-500/25 p-3.5 space-y-1">
              <div className="text-[11px] font-bold text-emerald-400">{event.quranRef.verseRef}</div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {lang === 'bn' ? event.quranRef.textBn : event.quranRef.textEn}
              </p>
            </div>

            <div className="rounded-xl bg-amber-950/25 border border-amber-500/25 p-3.5 space-y-1">
              <div className="text-[11px] font-bold text-amber-400">{event.hadithRef.source}</div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {lang === 'bn' ? event.hadithRef.textBn : event.hadithRef.textEn}
              </p>
            </div>
          </section>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold transition-colors"
          >
            {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
