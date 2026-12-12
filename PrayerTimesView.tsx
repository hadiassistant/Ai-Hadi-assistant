import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BellOff, ChevronDown, ChevronUp, Compass, MapPin, Music, Square, Volume2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNum } from '../../utils/i18n';
import { BD_CITIES, computePrayerTimes, fmtMinutes } from '../../utils/prayerMath';

interface AlarmTone {
  id: string;
  bn: string;
  en: string;
  notes: number[];
  stepSec: number;
  wave: OscillatorType;
}

const ISLAMIC_RINGTONES: AlarmTone[] = [
  {
    id: 'madina_dawn',
    bn: '১. মদিনা ফজর কল (৩০ সে.)',
    en: '1. Madina Dawn Tone (30s)',
    notes: [440, 493.88, 554.37, 659.25, 554.37, 493.88, 440, 392, 440, 554.37],
    stepSec: 0.6,
    wave: 'sine',
  },
  {
    id: 'hijaz_azan',
    bn: '২. হিজাজ মৃদু আজান সুর (৩০ সে.)',
    en: '2. Hijaz Serenity Melody (30s)',
    notes: [392, 440, 523.25, 587.33, 523.25, 440, 415.3, 392, 349.23, 392],
    stepSec: 0.65,
    wave: 'triangle',
  },
  {
    id: 'noor_durood',
    bn: '৩. নূরানি দরুদ চিম (৩০ সে.)',
    en: '3. Noorani Chime (30s)',
    notes: [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 523.25, 440],
    stepSec: 0.55,
    wave: 'sine',
  },
  {
    id: 'tahajjud_soft',
    bn: '৪. তাহাজ্জুদ প্রশান্তি বেল (৩০ সে.)',
    en: '4. Tahajjud Soft Bell (30s)',
    notes: [329.63, 392, 440, 493.88, 440, 392, 329.63, 293.66, 329.63, 392],
    stepSec: 0.75,
    wave: 'sine',
  },
];

interface PrayerGuideItem {
  key: string;
  bn: string;
  en: string;
  startMin: number;
  endMin: number;
  highlight?: boolean;
  alarmable: boolean;
  rakatBn: string;
  ruleBn: string;
  ruleEn: string;
}

interface NaflItem {
  key: string;
  bn: string;
  en: string;
  timeTextBn: string;
  timeTextEn: string;
  triggerMin?: number;
  alarmable: boolean;
  rakatBn: string;
  ruleBn: string;
  ruleEn: string;
}

export const PrayerTimesView: React.FC = () => {
  const { lang } = useApp();
  const [cityId, setCityId] = useState<string>(() => localStorage.getItem('hadi_prayer_city') || 'dhaka');
  const [customCoords, setCustomCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedToneId, setSelectedToneId] = useState<string>(
    () => localStorage.getItem('hadi_prayer_tone') || 'madina_dawn'
  );
  const [alarms, setAlarms] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(
        localStorage.getItem('hadi_prayer_alarms') ||
          '{"fajr":true,"jummah":true,"dhuhr":true,"asr":true,"maghrib":true,"isha":true,"tahajjud":false,"ishraq":false,"chasht":false,"awwabin":false}'
      );
    } catch {
      return { fajr: true, jummah: true, dhuhr: true, asr: true, maghrib: true, isha: true };
    }
  });

  const [expandedKey, setExpandedKey] = useState<string | null>('fajr');
  const [isPlayingTone, setIsPlayingTone] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const audioCtxRef = useRef<AudioContext | null>(null);
  const loopTimerRef = useRef<number | null>(null);
  const stopTimeoutRef = useRef<number | null>(null);
  const lastTriggeredMinRef = useRef<number>(-1);

  useEffect(() => {
    localStorage.setItem('hadi_prayer_city', cityId);
  }, [cityId]);

  useEffect(() => {
    localStorage.setItem('hadi_prayer_tone', selectedToneId);
  }, [selectedToneId]);

  useEffect(() => {
    localStorage.setItem('hadi_prayer_alarms', JSON.stringify(alarms));
  }, [alarms]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(id);
  }, []);

  const stopRingtone = () => {
    if (loopTimerRef.current) {
      window.clearInterval(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (stopTimeoutRef.current) {
      window.clearTimeout(stopTimeoutRef.current);
      stopTimeoutRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // Ignore
      }
      audioCtxRef.current = null;
    }
    setIsPlayingTone(false);
  };

  useEffect(() => () => stopRingtone(), []);

  const playRingtone30s = (toneId: string) => {
    stopRingtone();
    const tone = ISLAMIC_RINGTONES.find((t) => t.id === toneId) || ISLAMIC_RINGTONES[0];
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      setIsPlayingTone(true);

      const playPhrase = () => {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') return;
        const baseTime = ctx.currentTime;
        tone.notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = tone.wave;
          osc.frequency.value = freq;
          const start = baseTime + i * tone.stepSec;
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.exponentialRampToValueAtTime(0.16, start + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, start + tone.stepSec * 0.92);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + tone.stepSec * 0.95);
        });
      };

      playPhrase();
      const phraseMs = Math.round(tone.notes.length * tone.stepSec * 1000) + 250;
      loopTimerRef.current = window.setInterval(playPhrase, phraseMs);
      stopTimeoutRef.current = window.setTimeout(() => stopRingtone(), 30000);
    } catch {
      setIsPlayingTone(false);
    }
  };

  const city = BD_CITIES.find((c) => c.id === cityId) || BD_CITIES[0];
  const lat = customCoords ? customCoords.lat : city.lat;
  const lng = customCoords ? customCoords.lng : city.lng;

  const times = useMemo(() => computePrayerTimes(now, lat, lng), [now, lat, lng]);
  const curMin = now.getHours() * 60 + now.getMinutes();

  // Fajr & Jummah placed at the very top as requested
  const mainPrayers: PrayerGuideItem[] = [
    {
      key: 'fajr',
      bn: 'ফজরের নামাজ (১ম ওয়াক্ত)',
      en: 'Fajr Prayer (First)',
      startMin: times.fajr,
      endMin: times.sunrise,
      highlight: true,
      alarmable: true,
      rakatBn: '২ রাকাত সুন্নত (মুয়াক্কাদা) + ২ রাকাত ফরজ',
      ruleBn:
        'সুবহে সাদিক থেকে সূর্যোদয়ের আগ পর্যন্ত সময়। প্রথমে ২ রাকাত সুন্নত ও পরে ইমামের পেছনে বা একাকী ২ রাকাত ফরজ আদায় করবেন। ফরজ নামাজে কেরাত উচ্চস্বরে পড়া সুন্নত।',
      ruleEn: '2 Rakat Sunnat Muakkadah followed by 2 Rakat Farz before sunrise.',
    },
    {
      key: 'jummah',
      bn: 'জুমার নামাজ (শুক্রবার)',
      en: 'Jummah Prayer (Friday)',
      startMin: times.dhuhr,
      endMin: times.asr,
      highlight: true,
      alarmable: true,
      rakatBn: '৪ রাকাত কাবলাল জুমা + খুতবা + ২ রাকাত ফরজ + ৪+২ রাকাত বাদাল জুমা',
      ruleBn:
        'প্রতি শুক্রবার যোহরের ওয়াক্তে মসজিদে জামাতের সাথে আদায় করতে হয়। আজানের পর ৪ রাকাত কাবলাল জুমা পড়ে মনোযোগ দিয়ে খুতবা শুনবেন, তারপর ইমামের সাথে ২ রাকাত ফরজ এবং পরে ৪ রাকাত ও ২ রাকাত সুন্নত পড়বেন।',
      ruleEn: 'On Fridays at Dhuhr time: 4 Sunnat before Khutbah, listen to Khutbah, 2 Rakat Farz in congregation, then 4+2 Sunnat.',
    },
    {
      key: 'dhuhr',
      bn: 'যোহরের নামাজ',
      en: 'Dhuhr Prayer',
      startMin: times.dhuhr,
      endMin: times.asr,
      alarmable: true,
      rakatBn: '৪ রাকাত সুন্নত + ৪ রাকাত ফরজ + ২ রাকাত সুন্নত + ২ রাকাত নফল',
      ruleBn:
        'সূর্য মধ্য আকাশ থেকে পশ্চিম দিকে ঢলে পড়লে ওয়াক্ত শুরু হয়। নীরবে কেরাত পাঠ করে ৪ সুন্নত, ৪ ফরজ ও ২ সুন্নত আদায় করবেন।',
      ruleEn: '4 Sunnat, 4 Farz, 2 Sunnat (plus 2 optional Nafl) after solar noon.',
    },
    {
      key: 'asr',
      bn: 'আসরের নামাজ (হানাফি)',
      en: 'Asr Prayer (Hanafi)',
      startMin: times.asr,
      endMin: times.maghrib,
      alarmable: true,
      rakatBn: '৪ রাকাত সুন্নত (গায়রে মুয়াক্কাদা) + ৪ রাকাত ফরজ',
      ruleBn:
        'বস্তুর ছায়া দ্বিগুণ হলে হানাফি মতে আসর শুরু হয়। সুযোগ থাকলে ৪ রাকাত সুন্নত পড়ে ৪ রাকাত ফরজ নামাজ আদায় করবেন। সূর্যাস্তের মাকরুহ সময়ের আগেই পড়া উত্তম।',
      ruleEn: '4 optional Sunnat followed by 4 Rakat Farz before sunset.',
    },
    {
      key: 'maghrib',
      bn: 'মাগরিবের নামাজ (হিজরি দিন শুরু)',
      en: 'Maghrib Prayer',
      startMin: times.maghrib,
      endMin: times.isha,
      alarmable: true,
      rakatBn: '৩ রাকাত ফরজ + ২ রাকাত সুন্নত + ২ রাকাত নফল',
      ruleBn:
        'সূর্য ডোবার সাথে সাথে মাগরিব শুরু এবং এই সময় থেকে নতুন আরবি/হিজরি তারিখ শুরু হয়। ওয়াক্ত হওয়ার পর বিলম্ব না করে ৩ রাকাত ফরজ ও ২ রাকাত সুন্নত পড়বেন।',
      ruleEn: '3 Rakat Farz immediately after sunset followed by 2 Rakat Sunnat. Hijri date changes at Maghrib.',
    },
    {
      key: 'isha',
      bn: 'এশা ও বিতর নামাজ',
      en: 'Isha & Witr Prayer',
      startMin: times.isha,
      endMin: times.fajr,
      alarmable: true,
      rakatBn: '৪ সুন্নত (ঐচ্ছিক) + ৪ ফরজ + ২ সুন্নত + ২ নফল + ৩ রাকাত বিতর ওয়াজিব',
      ruleBn:
        'শফক অদৃশ্য হলে এশা শুরু হয়। ৪ ফরজ, ২ সুন্নত আদায় করে ৩ রাকাত বিতর ওয়াজিব (৩য় রাকাতে তাকবীর বলে দোয়া কুনুত পড়ে) আদায় করবেন।',
      ruleEn: '4 Farz, 2 Sunnat, and 3 Rakat Witr Wajib (with Dua Qunoot in 3rd rakat).',
    },
  ];

  // Daily & Yearly Nafl Prayers
  const dailyNafl: NaflItem[] = [
    {
      key: 'tahajjud',
      bn: 'তাহাজ্জুদ নামাজ (দৈনিক)',
      en: 'Tahajjud Prayer (Daily)',
      timeTextBn: `শেষ রাত (${fmtMinutes((times.isha + 180) % 1440, 'bn')} – ${fmtMinutes(times.fajr - 5, 'bn')})`,
      timeTextEn: 'Last third of night before Fajr',
      triggerMin: Math.round((times.fajr - 45 + 1440) % 1440),
      alarmable: true,
      rakatBn: '২ থেকে ৮ বা ১২ রাকাত (২ রাকাত করে)',
      ruleBn:
        'এশার পর ঘুমিয়ে রাতের শেষ তৃতীয়াংশে উঠে অজু করে ২ রাকাত করে লম্বা কেরাতে ও ধীরস্থিরভাবে আদায় করা হয়। এরপর বিতর না পড়ে থাকলে বিতর পড়বেন।',
      ruleEn: 'Prayed in pairs of 2 rakats during the last third of night before Fajr.',
    },
    {
      key: 'ishraq',
      bn: 'ইশরাক নামাজ (দৈনিক)',
      en: 'Ishraq Prayer (Daily)',
      timeTextBn: `${fmtMinutes(times.sunrise + 20, 'bn')} থেকে সকাল পর্যন্ত`,
      timeTextEn: `${fmtMinutes(times.sunrise + 20, 'en')} onwards`,
      triggerMin: Math.round(times.sunrise + 20),
      alarmable: true,
      rakatBn: '২ বা ৪ রাকাত (২ রাকাত করে)',
      ruleBn:
        'সূর্যোদয়ের প্রায় ২০ মিনিট পর সূর্য ভালোভাবে উঠে গেলে ২ বা ৪ রাকাত নফল পড়লে একটি কবুল হজ ও ওমরাহর সওয়াব পাওয়া যায় (হাদিস)।',
      ruleEn: '2 or 4 Rakat prayed ~20 minutes after sunrise.',
    },
    {
      key: 'chasht',
      bn: 'চাশত / সালাতুদ দুহা (দৈনিক)',
      en: 'Duha / Chasht Prayer (Daily)',
      timeTextBn: `${fmtMinutes(times.sunrise + 90, 'bn')} – ${fmtMinutes(times.dhuhr - 45, 'bn')}`,
      timeTextEn: 'Mid-morning before Zawal',
      triggerMin: Math.round(times.sunrise + 120),
      alarmable: true,
      rakatBn: '২, ৪, ৮ বা ১২ রাকাত (২ রাকাত করে)',
      ruleBn:
        'বেলা বাড়ার পর সূর্যের তাপ বৃদ্ধি পেলে এবং দুপুরের নিষিদ্ধ সময়ের (যোহরের ৪৫ মিনিট আগে) আগেই ২ থেকে ৮ রাকাত আদায় করবেন। এটি শরীরের ৩৬০টি জোড়ার সদকা আদায় করে।',
      ruleEn: '2 to 8 Rakat during mid-morning well before solar noon.',
    },
    {
      key: 'awwabin',
      bn: 'আওয়াবিন নামাজ (দৈনিক)',
      en: 'Awwabin Prayer (Daily)',
      timeTextBn: `মাগরিবের পর (${fmtMinutes(times.maghrib + 15, 'bn')})`,
      timeTextEn: 'Right after Maghrib Sunnat',
      triggerMin: Math.round(times.maghrib + 15),
      alarmable: true,
      rakatBn: '৬ রাকাত (২ রাকাত করে)',
      ruleBn:
        'মাগরিবের ৩ ফরজ ও ২ সুন্নতের পর এশার আগ পর্যন্ত মাঝে কথা না বলে ৬ রাকাত নফল পড়লে ১২ বছরের ইবাদতের সওয়াব লাভের বর্ণনা রয়েছে।',
      ruleEn: '6 Rakat (in sets of 2) immediately after Maghrib prayer.',
    },
    {
      key: 'tasbih',
      bn: 'সালাতুত তাসবিহ',
      en: 'Salatul Tasbih',
      timeTextBn: 'নিষিদ্ধ ৩ সময় ব্যতীত যেকোনো সময়',
      timeTextEn: 'Anytime outside forbidden times',
      alarmable: false,
      rakatBn: '৪ রাকাত (প্রতি রাকাতে ৭৫ বার করে মোট ৩০০ বার তাসবিহ)',
      ruleBn:
        '১ম রাকাতে ছানা, সূরা ফাতিহা ও সূরার পর দাঁড়ানো অবস্থায় ১৫ বার "সুবহানাল্লাহি ওয়াল হামদুলিল্লাহি ওয়া লা ইলাহা ইল্লাল্লাহু ওয়াল্লাহু আকবার" পড়বেন। রুকুতে ১০ বার, রুকু থেকে দাঁড়িয়ে ১০ বার, প্রথম সেজদায় ১০ বার, দুই সেজদার মাঝে বসে ১০ বার, দ্বিতীয় সেজদায় ১০ বার এবং সেজদা থেকে উঠে বসে ১০ বার (মোট ৭৫ বার) পড়বেন। এভাবে ৪ রাকাত সম্পন্ন করবেন।',
      ruleEn: '4 Rakat containing 300 repetitions of the 3rd Kalima tasbih distributed across standing, ruku, and sujood.',
    },
    {
      key: 'hajat_istikhara',
      bn: 'সালাতুল হাজত, তওবা ও ইস্তিখারা',
      en: 'Hajat, Tawbah & Istikhara',
      timeTextBn: 'যেকোনো হালাল প্রয়োজন বা গুনাহ মাফের সময়',
      timeTextEn: 'Whenever seeking help, forgiveness, or guidance',
      alarmable: false,
      rakatBn: '২ রাকাত করে নফল নামাজ',
      ruleBn:
        'উত্তমরূপে অজু করে ২ রাকাত নফল পড়ে আল্লাহর প্রশংসা ও দরুদ পাঠ করে কাঙ্ক্ষিত حاجত/তওবা/ইস্তিখারার দোয়া পড়ে মুনাজাত করবেন।',
      ruleEn: '2 Rakat Nafl followed by praising Allah, Durood, and specific dua.',
    },
  ];

  const yearlyNafl: NaflItem[] = [
    {
      key: 'tarawih',
      bn: 'তারাবিহ নামাজ (রমজান মাসব্যাপী)',
      en: 'Tarawih Prayer (Ramadan)',
      timeTextBn: 'রমজানের প্রতি রাতে এশার ফরজ ও সুন্নতের পর',
      timeTextEn: 'Every night of Ramadan after Isha',
      alarmable: false,
      rakatBn: '২০ রাকাত (২ রাকাত করে, প্রতি ৪ রাকাত পর তাসবিহ ও দোয়া)',
      ruleBn:
        'রমজান মাসে এশার ফরজ ও সুন্নত পড়ে ২ রাকাত করে ১০ সালামে ২০ রাকাত তারাবিহ পড়ে বিতর আদায় করতে হয়।',
      ruleEn: '20 Rakat in sets of 2 after Isha during Ramadan, followed by Witr.',
    },
    {
      key: 'qadr',
      bn: 'শবে কদর / লাইলাতুল কদরের নামাজ',
      en: 'Laylatul Qadr Prayer',
      timeTextBn: 'রমজানের শেষ ১০ দিনের বেজোড় রাত (২১, ২৩, ২৫, ২৭, ২৯)',
      timeTextEn: 'Odd nights of the last 10 days of Ramadan',
      alarmable: false,
      rakatBn: '২ রাকাত করে যথাসাধ্য নফল, কোরআন তিলাওয়াত ও দোয়া',
      ruleBn:
        'নীরব ও একাগ্রচিত্তে ২ রাকাত করে নফল নামাজ পড়বেন এবং বেশি বেশি "আল্লাহুম্মা ইন্নাকা আফুউন তুহিব্বুল আফওয়া ফা‘ফু আন্নি" পড়বেন।',
      ruleEn: 'Pray 2 Rakat sets at night with Quran recitation and forgiveness dua.',
    },
    {
      key: 'barat_miraj',
      bn: 'শবে বরাত ও শবে মেরাজের নফল ইবাদত',
      en: 'Mid-Shaban & Miraj Night',
      timeTextBn: '১৫ শাবান রাত ও ২৭ রজব রাত',
      timeTextEn: '15th Shaban & 27th Rajab nights',
      alarmable: false,
      rakatBn: 'একাকী ২ রাকাত করে নফল, ইস্তিগফার ও তওবা',
      ruleBn:
        'কোনো বিশেষ জামাত বা নির্দিষ্ট রাকাত বাধ্যতামূলক নয়; ঘরে একাকী ২ রাকাত করে যতটুকু সহজ হয় নফল নামাজ ও ইস্তিগফার করবেন।',
      ruleEn: 'Individual 2-rakat voluntary prayers, dhikr, and repentance at night.',
    },
    {
      key: 'ashura',
      bn: 'আশুরার নফল ও রোজা (১০ মহররম)',
      en: 'Ashura Prayer & Fast (10 Muharram)',
      timeTextBn: '৯-১০ অথবা ১০-১১ মহররম',
      timeTextEn: '9th-10th or 10th-11th Muharram',
      alarmable: false,
      rakatBn: '২ রাকাত করে নফল ও নফল রোজা',
      ruleBn:
        '১০ মহররমের সাথে ৯ অথবা ১১ মহররম মিলিয়ে ২টি রোজা রাখা সুন্নত এবং সাধারণ নিয়মে ২ রাকাত করে নফল পড়া মুস্তাহাব।',
      ruleEn: 'Fast two consecutive days (9-10 or 10-11 Muharram) and offer Nafl prayers.',
    },
    {
      key: 'eid',
      bn: 'ঈদুল ফিতর ও ঈদুল আজহার নামাজ (ওয়াজিব)',
      en: 'Eid-ul-Fitr & Eid-ul-Adha (Wajib)',
      timeTextBn: 'ঈদের দিন সূর্য ওঠার ২০ মিনিট পর থেকে যোহরের আগ পর্যন্ত',
      timeTextEn: 'Morning after sunrise on Eid days',
      alarmable: false,
      rakatBn: '২ রাকাত ওয়াজিব (অতিরিক্ত ৬ তাকবীরসহ)',
      ruleBn:
        '১ম রাকাতে তাকবীরে তাহরিমা ও ছানার পর অতিরিক্ত ৩ তাকবীর (হাত তুলে কানের লতি পর্যন্ত, ৩য় তাকবীরের পর হাত বেঁধে কেরাত); ২য় রাকাতে কেরাতের পর রুকুর আগে অতিরিক্ত ৩ তাকবীর এবং ৪র্থ তাকবীরে রুকুতে যাবেন।',
      ruleEn: '2 Rakat Wajib with 6 extra Takbeers (3 in 1st before Qiraat, 3 in 2nd before Ruku).',
    },
    {
      key: 'wudu_masjid',
      bn: 'তাহিয়্যাতুল অজু ও দুখুলুল মাসজিদ',
      en: 'Tahiyyatul Wudu & Masjid Entry',
      timeTextBn: 'প্রতিবার অজু করার পর ও মসজিদে প্রবেশের পর',
      timeTextEn: 'After ablution & upon entering a mosque',
      alarmable: false,
      rakatBn: '২ রাকাত নফল',
      ruleBn:
        'অজু শেষ করে অথবা মসজিদে প্রবেশ করে বসার আগেই ২ রাকাত নফল পড়া অত্যন্ত ফজিলতপূর্ণ সুন্নত।',
      ruleEn: 'Pray 2 Rakat Nafl after completing Wudu or before sitting in a mosque.',
    },
  ];

  // Auto-trigger 30-second alarm when current minute hits any enabled prayer/nafl alarm
  useEffect(() => {
    const roundedCur = curMin;
    if (lastTriggeredMinRef.current === roundedCur) return;

    const allTimed = [
      ...mainPrayers.map((p) => ({ key: p.key, min: Math.round(p.startMin) })),
      ...dailyNafl.filter((n) => typeof n.triggerMin === 'number').map((n) => ({ key: n.key, min: n.triggerMin! })),
    ];

    const hit = allTimed.find((t) => alarms[t.key] && Math.abs(t.min - roundedCur) === 0);
    if (hit) {
      lastTriggeredMinRef.current = roundedCur;
      playRingtone30s(selectedToneId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curMin, alarms, selectedToneId]);

  const scheduleCheckOrder = [
    { key: 'fajr', bn: 'ফজর', en: 'Fajr', min: times.fajr },
    { key: 'dhuhr', bn: now.getDay() === 5 ? 'জুমা' : 'যোহর', en: now.getDay() === 5 ? 'Jummah' : 'Dhuhr', min: times.dhuhr },
    { key: 'asr', bn: 'আসর', en: 'Asr', min: times.asr },
    { key: 'maghrib', bn: 'মাগরিব', en: 'Maghrib', min: times.maghrib },
    { key: 'isha', bn: 'এশা', en: 'Isha', min: times.isha },
  ];
  const nextWaqt = scheduleCheckOrder.find((w) => w.min > curMin) || scheduleCheckOrder[0];
  const diffMin = nextWaqt.min > curMin ? Math.round(nextWaqt.min - curMin) : Math.round(1440 - curMin + nextWaqt.min);
  const remH = Math.floor(diffMin / 60);
  const remM = diffMin % 60;

  const detectGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setCustomCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  };

  return (
    <div className="space-y-4">
      {/* Header + Next Waqt + City Selector */}
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {lang === 'bn' ? 'নামাজের সময়, নিয়ম ও অ্যালার্ম' : 'Prayer Times, Rules & Alarm'}
              </h2>
              <p className="text-xs text-slate-400">
                {customCoords
                  ? lang === 'bn'
                    ? 'জিপিএস অবস্থান সক্রিয়'
                    : 'GPS Location Active'
                  : lang === 'bn'
                    ? `${city.bn} · হানাফি সময়সূচি`
                    : `${city.en} · Hanafi Schedule`}
              </p>
            </div>
          </div>
          {isPlayingTone ? (
            <button
              type="button"
              onClick={stopRingtone}
              className="min-h-[40px] px-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{lang === 'bn' ? 'থামান' : 'Stop'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => playRingtone30s(selectedToneId)}
              className="min-h-[40px] px-3 rounded-xl bg-amber-500/15 text-amber-300 text-xs font-semibold flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" />
              <span>{lang === 'bn' ? '৩০ সে. টেস্ট' : '30s Test'}</span>
            </button>
          )}
        </div>

        <div className="rounded-xl bg-[#07111a] border border-emerald-500/25 p-3.5 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-emerald-300">
              {lang === 'bn' ? 'পরবর্তী ওয়াক্ত' : 'Upcoming Prayer'}
            </div>
            <div className="text-lg font-bold text-white">{lang === 'bn' ? nextWaqt.bn : nextWaqt.en}</div>
          </div>
          <div className="text-right">
            <div className="text-base font-bold text-amber-400 font-mono-num">{fmtMinutes(nextWaqt.min, lang)}</div>
            <div className="text-[11px] text-slate-400 font-mono-num">
              {lang === 'bn'
                ? `বাকি ${formatNum(remH, 'bn')} ঘণ্টা ${formatNum(remM, 'bn')} মিনিট`
                : `in ${remH}h ${remM}m`}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <select
            value={cityId}
            onChange={(e) => {
              setCustomCoords(null);
              setCityId(e.target.value);
            }}
            className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs"
          >
            {BD_CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'bn' ? c.bn : c.en}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={detectGps}
            className="min-h-[42px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span>GPS</span>
          </button>
        </div>
      </div>

      {/* Islamic 30-Second Alarm Ringtone Picker */}
      <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
            <Music className="w-4 h-4" />
            <span>{lang === 'bn' ? 'ইসলামিক অ্যালার্ম রিংটোন (৩০ সেকেন্ড)' : 'Islamic Alarm Ringtones (30s)'}</span>
          </div>
          {isPlayingTone && (
            <span className="text-[11px] text-emerald-400 font-semibold animate-pulse">
              {lang === 'bn' ? 'বাজছে...' : 'Playing...'}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ISLAMIC_RINGTONES.map((tone) => {
            const active = selectedToneId === tone.id;
            return (
              <div
                key={tone.id}
                onClick={() => setSelectedToneId(tone.id)}
                className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  active ? 'bg-emerald-500/15 border-emerald-500/50' : 'bg-[#07111a] border-white/10'
                }`}
              >
                <span className={`text-xs font-semibold truncate ${active ? 'text-emerald-300' : 'text-slate-200'}`}>
                  {lang === 'bn' ? tone.bn : tone.en}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedToneId(tone.id);
                    if (isPlayingTone && active) stopRingtone();
                    else playRingtone30s(tone.id);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-bold shrink-0"
                >
                  {isPlayingTone && active ? (lang === 'bn' ? 'থামান' : 'Stop') : lang === 'bn' ? 'শুনুন' : 'Play'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Farz & Jummah Schedule (Fajr & Jummah first) with Side Alarm & Reading Rules */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-amber-400 px-1">
          {lang === 'bn' ? 'ফজর, জুমা ও দৈনিক ওয়াক্তসমূহ (সময় ও পড়ার নিয়ম)' : 'Fajr, Jummah & Daily Prayers'}
        </div>
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 divide-y divide-white/10 overflow-hidden">
          {mainPrayers.map((w) => {
            const alarmOn = !!alarms[w.key];
            const isOpen = expandedKey === w.key;
            return (
              <div key={w.key} className={w.highlight ? 'bg-amber-500/[0.06]' : ''}>
                <div className="flex items-center justify-between px-4 py-3.5 gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isOpen ? null : w.key)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className={`text-sm font-bold ${w.highlight ? 'text-amber-300' : 'text-slate-100'}`}>
                        {lang === 'bn' ? w.bn : w.en}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <div className="text-xs text-slate-300 font-mono-num mt-0.5">
                      {lang === 'bn'
                        ? `শুরু: ${fmtMinutes(w.startMin, lang)} · শেষ: ${fmtMinutes(w.endMin, lang)}`
                        : `Start: ${fmtMinutes(w.startMin, lang)} · End: ${fmtMinutes(w.endMin, lang)}`}
                    </div>
                    <div className="text-[11px] text-emerald-400 mt-0.5">{w.rakatBn}</div>
                  </button>

                  {w.alarmable && (
                    <button
                      type="button"
                      onClick={() => setAlarms((prev) => ({ ...prev, [w.key]: !prev[w.key] }))}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors ${
                        alarmOn
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-white/5 text-slate-400 border border-white/10'
                      }`}
                    >
                      {alarmOn ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                      <span>{alarmOn ? (lang === 'bn' ? 'অ্যালার্ম' : 'On') : lang === 'bn' ? 'বন্ধ' : 'Off'}</span>
                    </button>
                  )}
                </div>

                {isOpen && (
                  <div className="px-4 pb-3.5 pt-1 text-xs text-slate-300 bg-[#07111a]/60 border-t border-white/5 leading-relaxed">
                    <span className="font-bold text-amber-300">{lang === 'bn' ? 'পড়ার নিয়ম: ' : 'How to Pray: '}</span>
                    {lang === 'bn' ? w.ruleBn : w.ruleEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Daily Nafl Prayers with Rules & Side Alarms */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-emerald-300 px-1">
          {lang === 'bn' ? 'সারাদিনের নফল নামাজসমূহ (সময়, নিয়ম ও অ্যালার্ম)' : 'Daily Nafl Prayers'}
        </div>
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 divide-y divide-white/10 overflow-hidden">
          {dailyNafl.map((n) => {
            const alarmOn = !!alarms[n.key];
            const isOpen = expandedKey === n.key;
            return (
              <div key={n.key}>
                <div className="flex items-center justify-between px-4 py-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isOpen ? null : n.key)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-bold text-slate-100">{lang === 'bn' ? n.bn : n.en}</span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <div className="text-[11px] text-amber-300 mt-0.5">{lang === 'bn' ? n.timeTextBn : n.timeTextEn}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{n.rakatBn}</div>
                  </button>

                  {n.alarmable && (
                    <button
                      type="button"
                      onClick={() => setAlarms((prev) => ({ ...prev, [n.key]: !prev[n.key] }))}
                      className={`min-h-[38px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-colors ${
                        alarmOn
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-white/5 text-slate-400 border border-white/10'
                      }`}
                    >
                      {alarmOn ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                      <span>{alarmOn ? (lang === 'bn' ? 'চালু' : 'On') : lang === 'bn' ? 'অফ' : 'Off'}</span>
                    </button>
                  )}
                </div>

                {isOpen && (
                  <div className="px-4 pb-3.5 pt-1 text-xs text-slate-300 bg-[#07111a]/60 border-t border-white/5 leading-relaxed">
                    <span className="font-bold text-emerald-300">{lang === 'bn' ? 'পড়ার নিয়ম: ' : 'Procedure: '}</span>
                    {lang === 'bn' ? n.ruleBn : n.ruleEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Yearly & Special Nafl Prayers */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-amber-300 px-1">
          {lang === 'bn' ? 'সারা বছরের বিশেষ ও মৌসুমি নফল নামাজ (নিয়ম ও পদ্ধতি)' : 'Yearly & Special Nafl Prayers'}
        </div>
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 divide-y divide-white/10 overflow-hidden">
          {yearlyNafl.map((n) => {
            const isOpen = expandedKey === n.key;
            return (
              <div key={n.key}>
                <button
                  type="button"
                  onClick={() => setExpandedKey(isOpen ? null : n.key)}
                  className="w-full text-left px-4 py-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-100">{lang === 'bn' ? n.bn : n.en}</div>
                    <div className="text-[11px] text-amber-300 mt-0.5">{lang === 'bn' ? n.timeTextBn : n.timeTextEn}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{n.rakatBn}</div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-3.5 pt-1 text-xs text-slate-300 bg-[#07111a]/60 border-t border-white/5 leading-relaxed">
                    <span className="font-bold text-amber-300">{lang === 'bn' ? 'পড়ার নিয়ম: ' : 'Procedure: '}</span>
                    {lang === 'bn' ? n.ruleBn : n.ruleEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
