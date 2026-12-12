import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Copy,
  ExternalLink,
  FolderOpen,
  HardDrive,
  KeyRound,
  Link2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  connectDriveAccountWithPopup,
  connectR2StorageConfig,
  deleteDriveAccountConfig,
  disconnectR2StorageConfig,
  extractDriveFolderId,
  formatStorageBytes,
  refreshDriveAccountQuota,
  refreshR2BucketUsage,
  saveDriveAccountConfig,
  toggleDriveAccountEnabled,
  toggleR2AccountEnabled,
  verifyAndAddDriveByToken,
} from '../services/multiStorageService';
import { DriveStorageAccountSummary, R2StorageAccountSummary, StorageDestination } from '../types';

const OnOffSwitch: React.FC<{
  enabled: boolean;
  disabled?: boolean;
  onToggle: () => void;
}> = ({ enabled, disabled, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={enabled}
    disabled={disabled}
    onClick={onToggle}
    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] font-extrabold transition-colors disabled:opacity-50 ${
      enabled
        ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
        : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
    }`}
  >
    <span
      className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
        enabled ? 'bg-emerald-500 justify-end' : 'bg-slate-600 justify-start'
      }`}
    >
      <span className="w-3 h-3 rounded-full bg-white shadow-sm" />
    </span>
    <span>{enabled ? 'ON' : 'OFF'}</span>
  </button>
);

export const StorageSummaryDashboardCard: React.FC<{ onOpen?: () => void }> = ({ onOpen }) => {
  const { lang, driveAccounts, r2Accounts, r2Storage } = useApp();

  const stats = useMemo(() => {
    const activeR2List = r2Accounts.length > 0 ? r2Accounts : r2Storage.connected ? [r2Storage] : [];
    const connectedDrives = driveAccounts.filter((d) => d.connected);
    const connectedR2s = activeR2List.filter((r) => r.connected);

    const driveLimit = connectedDrives.reduce((sum, d) => sum + (d.limitBytes || 15 * 1024 * 1024 * 1024), 0);
    const driveUsed = connectedDrives.reduce((sum, d) => sum + (d.usedBytes || 0), 0);

    const r2Limit = connectedR2s.reduce((sum, r) => sum + (r.limitBytes || 10 * 1024 * 1024 * 1024), 0);
    const r2Used = connectedR2s.reduce((sum, r) => sum + (r.usedBytes || 0), 0);

    const totalLimit = driveLimit + r2Limit;
    const totalUsed = driveUsed + r2Used;
    const totalFree = Math.max(0, totalLimit - totalUsed);
    const usedPct = totalLimit > 0 ? Math.min(100, Math.round((totalUsed / totalLimit) * 100)) : 0;
    const freePct = totalLimit > 0 ? Math.max(0, 100 - usedPct) : 0;

    const enabledDrivesCount = connectedDrives.filter((d) => d.enabled !== false).length;
    const enabledR2Count = connectedR2s.filter((r) => r.enabled !== false).length;

    return {
      connectedDrivesCount: connectedDrives.length,
      connectedR2Count: connectedR2s.length,
      enabledCount: enabledDrivesCount + enabledR2Count,
      totalConnectedCount: connectedDrives.length + connectedR2s.length,
      driveLimit,
      driveUsed,
      r2Limit,
      r2Used,
      totalLimit,
      totalUsed,
      totalFree,
      usedPct,
      freePct,
    };
  }, [driveAccounts, r2Accounts, r2Storage]);

  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-emerald-300 flex items-center gap-2 flex-wrap">
              <span>{lang === 'bn' ? 'লাইভ মোট স্টোরেজ ওভারভিউ' : 'Live Total Storage Overview'}</span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35">
                {stats.enabledCount}/{stats.totalConnectedCount} {lang === 'bn' ? 'চালু (ON)' : 'Active'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {lang === 'bn'
                ? 'সব সংযুক্ত Google Drive ও Cloudflare R2-এর সম্মিলিত লাইভ হিসাব'
                : 'Combined live capacity across all connected Google Drives & R2 buckets'}
            </div>
          </div>
        </div>
        {onOpen && (
          <div className="flex items-center gap-1 text-[11px] font-bold text-amber-300 shrink-0 pt-1">
            <span>{lang === 'bn' ? 'ম্যানেজ' : 'Manage'}</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* 3 Big Live Metric Tiles: Total / Used / Free */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-[#07111a]/90 border border-white/10 p-2.5">
          <div className="text-[10px] font-semibold text-slate-400">
            {lang === 'bn' ? 'মোট স্টোরেজ' : 'Total Capacity'}
          </div>
          <div className="text-sm sm:text-base font-extrabold font-mono-num text-white mt-0.5">
            {stats.totalLimit > 0 ? formatStorageBytes(stats.totalLimit) : '0.00 GB'}
          </div>
          <div className="text-[10px] text-emerald-400 font-semibold">
            {stats.connectedDrivesCount} Drive + {stats.connectedR2Count} R2
          </div>
        </div>

        <div className="rounded-xl bg-[#07111a]/90 border border-white/10 p-2.5">
          <div className="text-[10px] font-semibold text-slate-400">
            {lang === 'bn' ? 'ব্যবহৃত (Used)' : 'Used Space'}
          </div>
          <div className="text-sm sm:text-base font-extrabold font-mono-num text-amber-300 mt-0.5">
            {formatStorageBytes(stats.totalUsed)}
          </div>
          <div className="text-[10px] text-amber-400/90 font-mono-num font-bold">{stats.usedPct}% Used</div>
        </div>

        <div className="rounded-xl bg-[#07111a]/90 border border-white/10 p-2.5">
          <div className="text-[10px] font-semibold text-slate-400">
            {lang === 'bn' ? 'ফাঁকা (Free)' : 'Free Space'}
          </div>
          <div className="text-sm sm:text-base font-extrabold font-mono-num text-emerald-300 mt-0.5">
            {formatStorageBytes(stats.totalFree)}
          </div>
          <div className="text-[10px] text-emerald-400 font-mono-num font-bold">{stats.freePct}% Free</div>
        </div>
      </div>

      {/* Progress Bar + Dynamic Breakdown */}
      <div className="space-y-1.5">
        <div className="h-2.5 rounded-full bg-slate-800/90 overflow-hidden border border-white/5">
          <div
            className={`h-full transition-all duration-500 ${
              stats.usedPct > 85 ? 'bg-rose-500' : stats.usedPct > 65 ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
            style={{ width: `${Math.max(stats.totalLimit > 0 ? 2 : 0, stats.usedPct)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400 flex-wrap gap-1.5">
          <span>
            Drive: <strong className="text-slate-200">{formatStorageBytes(stats.driveLimit)}</strong> (
            {formatStorageBytes(stats.driveUsed)} used)
          </span>
          <span>
            Cloudflare R2: <strong className="text-sky-300">{formatStorageBytes(stats.r2Limit)}</strong> (
            {formatStorageBytes(stats.r2Used)} used)
          </span>
        </div>
      </div>
    </>
  );

  if (onOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="w-full text-left rounded-2xl bg-gradient-to-br from-[#0c1e2e] via-[#0c1a26] to-[#081620] border border-emerald-500/40 hover:border-emerald-400 p-4 space-y-3 transition-all shadow-lg"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="w-full rounded-2xl bg-gradient-to-br from-[#0c1e2e] via-[#0c1a26] to-[#081620] border border-emerald-500/40 p-4 space-y-3">
      {content}
    </div>
  );
};

export const StorageDestinationPicker: React.FC = () => {
  const {
    lang,
    driveAccounts,
    r2Storage,
    r2Accounts,
    preferredStorageTarget,
    setPreferredStorageTarget,
    setAdminSubSection,
  } = useApp();

  const allR2 = r2Accounts.length > 0 ? r2Accounts : r2Storage.connected ? [r2Storage] : [];
  const activeDrives = driveAccounts.filter((a) => a.connected && a.enabled !== false);
  const activeR2s = allR2.filter((r) => r.connected && r.enabled !== false);

  return (
    <div className="rounded-xl bg-[#07111a] border border-emerald-500/25 p-2.5 flex items-center justify-between gap-2 flex-wrap">
      <div className="flex items-center gap-2 min-w-0">
        <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
        <span className="text-[11px] font-bold text-slate-200">
          {lang === 'bn' ? 'আপলোড স্টোরেজ:' : 'Upload Storage:'}
        </span>
      </div>
      <div className="flex items-center gap-1.5 flex-1 min-w-[200px] justify-end">
        <select
          value={preferredStorageTarget}
          onChange={(e) => setPreferredStorageTarget(e.target.value as StorageDestination)}
          className="min-h-[34px] max-w-[260px] w-full px-2.5 rounded-lg bg-[#0c1a26] border border-white/15 text-[11px] font-semibold text-amber-300"
        >
          <option value="auto">
            {lang === 'bn' ? 'অটো সিলেক্ট (সবচেয়ে খালি ও ON স্টোরেজ)' : 'Auto-Select (Lowest Usage & ON)'}
          </option>
          {driveAccounts.map((acc) => {
            const disabled = !acc.connected || acc.enabled === false;
            const statusSuffix = !acc.connected ? ' - Disconnected' : acc.enabled === false ? ' - OFF' : '';
            return (
              <option key={acc.id} value={`gdrive:${acc.id}`} disabled={disabled}>
                Drive: {acc.gmail} ({formatStorageBytes(acc.usedBytes)} / {formatStorageBytes(acc.limitBytes)}
                {statusSuffix})
              </option>
            );
          })}
          {allR2.length > 0 ? (
            allR2.map((r) => {
              const disabled = !r.connected || r.enabled === false;
              const statusSuffix = !r.connected ? ' - Disconnected' : r.enabled === false ? ' - OFF' : '';
              return (
                <option key={r.id} value={`r2:${r.id}`} disabled={disabled}>
                  R2: {r.label || r.bucketName} ({formatStorageBytes(r.usedBytes)} / {formatStorageBytes(r.limitBytes)}
                  {statusSuffix})
                </option>
              );
            })
          ) : (
            <option value="r2" disabled>
              Cloudflare R2 (Not Connected)
            </option>
          )}
          <option value="firebase">Firebase Storage (Fallback)</option>
        </select>
        <button
          type="button"
          onClick={() => setAdminSubSection('storage')}
          className="min-h-[34px] px-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold shrink-0"
        >
          {activeDrives.length > 0 || activeR2s.length > 0
            ? lang === 'bn'
              ? 'সেটিংস'
              : 'Manage'
            : lang === 'bn'
              ? 'কানেক্ট'
              : 'Connect'}
        </button>
      </div>
    </div>
  );
};

interface DriveDraftState {
  gmail: string;
  clientId: string;
  clientSecret: string;
  folderInput: string;
  refreshToken: string;
}

export const AdminStorageSettings: React.FC = () => {
  const {
    lang,
    isCloudAdminVerified,
    driveAccounts,
    setDriveAccounts,
    r2Storage,
    setR2Storage,
    r2Accounts,
    setR2Accounts,
    storageRedirectUri,
    preferredStorageTarget,
    setPreferredStorageTarget,
    refreshStorageOverview,
  } = useApp();

  const [drafts, setDrafts] = useState<Record<string, DriveDraftState>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedRedirect, setCopiedRedirect] = useState(false);

  // Add New Gmail Drive Account form state
  const [addDriveMode, setAddDriveMode] = useState<'oauth' | 'token'>('oauth');
  const [newGmail, setNewGmail] = useState('');
  const [newClientId, setNewClientId] = useState('');
  const [newClientSecret, setNewClientSecret] = useState('');
  const [newRefreshToken, setNewRefreshToken] = useState('');
  const [newFolderInput, setNewFolderInput] = useState('');

  // Add New / Connect Cloudflare R2 Bucket form state
  const [r2Label, setR2Label] = useState('');
  const [r2LimitGb, setR2LimitGb] = useState('10');
  const [r2AccId, setR2AccId] = useState('');
  const [r2KeyId, setR2KeyId] = useState('');
  const [r2Secret, setR2Secret] = useState('');
  const [r2Bucket, setR2Bucket] = useState('');
  const [r2PubUrl, setR2PubUrl] = useState('');

  useEffect(() => {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const acc of driveAccounts) {
        if (!next[acc.id]) {
          next[acc.id] = {
            gmail: acc.gmail,
            clientId: acc.clientId,
            clientSecret: '',
            folderInput: acc.folderInput || acc.folderId,
            refreshToken: '',
          };
        }
      }
      return next;
    });
  }, [driveAccounts]);

  const showStatus = (msg: string) => {
    setErrorMsg('');
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 5500);
  };

  const showError = (msg: string) => {
    setStatusMsg('');
    setErrorMsg(msg);
  };

  const getDraft = (acc: DriveStorageAccountSummary): DriveDraftState =>
    drafts[acc.id] || {
      gmail: acc.gmail,
      clientId: acc.clientId,
      clientSecret: '',
      folderInput: acc.folderInput || acc.folderId,
      refreshToken: '',
    };

  const updateDraft = (id: string, patch: Partial<DriveDraftState>, base: DriveStorageAccountSummary) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || getDraft(base)), ...patch },
    }));
  };

  const handleToggleDrive = async (acc: DriveStorageAccountSummary) => {
    const nextEnabled = !(acc.enabled !== false);
    setBusyId(`toggle-drive-${acc.id}`);
    setErrorMsg('');
    try {
      const res = await toggleDriveAccountEnabled(acc.id, nextEnabled);
      setDriveAccounts(res.driveAccounts);
      showStatus(
        nextEnabled
          ? `✅ ${acc.gmail} আপলোডের জন্য চালু (ON) করা হয়েছে`
          : `⏸️ ${acc.gmail} আপলোড বন্ধ (OFF) করা হয়েছে (আগের ফাইল প্লে হবে)`
      );
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Toggle failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveDriveDraft = async (acc: DriveStorageAccountSummary) => {
    if (!isCloudAdminVerified) {
      showError(lang === 'bn' ? 'প্রথমে উপরে Google Sync (mdabhadi2@gmail.com) কানেক্ট করুন।' : 'Connect Admin Google Sync first.');
      return;
    }
    const d = getDraft(acc);
    setBusyId(`save-${acc.id}`);
    setErrorMsg('');
    try {
      const res = await saveDriveAccountConfig({
        id: acc.id,
        gmail: d.gmail.trim(),
        clientId: d.clientId.trim(),
        clientSecret: d.clientSecret.trim() || undefined,
        folderInput: d.folderInput.trim(),
      });
      setDriveAccounts(res.driveAccounts);
      updateDraft(acc.id, { clientSecret: '' }, acc);
      showStatus(`✅ ${d.gmail} সেটিংস সেভ হয়েছে!`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifyExistingDriveWithToken = async (acc: DriveStorageAccountSummary) => {
    if (!isCloudAdminVerified) {
      showError(lang === 'bn' ? 'প্রথমে উপরে Google Sync (mdabhadi2@gmail.com) কানেক্ট করুন।' : 'Connect Admin Google Sync first.');
      return;
    }
    const d = getDraft(acc);
    setBusyId(`token-${acc.id}`);
    setErrorMsg('');
    try {
      const res = await verifyAndAddDriveByToken({
        id: acc.id,
        gmail: d.gmail.trim(),
        clientId: d.clientId.trim(),
        clientSecret: d.clientSecret.trim(),
        refreshToken: d.refreshToken.trim(),
        folderInput: d.folderInput.trim(),
      });
      setDriveAccounts(res.driveAccounts);
      updateDraft(acc.id, { clientSecret: '', refreshToken: '' }, acc);
      showStatus(`✅ সঠিকভাবে অ্যাড হয়েছে — ${d.gmail} যাচাই সম্পন্ন!`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'অ্যাড হয় নাই, সমস্যা আছে');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveDriveOAuth = async (acc: DriveStorageAccountSummary) => {
    if (!isCloudAdminVerified) {
      showError(lang === 'bn' ? 'প্রথমে উপরে Google Sync (mdabhadi2@gmail.com) কানেক্ট করুন।' : 'Connect Admin Google Sync first.');
      return;
    }
    const d = getDraft(acc);
    if (!d.clientSecret.trim() && !acc.hasClientSecret) {
      showError('অ্যাড হয় নাই, সমস্যা আছে: Client Secret ফাঁকা আছে। প্রথমে OAuth Client Secret দিন।');
      return;
    }
    setBusyId(`auth-${acc.id}`);
    setErrorMsg('');
    try {
      const overview = await connectDriveAccountWithPopup({
        id: acc.id,
        gmail: d.gmail.trim(),
        clientId: d.clientId.trim(),
        clientSecret: d.clientSecret.trim() || undefined,
        folderInput: d.folderInput.trim(),
      });
      setDriveAccounts(overview.driveAccounts);
      setR2Storage(overview.r2);
      setR2Accounts(overview.r2Accounts || []);
      updateDraft(acc.id, { clientSecret: '' }, acc);
      showStatus(`✅ সঠিকভাবে অ্যাড হয়েছে — ${d.gmail} কানেক্ট ও সিঙ্ক সম্পন্ন!`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'অ্যাড হয় নাই, সমস্যা আছে: Google Drive OAuth ব্যর্থ');
    } finally {
      setBusyId(null);
    }
  };

  const handleRefreshQuota = async (acc: DriveStorageAccountSummary) => {
    setBusyId(`quota-${acc.id}`);
    setErrorMsg('');
    try {
      const updated = await refreshDriveAccountQuota(acc.id);
      setDriveAccounts((prev) => prev.map((x) => (x.id === acc.id ? updated : x)));
      showStatus(`✅ ${acc.gmail} স্টোরেজ কোটা আপডেট হয়েছে!`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Quota check failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveDrive = async (acc: DriveStorageAccountSummary) => {
    setBusyId(`del-${acc.id}`);
    setErrorMsg('');
    try {
      const list = await deleteDriveAccountConfig(acc.id);
      setDriveAccounts(list);
      showStatus(acc.isPreset ? 'অ্যাকাউন্ট ডিসকানেক্ট করা হয়েছে' : 'অ্যাকাউন্ট মুছে ফেলা হয়েছে');
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddVerifiedNewDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCloudAdminVerified) {
      showError(lang === 'bn' ? 'প্রথমে উপরে Google Sync কানেক্ট করুন।' : 'Connect Admin Google Sync first.');
      return;
    }
    if (!newGmail.trim() || !newClientId.trim() || !newClientSecret.trim()) {
      showError('অ্যাড হয় নাই, সমস্যা আছে: Gmail, OAuth Client ID ও Client Secret সবগুলো পূরণ করুন।');
      return;
    }
    setBusyId('add-new');
    setErrorMsg('');
    try {
      if (addDriveMode === 'oauth') {
        const overview = await connectDriveAccountWithPopup({
          gmail: newGmail.trim(),
          clientId: newClientId.trim(),
          clientSecret: newClientSecret.trim(),
          folderInput: newFolderInput.trim(),
        });
        setDriveAccounts(overview.driveAccounts);
        setR2Storage(overview.r2);
        setR2Accounts(overview.r2Accounts || []);
      } else {
        if (!newRefreshToken.trim()) {
          showError('অ্যাড হয় নাই, সমস্যা আছে: Refresh Token দিতে হবে।');
          setBusyId(null);
          return;
        }
        const res = await verifyAndAddDriveByToken({
          gmail: newGmail.trim(),
          clientId: newClientId.trim(),
          clientSecret: newClientSecret.trim(),
          refreshToken: newRefreshToken.trim(),
          folderInput: newFolderInput.trim(),
        });
        setDriveAccounts(res.driveAccounts);
      }
      showStatus(`✅ সঠিকভাবে অ্যাড হয়েছে — ${newGmail.trim()} (+15 GB মোট স্টোরেজে যুক্ত)`);
      setNewGmail('');
      setNewClientId('');
      setNewClientSecret('');
      setNewRefreshToken('');
      setNewFolderInput('');
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'অ্যাড হয় নাই, সমস্যা আছে');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddVerifiedR2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCloudAdminVerified) {
      showError(lang === 'bn' ? 'প্রথমে উপরে Google Sync কানেক্ট করুন।' : 'Connect Admin Google Sync first.');
      return;
    }
    setBusyId('r2-connect');
    setErrorMsg('');
    try {
      const targetId = r2Accounts.length === 0 ? 'r2-primary' : undefined;
      const res = await connectR2StorageConfig({
        id: targetId,
        label: r2Label.trim() || r2Bucket.trim() || 'Cloudflare R2',
        limitGb: Number(r2LimitGb) || 10,
        accountId: r2AccId.trim(),
        accessKeyId: r2KeyId.trim(),
        secretAccessKey: r2Secret.trim(),
        bucketName: r2Bucket.trim(),
        publicUrl: r2PubUrl.trim(),
      });
      setR2Storage(res.r2);
      setR2Accounts(res.r2Accounts);
      setR2Label('');
      setR2LimitGb('10');
      setR2AccId('');
      setR2KeyId('');
      setR2Secret('');
      setR2Bucket('');
      setR2PubUrl('');
      showStatus(`✅ সঠিকভাবে অ্যাড হয়েছে — ${res.r2.label} (${formatStorageBytes(res.r2.limitBytes)} যুক্ত হয়েছে)`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'অ্যাড হয় নাই, সমস্যা আছে: Cloudflare R2 যাচাই ব্যর্থ হয়েছে');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleR2 = async (r2Item: R2StorageAccountSummary) => {
    const nextEnabled = !(r2Item.enabled !== false);
    setBusyId(`toggle-r2-${r2Item.id}`);
    setErrorMsg('');
    try {
      const res = await toggleR2AccountEnabled(r2Item.id, nextEnabled);
      setR2Accounts(res.r2Accounts);
      if (r2Storage.id === res.r2.id) setR2Storage(res.r2);
      showStatus(
        nextEnabled
          ? `✅ ${r2Item.label} আপলোডের জন্য চালু (ON) করা হয়েছে`
          : `⏸️ ${r2Item.label} আপলোড বন্ধ (OFF) করা হয়েছে (পুরোনো ফাইল চলবে)`
      );
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'R2 toggle failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleSyncR2Bucket = async (r2Item: R2StorageAccountSummary) => {
    setBusyId(`sync-r2-${r2Item.id}`);
    setErrorMsg('');
    try {
      const res = await refreshR2BucketUsage(r2Item.id);
      setR2Accounts(res.r2Accounts);
      if (r2Storage.id === res.r2.id) setR2Storage(res.r2);
      showStatus(`✅ ${r2Item.label} কোটা ও ফাইল সংখ্যা সিঙ্ক হয়েছে!`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'R2 sync failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteR2Bucket = async (r2Item: R2StorageAccountSummary) => {
    setBusyId(`del-r2-${r2Item.id}`);
    setErrorMsg('');
    try {
      const res = await disconnectR2StorageConfig(r2Item.id);
      setR2Accounts(res.r2Accounts);
      setR2Storage(res.r2);
      showStatus(`🗑️ ${r2Item.label} রিমুভ করা হয়েছে`);
    } catch (err: unknown) {
      showError(err instanceof Error ? err.message : 'R2 remove failed');
    } finally {
      setBusyId(null);
    }
  };

  const visibleR2List = r2Accounts.length > 0 ? r2Accounts : r2Storage.connected ? [r2Storage] : [];

  return (
    <div className="space-y-4">
      {/* Live Aggregate Storage Dashboard Card */}
      <StorageSummaryDashboardCard />

      {/* Header + Redirect URI + Target Picker + Strict Validation Alerts */}
      <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/30 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-emerald-400">
              {lang === 'bn'
                ? 'মাল্টি-ড্রাইভ ও Cloudflare R2 স্টোরেজ ম্যানেজমেন্ট'
                : 'Multi-Drive & Cloudflare R2 Storage Management'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {lang === 'bn'
                ? 'যেকোনো Drive বা R2 আলাদাভাবে ON/OFF করুন। কেবল যাচাই ও আপলোড পারমিশন সফল হলেই স্টোরেজ যুক্ত হয়।'
                : 'Toggle any Drive or R2 ON/OFF anytime. Accounts save only after live credential & write verification.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshStorageOverview()}
            className="min-h-[36px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-bold text-amber-300 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'কোটা রিফ্রেশ' : 'Sync Quotas'}</span>
          </button>
        </div>

        {/* OAuth Redirect URI Helper */}
        <div className="rounded-xl bg-[#07111a] border border-amber-500/30 p-3 space-y-1.5">
          <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'bn'
                ? 'Google Cloud Console → Authorized Redirect URI-তে এটি যুক্ত রাখুন:'
                : 'Google Cloud Console Authorized Redirect URI:'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-[11px] font-mono-num text-emerald-300 bg-black/40 px-2.5 py-1.5 rounded-lg truncate">
              {storageRedirectUri}
            </code>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(storageRedirectUri);
                setCopiedRedirect(true);
                setTimeout(() => setCopiedRedirect(false), 1500);
              }}
              className="min-h-[32px] px-2.5 rounded-lg bg-amber-500 text-[#07111a] text-[11px] font-bold flex items-center gap-1 shrink-0"
            >
              {copiedRedirect ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedRedirect ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <StorageDestinationPicker />

        {statusMsg && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/45 px-3 py-2.5 text-xs font-bold text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/45 px-3 py-2.5 text-xs font-bold text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Individual Google Drive Accounts */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-slate-200 px-1 flex items-center justify-between">
          <span>
            {lang === 'bn'
              ? `Google Drive অ্যাকাউন্টসমূহ (${driveAccounts.length}টি)`
              : `Google Drive Accounts (${driveAccounts.length})`}
          </span>
          <span className="text-[10px] text-slate-400">
            {driveAccounts.filter((d) => d.connected).length} Connected
          </span>
        </div>

        {driveAccounts.map((acc, idx) => {
          const d = getDraft(acc);
          const limit = Math.max(1, acc.limitBytes || 15 * 1024 * 1024 * 1024);
          const used = Math.max(0, acc.usedBytes || 0);
          const free = Math.max(0, limit - used);
          const pct = Math.min(100, Math.round((used / limit) * 100));
          const extractedPreview = extractDriveFolderId(d.folderInput);
          const isSelectedTarget = preferredStorageTarget === `gdrive:${acc.id}`;
          const isEnabled = acc.enabled !== false;

          return (
            <div
              key={acc.id}
              className={`rounded-2xl bg-[#0c1a26] border p-4 space-y-3 ${
                !isEnabled
                  ? 'border-rose-500/30 opacity-90'
                  : acc.connected
                    ? 'border-emerald-500/35'
                    : 'border-amber-500/25'
              }`}
            >
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-100">
                      {acc.isPreset ? `Account ${idx + 1}: ` : ''}
                      {acc.gmail}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        acc.connected
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {acc.connected ? 'Connected' : 'Ready to Connect'}
                    </span>
                    {!isEnabled && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                        আপলোড বন্ধ (OFF)
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono-num mt-0.5 truncate">
                    Folder ID: <span className="text-amber-300">{extractedPreview || 'Root Drive'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <OnOffSwitch
                    enabled={isEnabled}
                    disabled={busyId === `toggle-drive-${acc.id}`}
                    onToggle={() => void handleToggleDrive(acc)}
                  />
                  {acc.connected && isEnabled && (
                    <button
                      type="button"
                      onClick={() => setPreferredStorageTarget(`gdrive:${acc.id}`)}
                      className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-bold border ${
                        isSelectedTarget
                          ? 'bg-emerald-500 text-[#07111a] border-emerald-500'
                          : 'bg-[#07111a] text-slate-300 border-white/15'
                      }`}
                    >
                      {isSelectedTarget ? 'Active Target' : 'Use Default'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === `del-${acc.id}`}
                    onClick={() => void handleRemoveDrive(acc)}
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"
                    title={acc.isPreset ? 'Disconnect' : 'Remove Account'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Total / Used / Free Quota Bar */}
              <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] flex-wrap gap-1">
                  <span className="text-slate-300 font-semibold">
                    Total: <strong className="text-white">{formatStorageBytes(limit)}</strong> · Used:{' '}
                    <strong className="text-amber-300">{formatStorageBytes(used)}</strong> · Free:{' '}
                    <strong className="text-emerald-300">{formatStorageBytes(free)}</strong>
                  </span>
                  <span className="font-mono-num font-bold text-emerald-400">{pct}% Used</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      pct > 88 ? 'bg-rose-500' : pct > 65 ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.max(acc.connected ? 2 : 0, pct)}%` }}
                  />
                </div>
              </div>

              {/* Credentials & Folder Editor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="email"
                  value={d.gmail}
                  onChange={(e) => updateDraft(acc.id, { gmail: e.target.value }, acc)}
                  placeholder="Gmail Address"
                  className="min-h-[38px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
                />
                <input
                  type="text"
                  value={d.folderInput}
                  onChange={(e) => updateDraft(acc.id, { folderInput: e.target.value }, acc)}
                  placeholder="Google Drive Folder Link or ID"
                  className="min-h-[38px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
                />
                <input
                  type="text"
                  value={d.clientId}
                  onChange={(e) => updateDraft(acc.id, { clientId: e.target.value }, acc)}
                  placeholder="OAuth Client ID"
                  className="min-h-[38px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
                />
                <input
                  type="password"
                  value={d.clientSecret}
                  onChange={(e) => updateDraft(acc.id, { clientSecret: e.target.value }, acc)}
                  placeholder={
                    acc.hasClientSecret
                      ? 'Client Secret saved (leave blank to keep)'
                      : 'Enter OAuth Client Secret (GOCSPX-...)'
                  }
                  className="min-h-[38px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
                />
              </div>

              <input
                type="password"
                value={d.refreshToken}
                onChange={(e) => updateDraft(acc.id, { refreshToken: e.target.value }, acc)}
                placeholder="ঐচ্ছিক: সরাসরি Refresh Token বসিয়ে যাচাই করতে চাইলে এখানে দিন (1//0...)"
                className="w-full min-h-[36px] px-3 rounded-xl bg-[#07111a] border border-white/10 text-[11px] font-mono-num text-slate-200"
              />

              {acc.lastError && <div className="text-[11px] text-rose-400">{acc.lastError}</div>}

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={busyId === `auth-${acc.id}`}
                  onClick={() => void handleApproveDriveOAuth(acc)}
                  className="flex-1 min-w-[150px] min-h-[40px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#07111a] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {busyId === `auth-${acc.id}`
                      ? lang === 'bn'
                        ? 'কানেক্ট হচ্ছে...'
                        : 'Connecting...'
                      : acc.connected
                        ? 'Reconnect OAuth'
                        : 'Approve & Connect'}
                  </span>
                </button>
                {d.refreshToken.trim() && (
                  <button
                    type="button"
                    disabled={busyId === `token-${acc.id}`}
                    onClick={() => void handleVerifyExistingDriveWithToken(acc)}
                    className="min-h-[40px] px-3 rounded-xl bg-emerald-500 text-[#07111a] text-xs font-bold flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{busyId === `token-${acc.id}` ? 'যাচাই হচ্ছে...' : 'Token দিয়ে কানেক্ট'}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === `save-${acc.id}`}
                  onClick={() => void handleSaveDriveDraft(acc)}
                  className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200"
                >
                  {lang === 'bn' ? 'সেভ' : 'Save'}
                </button>
                {acc.connected && (
                  <button
                    type="button"
                    disabled={busyId === `quota-${acc.id}`}
                    onClick={() => void handleRefreshQuota(acc)}
                    className="min-h-[40px] px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center gap-1"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${busyId === `quota-${acc.id}` ? 'animate-spin' : ''}`} />
                    <span>{lang === 'bn' ? 'কোটা চেক' : 'Quota'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Unlimited Verified Google Drive Accounts (Strict Check Before Save!) */}
      <form
        onSubmit={(e) => void handleAddVerifiedNewDrive(e)}
        className="rounded-2xl bg-[#0c1a26] border border-amber-500/35 p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
            <Plus className="w-4 h-4" />
            <span>
              {lang === 'bn'
                ? 'নতুন Google Drive অ্যাকাউন্ট যোগ করুন (+15 GB মোট স্টোরেজ বাড়বে)'
                : 'Add Verified Gmail Drive Account (+15 GB Capacity)'}
            </span>
          </div>
          <div className="flex items-center gap-1 bg-[#07111a] p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setAddDriveMode('oauth')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                addDriveMode === 'oauth' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300'
              }`}
            >
              OAuth Popup
            </button>
            <button
              type="button"
              onClick={() => setAddDriveMode('token')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                addDriveMode === 'token' ? 'bg-emerald-500 text-[#07111a]' : 'text-slate-300'
              }`}
            >
              Refresh Token
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="email"
            required
            value={newGmail}
            onChange={(e) => setNewGmail(e.target.value)}
            placeholder="Gmail Address (e.g. store3@gmail.com)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <input
            type="text"
            value={newFolderInput}
            onChange={(e) => setNewFolderInput(e.target.value)}
            placeholder="Drive Folder Link or Folder ID (ঐচ্ছিক)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="text"
            required
            value={newClientId}
            onChange={(e) => setNewClientId(e.target.value)}
            placeholder="OAuth Client ID (.apps.googleusercontent.com)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="password"
            required
            value={newClientSecret}
            onChange={(e) => setNewClientSecret(e.target.value)}
            placeholder="OAuth Client Secret (GOCSPX-...)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
        </div>

        {addDriveMode === 'token' && (
          <input
            type="password"
            required
            value={newRefreshToken}
            onChange={(e) => setNewRefreshToken(e.target.value)}
            placeholder="Google OAuth Refresh Token (1//0...)"
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-emerald-500/35 text-xs font-mono-num text-white"
          />
        )}

        {newFolderInput.trim() && (
          <div className="text-[11px] text-emerald-300 flex items-center gap-1">
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Extracted Folder ID: {extractDriveFolderId(newFolderInput)}</span>
          </div>
        )}

        <div className="text-[11px] text-slate-400">
          {lang === 'bn'
            ? 'নিরাপত্তা যাচাই: ক্রেডেন্সিয়াল, টোকেন এবং ফোল্ডার আপলোড পারমিশন সঠিক না হলে অ্যাড হবে না।'
            : 'Strict validation: credentials, quota, and folder upload permission are verified before saving.'}
        </div>

        <button
          type="submit"
          disabled={busyId === 'add-new'}
          className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#07111a] text-xs font-bold flex items-center justify-center gap-1.5"
        >
          {addDriveMode === 'oauth' ? <ExternalLink className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
          <span>
            {busyId === 'add-new'
              ? lang === 'bn'
                ? 'ক্রেডেন্সিয়াল যাচাই ও কানেক্ট হচ্ছে...'
                : 'Verifying & Connecting...'
              : addDriveMode === 'oauth'
                ? lang === 'bn'
                  ? 'Approve & Connect নতুন ড্রাইভ'
                  : 'Approve & Connect New Drive'
                : lang === 'bn'
                  ? 'যাচাই করে নতুন ড্রাইভ অ্যাড করুন'
                  : 'Verify & Add Drive by Token'}
          </span>
        </button>
      </form>

      {/* Connected Cloudflare R2 Buckets List (Individual Control + ON/OFF Switch) */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-slate-200 px-1 flex items-center justify-between">
          <span>
            {lang === 'bn'
              ? `সংযুক্ত Cloudflare R2 বাকেটসমূহ (${visibleR2List.length}টি)`
              : `Connected Cloudflare R2 Buckets (${visibleR2List.length})`}
          </span>
          <span className="text-[10px] text-sky-400">S3 Multipart + Range Stream Ready</span>
        </div>

        {visibleR2List.length === 0 ? (
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 text-xs text-slate-400 text-center">
            {lang === 'bn'
              ? 'এখনও কোনো Cloudflare R2 বাকেট যুক্ত করা হয়নি। নিচের ফর্ম থেকে যুক্ত করুন।'
              : 'No Cloudflare R2 bucket connected yet. Add one below.'}
          </div>
        ) : (
          visibleR2List.map((r2Item) => {
            const limit = Math.max(1, r2Item.limitBytes || 10 * 1024 * 1024 * 1024);
            const used = Math.max(0, r2Item.usedBytes || 0);
            const free = Math.max(0, limit - used);
            const pct = Math.min(100, Math.round((used / limit) * 100));
            const isEnabled = r2Item.enabled !== false;
            const isSelectedTarget = preferredStorageTarget === `r2:${r2Item.id}`;

            return (
              <div
                key={r2Item.id}
                className={`rounded-2xl bg-[#0c1a26] border p-4 space-y-3 ${
                  !isEnabled ? 'border-rose-500/35 opacity-90' : 'border-sky-500/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <Cloud className="w-5 h-5 text-sky-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-sky-300 flex items-center gap-2 flex-wrap">
                        <span>{r2Item.label || r2Item.bucketName}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                          Connected
                        </span>
                        {!isEnabled && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            আপলোড বন্ধ (OFF)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num truncate">
                        Bucket: {r2Item.bucketName} · {r2Item.objectCount} files
                        {r2Item.publicUrl ? ` · ${r2Item.publicUrl}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <OnOffSwitch
                      enabled={isEnabled}
                      disabled={busyId === `toggle-r2-${r2Item.id}`}
                      onToggle={() => void handleToggleR2(r2Item)}
                    />
                    {isEnabled && (
                      <button
                        type="button"
                        onClick={() => setPreferredStorageTarget(`r2:${r2Item.id}`)}
                        className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-bold border ${
                          isSelectedTarget
                            ? 'bg-sky-400 text-[#07111a] border-sky-400'
                            : 'bg-[#07111a] text-slate-300 border-white/15'
                        }`}
                      >
                        {isSelectedTarget ? 'Active Target' : 'Use Default'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === `sync-r2-${r2Item.id}`}
                      onClick={() => void handleSyncR2Bucket(r2Item)}
                      className="p-1.5 rounded-lg text-sky-300 hover:bg-sky-500/10"
                      title="Sync R2 Usage"
                    >
                      <RefreshCw className={`w-4 h-4 ${busyId === `sync-r2-${r2Item.id}` ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === `del-r2-${r2Item.id}`}
                      onClick={() => void handleDeleteR2Bucket(r2Item)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"
                      title="Remove R2 Bucket"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Total / Used / Free Bar */}
                <div className="rounded-xl bg-[#07111a] border border-white/10 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] flex-wrap gap-1">
                    <span className="text-slate-300 font-semibold">
                      Total: <strong className="text-white">{formatStorageBytes(limit)}</strong> · Used:{' '}
                      <strong className="text-amber-300">{formatStorageBytes(used)}</strong> · Free:{' '}
                      <strong className="text-emerald-300">{formatStorageBytes(free)}</strong>
                    </span>
                    <span className="font-mono-num font-bold text-sky-400">{pct}% Used</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        pct > 88 ? 'bg-rose-500' : pct > 65 ? 'bg-amber-400' : 'bg-sky-400'
                      }`}
                      style={{ width: `${Math.max(2, pct)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Unlimited Verified Cloudflare R2 Bucket Form */}
      <form
        onSubmit={(e) => void handleAddVerifiedR2(e)}
        className="rounded-2xl bg-[#0c1a26] border border-sky-500/35 p-4 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Cloud className="w-5 h-5 text-sky-400 shrink-0" />
          <div>
            <div className="text-sm font-bold text-sky-300">
              {lang === 'bn'
                ? 'নতুন Cloudflare R2 বাকেট যোগ করুন (+10 GB বা কাস্টম ক্যাপাসিটি)'
                : 'Add New Verified Cloudflare R2 Bucket'}
            </div>
            <div className="text-[11px] text-slate-400">
              {lang === 'bn'
                ? 'বাকেট কানেকশন ও রাইট/আপলোড পারমিশন লাইভ টেস্ট সফল হলেই কেবল সেভ ও মোট স্টোরেজে যুক্ত হবে।'
                : 'Performs a live list + write/delete permission probe before saving to storage pool.'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={r2Label}
            onChange={(e) => setR2Label(e.target.value)}
            placeholder="Storage Label (e.g. R2 Movies Bucket 1)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs text-white"
          />
          <input
            type="number"
            min="1"
            max="10000"
            value={r2LimitGb}
            onChange={(e) => setR2LimitGb(e.target.value)}
            placeholder="Capacity Limit in GB (Default 10)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="text"
            required
            value={r2AccId}
            onChange={(e) => setR2AccId(e.target.value)}
            placeholder="Cloudflare Account ID"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="text"
            required
            value={r2Bucket}
            onChange={(e) => setR2Bucket(e.target.value)}
            placeholder="R2 Bucket Name (lowercase-hyphen)"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="text"
            required
            value={r2KeyId}
            onChange={(e) => setR2KeyId(e.target.value)}
            placeholder="R2 Access Key ID"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
          <input
            type="password"
            required
            value={r2Secret}
            onChange={(e) => setR2Secret(e.target.value)}
            placeholder="R2 Secret Access Key"
            className="min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
          />
        </div>
        <input
          type="url"
          value={r2PubUrl}
          onChange={(e) => setR2PubUrl(e.target.value)}
          placeholder="Public Bucket URL (Optional: https://pub-xxxx.r2.dev)"
          className="w-full min-h-[40px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-xs font-mono-num text-white"
        />

        <button
          type="submit"
          disabled={busyId === 'r2-connect'}
          className="w-full min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-[#07111a] text-xs font-bold flex items-center justify-center gap-2"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>
            {busyId === 'r2-connect'
              ? lang === 'bn'
                ? 'R2 কানেকশন ও আপলোড পারমিশন যাচাই হচ্ছে...'
                : 'Verifying R2 Connection & Write Permission...'
              : lang === 'bn'
                ? 'যাচাই করে R2 বাকেট অ্যাড করুন'
                : 'Verify & Add R2 Bucket'}
          </span>
        </button>
      </form>
    </div>
  );
};
