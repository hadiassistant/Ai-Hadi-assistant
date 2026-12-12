import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Download,
  Fingerprint,
  Globe,
  KeyRound,
  LogOut,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ScheduledEventItem } from '../data/events90';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getEventsForGregorianDay, getTriDates, getTriDatesForDate } from '../utils/dates';
import { formatNum } from '../utils/i18n';
import { isBiometricSupported, registerBiometricCredential } from '../utils/security';
import { EventShariahModal } from './EventShariahModal';

const MONTH_NAMES_BN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];
const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const SettingsPage: React.FC = () => {
  const {
    uid,
    lang,
    setLang,
    dateOffsetDays,
    hijriOffsetDays,
    siteConfig,
    security,
    setSecurity,
    setHisabUnlocked,
    openAdminPanel,
    requestUnlock,
  } = useApp();

  const tri = getTriDates(dateOffsetDays, hijriOffsetDays, lang);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);
  const [newHisabPin, setNewHisabPin] = useState(security.hisabPin || '');
  const [newAdminPin, setNewAdminPin] = useState(security.adminPin);
  const [pinSaved, setPinSaved] = useState(false);
  const [pinError, setPinError] = useState('');
  const [bioMsg, setBioMsg] = useState('');

  // Interactive Tri-Calendar state (strictly read-only for Hijri offset — offset is Admin-only!)
  const todayRef = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(() => todayRef.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => todayRef.getMonth());
  const [selectedDay, setSelectedDay] = useState(() => todayRef.getDate());
  const [modalEvent, setModalEvent] = useState<ScheduledEventItem | null>(null);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{
      day: number;
      date: Date;
      tri: ReturnType<typeof getTriDatesForDate>;
      events: ScheduledEventItem[];
      isToday: boolean;
    } | null> = [];

    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(viewYear, viewMonth, d, 12, 0, 0);
      const dayTri = getTriDatesForDate(date, hijriOffsetDays, lang, false);
      const events = getEventsForGregorianDay(date, hijriOffsetDays, lang);
      const isToday =
        d === todayRef.getDate() && viewMonth === todayRef.getMonth() && viewYear === todayRef.getFullYear();
      cells.push({ day: d, date, tri: dayTri, events, isToday });
    }
    return cells;
  }, [viewYear, viewMonth, hijriOffsetDays, lang, todayRef]);

  const selectedDateObj = useMemo(() => {
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const safeDay = Math.min(selectedDay, daysInMonth);
    return new Date(viewYear, viewMonth, safeDay, 12, 0, 0);
  }, [viewYear, viewMonth, selectedDay]);

  const selectedTri = useMemo(
    () => getTriDatesForDate(selectedDateObj, hijriOffsetDays, lang, false),
    [selectedDateObj, hijriOffsetDays, lang]
  );

  const selectedDayEvents = useMemo(
    () => getEventsForGregorianDay(selectedDateObj, hijriOffsetDays, lang),
    [selectedDateObj, hijriOffsetDays, lang]
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  const jumpToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDay(now.getDate());
  };

  const hisabLockOn = security.hisabLockEnabled === true;
  const hisabMode = security.hisabLockMode || 'pin';

  const handleToggleHisabLock = () => {
    setPinError('');
    setBioMsg('');
    if (hisabLockOn) {
      setSecurity((prev) => ({
        ...prev,
        hisabLockEnabled: false,
      }));
      setHisabUnlocked(true);
    } else {
      setSecurity((prev) => ({
        ...prev,
        hisabLockEnabled: true,
        hisabLockMode: prev.hisabLockMode || 'pin',
      }));
      setHisabUnlocked(false);
    }
  };

  const handleRegisterFingerprint = async () => {
    setPinError('');
    const supported = await isBiometricSupported();
    if (!supported) {
      setBioMsg(
        lang === 'bn'
          ? 'এই ব্রাউজার/ডিভাইসে ফিঙ্গারপ্রিন্ট বায়োমেট্রিক সাপোর্ট পাওয়া যায়নি—পিন কোড মোড ব্যবহার করুন।'
          : 'Biometric is not supported on this device/browser — please use PIN mode.'
      );
      return;
    }
    const credId = await registerBiometricCredential(uid);
    if (credId) {
      setSecurity((prev) => ({
        ...prev,
        hisabLockEnabled: true,
        biometricEnabled: true,
        biometricCredentialId: credId,
      }));
      setBioMsg(lang === 'bn' ? 'ফিঙ্গারপ্রিন্ট সফলভাবে সেট হয়েছে!' : 'Fingerprint registered successfully!');
    } else {
      setBioMsg(lang === 'bn' ? 'ফিঙ্গারপ্রিন্ট সেটআপ বাতিল হয়েছে।' : 'Fingerprint setup cancelled.');
    }
  };

  const handleSavePins = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    if (hisabLockOn && (hisabMode === 'pin' || hisabMode === 'both')) {
      const cleanedPin = newHisabPin.trim();
      if (cleanedPin.length < 4) {
        setPinError(
          lang === 'bn'
            ? 'হাদি হিসাব লকের জন্য অন্তত ৪ অক্ষরের একটি পিন দিন।'
            : 'Please set at least a 4-character PIN for Hadi Hisab lock.'
        );
        return;
      }
    }
    setSecurity((prev) => ({
      ...prev,
      hisabPin: newHisabPin.trim() || prev.hisabPin,
      adminPin: newAdminPin.trim() || prev.adminPin,
    }));
    if (hisabLockOn) setHisabUnlocked(false);
    setPinSaved(true);
    setTimeout(() => setPinSaved(false), 1800);
  };

  const handleAdminLogout = () => {
    requestUnlock('admin_logout', () => {
      setSecurity((prev) => ({ ...prev, isAdminLoggedIn: false }));
    });
  };

  return (
    <div className="space-y-4">
      {/* Device UID Card */}
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">{lang === 'bn' ? 'ডিভাইস ইউনিক আইডি (UID)' : 'Device Unique ID (UID)'}</div>
            <div className="text-sm font-bold text-slate-100 font-mono-num">{uid}</div>
          </div>
        </div>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(uid);
            setCopiedUid(true);
            setTimeout(() => setCopiedUid(false), 1500);
          }}
          className="min-h-[40px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-amber-300 flex items-center gap-1.5"
        >
          {copiedUid ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedUid ? (lang === 'bn' ? 'কপি' : 'Copied') : lang === 'bn' ? 'কপি' : 'Copy'}</span>
        </button>
      </div>

      {/* PWA Install Prompt */}
      {!isInstalled && (isInstallable || isIOS) && (
        <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/25 p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-100">
              {lang === 'bn' ? 'ফোনে অ্যাপ হিসেবে ইনস্টল করুন' : 'Install Hadi Assistant App'}
            </div>
            <div className="text-xs text-slate-400">
              {lang === 'bn' ? 'আরও দ্রুত অফলাইন ও ফুল-স্ক্রিন ব্যবহারের জন্য' : 'Faster offline launch & standalone app shell'}
            </div>
          </div>
          <button
            onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07111a] text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'bn' ? 'ইনস্টল' : 'Install'}</span>
          </button>
        </div>
      )}

      {/* Language Switch */}
      <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
          <Globe className="w-4 h-4 text-amber-400" />
          <span>{lang === 'bn' ? 'ভাষা নির্বাচন করুন' : 'App Language'}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setLang('bn')}
            className={`min-h-[44px] rounded-xl text-xs font-bold border transition-colors ${
              lang === 'bn'
                ? 'bg-amber-500 border-amber-500 text-[#07111a]'
                : 'bg-[#07111a] border-white/10 text-slate-300'
            }`}
          >
            বাংলা (ডিফল্ট)
          </button>
          <button
            onClick={() => setLang('en')}
            className={`min-h-[44px] rounded-xl text-xs font-bold border transition-colors ${
              lang === 'en'
                ? 'bg-amber-500 border-amber-500 text-[#07111a]'
                : 'bg-[#07111a] border-white/10 text-slate-300'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Interactive Tri-Calendar & Events Explorer (Hijri date controlled strictly by Admin) */}
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <Calendar className="w-4 h-4 text-amber-400" />
            <span>{lang === 'bn' ? 'ত্রি-ক্যালেন্ডার ও ৯০+ দিবস পঞ্জিকা' : 'Tri-Calendar & Events Explorer'}</span>
          </div>
          <span className="text-[10px] text-slate-400">
            {tri.isAfterMaghrib
              ? lang === 'bn'
                ? 'মাগরিব পরবর্তী'
                : 'After Maghrib'
              : lang === 'bn'
                ? `মাগরিব ${tri.maghribTimeStr}`
                : `Maghrib ${tri.maghribTimeStr}`}
          </span>
        </div>

        {/* Live Today Summary */}
        <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-1">
          <div className="text-[10px] text-slate-400 font-semibold">
            {lang === 'bn' ? 'আজকের নির্ধারিত ত্রি-তারিখ' : "Today's Live Tri-Date"}
          </div>
          <div className="text-base sm:text-lg font-extrabold text-slate-100">{tri.gregorian}</div>
          <div className="text-xs font-semibold flex flex-wrap gap-x-3 gap-y-0.5">
            <span style={{ color: siteConfig.hijriColor || '#34d399' }}>
              {lang === 'bn' ? 'হিজরি:' : 'Hijri:'} {tri.hijri}
            </span>
            <span style={{ color: siteConfig.banglaColor || '#fbbf24' }}>
              {lang === 'bn' ? 'বঙ্গাব্দ:' : 'Bangla:'} {tri.bangla}
            </span>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="min-h-[38px] min-w-[38px] rounded-xl bg-[#07111a] border border-white/15 text-slate-200 flex items-center justify-center hover:bg-[#112231]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="text-center">
            <div className="text-xs sm:text-sm font-extrabold text-amber-300">
              {lang === 'bn'
                ? `${MONTH_NAMES_BN[viewMonth]} ${formatNum(viewYear, 'bn')}`
                : `${MONTH_NAMES_EN[viewMonth]} ${viewYear}`}
            </div>
            <div className="text-[10px] text-slate-400">
              {selectedTri.hijriMonth} · {selectedTri.banglaMonth}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={jumpToday}
              className="min-h-[38px] px-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-bold"
            >
              {lang === 'bn' ? 'আজ' : 'Today'}
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-[#07111a] border border-white/15 text-slate-200 flex items-center justify-center hover:bg-[#112231]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
          {(lang === 'bn' ? WEEKDAYS_BN : WEEKDAYS_EN).map((wd, i) => (
            <div key={wd} className={i === 5 ? 'text-emerald-400' : ''}>
              {wd}
            </div>
          ))}
        </div>

        {/* Tri-Calendar Day Grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="min-h-[54px] rounded-xl bg-[#07111a]/30" />;
            }
            const isSelected = cell.day === selectedDay;
            const hasBn = cell.events.some((e) => e.calendar === 'bn');
            const hasEn = cell.events.some((e) => e.calendar === 'en');
            const hasAr = cell.events.some((e) => e.calendar === 'ar');

            return (
              <button
                key={cell.day}
                type="button"
                onClick={() => setSelectedDay(cell.day)}
                className={`min-h-[54px] p-1 rounded-xl border flex flex-col items-center justify-between transition-all ${
                  isSelected
                    ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.22)]'
                    : cell.isToday
                      ? 'bg-emerald-500/15 border-emerald-400/50'
                      : 'bg-[#07111a] border-white/10 hover:border-white/25'
                }`}
              >
                <span
                  className={`text-xs font-extrabold font-mono-num ${
                    isSelected ? 'text-amber-300' : cell.isToday ? 'text-emerald-300' : 'text-slate-100'
                  }`}
                >
                  {formatNum(cell.day, lang)}
                </span>
                <div className="flex items-center gap-1 text-[9px] font-mono-num leading-none">
                  <span style={{ color: siteConfig.banglaColor || '#fbbf24' }}>
                    {formatNum(cell.tri.banglaDay, lang)}
                  </span>
                  <span className="text-slate-600">/</span>
                  <span style={{ color: siteConfig.hijriColor || '#34d399' }}>
                    {formatNum(cell.tri.hijriDay, lang)}
                  </span>
                </div>
                <div className="h-1.5 flex items-center justify-center gap-0.5">
                  {hasBn && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                  {hasEn && <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />}
                  {hasAr && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Date Details & Event List */}
        <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-100">{selectedTri.gregorian}</span>
            <div className="text-[11px] font-semibold flex gap-2">
              <span style={{ color: siteConfig.hijriColor || '#34d399' }}>{selectedTri.hijri}</span>
              <span className="text-slate-600">·</span>
              <span style={{ color: siteConfig.banglaColor || '#fbbf24' }}>{selectedTri.bangla}</span>
            </div>
          </div>

          {selectedDayEvents.length === 0 ? (
            <p className="text-[11px] text-slate-400 py-1">
              {lang === 'bn'
                ? 'এই তারিখে কোনো নির্ধারিত বিশেষ দিবস নেই। রঙিন বিন্দুযুক্ত তারিখে ট্যাপ করে ৯০টি ইভেন্ট দেখুন।'
                : 'No scheduled special events on this date. Tap any dotted day to view events.'}
            </p>
          ) : (
            <div className="space-y-2 pt-1">
              {selectedDayEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setModalEvent(ev)}
                  className="w-full text-left rounded-xl bg-[#0c1a26] border border-amber-500/25 hover:border-amber-400 p-2.5 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-amber-300 truncate">
                      {lang === 'bn' ? ev.titleBn : ev.titleEn}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      {lang === 'bn' ? ev.shariahLabelBn : ev.shariahLabelEn}
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[10px] font-bold flex items-center gap-1 shrink-0">
                    <Sparkles className="w-3 h-3" />
                    <span>{lang === 'bn' ? 'শরয়ী ব্যাখ্যা' : 'Details'}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Security & Opt-In Hadi Hisab Lock Settings */}
      <form onSubmit={handleSavePins} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{lang === 'bn' ? 'হাদি হিসাব লক ও নিরাপত্তা' : 'Hadi Hisab Lock & Security'}</span>
          </div>
          <button
            type="button"
            onClick={handleToggleHisabLock}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors shrink-0 ${
              hisabLockOn
                ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                : 'bg-white/5 border-white/10 text-slate-300'
            }`}
          >
            {hisabLockOn
              ? lang === 'bn'
                ? 'হিসাব লক চালু'
                : 'Lock ON'
              : lang === 'bn'
                ? 'লক বন্ধ (খোলা)'
                : 'Lock OFF'}
          </button>
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          {hisabLockOn
            ? lang === 'bn'
              ? 'হাদি হিসাবে ঢোকার সময় পিন বা ফিঙ্গারপ্রিন্ট চাইবে। চাইলে যেকোনো সময় বন্ধ করতে পারবেন।'
              : 'Hadi Hisab asks for your PIN or Fingerprint upon entry.'
            : lang === 'bn'
              ? 'ডিফল্টভাবে হাদি হিসাবে কোনো লক নেই — সরাসরি ঢোকা যাবে। প্রয়োজন হলে এখান থেকে পিন বা ফিঙ্গারপ্রিন্ট চালু করুন।'
              : 'No lock by default — opens immediately. Enable PIN or Fingerprint lock here anytime.'}
        </p>

        {hisabLockOn && (
          <div className="rounded-xl bg-[#07111a] border border-amber-500/25 p-3 space-y-3">
            <div className="text-[11px] font-bold text-amber-300">
              {lang === 'bn' ? 'লকের ধরন বাছাই করুন:' : 'Choose Lock Method:'}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'pin', bn: 'পিন কোড', en: 'PIN Code' },
                  { id: 'biometric', bn: 'ফিঙ্গারপ্রিন্ট', en: 'Fingerprint' },
                  { id: 'both', bn: 'দুটোই', en: 'Both' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setSecurity((prev) => ({
                      ...prev,
                      hisabLockMode: m.id,
                      biometricEnabled: m.id === 'biometric' || m.id === 'both' ? true : prev.biometricEnabled,
                    }))
                  }
                  className={`min-h-[38px] rounded-xl text-[11px] font-bold border transition-colors ${
                    hisabMode === m.id
                      ? 'bg-amber-500 border-amber-500 text-[#07111a]'
                      : 'bg-[#0c1a26] border-white/10 text-slate-300'
                  }`}
                >
                  {lang === 'bn' ? m.bn : m.en}
                </button>
              ))}
            </div>

            {(hisabMode === 'pin' || hisabMode === 'both') && (
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  {lang === 'bn' ? 'হাদি হিসাবের পিন সেট করুন (কমপক্ষে ৪ সংখ্যা)' : 'Set Hadi Hisab PIN (min 4 chars)'}
                </label>
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={newHisabPin}
                    onChange={(e) => {
                      setNewHisabPin(e.target.value);
                      setPinError('');
                    }}
                    placeholder={lang === 'bn' ? 'আপনার গোপন পিন লিখুন...' : 'Enter custom PIN...'}
                    className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#0c1a26] border border-white/15 text-xs text-white"
                  />
                </div>
              </div>
            )}

            {(hisabMode === 'biometric' || hisabMode === 'both') && (
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => void handleRegisterFingerprint()}
                  className="w-full min-h-[40px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Fingerprint className="w-4 h-4" />
                  <span>
                    {security.biometricCredentialId
                      ? lang === 'bn'
                        ? 'ফিঙ্গারপ্রিন্ট যুক্ত আছে (পুনরায় সেট করুন)'
                        : 'Fingerprint Linked (Re-register)'
                      : lang === 'bn'
                        ? 'ফিঙ্গারপ্রিন্ট / বায়োমেট্রিক সেট করুন'
                        : 'Register Fingerprint / Biometric'}
                  </span>
                </button>
                {bioMsg && <p className="text-[11px] text-amber-300 text-center">{bioMsg}</p>}
              </div>
            )}
          </div>
        )}

        {security.isAdminLoggedIn && (
          <div className="pt-1 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'অ্যাডমিন পিন/পাসওয়ার্ড' : 'Admin PIN'}
              </label>
              <button
                type="button"
                onClick={() => setSecurity((s) => ({ ...s, biometricEnabled: !s.biometricEnabled }))}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 ${
                  security.biometricEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-400'
                }`}
              >
                <Fingerprint className="w-3 h-3" />
                <span>{security.biometricEnabled ? 'Admin Bio ON' : 'Admin Bio OFF'}</span>
              </button>
            </div>
            <div className="relative">
              <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={newAdminPin}
                onChange={(e) => setNewAdminPin(e.target.value)}
                className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
              />
            </div>
          </div>
        )}

        {pinError && (
          <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
            {pinError}
          </div>
        )}

        {(hisabLockOn || security.isAdminLoggedIn) && (
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-bold text-[#07111a]">
            {pinSaved ? (lang === 'bn' ? 'নিরাপত্তা সেটিংস সেভ হয়েছে!' : 'Security Saved!') : lang === 'bn' ? 'পিন ও লক সেভ করুন' : 'Save Lock Settings'}
          </button>
        )}
      </form>

      {/* Admin Access Box */}
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 space-y-2.5">
        {!security.isAdminLoggedIn ? (
          <button
            onClick={openAdminPanel}
            className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
          >
            <Crown className="w-4 h-4" />
            <span>{lang === 'bn' ? 'অ্যাডমিন প্যানেল লগইন' : 'Admin Panel Login'}</span>
          </button>
        ) : (
          <>
            <button
              onClick={openAdminPanel}
              className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
            >
              <Crown className="w-4 h-4" />
              <span>{lang === 'bn' ? 'অ্যাডমিন কন্ট্রোল সেন্টার খুলুন' : 'Open Admin Control Center'}</span>
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href="/hadi-assistant-cloudflare-pages.zip"
                download="hadi-assistant-cloudflare-pages.zip"
                className="min-h-[44px] px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{lang === 'bn' ? 'Cloudflare Build ZIP' : 'Cloudflare Build ZIP'}</span>
              </a>
              <a
                href="/hadi-assistant-github-source.zip"
                download="hadi-assistant-github-source.zip"
                className="min-h-[44px] px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{lang === 'bn' ? 'GitHub সোর্স কোড ZIP' : 'GitHub Source ZIP'}</span>
              </a>
            </div>
            <button
              onClick={handleAdminLogout}
              className="w-full min-h-[46px] rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>{lang === 'bn' ? 'অ্যাডমিন থেকে লগআউট করুন (বিজ্ঞাপন চালু হবে)' : 'Admin Logout (Resumes User Ads)'}</span>
            </button>
          </>
        )}
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-100">Install on iPhone / iPad</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              1. Tap the <strong>Share</strong> icon in Safari.<br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
            </p>
            <button onClick={() => setShowIOSGuide(false)} className="w-full min-h-[44px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Event Islamic/Shariah Analysis Modal */}
      <EventShariahModal event={modalEvent} lang={lang} onClose={() => setModalEvent(null)} />
    </div>
  );
};
