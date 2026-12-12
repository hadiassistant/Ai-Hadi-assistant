import { Language } from '../types';

const EN_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function formatNum(val: number | string, lang: Language): string {
  const s = String(val);
  if (lang === 'en') return s;
  return s.replace(/[0-9]/g, (d) => BN_DIGITS[EN_DIGITS.indexOf(d)] ?? d);
}

export function formatMoney(amount: number, lang: Language): string {
  const rounded = Math.round(amount * 100) / 100;
  const formatted = rounded.toLocaleString('en-IN');
  return lang === 'bn' ? `৳${formatNum(formatted, 'bn')}` : `৳${formatted}`;
}

export const TEXT = {
  bn: {
    appName: 'Hadi Assistant',
    online: 'অনলাইন',
    offline: 'অফলাইন মোড',
    home: 'হোম',
    hisab: 'হাদি হিসাব',
    orders: 'মাই অর্ডার',
    faraez: 'ফারায়েজ',
    books: 'লাইব্রেরি',
    settings: 'সেটিং',
    admin: 'অ্যাডমিন',
    adminPanel: 'অ্যাডমিন কন্ট্রোল সেন্টার',
    support: 'সাপোর্ট',
    notifications: 'নোটিফিকেশন',
    allTools: 'সব টুলস ও ক্যাটাগরি',
    searchPlaceholder: 'টুলস বা ফিচার খুঁজুন...',
    unlockTitle: 'নিরাপত্তা যাচাই',
    useBiometric: 'ফিঙ্গারপ্রিন্ট / বায়োমেট্রিক দিয়ে খুলুন',
    orUsePin: 'অথবা পাসওয়ার্ড / পিন ব্যবহার করুন',
    enterPin: 'পিন / পাসওয়ার্ড লিখুন',
    unlockBtn: 'আনলক করুন',
    wrongPin: 'ভুল পিন! আবার চেষ্টা করুন।',
    cancel: 'বাতিল',
    save: 'সংরক্ষণ করুন',
    delete: 'মুছুন',
    add: 'যোগ করুন',
    copy: 'কপি করুন',
    copied: 'কপি হয়েছে!',
    downloadPdf: 'আসল PDF ডাউনলোড করুন',
    adsActive: 'অ্যাড চালু',
    adsPaused: 'অ্যাড বন্ধ',
    noToolsFound: 'এই ক্যাটাগরি বর্তমানে অ্যাডমিন দ্বারা বন্ধ আছে বা পাওয়া যায়নি।',
  },
  en: {
    appName: 'Hadi Assistant',
    online: 'Online',
    offline: 'Offline Mode',
    home: 'Home',
    hisab: 'Hadi Hisab',
    orders: 'My Orders',
    faraez: 'Faraez',
    books: 'Library',
    settings: 'Settings',
    admin: 'Admin',
    adminPanel: 'Admin Control Center',
    support: 'Support',
    notifications: 'Notifications',
    allTools: 'All Tools & Categories',
    searchPlaceholder: 'Search tools or features...',
    unlockTitle: 'Security Verification',
    useBiometric: 'Unlock with Fingerprint / Biometric',
    orUsePin: 'Or use Password / PIN directly',
    enterPin: 'Enter PIN / Password',
    unlockBtn: 'Unlock',
    wrongPin: 'Incorrect PIN. Please try again.',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    add: 'Add',
    copy: 'Copy',
    copied: 'Copied!',
    downloadPdf: 'Download Real PDF',
    adsActive: 'Ads Active',
    adsPaused: 'Ads Paused',
    noToolsFound: 'No tools found or currently disabled by admin.',
  },
} as const;
