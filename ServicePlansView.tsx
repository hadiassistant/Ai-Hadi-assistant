import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, Crown, Download, Globe, ImagePlus, Shield, ShoppingCart, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DurationOption, ServicePlanItem } from '../../types';
import { formatMoney } from '../../utils/i18n';
import { compressScreenshotFile } from '../../utils/imageCompress';
import { PaymentLogo } from '../PaymentLogo';

function getDurationChoices(plan: ServicePlanItem): DurationOption[] {
  if (plan.durationOptions && plan.durationOptions.length > 0) {
    return plan.durationOptions;
  }
  return [
    {
      label: plan.validity || 'স্ট্যান্ডার্ড',
      days: 30,
      price: plan.price || 0,
    },
  ];
}

export const ServicePlansView: React.FC<{ tool: 'premium' | 'vpn' | 'proxy' }> = ({ tool }) => {
  const {
    lang,
    servicePlans,
    serviceOrders,
    submitCustomerOrder,
    paymentMethods,
    activeModalId,
    setActiveModalId,
  } = useApp();

  const [selectedPlan, setSelectedPlan] = useState<ServicePlanItem | null>(null);
  const [selectedDurationIdx, setSelectedDurationIdx] = useState<number>(2);
  const [showCheckout, setShowCheckout] = useState<boolean>(false);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [trxId, setTrxId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const plans = servicePlans.filter((p) => p.enabled && p.tool === tool);
  const myOrders = serviceOrders.filter((o) => o.tool === tool);
  const activeMethods = paymentMethods.filter((m) => m.enabled);

  const meta = {
    premium: {
      titleBn: 'প্রিমিয়াম সাবস্ক্রিপশন',
      titleEn: 'Premium Subscriptions',
      subBn: 'যাচাইকৃত প্রিমিয়াম প্যাকেজ ও দ্রুত TrxID অ্যাক্টিভেশন',
      subEn: 'Verified premium plans with instant TrxID order',
      icon: Crown,
    },
    vpn: {
      titleBn: 'হাই-স্পিড ভিপিএন (VPN)',
      titleEn: 'High-Speed VPN',
      subBn: 'সুরক্ষিত ব্রাউজিং ও মেয়াদভিত্তিক প্যাকেজ',
      subEn: 'Private browsing & duration-based plans',
      icon: Shield,
    },
    proxy: {
      titleBn: 'ডেডিকেটেড প্রক্সি (Proxy)',
      titleEn: 'Dedicated Proxy',
      subBn: 'ক্লিন স্ট্যাটিক IPv4 ও SOCKS5 সার্ভার',
      subEn: 'Clean static IPv4 & SOCKS5 servers',
      icon: Globe,
    },
  }[tool];

  const Icon = meta.icon;

  const openDetail = (plan: ServicePlanItem) => {
    const choices = getDurationChoices(plan);
    setSelectedPlan(plan);
    setSelectedDurationIdx(choices.length - 1);
    setShowCheckout(false);
    setSelectedMethodId(activeMethods[0]?.id || '');
    setTrxId('');
    setSenderNumber('');
    setScreenshotDataUrl('');
    setActiveModalId(`order-${plan.id}`);
  };

  const handleScreenshotChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressScreenshotFile(file);
      setScreenshotDataUrl(compressed);
    } catch {
      // Ignore invalid image
    }
  };

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !trxId.trim() || !senderNumber.trim()) return;
    const choices = getDurationChoices(selectedPlan);
    const chosen = choices[selectedDurationIdx] || choices[0];
    setSubmitting(true);
    try {
      const methodObj = activeMethods.find((m) => m.id === selectedMethodId) || activeMethods[0];
      await submitCustomerOrder({
        planId: selectedPlan.id,
        planName: `${selectedPlan.name} (${chosen.label})`,
        tool,
        paymentMethod: methodObj ? `${methodObj.label} (${methodObj.accountNumber})` : 'Manual Payment',
        trxId: trxId.trim().toUpperCase(),
        senderNumber: senderNumber.trim(),
        screenshotDataUrl: screenshotDataUrl || undefined,
        amount: chosen.price,
      });
      setActiveModalId(null);
      setSelectedPlan(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">{lang === 'bn' ? meta.titleBn : meta.titleEn}</h2>
          <p className="text-xs text-slate-400">{lang === 'bn' ? meta.subBn : meta.subEn}</p>
        </div>
      </div>

      {/* 2-Column Thumbnail Grid or Empty State */}
      {plans.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2">
          <Icon className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-bold text-slate-300">
            {lang === 'bn' ? 'এখনো কোনো প্যাকেজ যুক্ত করা হয়নি' : 'No plans available yet'}
          </div>
          <p className="text-xs text-slate-500">
            {lang === 'bn'
              ? 'অ্যাডমিন প্যানেল থেকে নতুন প্যাকেজ যুক্ত করলে এখানে সরাসরি দেখা যাবে।'
              : 'Plans added from the Admin Panel will appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {plans.map((p) => {
            const choices = getDurationChoices(p);
            const minPrice = Math.min(...choices.map((c) => c.price));
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => openDetail(p)}
                className="text-left rounded-2xl bg-[#0c1a26] border border-white/10 hover:border-amber-500/40 overflow-hidden flex flex-col transition-all active:scale-[0.98]"
              >
                <div className="aspect-[4/3] w-full bg-[#07111a] relative overflow-hidden">
                  {p.thumbnailUrl ? (
                    <img src={p.thumbnailUrl} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-lg font-bold text-amber-400 font-mono-num">
                      {p.logoText}
                    </div>
                  )}
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-100 line-clamp-2 leading-snug">{p.name}</h3>
                  <div className="text-xs font-bold text-amber-400 font-mono-num">
                    {choices.length === 1
                      ? `${formatMoney(choices[0].price, lang)} · ${choices[0].label}`
                      : `${formatMoney(minPrice, lang)}+`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* My Orders Section */}
      {myOrders.length > 0 && (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2">
          <h3 className="text-xs font-bold text-slate-300">
            {lang === 'bn' ? 'আমার অর্ডারসমূহ (My Orders)' : 'My Orders'}
          </h3>
          {myOrders.map((o) => (
            <div key={o.id} className="rounded-xl bg-[#07111a] border border-white/10 p-3 flex items-center justify-between text-xs gap-2">
              <div className="min-w-0">
                <div className="font-bold text-slate-100 truncate">{o.planName}</div>
                <div className="text-[11px] text-slate-400 font-mono-num">
                  {o.paymentMethod ? `${o.paymentMethod} · ` : ''}TrxID: {o.trxId}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-bold text-amber-400 font-mono-num">{formatMoney(o.amount, lang)}</div>
                <div className={`text-[11px] font-semibold ${o.status === 'verified' ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {o.status === 'verified'
                    ? lang === 'bn'
                      ? 'এপ্রুভড'
                      : 'Approved'
                    : lang === 'bn'
                      ? 'প্রসেসিং'
                      : 'Pending'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail + Duration Selector + Buy Now Modal */}
      {selectedPlan && activeModalId === `order-${selectedPlan.id}` && (() => {
        const choices = getDurationChoices(selectedPlan);
        const chosen = choices[selectedDurationIdx] || choices[0];

        return (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
            <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-5 space-y-3.5 shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-100">{selectedPlan.name}</h3>
                  <p className="text-xs text-slate-400">{selectedPlan.dataLimit}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModalId(null)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedPlan.thumbnailUrl && (
                <div className="rounded-xl overflow-hidden bg-[#07111a] aspect-video">
                  <img src={selectedPlan.thumbnailUrl} alt={selectedPlan.name} className="w-full h-full object-cover" />
                </div>
              )}

              <ul className="space-y-1 text-xs text-slate-300">
                {selectedPlan.features.map((f, idx) => (
                  <li key={idx} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {/* Step 1: Select Duration (3 days / 7 days / 30 days) */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-200">
                  {lang === 'bn' ? 'মেয়াদ সিলেক্ট করুন:' : 'Select Validity Duration:'}
                </div>
                <div
                  className={`grid gap-2 ${
                    choices.length === 1
                      ? 'grid-cols-1'
                      : choices.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-3'
                  }`}
                >
                  {choices.map((c, idx) => {
                    const active = selectedDurationIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedDurationIdx(idx)}
                        className={`rounded-xl p-2.5 border text-center transition-all ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                            : 'bg-[#07111a] border-white/10 text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{c.label}</div>
                        <div className="text-xs font-bold font-mono-num text-amber-400 mt-0.5">
                          {formatMoney(c.price, lang)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Config file download (if free or order verified) OR Buy Now */}
              {selectedPlan.configFileUrl &&
                (chosen.price === 0 ||
                  myOrders.some((o) => o.planId === selectedPlan.id && o.status === 'verified')) && (
                  <a
                    href={selectedPlan.configFileUrl}
                    download={selectedPlan.configFileName || `${selectedPlan.name}.conf`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07111a] text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {lang === 'bn'
                        ? `কনফিগ ফাইল ডাউনলোড (${selectedPlan.configFileName || 'Config'})`
                        : `Download Config (${selectedPlan.configFileName || 'File'})`}
                    </span>
                  </a>
                )}

              {!showCheckout ? (
                <button
                  type="button"
                  onClick={() => setShowCheckout(true)}
                  className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2 pb-safe"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>
                    {lang === 'bn'
                      ? `কিনুন — ${formatMoney(chosen.price, lang)}`
                      : `Buy Now — ${formatMoney(chosen.price, lang)}`}
                  </span>
                </button>
              ) : (
                <form onSubmit={submitOrder} className="space-y-3 pt-2 border-t border-white/10">
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-400 font-semibold">
                      {lang === 'bn'
                        ? `পেমেন্ট মাধ্যম সিলেক্ট করে ${formatMoney(chosen.price, lang)} পাঠান:`
                        : `Select payment method & send ${formatMoney(chosen.price, lang)}:`}
                    </div>
                    {activeMethods.map((pm) => {
                      const selected = pm.id === selectedMethodId;
                      return (
                        <div
                          key={pm.id}
                          onClick={() => setSelectedMethodId(pm.id)}
                          className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            selected
                              ? 'bg-emerald-500/10 border-emerald-500/50'
                              : 'bg-[#07111a] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PaymentLogo provider={pm.provider} className="w-9 h-9" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100 truncate">
                                {pm.label} · <span className="font-mono-num text-amber-300">{pm.accountNumber}</span>
                              </div>
                              <div className="text-[10px] text-slate-400">{pm.accountType}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              await navigator.clipboard.writeText(pm.accountNumber);
                              setCopiedId(pm.id);
                              setTimeout(() => setCopiedId(null), 1500);
                            }}
                            className="min-h-[34px] px-2.5 rounded-lg bg-white/10 text-[11px] text-slate-200 flex items-center gap-1 shrink-0"
                          >
                            {copiedId === pm.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedId === pm.id ? (lang === 'bn' ? 'কপি' : 'Copied') : lang === 'bn' ? 'কপি' : 'Copy'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    required
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder={lang === 'bn' ? 'আপনার পেমেন্ট নম্বর / আইডি' : 'Sender Number / ID'}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
                  />
                  <input
                    type="text"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder={lang === 'bn' ? 'পেমেন্ট TrxID লিখুন' : 'Payment TrxID'}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
                  />

                  <div className="space-y-2">
                    <label className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-2 text-xs text-amber-300 cursor-pointer hover:bg-amber-500/5">
                      <ImagePlus className="w-4 h-4 shrink-0" />
                      <span>
                        {screenshotDataUrl
                          ? lang === 'bn'
                            ? 'স্ক্রিনশট যুক্ত হয়েছে (বদলাতে চাপুন)'
                            : 'Screenshot attached'
                          : lang === 'bn'
                            ? 'গ্যালারি থেকে স্ক্রিনশট দিন (ঐচ্ছিক)'
                            : 'Upload screenshot (Optional)'}
                      </span>
                      <input type="file" accept="image/*" onChange={handleScreenshotChange} className="hidden" />
                    </label>

                    {screenshotDataUrl && (
                      <div className="relative rounded-xl overflow-hidden bg-[#07111a] border border-white/10 max-h-32 flex items-center justify-center">
                        <img src={screenshotDataUrl} alt="Payment proof" className="max-h-32 object-contain" />
                        <button
                          type="button"
                          onClick={() => setScreenshotDataUrl('')}
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-black/75 text-white flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#07111a] text-sm font-bold pb-safe"
                  >
                    {submitting
                      ? lang === 'bn'
                        ? 'জমা হচ্ছে...'
                        : 'Submitting...'
                      : lang === 'bn'
                        ? 'অর্ডার কনফার্ম করুন'
                        : 'Submit Order'}
                  </button>
                </form>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
