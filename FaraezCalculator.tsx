import React, { useMemo, useState } from 'react';
import { Check, Download, Image as ImageIcon, RotateCcw, Scale, ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { calculateSirajiFaraez, HeirCounts, INITIAL_HEIRS } from '../../utils/faraezEngine';
import { formatNum } from '../../utils/i18n';
import { exportHtmlToPdf, exportHtmlToReceiptImage } from '../../utils/pdf';

type UnitType = 'taka' | 'bigha' | 'shotangsho' | 'katha';

const HEIR_FIELDS: { key: keyof HeirCounts; bn: string; en: string; max?: number; isStep?: boolean }[] = [
  { key: 'husband', bn: 'স্বামী', en: 'Husband', max: 1 },
  { key: 'wife', bn: 'স্ত্রী / সহ-স্ত্রী (১–৪ জীবিত)', en: 'Wife / Co-Wives (1-4)', max: 4 },
  { key: 'son', bn: 'আসল ছেলে (রক্তের)', en: 'Biological Son' },
  { key: 'daughter', bn: 'আসল মেয়ে (রক্তের)', en: 'Biological Daughter' },
  { key: 'sonsSon', bn: 'ছেলের ছেলে (পৌত্র)', en: "Son's Son" },
  { key: 'sonsDaughter', bn: 'ছেলের মেয়ে (পৌত্রী)', en: "Son's Daughter" },
  { key: 'father', bn: 'আসল বাবা (জন্মদাতা)', en: 'Biological Father', max: 1 },
  { key: 'mother', bn: 'আসল মা (গর্ভধারিণী)', en: 'Biological Mother', max: 1 },
  { key: 'grandfather', bn: 'দাদা (সহীহ)', en: 'Paternal Grandfather', max: 1 },
  { key: 'paternalGrandmother', bn: 'আসল দাদি (সহীহা)', en: 'Real Paternal Grandmother', max: 1 },
  { key: 'maternalGrandmother', bn: 'আসল নানি (সহীহা)', en: 'Real Maternal Grandmother', max: 1 },
  { key: 'fullBrother', bn: 'আসল ভাই (সহোদর)', en: 'Full Brother (Same Parents)' },
  { key: 'fullSister', bn: 'আসল বোন (সহোদর)', en: 'Full Sister (Same Parents)' },
  { key: 'paternalBrother', bn: 'সৎ ভাই (বৈমাত্রেয় · এক বাবা)', en: 'Paternal Half-Brother (Step Mother)' },
  { key: 'paternalSister', bn: 'সৎ বোন (বৈমাত্রেয় · এক বাবা)', en: 'Paternal Half-Sister (Step Mother)' },
  { key: 'maternalBrother', bn: 'সৎ ভাই (বৈপিত্রেয় · এক মা)', en: 'Maternal Half-Brother (Step Father)' },
  { key: 'maternalSister', bn: 'সৎ বোন (বৈপিত্রেয় · এক মা)', en: 'Maternal Half-Sister (Step Father)' },
  { key: 'fullNephew', bn: 'আপন ভাইয়ের ছেলে', en: "Full Brother's Son" },
  { key: 'fullUncle', bn: 'আপন চাচা', en: 'Full Paternal Uncle' },
  { key: 'fullCousin', bn: 'চাচাতো ভাই', en: 'Paternal Cousin' },
  { key: 'stepFather', bn: 'সৎ বাবা (মায়ের অন্য স্বামী)', en: 'Step-Father', max: 1, isStep: true },
  { key: 'stepMother', bn: 'সৎ মা (বাবার অন্য স্ত্রী)', en: 'Step-Mother(s)', max: 3, isStep: true },
  { key: 'stepGrandmother', bn: 'সৎ দাদি (দাদার অন্য স্ত্রী)', en: 'Step-Grandmother', max: 3, isStep: true },
  { key: 'stepSon', bn: 'সৎ ছেলে (রক্তের নয়)', en: 'Step-Son', isStep: true },
  { key: 'stepDaughter', bn: 'সৎ মেয়ে (রক্তের নয়)', en: 'Step-Daughter', isStep: true },
];

export const FaraezCalculator: React.FC = () => {
  const { lang } = useApp();
  const [unit, setUnit] = useState<UnitType>('taka');
  const [totalEstate, setTotalEstate] = useState<string>('100000');
  const [funeralCost, setFuneralCost] = useState<string>('0');
  const [debtCost, setDebtCost] = useState<string>('0');
  const [heirs, setHeirs] = useState<HeirCounts>(INITIAL_HEIRS);
  const [exporting, setExporting] = useState(false);
  const [exportingImg, setExportingImg] = useState(false);
  const [imgSavedMsg, setImgSavedMsg] = useState('');

  const unitLabelMap: Record<UnitType, { bn: string; en: string }> = {
    taka: { bn: 'টাকা (৳)', en: 'Taka (৳)' },
    bigha: { bn: 'বিঘা', en: 'Bigha' },
    shotangsho: { bn: 'শতাংশ', en: 'Shotangsho' },
    katha: { bn: 'কাঠা', en: 'Katha' },
  };

  const totalNum = Math.max(0, Number(totalEstate) || 0);
  const funeralNum = Math.max(0, Number(funeralCost) || 0);
  const debtNum = Math.max(0, Number(debtCost) || 0);
  const netEstate = Math.max(0, totalNum - funeralNum - debtNum);

  const result = useMemo(() => calculateSirajiFaraez(heirs), [heirs]);

  const updateHeir = (key: keyof HeirCounts, val: string, max?: number) => {
    let n = Math.max(0, Math.floor(Number(val) || 0));
    if (max !== undefined) n = Math.min(max, n);
    setHeirs((prev) => ({ ...prev, [key]: n }));
  };

  const formatAmount = (val: number) => {
    const fixed = unit === 'taka' ? Math.round(val * 100) / 100 : Number(val.toFixed(4));
    const s = fixed.toLocaleString('en-IN', { maximumFractionDigits: unit === 'taka' ? 2 : 4 });
    return lang === 'bn' ? `${formatNum(s, 'bn')} ${unitLabelMap[unit].bn}` : `${s} ${unitLabelMap[unit].en}`;
  };

  const buildReceiptHtml = () => {
    const today = new Date().toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' });
    const rowsHtml = result.rows
      .map((r) => {
        const totalShare = netEstate * r.totalRatio;
        const perPerson = netEstate * r.perHeadRatio;
        return `
          <tr>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f172a;">${lang === 'bn' ? r.nameBn : r.nameEn} (${formatNum(r.count, lang)})</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#475569;">${lang === 'bn' ? r.category : r.categoryEn}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#b45309;font-weight:600;">${r.fractionLabel} (${formatNum((r.totalRatio * 100).toFixed(2), lang)}%)</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#047857;">${formatAmount(totalShare)}</td>
            <td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${formatAmount(perPerson)}</td>
          </tr>
        `;
      })
      .join('');

    const blockedHtml =
      result.blockedRows.length > 0
        ? `<div style="margin-top:16px;padding:12px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;">
            <h3 style="margin:0 0 6px;font-size:14px;color:#b91c1c;">${lang === 'bn' ? 'মাহজুব (বঞ্চিত) ওয়ারিশগণ:' : 'Mahjub (Blocked) Heirs:'}</h3>
            <ul style="margin:0;font-size:12px;color:#7f1d1d;padding-left:18px;">
              ${result.blockedRows
                .map((b) => `<li><strong>${lang === 'bn' ? b.nameBn : b.nameEn} (${formatNum(b.count, lang)}):</strong> ${lang === 'bn' ? b.reasonBn : b.reasonEn}</li>`)
                .join('')}
            </ul>
          </div>`
        : '';

    return `
      <div style="border:3px double #b45309;border-radius:16px;padding:24px;background:#ffffff;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #f59e0b;padding-bottom:14px;margin-bottom:18px;">
          <div>
            <div style="font-size:11px;font-weight:700;color:#b45309;letter-spacing:0.5px;">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم</div>
            <h1 style="margin:4px 0 0;font-size:21px;color:#07111a;font-weight:800;">Hadi Assistant — ফারায়েজ ও সিরাজী বণ্টন রশিদ</h1>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">ইসলামিক শরয়ী উত্তরাধিকার বণ্টন হিসাব (${today})</p>
          </div>
          <div style="text-align:right;background:#07111a;color:#fbbf24;padding:8px 14px;border-radius:10px;font-size:11px;font-weight:700;">
            শরয়ী বণ্টন সনদ
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;background:#f8fafc;border:1px solid #e2e8f0;padding:14px;border-radius:10px;margin-bottom:16px;font-size:13px;">
          <div><strong>মোট সম্পত্তি:</strong> ${formatAmount(totalNum)}</div>
          <div><strong>কাফন-দাফন খরচ:</strong> ${formatAmount(funeralNum)}</div>
          <div><strong>ঋণ পরিশোধ:</strong> ${formatAmount(debtNum)}</div>
          <div style="color:#047857;font-weight:700;"><strong>নিট বণ্টনযোগ্য সম্পত্তি:</strong> ${formatAmount(netEstate)}</div>
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="background:#07111a;color:#f8fafc;">
              <th style="padding:10px;">ওয়ারিশ (সংখ্যা)</th>
              <th style="padding:10px;">শ্রেণি</th>
              <th style="padding:10px;">অংশ</th>
              <th style="padding:10px;">মোট প্রাপ্য</th>
              <th style="padding:10px;">জনপ্রতি</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <p style="margin-top:14px;font-size:12px;background:#fffbeb;border:1px solid #fcd34d;padding:10px 12px;border-radius:8px;color:#78350f;">
          <strong>নোট:</strong> ${lang === 'bn' ? result.adjustmentNoteBn : result.adjustmentNoteEn}
        </p>
        ${blockedHtml}
        <div style="margin-top:16px;padding-top:10px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;font-size:11px;color:#64748b;">
          <span>Generated by Hadi Assistant</span>
          <span>তারিখ: ${today}</span>
        </div>
      </div>
    `;
  };

  const handleDownloadPdf = async () => {
    setExporting(true);
    try {
      await exportHtmlToPdf(buildReceiptHtml(), `Faraez_Receipt_${Date.now()}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadReceiptImage = async () => {
    setExportingImg(true);
    setImgSavedMsg('');
    try {
      const ok = await exportHtmlToReceiptImage(buildReceiptHtml(), `Faraez_Receipt_${Date.now()}.png`);
      if (ok) {
        setImgSavedMsg(
          lang === 'bn'
            ? 'রশিদের ছবি গ্যালারি / ডাউনলোড ফোল্ডারে সেভ হয়েছে!'
            : 'Receipt image saved to your Gallery / Downloads!'
        );
        setTimeout(() => setImgSavedMsg(''), 3500);
      }
    } finally {
      setExportingImg(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {lang === 'bn' ? 'ফারায়েজ ও সিরাজী হিসাব' : 'Faraez & Siraji Calculator'}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'bn' ? 'শরয়ী বণ্টন, আউল/রদ্দ, মাহজুব ও PDF রশিদ' : 'Complete Islamic estate division & PDF receipt'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setHeirs(INITIAL_HEIRS)}
            className="min-h-[40px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
          </button>
        </div>

        {/* Unit selector */}
        <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#07111a] border border-white/10 mb-3">
          {(['taka', 'bigha', 'shotangsho', 'katha'] as UnitType[]).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                unit === u ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300 hover:text-white'
              }`}
            >
              {lang === 'bn' ? unitLabelMap[u].bn.split(' ')[0] : unitLabelMap[u].en.split(' ')[0]}
            </button>
          ))}
        </div>

        {/* Estate inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {lang === 'bn' ? `মোট সম্পত্তি (${unitLabelMap[unit].bn})` : `Total Estate (${unitLabelMap[unit].en})`}
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={totalEstate}
              onChange={(e) => setTotalEstate(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {lang === 'bn' ? 'কাফন-দাফন খরচ' : 'Funeral Expenses'}
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={funeralCost}
              onChange={(e) => setFuneralCost(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {lang === 'bn' ? 'মৃতের ঋণ' : 'Debts'}
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={debtCost}
              onChange={(e) => setDebtCost(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="mt-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs text-emerald-200 font-medium">
            {lang === 'bn' ? 'নিট বণ্টনযোগ্য সম্পত্তি' : 'Net Distributable Estate'}
          </span>
          <span className="text-sm font-bold text-emerald-400 font-mono-num">{formatAmount(netEstate)}</span>
        </div>
      </div>

      {/* Heirs list */}
      <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4">
        <h3 className="text-sm font-bold text-slate-100 mb-2.5">
          {lang === 'bn' ? 'সিরাজী ওয়ারিশের তালিকা (সংখ্যা লিখুন)' : 'Siraji Heirs List (Enter Count)'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {HEIR_FIELDS.map((field) => (
            <div
              key={field.key}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors ${
                heirs[field.key] > 0
                  ? 'bg-amber-500/10 border-amber-500/35'
                  : 'bg-[#07111a] border-white/10'
              }`}
            >
              <span className="text-xs font-medium text-slate-200">
                {lang === 'bn' ? field.bn : field.en}
              </span>
              <input
                type="number"
                min={0}
                max={field.max ?? 99}
                value={heirs[field.key]}
                onChange={(e) => updateHeir(field.key, e.target.value, field.max)}
                className="w-16 min-h-[38px] text-center rounded-lg bg-[#0c1a26] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Results */}
      {result.warningBn && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 flex items-center gap-3 text-rose-200 text-xs">
          <ShieldAlert className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{lang === 'bn' ? result.warningBn : result.warningEn}</span>
        </div>
      )}

      {!result.warningBn && (result.rows.length > 0 || result.blockedRows.length > 0) && (
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-amber-400">
              {lang === 'bn' ? 'বণ্টন ফলাফল' : 'Distribution Result'}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadReceiptImage}
                disabled={exportingImg || result.rows.length === 0}
                className="min-h-[42px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#07111a] text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <ImageIcon className="w-4 h-4" />
                <span>
                  {exportingImg
                    ? lang === 'bn'
                      ? 'ছবি তৈরি হচ্ছে...'
                      : 'Saving Image...'
                    : lang === 'bn'
                      ? 'রশিদ ছবি (গ্যালারি)'
                      : 'Receipt Image (Gallery)'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exporting || result.rows.length === 0}
                className="min-h-[42px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#07111a] text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>
                  {exporting
                    ? lang === 'bn'
                      ? 'PDF তৈরি হচ্ছে...'
                      : 'Creating PDF...'
                    : lang === 'bn'
                      ? 'আসল PDF'
                      : 'Download PDF'}
                </span>
              </button>
            </div>
          </div>

          {imgSavedMsg && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs font-bold text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{imgSavedMsg}</span>
            </div>
          )}

          <p className="text-xs text-slate-300 bg-[#07111a] border border-white/10 rounded-xl px-3 py-2">
            {lang === 'bn' ? result.adjustmentNoteBn : result.adjustmentNoteEn}
          </p>

          <div className="space-y-2">
            {result.rows.map((r) => {
              const totalShare = netEstate * r.totalRatio;
              const perHead = netEstate * r.perHeadRatio;
              return (
                <div key={r.key} className="rounded-xl bg-[#07111a] border border-white/10 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-100">
                        {lang === 'bn' ? r.nameBn : r.nameEn} ({formatNum(r.count, lang)})
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {lang === 'bn' ? r.category : r.categoryEn} · {r.fractionLabel} ·{' '}
                        {formatNum((r.totalRatio * 100).toFixed(2), lang)}%
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-emerald-400 font-mono-num">{formatAmount(totalShare)}</div>
                      {r.count > 1 && (
                        <div className="text-[11px] text-slate-400 font-mono-num">
                          {lang === 'bn' ? 'জনপ্রতি: ' : 'Each: '}
                          {formatAmount(perHead)}
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">{lang === 'bn' ? r.reasonBn : r.reasonEn}</p>
                </div>
              );
            })}
          </div>

          {result.blockedRows.length > 0 && (
            <div className="pt-2 border-t border-white/10">
              <h4 className="text-xs font-bold text-rose-400 mb-2">
                {lang === 'bn' ? 'মাহজুব (বঞ্চিত) ওয়ারিশগণ' : 'Mahjub (Blocked) Heirs'}
              </h4>
              <div className="space-y-1.5">
                {result.blockedRows.map((b) => (
                  <div
                    key={b.key}
                    className="flex items-center justify-between text-xs bg-rose-500/5 border border-rose-500/20 rounded-xl px-3 py-2"
                  >
                    <span className="font-medium text-rose-200">
                      {lang === 'bn' ? b.nameBn : b.nameEn} ({formatNum(b.count, lang)})
                    </span>
                    <span className="text-[11px] text-rose-300/90">{lang === 'bn' ? b.reasonBn : b.reasonEn}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
