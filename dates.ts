import { EVENTS_90, ScheduledEventItem } from '../data/events90';
import { Language } from '../types';
import { formatNum } from './i18n';
import { BD_CITIES, computePrayerTimes, fmtMinutes } from './prayerMath';

const BN_DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const BN_ENG_MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];
const EN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const BONGABDO_MONTHS_BN = [
  'বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন',
  'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র',
];
export const BONGABDO_MONTHS_EN = [
  'Boishakh', 'Jyoishtho', 'Asharh', 'Shrabon', 'Bhadro', 'Ashwin',
  'Kartik', 'Ogrohayon', 'Poush', 'Magh', 'Falgun', 'Choitro',
];

export const HIJRI_MONTHS_BN = [
  'মহররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি',
  'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ',
];
export const HIJRI_MONTHS_EN = [
  'Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Awwal', 'Jumada al-Thani',
  'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah',
];

function isGregorianLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function getBanglaDate(date: Date, lang: Language): { full: string; monthName: string; day: number; month: number; year: number } {
  const gYear = date.getFullYear();
  const pohelaCurrent = new Date(gYear, 3, 14);
  let bYear = gYear - 593;
  let start = pohelaCurrent;
  if (date < pohelaCurrent) {
    bYear -= 1;
    start = new Date(gYear - 1, 3, 14);
  }
  const diffDays = Math.floor(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
      86400000
  );
  const falgunDays = isGregorianLeap(start.getFullYear() + 1) ? 30 : 29;
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30];
  let rem = diffDays;
  let mIdx = 0;
  while (mIdx < 11 && rem >= lengths[mIdx]) {
    rem -= lengths[mIdx];
    mIdx++;
  }
  const bDay = rem + 1;
  const mName = lang === 'bn' ? BONGABDO_MONTHS_BN[mIdx] : BONGABDO_MONTHS_EN[mIdx];
  const full =
    lang === 'bn'
      ? `${formatNum(bDay, 'bn')} ${mName} ${formatNum(bYear, 'bn')}`
      : `${bDay} ${mName} ${bYear}`;
  return { full, monthName: mName, day: bDay, month: mIdx + 1, year: bYear };
}

export function getHijriDate(
  date: Date,
  hijriOffsetDays: number,
  lang: Language,
  afterMaghrib = false
): { full: string; monthName: string; day: number; month: number; year: number } {
  const maghribShift = afterMaghrib ? 1 : 0;
  const adjusted = new Date(date.getTime() + (hijriOffsetDays + maghribShift) * 86400000);

  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(adjusted);
    const day = Number(parts.find((p) => p.type === 'day')?.value || 1);
    const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
    const year = Number(parts.find((p) => p.type === 'year')?.value || 1448);
    if (month >= 1 && month <= 12 && year > 1300) {
      const mName = lang === 'bn' ? HIJRI_MONTHS_BN[month - 1] : HIJRI_MONTHS_EN[month - 1];
      const full =
        lang === 'bn'
          ? `${formatNum(day, 'bn')} ${mName} ${formatNum(year, 'bn')} হি.`
          : `${day} ${mName} ${year} AH`;
      return { full, monthName: mName, day, month, year };
    }
  } catch {
    // Fallback below
  }

  const jd =
    Math.floor(Date.UTC(adjusted.getFullYear(), adjusted.getMonth(), adjusted.getDate()) / 86400000) + 2440588;
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const m = Math.floor((24 * l) / 709);
  const d = l - Math.floor((709 * m) / 24);
  const y = 30 * n + j - 30;
  const mName =
    lang === 'bn'
      ? HIJRI_MONTHS_BN[m - 1] || HIJRI_MONTHS_BN[0]
      : HIJRI_MONTHS_EN[m - 1] || HIJRI_MONTHS_EN[0];
  const full =
    lang === 'bn'
      ? `${formatNum(d, 'bn')} ${mName} ${formatNum(y, 'bn')} হি.`
      : `${d} ${mName} ${y} AH`;
  return { full, monthName: mName, day: d, month: m, year: y };
}

function getMaghribMinutesForDate(date: Date): number {
  const savedCityId =
    typeof localStorage !== 'undefined' ? localStorage.getItem('hadi_prayer_city') || 'dhaka' : 'dhaka';
  const city = BD_CITIES.find((c) => c.id === savedCityId) || BD_CITIES[0];
  const times = computePrayerTimes(date, city.lat, city.lng);
  return times.maghrib;
}

export function getTriDatesForDate(targetDate: Date, hijriOffsetDays: number, lang: Language, forceAfterMaghrib?: boolean) {
  const maghribMin = getMaghribMinutesForDate(targetDate);
  const curMin = targetDate.getHours() * 60 + targetDate.getMinutes();
  const isAfterMaghrib = forceAfterMaghrib !== undefined ? forceAfterMaghrib : curMin >= maghribMin;

  const dayName = lang === 'bn' ? BN_DAYS[targetDate.getDay()] : EN_DAYS[targetDate.getDay()];
  const gDay = targetDate.getDate();
  const gMonthIdx = targetDate.getMonth() + 1;
  const gMonth = lang === 'bn' ? BN_ENG_MONTHS[targetDate.getMonth()] : EN_MONTHS[targetDate.getMonth()];
  const gYear = targetDate.getFullYear();

  const gregorian =
    lang === 'bn'
      ? `${dayName}, ${formatNum(gDay, 'bn')} ${gMonth} ${formatNum(gYear, 'bn')}`
      : `${dayName}, ${gDay} ${gMonth} ${gYear}`;

  const banglaObj = getBanglaDate(targetDate, lang);
  const hijriObj = getHijriDate(targetDate, hijriOffsetDays, lang, isAfterMaghrib);

  return {
    dayName,
    gregorian,
    gregorianDay: gDay,
    gregorianMonth: gMonthIdx,
    gregorianYear: gYear,
    bangla: banglaObj.full,
    banglaMonth: banglaObj.monthName,
    banglaDay: banglaObj.day,
    banglaMonthNum: banglaObj.month,
    banglaYear: banglaObj.year,
    hijri: hijriObj.full,
    hijriMonth: hijriObj.monthName,
    hijriDay: hijriObj.day,
    hijriMonthNum: hijriObj.month,
    hijriYear: hijriObj.year,
    isAfterMaghrib,
    maghribMinutes: maghribMin,
    maghribTimeStr: fmtMinutes(maghribMin, lang),
  };
}

export function getTriDates(dateOffsetDays: number, hijriOffsetDays: number, lang: Language) {
  const now = new Date(Date.now() + dateOffsetDays * 86400000);
  return getTriDatesForDate(now, hijriOffsetDays, lang);
}

/**
 * Computes ALL active scheduled events for the current timestamp (real-time exact 24-hour window):
 * - Bangla & English events start at 12:00 AM (00:00) on their calendar date for 24 hours.
 * - Arabic (Hijri) events start at Maghrib time on the evening that begins that Hijri date (respecting Admin hijriOffsetDays!)
 *   and remain active for exact 24 hours until the next Maghrib.
 * - Multiple events matching the same active window all return together so they cycle in the broadcast banner.
 */
export function getActiveScheduledEvents(
  nowMs: number,
  dateOffsetDays: number,
  hijriOffsetDays: number,
  lang: Language
): ScheduledEventItem[] {
  const ref = new Date(nowMs + dateOffsetDays * 86400000);
  const maghribMin = getMaghribMinutesForDate(ref);
  const curMin = ref.getHours() * 60 + ref.getMinutes();
  const isAfterMaghrib = curMin >= maghribMin;

  const banglaNow = getBanglaDate(ref, lang);
  const gMonth = ref.getMonth() + 1;
  const gDay = ref.getDate();

  // Because Hijri calendar days begin at Maghrib and run for 24h until the next Maghrib,
  // `getHijriDate(ref, hijriOffsetDays, lang, isAfterMaghrib)` represents the EXACT active Hijri date
  // for the entire 24-hour Maghrib-to-Maghrib window!
  const activeHijri = getHijriDate(ref, hijriOffsetDays, lang, isAfterMaghrib);

  const active: ScheduledEventItem[] = [];
  for (const ev of EVENTS_90) {
    if (ev.calendar === 'en' && ev.month === gMonth && ev.day === gDay) {
      active.push(ev);
    } else if (ev.calendar === 'bn' && ev.month === banglaNow.month && ev.day === banglaNow.day) {
      active.push(ev);
    } else if (ev.calendar === 'ar' && ev.month === activeHijri.month && ev.day === activeHijri.day) {
      active.push(ev);
    }
  }
  return active;
}

/**
 * Returns all events associated with a specific Gregorian date (for the interactive Settings Calendar view).
 * Includes daytime & evening-after-Maghrib Hijri matches for that calendar square.
 */
export function getEventsForGregorianDay(
  date: Date,
  hijriOffsetDays: number,
  lang: Language
): ScheduledEventItem[] {
  const gMonth = date.getMonth() + 1;
  const gDay = date.getDate();
  const bn = getBanglaDate(date, lang);
  const hijriDaytime = getHijriDate(date, hijriOffsetDays, lang, false);
  const hijriEvening = getHijriDate(date, hijriOffsetDays, lang, true);

  const seen = new Set<string>();
  const matched: ScheduledEventItem[] = [];
  for (const ev of EVENTS_90) {
    let hit = false;
    if (ev.calendar === 'en' && ev.month === gMonth && ev.day === gDay) hit = true;
    if (ev.calendar === 'bn' && ev.month === bn.month && ev.day === bn.day) hit = true;
    if (
      ev.calendar === 'ar' &&
      ((ev.month === hijriDaytime.month && ev.day === hijriDaytime.day) ||
        (ev.month === hijriEvening.month && ev.day === hijriEvening.day))
    ) {
      hit = true;
    }
    if (hit && !seen.has(ev.id)) {
      seen.add(ev.id);
      matched.push(ev);
    }
  }
  return matched;
}

