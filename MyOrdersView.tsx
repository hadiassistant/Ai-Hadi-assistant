import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Headphones,
  Package,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PaymentProvider } from '../types';
import { formatMoney, formatNum } from '../utils/i18n';
import { PaymentLogo } from './PaymentLogo';

function inferProviderFromMethod(label: string): PaymentProvider {
  const lower = label.toLowerCase();
  if (lower.includes('bkash') || lower.includes('বিকাশ')) return 'bkash';
  if (lower.includes('nagad') || lower.includes('নগদ')) return 'nagad';
  if (lower.includes('rocket') || lower.includes('রকেট')) return 'rocket';
  if (lower.includes('binance') || lower.includes('বাইনান্স')) return 'binance';
  if (lower.includes('upay') || lower.includes('উপায়')) return 'upay';
  return 'custom';
}

export const MyOrdersView: React.FC = () => {
  const { uid, lang, serviceOrders, openTool, setActiveModalId } = useApp();
  const [filter, setFilter] = useState<'all' | 'pending' | 'verified'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const myOrders = serviceOrders.filter((o) => o.deviceUid === uid);
  const filtered = myOrders.filter((o) => (filter === 'all' ? true : o.status === filter));

  const pendingCount = myOrders.filter((o) => o.status === 'pending').length;
  const approvedCount = myOrders.filter((o) => o.status === 'verified').length;

  const handleCopy = (val: string) => {
    void navigator.clipboard?.writeText(val);
    setCopiedId(val);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-4">
      {/* Header Summary Card */}
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {lang === 'bn' ? 'মাই অর্ডার ও পারচেজ হিস্ট্রি' : 'My Orders & Purchase History'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {lang === 'bn'
                  ? 'আপনার সব অর্ডারের পেন্ডিং ও অ্যাপ্রুভড স্ট্যাটাস লাইভ দেখুন'
                  : 'Track pending and admin-approved purchases live'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModalId('support')}
            className="h-9 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-amber-300 flex items-center gap-1.5 shrink-0"
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'সাপোর্ট' : 'Support'}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#07111a] border border-white/10 p-2.5 text-center">
            <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'মোট অর্ডার' : 'Total'}</div>
            <div className="text-lg font-bold font-mono-num text-slate-100">{formatNum(myOrders.length, lang)}</div>
          </div>
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2.5 text-center">
            <div className="text-[10px] text-amber-300">{lang === 'bn' ? 'পেন্ডিং' : 'Pending'}</div>
            <div className="text-lg font-bold font-mono-num text-amber-400">{formatNum(pendingCount, lang)}</div>
          </div>
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-2.5 text-center">
            <div className="text-[10px] text-emerald-300">{lang === 'bn' ? 'অ্যাপ্রুভড' : 'Approved'}</div>
            <div className="text-lg font-bold font-mono-num text-emerald-400">{formatNum(approvedCount, lang)}</div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#07111a] p-1 rounded-xl border border-white/10">
          {([
            { id: 'all', bn: 'সব অর্ডার', en: 'All' },
            { id: 'pending', bn: 'পেন্ডিং', en: 'Pending' },
            { id: 'verified', bn: 'অ্যাপ্রুভড', en: 'Approved' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] rounded-lg text-xs font-bold transition-colors ${
                filter === tab.id ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300 hover:text-white'
              }`}
            >
              {lang === 'bn' ? tab.bn : tab.en}
            </button>
          ))}
        </div>
      </div>

      {/* Order Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-6 text-center space-y-3">
          <Package className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-xs text-slate-400">
            {lang === 'bn'
              ? 'এখনো কোনো অর্ডার পাওয়া যায়নি। প্রিমিয়াম, ভিপিএন, প্রক্সি বা ডকুমেন্ট থেকে অর্ডার করতে পারেন।'
              : 'No orders found yet. Order any Premium Plan, VPN, Proxy, or Document to track here.'}
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => openTool('premium')}
              className="min-h-[40px] rounded-xl bg-amber-500 text-[#07111a] text-xs font-bold"
            >
              {lang === 'bn' ? 'প্রিমিয়াম দেখুন' : 'View Premium'}
            </button>
            <button
              type="button"
              onClick={() => openTool('vpn')}
              className="min-h-[40px] rounded-xl bg-white/10 text-slate-200 text-xs font-bold"
            >
              {lang === 'bn' ? 'ভিপিএন / প্রক্সি' : 'VPN / Proxy'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((o) => {
            const isApproved = o.status === 'verified';
            const prov = inferProviderFromMethod(o.paymentMethod);
            const dateStr = new Date(o.createdAt).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <div
                key={o.id}
                className={`rounded-2xl bg-[#0c1a26] border p-3.5 space-y-2.5 ${
                  isApproved ? 'border-emerald-500/35' : 'border-amber-500/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PaymentLogo provider={prov} className="w-9 h-9 shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-100 truncate">{o.planName}</h3>
                      <p className="text-[11px] text-slate-400">
                        {o.paymentMethod} · {dateStr}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-amber-400 font-mono-num">{formatMoney(o.amount, lang)}</div>
                    <span
                      className={`inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                        isApproved
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/35'
                      }`}
                    >
                      {isApproved ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      <span>
                        {isApproved
                          ? lang === 'bn'
                            ? 'অ্যাপ্রুভড (Verified)'
                            : 'Approved'
                          : lang === 'bn'
                            ? 'পেন্ডিং (অপেক্ষমাণ)'
                            : 'Pending'}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-[#07111a] border border-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <CreditCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-slate-400">TrxID:</span>
                    <span className="font-mono-num font-bold text-slate-200 truncate">{o.trxId}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(o.trxId)}
                    className="inline-flex items-center gap-1 text-amber-400 font-bold"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedId === o.trxId ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : lang === 'bn' ? 'কপি' : 'Copy'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>অর্ডার আইডি: <strong className="font-mono-num text-slate-300">{o.id}</strong></span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className={`w-3.5 h-3.5 ${isApproved ? 'text-emerald-400' : 'text-amber-400'}`} />
                    {isApproved
                      ? lang === 'bn'
                        ? 'সার্ভিস চালু হয়েছে'
                        : 'Service Activated'
                      : lang === 'bn'
                        ? 'অ্যাডমিন যাচাই চলছে'
                        : 'Awaiting Admin Approval'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
