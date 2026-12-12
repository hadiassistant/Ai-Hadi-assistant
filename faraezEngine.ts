export interface HeirCounts {
  husband: number;
  wife: number;
  son: number;
  daughter: number;
  sonsSon: number;
  sonsDaughter: number;
  father: number;
  mother: number;
  grandfather: number;
  paternalGrandmother: number;
  maternalGrandmother: number;
  fullBrother: number;
  fullSister: number;
  maternalBrother: number;
  maternalSister: number;
  paternalBrother: number;
  paternalSister: number;
  fullNephew: number;
  fullUncle: number;
  fullCousin: number;
  // Step / Non-heir relations (explicitly checked for Islamic Siraji Faraez accuracy)
  stepFather: number;
  stepMother: number;
  stepGrandmother: number;
  stepSon: number;
  stepDaughter: number;
}

export const INITIAL_HEIRS: HeirCounts = {
  husband: 0,
  wife: 0,
  son: 0,
  daughter: 0,
  sonsSon: 0,
  sonsDaughter: 0,
  father: 0,
  mother: 0,
  grandfather: 0,
  paternalGrandmother: 0,
  maternalGrandmother: 0,
  fullBrother: 0,
  fullSister: 0,
  maternalBrother: 0,
  maternalSister: 0,
  paternalBrother: 0,
  paternalSister: 0,
  fullNephew: 0,
  fullUncle: 0,
  fullCousin: 0,
  stepFather: 0,
  stepMother: 0,
  stepGrandmother: 0,
  stepSon: 0,
  stepDaughter: 0,
};

export interface HeirResultRow {
  key: keyof HeirCounts;
  nameBn: string;
  nameEn: string;
  count: number;
  category: 'যাবিল ফুরুয' | 'আসাবা' | 'যাবিল ফুরুয + আসাবা' | 'মাহজুব (বঞ্চিত)';
  categoryEn: 'Zabil Furuz' | 'Asaba' | 'Furuz + Asaba' | 'Mahjub (Blocked)';
  fractionLabel: string;
  totalRatio: number; // 0..1
  perHeadRatio: number;
  reasonBn: string;
  reasonEn: string;
}

export interface FaraezResult {
  rows: HeirResultRow[];
  blockedRows: HeirResultRow[];
  adjustmentNoteBn: string;
  adjustmentNoteEn: string;
  awlApplied: boolean;
  raddApplied: boolean;
  warningBn?: string;
  warningEn?: string;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a), y = Math.abs(b);
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatFraction(num: number): string {
  if (num <= 0) return '০';
  // Check common denominators up to 720
  const dens = [2, 3, 4, 6, 8, 9, 12, 16, 18, 24, 27, 32, 36, 48, 72, 96, 144, 216];
  for (const d of dens) {
    const n = Math.round(num * d);
    if (Math.abs(n / d - num) < 1e-6) {
      const g = gcd(n, d);
      return `${n / g}/${d / g}`;
    }
  }
  return `${(num * 100).toFixed(2)}%`;
}

export function calculateSirajiFaraez(h: HeirCounts): FaraezResult {
  const rows: HeirResultRow[] = [];
  const blockedRows: HeirResultRow[] = [];

  if (h.husband > 0 && h.wife > 0) {
    return {
      rows: [],
      blockedRows: [],
      adjustmentNoteBn: '',
      adjustmentNoteEn: '',
      awlApplied: false,
      raddApplied: false,
      warningBn: 'স্বামী এবং স্ত্রী একসাথে জীবিত ওয়ারিশ হতে পারেন না—অনুগ্রহ করে যেকোনো একটি ০ রাখুন।',
      warningEn: 'Husband and Wife cannot both be heirs simultaneously — please set one to 0.',
    };
  }

  const hasSon = h.son > 0;
  const hasDaughter = h.daughter > 0;
  const hasSonsSon = h.sonsSon > 0;
  const hasSonsDaughter = h.sonsDaughter > 0;
  const hasMaleDesc = hasSon || hasSonsSon;
  const hasAnyDesc = hasSon || hasDaughter || hasSonsSon || hasSonsDaughter;
  const hasFather = h.father > 0;
  const hasMother = h.mother > 0;
  const hasGrandfather = h.grandfather > 0 && !hasFather;

  const totalSiblings =
    h.fullBrother + h.fullSister + h.maternalBrother + h.maternalSister + h.paternalBrother + h.paternalSister;

  // Track Furuz allocations
  type Alloc = {
    key: keyof HeirCounts;
    nameBn: string;
    nameEn: string;
    count: number;
    furuzRatio: number;
    asabaRatio: number;
    furuzLabel: string;
    reasonBn: string;
    reasonEn: string;
    isSpouse?: boolean;
  };

  const active: Record<string, Alloc> = {};
  const addBlocked = (
    key: keyof HeirCounts,
    nameBn: string,
    nameEn: string,
    count: number,
    reasonBn: string,
    reasonEn: string
  ) => {
    if (count <= 0) return;
    blockedRows.push({
      key,
      nameBn,
      nameEn,
      count,
      category: 'মাহজুব (বঞ্চিত)',
      categoryEn: 'Mahjub (Blocked)',
      fractionLabel: '০',
      totalRatio: 0,
      perHeadRatio: 0,
      reasonBn,
      reasonEn,
    });
  };

  // Step relations (Non-heirs under Islamic Siraji Sharia — shown explicitly in blocked/non-heir summary)
  if (h.stepFather > 0) {
    addBlocked(
      'stepFather',
      'সৎ বাবা (মায়ের অন্য স্বামী)',
      'Step-Father',
      h.stepFather,
      'শরয়ী ওয়ারিশ নন — কেবল জন্মদাতা আসল পিতা ওয়ারিশ হন',
      'Non-heir in Sharia — only biological father inherits'
    );
  }
  if (h.stepMother > 0) {
    addBlocked(
      'stepMother',
      'সৎ মা (বাবার অন্য স্ত্রী)',
      'Step-Mother',
      h.stepMother,
      'সন্তানের সম্পদে সৎ মা ওয়ারিশ নন (বাবার সম্পদ ভাগ হলে "স্ত্রী ১–৪" ঘরে ধরুন)',
      'Non-heir to step-child (for father’s estate, enter surviving co-wives under Wife 1–4)'
    );
  }
  if (h.stepGrandmother > 0) {
    addBlocked(
      'stepGrandmother',
      'সৎ দাদি (দাদার অন্য স্ত্রী)',
      'Step-Grandmother',
      h.stepGrandmother,
      'শরয়ী ওয়ারিশ নন — কেবল আসল দাদি (সহীহা) বা নানি অংশ পান',
      'Non-heir in Sharia — only true paternal/maternal grandmother qualifies'
    );
  }
  if (h.stepSon > 0) {
    addBlocked(
      'stepSon',
      'সৎ ছেলে (আগের ঘরের সন্তান)',
      'Step-Son',
      h.stepSon,
      'রক্তের সন্তান না হওয়ায় শরয়ী উত্তরাধিকারী নন (গায়রে ওয়ারিশ)',
      'Non-heir — step-children do not inherit without blood lineage'
    );
  }
  if (h.stepDaughter > 0) {
    addBlocked(
      'stepDaughter',
      'সৎ মেয়ে (আগের ঘরের সন্তান)',
      'Step-Daughter',
      h.stepDaughter,
      'রক্তের সন্তান না হওয়ায় শরয়ী উত্তরাধিকারী নন (গায়রে ওয়ারিশ)',
      'Non-heir — step-children do not inherit without blood lineage'
    );
  }

  // 1. Spouse
  if (h.husband > 0) {
    const r = hasAnyDesc ? 1 / 4 : 1 / 2;
    active.husband = {
      key: 'husband',
      nameBn: 'স্বামী',
      nameEn: 'Husband',
      count: 1,
      furuzRatio: r,
      asabaRatio: 0,
      furuzLabel: hasAnyDesc ? '১/৪' : '১/২',
      reasonBn: hasAnyDesc ? 'সন্তান/পৌত্র-পৌত্রী থাকায় ১/৪ অংশ' : 'কোনো সন্তান না থাকায় ১/২ অংশ',
      reasonEn: hasAnyDesc ? '1/4 due to presence of descendants' : '1/2 due to no descendants',
      isSpouse: true,
    };
  }
  if (h.wife > 0) {
    const c = Math.min(4, h.wife);
    const r = hasAnyDesc ? 1 / 8 : 1 / 4;
    active.wife = {
      key: 'wife',
      nameBn: c > 1 ? 'স্ত্রীগণ (আসল ও সৎ মা সমান)' : 'স্ত্রী',
      nameEn: c > 1 ? 'Wives (Co-wives equal)' : 'Wife',
      count: c,
      furuzRatio: r,
      asabaRatio: 0,
      furuzLabel: hasAnyDesc ? '১/৮' : '১/৪',
      reasonBn: hasAnyDesc ? 'সন্তান থাকায় ১/৮ অংশ (জীবিত সকল স্ত্রীর মাঝে সমান বণ্টন)' : 'সন্তান না থাকায় ১/৪ অংশ (সকল স্ত্রীর মাঝে সমান বণ্টন)',
      reasonEn: hasAnyDesc ? '1/8 shared equally among surviving wives' : '1/4 shared equally among surviving wives',
      isSpouse: true,
    };
  }

  // 2. Father & Grandfather
  if (hasFather) {
    if (hasMaleDesc) {
      active.father = {
        key: 'father',
        nameBn: 'আসল বাবা',
        nameEn: 'Biological Father',
        count: 1,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬',
        reasonBn: 'পুত্র বা পৌত্র থাকায় নির্ধারিত ১/৬ অংশ',
        reasonEn: 'Fixed 1/6 due to male descendant',
      };
    } else if (hasDaughter || hasSonsDaughter) {
      active.father = {
        key: 'father',
        nameBn: 'আসল বাবা',
        nameEn: 'Biological Father',
        count: 1,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬ + আসাবা',
        reasonBn: 'কন্যা থাকায় ১/৬ এবং অবশিষ্ট আসাবা অংশ',
        reasonEn: '1/6 plus residue as Asaba',
      };
    } else {
      active.father = {
        key: 'father',
        nameBn: 'আসল বাবা',
        nameEn: 'Biological Father',
        count: 1,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'সন্তান না থাকায় অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Sole residuary (Asaba) with no descendants',
      };
    }
  }
  if (h.grandfather > 0) {
    if (hasFather) {
      addBlocked('grandfather', 'দাদা (সহীহ)', 'Grandfather', h.grandfather, 'বাবা জীবিত থাকায় মাহজুব', 'Blocked by Father');
    } else if (hasMaleDesc) {
      active.grandfather = {
        key: 'grandfather',
        nameBn: 'দাদা (সহীহ)',
        nameEn: 'Grandfather',
        count: 1,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬',
        reasonBn: 'পুত্র/পৌত্র থাকায় ১/৬ অংশ',
        reasonEn: 'Fixed 1/6 due to male descendant',
      };
    } else {
      active.grandfather = {
        key: 'grandfather',
        nameBn: 'দাদা (সহীহ)',
        nameEn: 'Grandfather',
        count: 1,
        furuzRatio: hasAnyDesc ? 1 / 6 : 0,
        asabaRatio: 0,
        furuzLabel: hasAnyDesc ? '১/৬ + আসাবা' : 'আসাবা',
        reasonBn: hasAnyDesc ? 'কন্যা থাকায় ১/৬ + আসাবা' : 'বাবা না থাকায় আসাবা',
        reasonEn: hasAnyDesc ? '1/6 + Asaba' : 'Asaba in absence of Father',
      };
    }
  }

  // 3. Mother (including Umariyyatayn)
  if (hasMother) {
    const isUmariyyatayn =
      (h.husband > 0 || h.wife > 0) &&
      hasFather &&
      !hasAnyDesc &&
      totalSiblings === 0;
    if (isUmariyyatayn) {
      const spouseShare = h.husband > 0 ? 1 / 2 : 1 / 4;
      const rem = 1 - spouseShare;
      active.mother = {
        key: 'mother',
        nameBn: 'আসল মা',
        nameEn: 'Biological Mother',
        count: 1,
        furuzRatio: rem / 3,
        asabaRatio: 0,
        furuzLabel: `অবশিষ্টের ১/৩ (${formatFraction(rem / 3)})`,
        reasonBn: 'উমারিয়্যাতাইন মাসআলা অনুযায়ী অবশিষ্টের ১/৩ অংশ',
        reasonEn: 'Umariyyatayn case: 1/3 of remainder after spouse',
      };
    } else if (hasAnyDesc || totalSiblings >= 2) {
      active.mother = {
        key: 'mother',
        nameBn: 'আসল মা',
        nameEn: 'Biological Mother',
        count: 1,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬',
        reasonBn: 'সন্তান অথবা ২+ ভাই-বোন থাকায় ১/৬ অংশ',
        reasonEn: '1/6 due to descendants or 2+ siblings',
      };
    } else {
      active.mother = {
        key: 'mother',
        nameBn: 'আসল মা',
        nameEn: 'Biological Mother',
        count: 1,
        furuzRatio: 1 / 3,
        asabaRatio: 0,
        furuzLabel: '১/৩',
        reasonBn: 'সন্তান ও একাধিক ভাই-বোন না থাকায় ১/৩ অংশ',
        reasonEn: '1/3 with no descendants and <2 siblings',
      };
    }
  }

  // 4. Grandmothers (Dadi / Nani)
  const dadiAllowed = h.paternalGrandmother > 0 && !hasMother && !hasFather;
  const naniAllowed = h.maternalGrandmother > 0 && !hasMother;
  if (h.paternalGrandmother > 0 && !dadiAllowed) {
    addBlocked(
      'paternalGrandmother',
      'দাদি (সহীহা)',
      'Paternal Grandmother',
      h.paternalGrandmother,
      hasMother ? 'মা থাকায় মাহজুব' : 'বাবা থাকায় মাহজুব',
      hasMother ? 'Blocked by Mother' : 'Blocked by Father'
    );
  }
  if (h.maternalGrandmother > 0 && !naniAllowed) {
    addBlocked(
      'maternalGrandmother',
      'নানি (সহীহা)',
      'Maternal Grandmother',
      h.maternalGrandmother,
      'মা থাকায় মাহজুব',
      'Blocked by Mother'
    );
  }
  if (dadiAllowed && naniAllowed) {
    active.paternalGrandmother = {
      key: 'paternalGrandmother',
      nameBn: 'দাদি (সহীহা)',
      nameEn: 'Paternal Grandmother',
      count: h.paternalGrandmother,
      furuzRatio: 1 / 12,
      asabaRatio: 0,
      furuzLabel: '১/১২ (১/৬ অংশীদার)',
      reasonBn: 'নানির সাথে ১/৬ অংশে সমান অংশীদার',
      reasonEn: 'Shares 1/6 equally with Maternal Grandmother',
    };
    active.maternalGrandmother = {
      key: 'maternalGrandmother',
      nameBn: 'নানি (সহীহা)',
      nameEn: 'Maternal Grandmother',
      count: h.maternalGrandmother,
      furuzRatio: 1 / 12,
      asabaRatio: 0,
      furuzLabel: '১/১২ (১/৬ অংশীদার)',
      reasonBn: 'দাদির সাথে ১/৬ অংশে সমান অংশীদার',
      reasonEn: 'Shares 1/6 equally with Paternal Grandmother',
    };
  } else if (dadiAllowed) {
    active.paternalGrandmother = {
      key: 'paternalGrandmother',
      nameBn: 'দাদি (সহীহা)',
      nameEn: 'Paternal Grandmother',
      count: h.paternalGrandmother,
      furuzRatio: 1 / 6,
      asabaRatio: 0,
      furuzLabel: '১/৬',
      reasonBn: 'মা ও বাবা না থাকায় ১/৬ অংশ',
      reasonEn: '1/6 in absence of Mother and Father',
    };
  } else if (naniAllowed) {
    active.maternalGrandmother = {
      key: 'maternalGrandmother',
      nameBn: 'নানি (সহীহা)',
      nameEn: 'Maternal Grandmother',
      count: h.maternalGrandmother,
      furuzRatio: 1 / 6,
      asabaRatio: 0,
      furuzLabel: '১/৬',
      reasonBn: 'মা না থাকায় ১/৬ অংশ',
      reasonEn: '1/6 in absence of Mother',
    };
  }

  // 5. Descendants
  if (hasSon) {
    active.son = {
      key: 'son',
      nameBn: 'ছেলে',
      nameEn: 'Son',
      count: h.son,
      furuzRatio: 0,
      asabaRatio: 0,
      furuzLabel: 'আসাবা',
      reasonBn: 'প্রধান আসাবা (কন্যার দ্বিগুণ হারে)',
      reasonEn: 'Primary Asaba (2:1 with daughters)',
    };
    if (hasDaughter) {
      active.daughter = {
        key: 'daughter',
        nameBn: 'মেয়ে',
        nameEn: 'Daughter',
        count: h.daughter,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা (ছেলের সাথে)',
        reasonBn: 'ছেলের সাথে আসাবা বিল গায়র (২:১)',
        reasonEn: 'Asaba with Son (2:1 ratio)',
      };
    }
  } else if (hasDaughter) {
    const r = h.daughter === 1 ? 1 / 2 : 2 / 3;
    active.daughter = {
      key: 'daughter',
      nameBn: 'মেয়ে',
      nameEn: 'Daughter',
      count: h.daughter,
      furuzRatio: r,
      asabaRatio: 0,
      furuzLabel: h.daughter === 1 ? '১/২' : '২/৩',
      reasonBn: h.daughter === 1 ? 'একজন মেয়ে ও ছেলে না থাকায় ১/২' : 'একাধিক মেয়ে ও ছেলে না থাকায় ২/৩',
      reasonEn: h.daughter === 1 ? '1/2 for sole daughter' : '2/3 shared for 2+ daughters',
    };
  }

  // Son's Son & Son's Daughter
  if (h.sonsSon > 0) {
    if (hasSon) {
      addBlocked('sonsSon', 'ছেলের ছেলে (পৌত্র)', "Son's Son", h.sonsSon, 'ছেলে থাকায় মাহজুব', 'Blocked by Son');
    } else {
      active.sonsSon = {
        key: 'sonsSon',
        nameBn: 'ছেলের ছেলে (পৌত্র)',
        nameEn: "Son's Son",
        count: h.sonsSon,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'ছেলে না থাকায় আসাবা',
        reasonEn: 'Asaba in absence of Son',
      };
    }
  }
  if (h.sonsDaughter > 0) {
    if (hasSon) {
      addBlocked('sonsDaughter', 'ছেলের মেয়ে (পৌত্রী)', "Son's Daughter", h.sonsDaughter, 'ছেলে থাকায় মাহজুব', 'Blocked by Son');
    } else if (hasSonsSon) {
      active.sonsDaughter = {
        key: 'sonsDaughter',
        nameBn: 'ছেলের মেয়ে (পৌত্রী)',
        nameEn: "Son's Daughter",
        count: h.sonsDaughter,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা (পৌত্রের সাথে)',
        reasonBn: 'পৌত্রের সাথে আসাবা বিল গায়র (২:১)',
        reasonEn: "Asaba with Son's Son (2:1)",
      };
    } else if (h.daughter >= 2) {
      addBlocked('sonsDaughter', 'ছেলের মেয়ে (পৌত্রী)', "Son's Daughter", h.sonsDaughter, '২ বা ততোধিক মেয়ে থাকায় ২/৩ পূর্ণ হয়েছে', 'Blocked by 2+ daughters');
    } else if (h.daughter === 1) {
      active.sonsDaughter = {
        key: 'sonsDaughter',
        nameBn: 'ছেলের মেয়ে (পৌত্রী)',
        nameEn: "Son's Daughter",
        count: h.sonsDaughter,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬',
        reasonBn: '১ জন মেয়ের সাথে ২/৩ পূর্ণ করতে ১/৬ অংশ',
        reasonEn: '1/6 to complete 2/3 alongside 1 daughter',
      };
    } else {
      const r = h.sonsDaughter === 1 ? 1 / 2 : 2 / 3;
      active.sonsDaughter = {
        key: 'sonsDaughter',
        nameBn: 'ছেলের মেয়ে (পৌত্রী)',
        nameEn: "Son's Daughter",
        count: h.sonsDaughter,
        furuzRatio: r,
        asabaRatio: 0,
        furuzLabel: h.sonsDaughter === 1 ? '১/২' : '২/৩',
        reasonBn: h.sonsDaughter === 1 ? '১ জন পৌত্রী থাকায় ১/২ অংশ' : 'একাধিক পৌত্রী থাকায় ২/৩ অংশ',
        reasonEn: h.sonsDaughter === 1 ? '1/2 for sole granddaughter' : '2/3 for 2+ granddaughters',
      };
    }
  }

  // 6. Siblings & Extended Agnatic Heirs
  const blockedByAscOrMaleDesc = hasMaleDesc || hasFather || hasGrandfather;
  const blockReasonAsc = hasMaleDesc
    ? 'পুত্র/পৌত্র থাকায় মাহজুব'
    : hasFather
      ? 'বাবা থাকায় মাহজুব'
      : 'দাদা (সহীহ) থাকায় মাহজুব';
  const blockReasonAscEn = hasMaleDesc ? 'Blocked by male descendant' : hasFather ? 'Blocked by Father' : 'Blocked by Grandfather';

  // Maternal siblings (blocked by ANY descendant or Father/Grandfather)
  const matBlocked = hasAnyDesc || hasFather || hasGrandfather;
  const matCount = h.maternalBrother + h.maternalSister;
  if (matCount > 0) {
    if (matBlocked) {
      const rBn = hasAnyDesc ? 'সন্তান/পৌত্র-পৌত্রী থাকায় মাহজুব' : blockReasonAsc;
      const rEn = hasAnyDesc ? 'Blocked by descendant' : blockReasonAscEn;
      addBlocked('maternalBrother', 'বৈপিত্রেয় ভাই', 'Maternal Brother', h.maternalBrother, rBn, rEn);
      addBlocked('maternalSister', 'বৈপিত্রেয় বোন', 'Maternal Sister', h.maternalSister, rBn, rEn);
    } else {
      const totalR = matCount === 1 ? 1 / 6 : 1 / 3;
      if (h.maternalBrother > 0) {
        const share = totalR * (h.maternalBrother / matCount);
        active.maternalBrother = {
          key: 'maternalBrother',
          nameBn: 'বৈপিত্রেয় ভাই',
          nameEn: 'Maternal Brother',
          count: h.maternalBrother,
          furuzRatio: share,
          asabaRatio: 0,
          furuzLabel: formatFraction(share),
          reasonBn: matCount === 1 ? 'একজন হওয়ায় ১/৬ অংশ' : 'একাধিক হওয়ায় ১/৩ অংশে সমান ভাগ',
          reasonEn: matCount === 1 ? '1/6 as sole maternal sibling' : 'Equal share in 1/3',
        };
      }
      if (h.maternalSister > 0) {
        const share = totalR * (h.maternalSister / matCount);
        active.maternalSister = {
          key: 'maternalSister',
          nameBn: 'বৈপিত্রেয় বোন',
          nameEn: 'Maternal Sister',
          count: h.maternalSister,
          furuzRatio: share,
          asabaRatio: 0,
          furuzLabel: formatFraction(share),
          reasonBn: matCount === 1 ? 'একজন হওয়ায় ১/৬ অংশ' : 'একাধিক হওয়ায় ১/৩ অংশে সমান ভাগ',
          reasonEn: matCount === 1 ? '1/6 as sole maternal sibling' : 'Equal share in 1/3',
        };
      }
    }
  }

  // Full siblings
  const hasFemaleDesc = hasDaughter || hasSonsDaughter;
  if (h.fullBrother > 0) {
    if (blockedByAscOrMaleDesc) {
      addBlocked('fullBrother', 'আপন ভাই', 'Full Brother', h.fullBrother, blockReasonAsc, blockReasonAscEn);
    } else {
      active.fullBrother = {
        key: 'fullBrother',
        nameBn: 'আপন ভাই',
        nameEn: 'Full Brother',
        count: h.fullBrother,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Residuary (Asaba)',
      };
    }
  }
  const fullSisAsabaMaalGhayr = !blockedByAscOrMaleDesc && h.fullBrother === 0 && h.fullSister > 0 && hasFemaleDesc;
  if (h.fullSister > 0) {
    if (blockedByAscOrMaleDesc) {
      addBlocked('fullSister', 'আপন বোন', 'Full Sister', h.fullSister, blockReasonAsc, blockReasonAscEn);
    } else if (h.fullBrother > 0) {
      active.fullSister = {
        key: 'fullSister',
        nameBn: 'আপন বোন',
        nameEn: 'Full Sister',
        count: h.fullSister,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা (ভাইয়ের সাথে)',
        reasonBn: 'আপন ভাইয়ের সাথে আসাবা (২:১)',
        reasonEn: 'Asaba with Full Brother (2:1)',
      };
    } else if (hasFemaleDesc) {
      active.fullSister = {
        key: 'fullSister',
        nameBn: 'আপন বোন',
        nameEn: 'Full Sister',
        count: h.fullSister,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা মাআল গায়র',
        reasonBn: 'কন্যা/পৌত্রী থাকায় অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Asaba ma’al ghayr alongside daughter',
      };
    } else {
      const r = h.fullSister === 1 ? 1 / 2 : 2 / 3;
      active.fullSister = {
        key: 'fullSister',
        nameBn: 'আপন বোন',
        nameEn: 'Full Sister',
        count: h.fullSister,
        furuzRatio: r,
        asabaRatio: 0,
        furuzLabel: h.fullSister === 1 ? '১/২' : '২/৩',
        reasonBn: h.fullSister === 1 ? 'একজন আপন বোন থাকায় ১/২' : 'একাধিক আপন বোন থাকায় ২/৩',
        reasonEn: h.fullSister === 1 ? '1/2 for sole full sister' : '2/3 for 2+ full sisters',
      };
    }
  }

  // Paternal Half Siblings
  const patSibBlockedByFull = (!blockedByAscOrMaleDesc && (h.fullBrother > 0 || fullSisAsabaMaalGhayr));
  const patSibReasonBn = blockedByAscOrMaleDesc
    ? blockReasonAsc
    : h.fullBrother > 0
      ? 'আপন ভাই থাকায় মাহজুব'
      : 'আপন বোন আসাবা হওয়ায় মাহজুব';
  const patSibReasonEn = blockedByAscOrMaleDesc
    ? blockReasonAscEn
    : h.fullBrother > 0
      ? 'Blocked by Full Brother'
      : 'Blocked by Full Sister (Asaba)';

  if (h.paternalBrother > 0) {
    if (blockedByAscOrMaleDesc || patSibBlockedByFull) {
      addBlocked('paternalBrother', 'বৈমাত্রেয় ভাই', 'Paternal Half-Brother', h.paternalBrother, patSibReasonBn, patSibReasonEn);
    } else {
      active.paternalBrother = {
        key: 'paternalBrother',
        nameBn: 'বৈমাত্রেয় ভাই',
        nameEn: 'Paternal Half-Brother',
        count: h.paternalBrother,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Residuary (Asaba)',
      };
    }
  }

  const patSisAsabaMaalGhayr =
    !blockedByAscOrMaleDesc && !patSibBlockedByFull && h.paternalBrother === 0 && h.paternalSister > 0 && hasFemaleDesc;

  if (h.paternalSister > 0) {
    if (blockedByAscOrMaleDesc || patSibBlockedByFull) {
      addBlocked('paternalSister', 'বৈমাত্রেয় বোন', 'Paternal Half-Sister', h.paternalSister, patSibReasonBn, patSibReasonEn);
    } else if (h.paternalBrother > 0) {
      active.paternalSister = {
        key: 'paternalSister',
        nameBn: 'বৈমাত্রেয় বোন',
        nameEn: 'Paternal Half-Sister',
        count: h.paternalSister,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা (ভাইয়ের সাথে)',
        reasonBn: 'বৈমাত্রেয় ভাইয়ের সাথে আসাবা (২:১)',
        reasonEn: 'Asaba with Paternal Half-Brother',
      };
    } else if (h.fullSister >= 2) {
      addBlocked(
        'paternalSister',
        'বৈমাত্রেয় বোন',
        'Paternal Half-Sister',
        h.paternalSister,
        '২ বা ততোধিক আপন বোন ২/৩ পাওয়ায় মাহজুব',
        'Blocked by 2+ Full Sisters'
      );
    } else if (h.fullSister === 1) {
      active.paternalSister = {
        key: 'paternalSister',
        nameBn: 'বৈমাত্রেয় বোন',
        nameEn: 'Paternal Half-Sister',
        count: h.paternalSister,
        furuzRatio: 1 / 6,
        asabaRatio: 0,
        furuzLabel: '১/৬',
        reasonBn: '১ জন আপন বোনের সাথে ২/৩ পূর্ণ করতে ১/৬',
        reasonEn: '1/6 to complete 2/3 with 1 Full Sister',
      };
    } else if (hasFemaleDesc) {
      active.paternalSister = {
        key: 'paternalSister',
        nameBn: 'বৈমাত্রেয় বোন',
        nameEn: 'Paternal Half-Sister',
        count: h.paternalSister,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা মাআল গায়র',
        reasonBn: 'কন্যা থাকায় অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Asaba ma’al ghayr with daughter',
      };
    } else {
      const r = h.paternalSister === 1 ? 1 / 2 : 2 / 3;
      active.paternalSister = {
        key: 'paternalSister',
        nameBn: 'বৈমাত্রেয় বোন',
        nameEn: 'Paternal Half-Sister',
        count: h.paternalSister,
        furuzRatio: r,
        asabaRatio: 0,
        furuzLabel: h.paternalSister === 1 ? '১/২' : '২/৩',
        reasonBn: h.paternalSister === 1 ? '১ জন বৈমাত্রেয় বোন থাকায় ১/২' : 'একাধিক বৈমাত্রেয় বোন থাকায় ২/৩',
        reasonEn: h.paternalSister === 1 ? '1/2 for sole paternal sister' : '2/3 for 2+ paternal sisters',
      };
    }
  }

  // Distant Asaba: Nephew, Uncle, Cousin
  const anyBrotherOrSisAsaba =
    (!blockedByAscOrMaleDesc && (h.fullBrother > 0 || fullSisAsabaMaalGhayr || h.paternalBrother > 0 || patSisAsabaMaalGhayr));

  if (h.fullNephew > 0) {
    if (blockedByAscOrMaleDesc || anyBrotherOrSisAsaba) {
      addBlocked('fullNephew', 'আপন ভাইয়ের ছেলে', "Full Brother's Son", h.fullNephew, 'নিকটবর্তী আসাবা থাকায় মাহজুব', 'Blocked by closer Asaba');
    } else {
      active.fullNephew = {
        key: 'fullNephew',
        nameBn: 'আপন ভাইয়ের ছেলে',
        nameEn: "Full Brother's Son",
        count: h.fullNephew,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'নিকটতম আসাবা হিসেবে অবশিষ্টভোগী',
        reasonEn: 'Residuary (Asaba)',
      };
    }
  }
  const hasNephew = !blockedByAscOrMaleDesc && !anyBrotherOrSisAsaba && h.fullNephew > 0;
  if (h.fullUncle > 0) {
    if (blockedByAscOrMaleDesc || anyBrotherOrSisAsaba || hasNephew) {
      addBlocked('fullUncle', 'আপন চাচা', 'Full Paternal Uncle', h.fullUncle, 'নিকটবর্তী আসাবা থাকায় মাহজুব', 'Blocked by closer Asaba');
    } else {
      active.fullUncle = {
        key: 'fullUncle',
        nameBn: 'আপন চাচা',
        nameEn: 'Full Paternal Uncle',
        count: h.fullUncle,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'নিকটতম আসাবা হিসেবে অবশিষ্টভোগী',
        reasonEn: 'Residuary (Asaba)',
      };
    }
  }
  const hasUncle = !blockedByAscOrMaleDesc && !anyBrotherOrSisAsaba && !hasNephew && h.fullUncle > 0;
  if (h.fullCousin > 0) {
    if (blockedByAscOrMaleDesc || anyBrotherOrSisAsaba || hasNephew || hasUncle) {
      addBlocked('fullCousin', 'চাচাতো ভাই', 'Paternal Cousin', h.fullCousin, 'নিকটবর্তী আসাবা থাকায় মাহজুব', 'Blocked by closer Asaba');
    } else {
      active.fullCousin = {
        key: 'fullCousin',
        nameBn: 'চাচাতো ভাই',
        nameEn: 'Paternal Cousin',
        count: h.fullCousin,
        furuzRatio: 0,
        asabaRatio: 0,
        furuzLabel: 'আসাবা',
        reasonBn: 'অবশিষ্টভোগী (আসাবা)',
        reasonEn: 'Residuary (Asaba)',
      };
    }
  }

  // Sum Furuz
  const allocList = Object.values(active);
  const totalFuruz = allocList.reduce((sum, a) => sum + a.furuzRatio, 0);

  let awlApplied = false;
  let raddApplied = false;

  // Determine Asaba group
  const hasAsabaInActive =
    !!active.son ||
    !!active.sonsSon ||
    (!!active.father && !hasMaleDesc) ||
    (!!active.grandfather && !hasMaleDesc) ||
    !!active.fullBrother ||
    fullSisAsabaMaalGhayr ||
    !!active.paternalBrother ||
    patSisAsabaMaalGhayr ||
    !!active.fullNephew ||
    !!active.fullUncle ||
    !!active.fullCousin;

  if (totalFuruz > 1 + 1e-6) {
    // Awl
    awlApplied = true;
    allocList.forEach((a) => {
      a.furuzRatio = a.furuzRatio / totalFuruz;
    });
  } else if (totalFuruz < 1 - 1e-6) {
    const remainder = 1 - totalFuruz;
    if (hasAsabaInActive) {
      if (active.son) {
        const units = h.son * 2 + (active.daughter ? h.daughter : 0);
        active.son.asabaRatio = remainder * ((h.son * 2) / units);
        if (active.daughter) active.daughter.asabaRatio = remainder * (h.daughter / units);
      } else if (active.sonsSon) {
        const units = h.sonsSon * 2 + (active.sonsDaughter ? h.sonsDaughter : 0);
        active.sonsSon.asabaRatio = remainder * ((h.sonsSon * 2) / units);
        if (active.sonsDaughter) active.sonsDaughter.asabaRatio = remainder * (h.sonsDaughter / units);
      } else if (active.father && !hasMaleDesc) {
        active.father.asabaRatio = remainder;
      } else if (active.grandfather && !hasMaleDesc) {
        active.grandfather.asabaRatio = remainder;
      } else if (active.fullBrother) {
        const units = h.fullBrother * 2 + (active.fullSister ? h.fullSister : 0);
        active.fullBrother.asabaRatio = remainder * ((h.fullBrother * 2) / units);
        if (active.fullSister) active.fullSister.asabaRatio = remainder * (h.fullSister / units);
      } else if (fullSisAsabaMaalGhayr && active.fullSister) {
        active.fullSister.asabaRatio = remainder;
      } else if (active.paternalBrother) {
        const units = h.paternalBrother * 2 + (active.paternalSister ? h.paternalSister : 0);
        active.paternalBrother.asabaRatio = remainder * ((h.paternalBrother * 2) / units);
        if (active.paternalSister) active.paternalSister.asabaRatio = remainder * (h.paternalSister / units);
      } else if (patSisAsabaMaalGhayr && active.paternalSister) {
        active.paternalSister.asabaRatio = remainder;
      } else if (active.fullNephew) {
        active.fullNephew.asabaRatio = remainder;
      } else if (active.fullUncle) {
        active.fullUncle.asabaRatio = remainder;
      } else if (active.fullCousin) {
        active.fullCousin.asabaRatio = remainder;
      }
    } else if (allocList.length > 0) {
      // Radd: return remainder to non-spouse Zabil Furuz
      const nonSpouseSum = allocList.filter((a) => !a.isSpouse).reduce((s, a) => s + a.furuzRatio, 0);
      if (nonSpouseSum > 0) {
        raddApplied = true;
        allocList.forEach((a) => {
          if (!a.isSpouse) {
            a.furuzRatio += remainder * (a.furuzRatio / nonSpouseSum);
          }
        });
      } else {
        // Only spouse exists
        raddApplied = true;
        allocList.forEach((a) => {
          a.furuzRatio += remainder;
        });
      }
    }
  }

  for (const a of allocList) {
    const totalRatio = a.furuzRatio + a.asabaRatio;
    const isFuruz = a.furuzRatio > 1e-6;
    const isAsaba = a.asabaRatio > 1e-6;
    const cat: HeirResultRow['category'] =
      isFuruz && isAsaba ? 'যাবিল ফুরুয + আসাবা' : isFuruz ? 'যাবিল ফুরুয' : 'আসাবা';
    const catEn: HeirResultRow['categoryEn'] =
      isFuruz && isAsaba ? 'Furuz + Asaba' : isFuruz ? 'Zabil Furuz' : 'Asaba';

    rows.push({
      key: a.key,
      nameBn: a.nameBn,
      nameEn: a.nameEn,
      count: a.count,
      category: cat,
      categoryEn: catEn,
      fractionLabel: awlApplied || raddApplied ? formatFraction(totalRatio) : a.furuzLabel,
      totalRatio,
      perHeadRatio: a.count > 0 ? totalRatio / a.count : 0,
      reasonBn: a.reasonBn,
      reasonEn: a.reasonEn,
    });
  }

  let adjustmentNoteBn = 'সম্পূর্ণ সম্পত্তি যাবিল ফুরুয ও আসাবা নিয়মে সুষমভাবে বণ্টিত হয়েছে।';
  let adjustmentNoteEn = 'Estate distributed cleanly via Zabil Furuz and Asaba rules.';
  if (awlApplied) {
    adjustmentNoteBn = 'নির্ধারিত অংশের যোগফল ১-এর বেশি হওয়ায় সিরাজী নিয়মে "আউল (Awl)" প্রয়োগ করে আনুপাতিক হ্রাস করা হয়েছে।';
    adjustmentNoteEn = 'Sum of fixed shares exceeded 1; Awl (proportional reduction) applied per Siraji rules.';
  } else if (raddApplied) {
    adjustmentNoteBn = 'আসাবা না থাকায় অবশিষ্ট সম্পত্তি "রদ্দ (Radd)" নিয়মে যাবিল ফুরুযের মাঝে ফিরিয়ে দেওয়া হয়েছে।';
    adjustmentNoteEn = 'No Asaba present; surplus returned via Radd to eligible fixed-share heirs.';
  }

  return {
    rows,
    blockedRows,
    adjustmentNoteBn,
    adjustmentNoteEn,
    awlApplied,
    raddApplied,
  };
}
