import { formatNum } from './i18n';

export interface CityCoords {
  id: string;
  bn: string;
  en: string;
  lat: number;
  lng: number;
}

export const BD_CITIES: CityCoords[] = [
  { id: 'dhaka', bn: 'ঢাকা', en: 'Dhaka', lat: 23.8103, lng: 90.4125 },
  { id: 'ctg', bn: 'চট্টগ্রাম', en: 'Chattogram', lat: 22.3569, lng: 91.7832 },
  { id: 'sylhet', bn: 'সিলেট', en: 'Sylhet', lat: 24.8949, lng: 91.8687 },
  { id: 'raj', bn: 'রাজশাহী', en: 'Rajshahi', lat: 24.3745, lng: 88.6042 },
  { id: 'khulna', bn: 'খুলনা', en: 'Khulna', lat: 22.8456, lng: 89.5403 },
  { id: 'barishal', bn: 'বরিশাল', en: 'Barishal', lat: 22.701, lng: 90.3535 },
  { id: 'rangpur', bn: 'রংপুর', en: 'Rangpur', lat: 25.7439, lng: 89.2752 },
  { id: 'mymensingh', bn: 'ময়মনসিংহ', en: 'Mymensingh', lat: 24.7471, lng: 90.4203 },
];

export function computePrayerTimes(date: Date, lat: number, lng: number) {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const tzOffset = -date.getTimezoneOffset() / 60;
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000);

  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma);

  const solarNoonMin = 720 - 4 * lng - eqTime + tzOffset * 60;

  const hourAngleForZenith = (zenithDeg: number) => {
    const cosH =
      (Math.cos(zenithDeg * rad) - Math.sin(lat * rad) * Math.sin(decl)) /
      (Math.cos(lat * rad) * Math.cos(decl));
    const clamped = Math.max(-1, Math.min(1, cosH));
    return Math.acos(clamped) * deg * 4;
  };

  const fajrDelta = hourAngleForZenith(108);
  const sunriseDelta = hourAngleForZenith(90.833);
  const asrAngle = Math.atan(1 / (2 + Math.tan(Math.abs(lat * rad - decl)))) * deg;
  const asrDelta = hourAngleForZenith(90 - asrAngle);
  const ishaDelta = hourAngleForZenith(108);

  const toMin = (m: number) => ((m % 1440) + 1440) % 1440;
  return {
    fajr: toMin(solarNoonMin - fajrDelta),
    sunrise: toMin(solarNoonMin - sunriseDelta),
    dhuhr: toMin(solarNoonMin + 2),
    asr: toMin(solarNoonMin + asrDelta),
    maghrib: toMin(solarNoonMin + sunriseDelta + 2),
    isha: toMin(solarNoonMin + ishaDelta),
  };
}

export function fmtMinutes(minFloat: number, lang: 'bn' | 'en'): string {
  const total = Math.round(minFloat);
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const ampm = h24 >= 12 ? (lang === 'bn' ? 'অপরাহ্ণ' : 'PM') : lang === 'bn' ? 'পূর্বাহ্ণ' : 'AM';
  const h12 = h24 % 12 || 12;
  const str = `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
  return formatNum(str, lang);
}
