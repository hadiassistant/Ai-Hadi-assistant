import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Folder,
  FolderPlus,
  Image as ImageIcon,
  KeyRound,
  Plus,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PasswordEntry, VaultFolder, VaultMediaItem } from '../../types';
import { formatNum } from '../../utils/i18n';
import { deleteBlob, getBlobObjectUrl, saveBlob } from '../../utils/idb';

export const PasswordVaultView: React.FC = () => {
  const { lang, passwords, setPasswords } = useApp();
  const [service, setService] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [notes, setNotes] = useState('');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const generateStrongPass = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let out = '';
    for (let i = 0; i < 14; i++) out += chars[Math.floor(Math.random() * chars.length)];
    setPassword(out);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!service.trim() || !password.trim()) return;
    const entry: PasswordEntry = {
      id: `pw-${Date.now()}`,
      service: service.trim(),
      username: username.trim(),
      password: password.trim(),
      notes: notes.trim(),
      updatedAt: Date.now(),
    };
    setPasswords((prev) => [entry, ...prev]);
    setService('');
    setUsername('');
    setPassword('');
    setNotes('');
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <KeyRound className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {lang === 'bn' ? 'পাসওয়ার্ড ভল্ট' : 'Password Vault'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'লোকাল ডিভাইসে নিরাপদ পাসওয়ার্ড সংরক্ষণ' : 'Offline encrypted-local credential store'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2.5">
        <input
          type="text"
          required
          value={service}
          onChange={(e) => setService(e.target.value)}
          placeholder={lang === 'bn' ? 'অ্যাপ / ওয়েবসাইটের নাম (যেমন: Gmail)' : 'Service / Site name'}
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
        />
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder={lang === 'bn' ? 'ইউজারনেম / ইমেইল / নম্বর' : 'Username / Email'}
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
        />
        <div className="flex gap-2">
          <input
            type="text"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={lang === 'bn' ? 'পাসওয়ার্ড লিখুন' : 'Password'}
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
          />
          <button
            type="button"
            onClick={generateStrongPass}
            className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-amber-300 shrink-0"
          >
            {lang === 'bn' ? 'জেনারেট' : 'Generate'}
          </button>
        </div>
        <button
          type="submit"
          className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'bn' ? 'ভল্টে সেভ করুন' : 'Save to Vault'}</span>
        </button>
      </form>

      <div className="space-y-2.5">
        {passwords.map((p) => {
          const isOpen = !!revealed[p.id];
          return (
            <div key={p.id} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-slate-100">{p.service}</div>
                  {p.username && <div className="text-xs text-slate-400">{p.username}</div>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setRevealed((r) => ({ ...r, [p.id]: !r[p.id] }))}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/5 text-slate-300"
                  >
                    {isOpen ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={async () => {
                      await navigator.clipboard.writeText(p.password);
                      setCopiedId(p.id);
                      setTimeout(() => setCopiedId(null), 1500);
                    }}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-amber-500/15 text-amber-300"
                  >
                    {copiedId === p.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => setPasswords((prev) => prev.filter((x) => x.id !== p.id))}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-rose-500/10 text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="text-xs font-mono-num bg-[#07111a] border border-white/10 rounded-xl px-3 py-2 text-slate-200">
                {isOpen ? p.password : '••••••••••••'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const MediaVaultView: React.FC<{ type: 'photo' | 'video' }> = ({ type }) => {
  const {
    lang,
    vaultFolders,
    setVaultFolders,
    vaultMedia,
    setVaultMedia,
    vaultFolderId,
    setVaultFolderId,
    activeModalId,
    setActiveModalId,
  } = useApp();

  const [folderName, setFolderName] = useState('');
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [previewItem, setPreviewItem] = useState<VaultMediaItem | null>(null);

  const folders = vaultFolders.filter((f) => f.type === type);
  const currentFolder = folders.find((f) => f.id === vaultFolderId) || null;
  const folderItems = vaultMedia.filter((m) => m.type === type && m.folderId === vaultFolderId);

  useEffect(() => {
    folderItems.forEach(async (item) => {
      if (!blobUrls[item.id]) {
        const url = await getBlobObjectUrl(item.blobKey);
        if (url) setBlobUrls((prev) => ({ ...prev, [item.id]: url }));
      }
    });
  }, [folderItems, blobUrls]);

  useEffect(() => {
    if (!activeModalId) setPreviewItem(null);
  }, [activeModalId]);

  const createFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    const f: VaultFolder = {
      id: `vf-${Date.now()}`,
      type,
      name: folderName.trim(),
      createdAt: Date.now(),
    };
    setVaultFolders((prev) => [f, ...prev]);
    setFolderName('');
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !vaultFolderId) return;

    const added: VaultMediaItem[] = [];
    for (const file of files) {
      const blobKey = `vault_${type}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await saveBlob(blobKey, file);
      added.push({
        id: `vm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        folderId: vaultFolderId,
        type,
        name: file.name,
        blobKey,
        mimeType: file.type,
        sizeBytes: file.size,
        createdAt: Date.now(),
      });
    }
    setVaultMedia((prev) => [...added, ...prev]);
    e.target.value = '';
  };

  const handleDeleteMedia = async (item: VaultMediaItem) => {
    await deleteBlob(item.blobKey);
    setVaultMedia((prev) => prev.filter((x) => x.id !== item.id));
  };

  const handleDeleteFolder = async (fid: string) => {
    const inside = vaultMedia.filter((m) => m.folderId === fid);
    for (const m of inside) await deleteBlob(m.blobKey);
    setVaultMedia((prev) => prev.filter((m) => m.folderId !== fid));
    setVaultFolders((prev) => prev.filter((f) => f.id !== fid));
    if (vaultFolderId === fid) setVaultFolderId(null);
  };

  // Inside Folder
  if (currentFolder) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-amber-400">
              {type === 'photo'
                ? lang === 'bn'
                  ? 'পার্সোনাল ফটো ভল্ট'
                  : 'Personal Photo Vault'
                : lang === 'bn'
                  ? 'পার্সোনাল ভিডিও ভল্ট'
                  : 'Personal Video Vault'}
            </div>
            <h2 className="text-base font-bold text-slate-100">{currentFolder.name}</h2>
          </div>

          <label className="min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0">
            <Upload className="w-4 h-4" />
            <span>{lang === 'bn' ? 'ফাইল যোগ করুন' : 'Upload Offline'}</span>
            <input
              type="file"
              multiple
              accept={type === 'photo' ? 'image/*' : 'video/*'}
              onChange={handleUploadFiles}
              className="hidden"
            />
          </label>
        </div>

        {folderItems.length === 0 ? (
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center text-xs text-slate-400">
            {lang === 'bn'
              ? 'এই ফোল্ডারে এখনো কোনো ফাইল নেই — উপরে "ফাইল যোগ করুন" চাপুন (অফলাইনে IndexedDB-তে সেভ হবে)।'
              : 'Folder is empty — tap Upload Offline above.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {folderItems.map((item) => {
              const url = blobUrls[item.id];
              return (
                <div key={item.id} className="rounded-xl bg-[#0c1a26] border border-white/10 overflow-hidden relative group">
                  <button
                    onClick={() => {
                      setPreviewItem(item);
                      setActiveModalId(`vault-preview:${item.id}`);
                    }}
                    className="w-full aspect-square bg-[#07111a] flex items-center justify-center overflow-hidden"
                  >
                    {type === 'photo' && url ? (
                      <img src={url} alt={item.name} className="w-full h-full object-cover" />
                    ) : type === 'video' && url ? (
                      <video src={url} className="w-full h-full object-cover" muted />
                    ) : (
                      <span className="text-xs text-slate-500">Loading...</span>
                    )}
                  </button>
                  <div className="p-2 flex items-center justify-between gap-1">
                    <span className="text-[11px] text-slate-300 truncate">{item.name}</span>
                    <button
                      onClick={() => handleDeleteMedia(item)}
                      className="p-1 text-slate-400 hover:text-rose-400 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {previewItem && activeModalId === `vault-preview:${previewItem.id}` && (
          <div className="fixed inset-0 z-50 flex flex-col bg-black/95 p-3">
            <div className="flex items-center justify-between py-2 px-1">
              <span className="text-xs text-slate-200 truncate">{previewItem.name}</span>
              <button
                onClick={() => setActiveModalId(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center overflow-hidden">
              {type === 'photo' ? (
                <img src={blobUrls[previewItem.id]} alt={previewItem.name} className="max-h-full max-w-full object-contain" />
              ) : (
                <video src={blobUrls[previewItem.id]} controls autoPlay playsInline className="max-h-full max-w-full" />
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Folder List View
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          {type === 'photo' ? <ImageIcon className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-100">
            {type === 'photo'
              ? lang === 'bn'
                ? 'পার্সোনাল ফটো ভল্ট'
                : 'Personal Photo Vault'
              : lang === 'bn'
                ? 'পার্সোনাল ভিডিও ভল্ট'
                : 'Personal Video Vault'}
          </h2>
          <p className="text-xs text-slate-400">
            {lang === 'bn' ? 'ফোল্ডার তৈরি করে অফলাইনে নিরাপদ রাখুন' : 'Create folders & store media offline'}
          </p>
        </div>
      </div>

      <form onSubmit={createFolder} className="flex gap-2">
        <input
          type="text"
          required
          value={folderName}
          onChange={(e) => setFolderName(e.target.value)}
          placeholder={lang === 'bn' ? 'নতুন ফোল্ডারের নাম...' : 'New folder name...'}
          className="flex-1 min-h-[46px] px-3.5 rounded-xl bg-[#0c1a26] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          className="min-h-[46px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center gap-1.5 shrink-0"
        >
          <FolderPlus className="w-4 h-4" />
          <span>{lang === 'bn' ? 'ফোল্ডার' : 'Create'}</span>
        </button>
      </form>

      {folders.length === 0 ? (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-8 text-center text-xs text-slate-400">
          {lang === 'bn' ? 'এখনো কোনো ফোল্ডার তৈরি হয়নি' : 'No folders yet'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {folders.map((f) => {
            const count = vaultMedia.filter((m) => m.folderId === f.id).length;
            return (
              <div
                key={f.id}
                className="rounded-2xl bg-[#0c1a26] border border-white/10 p-3.5 flex items-center justify-between gap-2"
              >
                <button
                  onClick={() => setVaultFolderId(f.id)}
                  className="flex-1 flex items-center gap-3 text-left min-w-0"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                    <Folder className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-100 truncate">{f.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono-num">
                      {formatNum(count, lang)} {lang === 'bn' ? 'টি ফাইল' : 'files'}
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => handleDeleteFolder(f.id)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
