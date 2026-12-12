import React, { useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { exportHtmlToPdf } from '../../utils/pdf';

const TITLE_COLORS = [
  { id: 'gold', labelBn: 'সোনালী', hex: '#b45309' },
  { id: 'emerald', labelBn: 'এমারেল্ড', hex: '#047857' },
  { id: 'navy', labelBn: 'নেভি ব্লু', hex: '#1e3a8a' },
  { id: 'crimson', labelBn: 'লালচে', hex: '#be123c' },
  { id: 'slate', labelBn: 'ডার্ক স্লেট', hex: '#0f172a' },
];

export const PdfMakerView: React.FC = () => {
  const { lang } = useApp();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [titleColor, setTitleColor] = useState('#047857');
  const [body, setBody] = useState('');
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    setGenerating(true);
    try {
      const safeBody = body
        .split('\n')
        .map((line) => `<p style="margin:0 0 10px;font-size:14px;line-height:1.75;color:#1e293b;">${line || '&nbsp;'}</p>`)
        .join('');

      const html = `
        <div style="border-top:5px solid ${titleColor};padding-top:16px;">
          <h1 style="margin:0;font-size:24px;color:${titleColor};">${title || 'Document'}</h1>
          ${subtitle ? `<p style="margin:6px 0 0;font-size:13px;color:#64748b;">${subtitle}</p>` : ''}
          <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;" />
          <div>${safeBody}</div>
        </div>
      `;
      await exportHtmlToPdf(html, `${(title || 'Hadi_Document').replace(/\s+/g, '_')}.pdf`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <FileText className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {lang === 'bn' ? 'পিডিএফ মেকার' : 'PDF Maker'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'মাল্টি-টাইটেল কালারসহ বাংলা/ইংরেজি আসল PDF তৈরি করুন' : 'Multi-color heading & real downloadable PDF'}
          </p>
        </div>
      </div>

      <form onSubmit={handleGenerate} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
        <div>
          <label className="block text-xs text-slate-300 mb-1.5">
            {lang === 'bn' ? 'টাইটেল কালার বেছে নিন' : 'Choose Title Color'}
          </label>
          <div className="flex flex-wrap gap-2">
            {TITLE_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setTitleColor(c.hex)}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                  titleColor === c.hex ? 'border-amber-400 bg-white/10 text-white' : 'border-white/10 bg-[#07111a] text-slate-400'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c.hex }} />
                <span>{c.labelBn}</span>
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={lang === 'bn' ? 'ডকুমেন্টের শিরোনাম লিখুন' : 'Document Title'}
          className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
        />

        <input
          type="text"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder={lang === 'bn' ? 'উপ-শিরোনাম বা তারিখ (ঐচ্ছিক)' : 'Subtitle / Date (optional)'}
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
        />

        <textarea
          rows={7}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={lang === 'bn' ? 'মূল লেখা বা তথ্য এখানে লিখুন...' : 'Write your document content here...'}
          className="w-full p-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm leading-relaxed focus:outline-none focus:border-amber-500"
        />

        <button
          type="submit"
          disabled={generating}
          className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4" />
          <span>
            {generating
              ? lang === 'bn'
                ? 'PDF তৈরি হচ্ছে...'
                : 'Creating PDF...'
              : lang === 'bn'
                ? 'আসল PDF ডাউনলোড করুন'
                : 'Download Real PDF'}
          </span>
        </button>
      </form>
    </div>
  );
};
