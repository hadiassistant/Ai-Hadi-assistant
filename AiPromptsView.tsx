import React, { useState } from 'react';
import { Bot, Check, Copy } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AiPromptsView: React.FC = () => {
  const { lang, aiPrompts } = useApp();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const items = aiPrompts.filter(
    (p) =>
      p.enabled &&
      (p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.prompt.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase()))
  );

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              {lang === 'bn' ? 'এআই প্রম্পট লাইব্রেরি' : 'AI Prompt Library'}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === 'bn' ? 'এক ক্লিকে কপি করে ব্যবহার করুন' : 'One-click copy ready prompts'}
            </p>
          </div>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={lang === 'bn' ? 'প্রম্পট খুঁজুন...' : 'Search prompts...'}
          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
        />
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2">
            <Bot className="w-8 h-8 text-slate-500 mx-auto" />
            <div className="text-sm font-bold text-slate-300">
              {lang === 'bn' ? 'এখনো কোনো এআই প্রম্পট যুক্ত করা হয়নি' : 'No AI prompts available'}
            </div>
            <p className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'অ্যাডমিন প্যানেল থেকে নতুন প্রম্পট যোগ করলে এখানে পাওয়া যাবে।'
                : 'AI prompts added by the Admin will show here.'}
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-amber-400 font-medium">{item.category}</div>
                  <h3 className="text-sm font-bold text-slate-100">{item.title}</h3>
                </div>
                <button
                  onClick={() => handleCopy(item.id, item.prompt)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center gap-1.5 shrink-0"
                >
                  {copiedId === item.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === item.id ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : lang === 'bn' ? 'কপি' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-xs text-slate-300 bg-[#07111a] border border-white/10 rounded-xl p-3 font-mono-num leading-relaxed">
                {item.prompt}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
