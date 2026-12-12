import React, { useState } from 'react';
import { Cloud, Database, HardDrive, RefreshCw, Settings2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatStorageBytes } from '../services/multiStorageService';

interface LiveStorageModalProps {
  open: boolean;
  onClose: () => void;
}

export const LiveStorageModal: React.FC<LiveStorageModalProps> = ({ open, onClose }) => {
  const {
    lang,
    storageSummary,
    isCloudAdminVerified,
    security,
    setIsAdminPanelOpen,
    setAdminSubSection,
    openAdminPanel,
    refreshStorageOverview,
    toggleStorageDriveFromModal,
    toggleStorageR2FromModal,
  } = useApp();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  if (!open) return null;

  const canManage = isCloudAdminVerified && security.isAdminLoggedIn;
  const gdriveItems = storageSummary.drives.filter((d) => d.provider === 'gdrive');
  const r2Items = storageSummary.drives.filter((d) => d.provider === 'r2');

  const freeBytes = Math.max(0, storageSummary.totalBytes - storageSummary.usedBytes);
  const usedPct =
    storageSummary.totalBytes > 0
      ? Math.min(100, Math.round((storageSummary.usedBytes / storageSummary.totalBytes) * 100))
      : 0;

  const handleOpenStorageSettings = () => {
    onClose();
    if (security.isAdminLoggedIn) {
      setIsAdminPanelOpen(true);
      setAdminSubSection('storage');
    } else {
      openAdminPanel();
    }
  };

  const handleRefresh = async () => {
    if (!canManage) return;
    setRefreshing(true);
    try {
      await refreshStorageOverview();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-emerald-500/30 p-5 space-y-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-100">
                {lang === 'bn' ? 'লাইভ স্টোরেজ ড্যাশবোর্ড' : 'Live Storage Breakdown'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {lang === 'bn'
                  ? 'সংযুক্ত Google Drive ও Cloudflare R2-এর তাৎক্ষণিক অবস্থা'
                  : 'Real-time connected Google Drive & Cloudflare R2 breakdown'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {canManage && (
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                aria-label="Refresh storage overview"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-[#07111a] border border-white/15 text-emerald-300 flex items-center justify-center hover:bg-[#112231]"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close storage modal"
              className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:bg-white/10 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Total Summary Strip */}
        <div className="rounded-2xl bg-[#07111a] border border-emerald-500/25 p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#0c1a26] border border-white/10 p-2.5">
              <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'মোট ধারণক্ষমতা' : 'Total Capacity'}</div>
              <div className="text-sm sm:text-base font-extrabold text-white font-mono-num mt-0.5">
                {formatStorageBytes(storageSummary.totalBytes)}
              </div>
            </div>
            <div className="rounded-xl bg-[#0c1a26] border border-white/10 p-2.5">
              <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'ব্যবহৃত (Used)' : 'Used'}</div>
              <div className="text-sm sm:text-base font-extrabold text-amber-300 font-mono-num mt-0.5">
                {formatStorageBytes(storageSummary.usedBytes)}
              </div>
            </div>
            <div className="rounded-xl bg-[#0c1a26] border border-white/10 p-2.5">
              <div className="text-[10px] text-slate-400">{lang === 'bn' ? 'ফাঁকা (Free)' : 'Free'}</div>
              <div className="text-sm sm:text-base font-extrabold text-emerald-300 font-mono-num mt-0.5">
                {formatStorageBytes(freeBytes)}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-slate-300">
                {storageSummary.enabledCount} / {storageSummary.drives.length}{' '}
                {lang === 'bn' ? 'টি স্টোরেজ চালু (ON)' : 'Storages Active'}
              </span>
              <span className="text-amber-300 font-mono-num">{usedPct}% Used</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 transition-all duration-500"
                style={{ width: `${usedPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Google Drive Accounts Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-sky-300 px-0.5">
            <span className="flex items-center gap-1.5">
              <Cloud className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সংযুক্ত Google Drive একাউন্ট' : 'Connected Google Drive Accounts'}</span>
            </span>
            <span className="font-mono-num text-[11px] text-slate-400">{gdriveItems.length}</span>
          </div>

          {gdriveItems.length === 0 ? (
            <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 text-xs text-slate-400 text-center">
              {lang === 'bn' ? 'কোনো Google Drive এখনো সংযুক্ত নয়' : 'No Google Drive connected yet'}
            </div>
          ) : (
            <div className="space-y-2">
              {gdriveItems.map((d) => {
                const free = Math.max(0, d.limitBytes - d.usedBytes);
                const pct = d.limitBytes > 0 ? Math.min(100, Math.round((d.usedBytes / d.limitBytes) * 100)) : 0;
                const isBusy = busyId === d.id;
                return (
                  <div key={d.id} className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">{d.label}</div>
                        <div className="text-[11px] text-slate-400 font-mono-num">
                          {formatStorageBytes(d.usedBytes)} / {formatStorageBytes(d.limitBytes)} ·{' '}
                          <span className="text-emerald-400">{formatStorageBytes(free)} Free</span>
                        </div>
                      </div>

                      {canManage ? (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={d.enabled}
                          disabled={isBusy}
                          onClick={async () => {
                            setBusyId(d.id);
                            try {
                              await toggleStorageDriveFromModal(d.id, !d.enabled);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 shrink-0 ${
                            d.enabled
                              ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                              : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                          }`}
                        >
                          <span
                            className={`w-6 h-3.5 rounded-full p-0.5 flex items-center transition-colors ${
                              d.enabled ? 'bg-emerald-500 justify-end' : 'bg-slate-600 justify-start'
                            }`}
                          >
                            <span className="w-2.5 h-2.5 rounded-full bg-white" />
                          </span>
                          <span>{isBusy ? '...' : d.enabled ? 'ON' : 'OFF'}</span>
                        </button>
                      ) : (
                        <span
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border shrink-0 ${
                            d.enabled
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : 'bg-slate-800 border-white/10 text-slate-400'
                          }`}
                        >
                          {d.enabled ? 'ON' : 'OFF'}
                        </span>
                      )}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full bg-sky-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cloudflare R2 Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-amber-300 px-0.5">
            <span className="flex items-center gap-1.5">
              <Database className="w-4 h-4" />
              <span>{lang === 'bn' ? 'সংযুক্ত Cloudflare R2 বাকেট' : 'Connected Cloudflare R2 Buckets'}</span>
            </span>
            <span className="font-mono-num text-[11px] text-slate-400">{r2Items.length}</span>
          </div>

          {r2Items.length === 0 ? (
            <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 text-xs text-slate-400 text-center">
              {lang === 'bn' ? 'কোনো Cloudflare R2 এখনো সংযুক্ত নয়' : 'No Cloudflare R2 bucket connected yet'}
            </div>
          ) : (
            <div className="space-y-2">
              {r2Items.map((r) => {
                const free = Math.max(0, r.limitBytes - r.usedBytes);
                const pct = r.limitBytes > 0 ? Math.min(100, Math.round((r.usedBytes / r.limitBytes) * 100)) : 0;
                const isBusy = busyId === r.id;
                return (
                  <div key={r.id} className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">{r.label}</div>
                        <div className="text-[11px] text-slate-400 font-mono-num">
                          {formatStorageBytes(r.usedBytes)} / {formatStorageBytes(r.limitBytes)} ·{' '}
                          <span className="text-emerald-400">{formatStorageBytes(free)} Free</span>
                        </div>
                      </div>

                      {canManage ? (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={r.enabled}
                          disabled={isBusy}
                          onClick={async () => {
                            setBusyId(r.id);
                            try {
                              await toggleStorageR2FromModal(r.id, !r.enabled);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 shrink-0 ${
                            r.enabled
                              ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                              : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                          }`}
                        >
                          <span
                            className={`w-6 h-3.5 rounded-full p-0.5 flex items-center transition-colors ${
                              r.enabled ? 'bg-emerald-500 justify-end' : 'bg-slate-600 justify-start'
                            }`}
                          >
                            <span className="w-2.5 h-2.5 rounded-full bg-white" />
                          </span>
                          <span>{isBusy ? '...' : r.enabled ? 'ON' : 'OFF'}</span>
                        </button>
                      ) : (
                        <span
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border shrink-0 ${
                            r.enabled
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : 'bg-slate-800 border-white/10 text-slate-400'
                          }`}
                        >
                          {r.enabled ? 'ON' : 'OFF'}
                        </span>
                      )}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row gap-2 pt-1 pb-safe">
          {security.isAdminLoggedIn && (
            <button
              type="button"
              onClick={handleOpenStorageSettings}
              className="flex-1 min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-extrabold flex items-center justify-center gap-2"
            >
              <Settings2 className="w-4 h-4" />
              <span>{lang === 'bn' ? 'স্টোরেজ সেটিংস / নতুন যোগ করুন' : 'Storage Settings / Add Drive or R2'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-bold"
          >
            {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
