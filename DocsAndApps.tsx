import React, { useState } from 'react';
import { Check, Copy, Download, ImagePlus, Package, ShoppingCart, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DocAppItem } from '../../types';
import { formatMoney } from '../../utils/i18n';
import { getBlobObjectUrl } from '../../utils/idb';
import { compressScreenshotFile } from '../../utils/imageCompress';
import { exportHtmlToPdf } from '../../utils/pdf';
import { PaymentLogo } from '../PaymentLogo';

function toDirectDownloadUrl(rawUrl: string): string {
  const url = rawUrl.trim();
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }
  const driveOpenMatch = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveOpenMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${driveOpenMatch[1]}`;
  }
  if (url.includes('dropbox.com') && url.includes('dl=0')) {
    return url.replace('dl=0', 'dl=1');
  }
  return url;
}

export const DocsAndApps: React.FC = () => {
  const {
    lang,
    docsApps,
    paymentMethods,
    submitCustomerOrder,
    serviceOrders,
    activeModalId,
    setActiveModalId,
  } = useApp();

  const items = docsApps.filter((d) => d.enabled);
  const activeMethods = paymentMethods.filter((m) => m.enabled);
  const docOrders = serviceOrders.filter((o) => o.tool === 'docs');

  const [selectedDoc, setSelectedDoc] = useState<DocAppItem | null>(null);
  const [selectedDurationIdx, setSelectedDurationIdx] = useState<number>(0);
  const [showCheckout, setShowCheckout] = useState(false);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openDetail = (item: DocAppItem) => {
    setSelectedDoc(item);
    setSelectedDurationIdx(0);
    setShowCheckout(false);
    setSelectedMethodId(activeMethods[0]?.id || '');
    setSenderNumber('');
    setTrxId('');
    setScreenshotDataUrl('');
    setActiveModalId(`doc-detail-${item.id}`);
  };

  const triggerDocDownload = async (item: DocAppItem) => {
    if (item.fileDataUrl) {
      const a = document.createElement('a');
      a.href = item.fileDataUrl;
      a.download = item.fileName || `${item.title.replace(/\s+/g, '_')}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    if (item.blobKey) {
      const blobUrl = await getBlobObjectUrl(item.blobKey);
      if (blobUrl) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = item.fileName || `${item.title.replace(/\s+/g, '_')}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        return;
      }
    }
    if (item.downloadUrl && item.downloadUrl.startsWith('http')) {
      const directUrl = toDirectDownloadUrl(item.downloadUrl);
      const a = document.createElement('a');
      a.href = directUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    await exportHtmlToPdf(
      `<div><h1 style="color:#07111a;">${item.title}</h1><p style="color:#334155;font-size:14px;line-height:1.8;">${item.description}</p></div>`,
      `${item.title.replace(/\s+/g, '_')}.pdf`
    );
  };

  const getActivePriceAndLabel = (docItem: DocAppItem) => {
    if (docItem.durationOptions && docItem.durationOptions.length > 0) {
      const opt = docItem.durationOptions[selectedDurationIdx] || docItem.durationOptions[0];
      return { price: opt.price, durationLabel: opt.label };
    }
    return { price: docItem.price || 0, durationLabel: docItem.version };
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc || !trxId.trim() || !senderNumber.trim()) return;
    const methodObj = activeMethods.find((m) => m.id === selectedMethodId) || activeMethods[0];
    const { price, durationLabel } = getActivePriceAndLabel(selectedDoc);
    await submitCustomerOrder({
      planId: selectedDoc.id,
      planName: `${selectedDoc.title} (${durationLabel})`,
      tool: 'docs',
      paymentMethod: methodObj ? `${methodObj.label} (${methodObj.accountNumber})` : 'Manual Payment',
      trxId: trxId.trim().toUpperCase(),
      senderNumber: senderNumber.trim(),
      screenshotDataUrl: screenshotDataUrl || undefined,
      amount: price,
    });
    setActiveModalId(null);
    setSelectedDoc(null);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <Package className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {lang === 'bn' ? 'ডকুমেন্ট ও অ্যাপস' : 'Documents & Apps'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'প্রয়োজনীয় ডকুমেন্ট, ফর্ম ও ইউটিলিটি অ্যাপস' : 'Essential documents, templates & apps'}
          </p>
        </div>
      </div>

      {/* 2-Column Thumbnail Grid or Empty State */}
      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center space-y-2">
          <Package className="w-8 h-8 text-amber-400/70 mx-auto" />
          <h3 className="text-sm font-bold text-slate-100">
            {lang === 'bn' ? 'ডকুমেন্ট ও অ্যাপস এখন খালি' : 'Documents & Apps is Empty'}
          </h3>
          <p className="text-xs text-slate-400">
            {lang === 'bn'
              ? 'আপাতত এখানে কোনো ডকুমেন্ট বা অ্যাপ রাখা হয়নি। অ্যাডমিন প্যানেল থেকে নতুন ফাইল যোগ করুন।'
              : 'No documents or apps listed yet. Add items from the Admin Panel.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => {
            const isPaid = (item.price || 0) > 0;
            const displayPrice = item.durationOptions?.[0]?.price ?? item.price ?? 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openDetail(item)}
                className="text-left rounded-2xl bg-[#0c1a26] border border-white/10 hover:border-amber-500/40 overflow-hidden flex flex-col transition-all active:scale-[0.98]"
              >
                <div className="aspect-[4/3] w-full bg-[#07111a] relative overflow-hidden">
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-amber-400/70">
                      <Package className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-100 line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  <div className="text-xs font-bold font-mono-num text-amber-400">
                    {isPaid ? formatMoney(displayPrice, lang) : lang === 'bn' ? 'ফ্রি' : 'Free'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* My Orders */}
      {docOrders.length > 0 && (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2">
          <h3 className="text-xs font-bold text-slate-300">
            {lang === 'bn' ? 'আমার অর্ডারসমূহ (My Orders)' : 'My Orders'}
          </h3>
          {docOrders.map((o) => {
            const matchedDoc = docsApps.find((d) => d.id === o.planId);
            return (
              <div key={o.id} className="rounded-xl bg-[#07111a] border border-white/10 p-3 flex items-center justify-between text-xs gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-slate-100 truncate">{o.planName}</div>
                  <div className="text-[11px] text-slate-400 font-mono-num">TrxID: {o.trxId}</div>
                </div>
                {o.status === 'verified' && matchedDoc ? (
                  <button
                    type="button"
                    onClick={() => void triggerDocDownload(matchedDoc)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-[#07111a] font-bold flex items-center gap-1 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'ডাউনলোড' : 'Download'}</span>
                  </button>
                ) : (
                  <span className={o.status === 'verified' ? 'text-emerald-400 font-bold shrink-0' : 'text-amber-300 shrink-0'}>
                    {o.status === 'verified' ? (lang === 'bn' ? 'এপ্রুভড' : 'Approved') : lang === 'bn' ? 'প্রসেসিং' : 'Pending'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Detail + Buy Now Checkout Modal */}
      {selectedDoc && activeModalId === `doc-detail-${selectedDoc.id}` && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] text-amber-400 font-semibold">
                  {selectedDoc.type} · {selectedDoc.version} · {selectedDoc.size}
                </div>
                <h3 className="text-base font-bold text-slate-100 mt-0.5">{selectedDoc.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalId(null)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedDoc.thumbnailUrl && (
              <div className="rounded-xl overflow-hidden bg-[#07111a] aspect-video">
                <img src={selectedDoc.thumbnailUrl} alt={selectedDoc.title} className="w-full h-full object-cover" />
              </div>
            )}

            <p className="text-xs text-slate-300 leading-relaxed">{selectedDoc.description}</p>

            {(selectedDoc.price || 0) === 0 || docOrders.some((o) => o.planId === selectedDoc.id && o.status === 'verified') ? (
              <button
                type="button"
                onClick={() => void triggerDocDownload(selectedDoc)}
                className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2 pb-safe"
              >
                <Download className="w-4 h-4" />
                <span>
                  {(selectedDoc.price || 0) === 0
                    ? lang === 'bn'
                      ? 'ফ্রি ডাউনলোড করুন'
                      : 'Download Free'
                    : lang === 'bn'
                      ? 'ডাউনলোড করুন (পেমেন্ট অনুমোদিত)'
                      : 'Download (Unlocked)'}
                </span>
              </button>
            ) : (
              <>
                {selectedDoc.durationOptions && selectedDoc.durationOptions.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-300">
                      {lang === 'bn' ? 'মেয়াদ / প্যাকেজ বেছে নিন:' : 'Select Validity:'}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {selectedDoc.durationOptions.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedDurationIdx(idx)}
                          className={`rounded-xl p-2 border text-center transition-colors ${
                            selectedDurationIdx === idx
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                              : 'bg-[#07111a] border-white/10 text-slate-300'
                          }`}
                        >
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div className="text-[11px] font-mono-num text-amber-400">{formatMoney(opt.price, lang)}</div>
                        </button>
                      ))}
                    </div>
                  </div>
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
                        ? `কিনুন (${formatMoney(getActivePriceAndLabel(selectedDoc).price, lang)})`
                        : `Buy Now (${formatMoney(getActivePriceAndLabel(selectedDoc).price, lang)})`}
                    </span>
                  </button>
                ) : (
                  <form onSubmit={handleSubmitOrder} className="space-y-3 pt-1 border-t border-white/10">
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-slate-400 font-semibold">
                        {lang === 'bn' ? 'নাম্বার কপি করে টাকা পাঠান ও TrxID দিন:' : 'Copy number, send money & enter TrxID:'}
                      </div>
                      {activeMethods.map((pm) => (
                        <div
                          key={pm.id}
                          onClick={() => setSelectedMethodId(pm.id)}
                          className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 cursor-pointer ${
                            pm.id === selectedMethodId ? 'bg-emerald-500/10 border-emerald-500/50' : 'bg-[#07111a] border-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PaymentLogo provider={pm.provider} className="w-8 h-8" />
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
                            className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] text-slate-200 flex items-center gap-1 shrink-0"
                          >
                            {copiedId === pm.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedId === pm.id ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      ))}
                    </div>

                    <input
                      type="text"
                      required
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder={lang === 'bn' ? 'আপনার পেমেন্ট নম্বর / আইডি' : 'Sender Number / ID'}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num"
                    />
                    <input
                      type="text"
                      required
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder={lang === 'bn' ? 'পেমেন্ট TrxID লিখুন' : 'Payment TrxID'}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num"
                    />

                    <label className="w-full min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-dashed border-amber-500/40 flex items-center justify-center gap-2 text-xs text-amber-300 cursor-pointer">
                      <ImagePlus className="w-4 h-4 shrink-0" />
                      <span>
                        {screenshotDataUrl
                          ? lang === 'bn'
                            ? 'স্ক্রিনশট যুক্ত হয়েছে'
                            : 'Screenshot attached'
                          : lang === 'bn'
                            ? 'গ্যালারি থেকে স্ক্রিনশট দিন (ঐচ্ছিক)'
                            : 'Upload Screenshot (Optional)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) setScreenshotDataUrl(await compressScreenshotFile(f));
                        }}
                        className="hidden"
                      />
                    </label>

                    <button type="submit" className="w-full min-h-[46px] rounded-xl bg-amber-500 text-[#07111a] text-sm font-bold pb-safe">
                      {lang === 'bn' ? 'অর্ডার কনফার্ম করুন' : 'Submit Order'}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
