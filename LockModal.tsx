import React, { useEffect, useState } from 'react';
import { Fingerprint, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TEXT } from '../utils/i18n';
import {
  isBiometricSupported,
  registerBiometricCredential,
  verifyBiometricCredential,
} from '../utils/security';

export const LockModal: React.FC = () => {
  const { lockRequest, closeLockModal, security, setSecurity, uid, lang } = useApp();
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioStatus, setBioStatus] = useState('');

  useEffect(() => {
    if (lockRequest) {
      setPinInput('');
      setError('');
      setBioStatus('');
      isBiometricSupported().then(setBioAvailable);
    }
  }, [lockRequest]);

  if (!lockRequest) return null;

  const t = TEXT[lang];
  const isHisab = lockRequest.target === 'hisab';
  const expectedPin = isHisab ? security.hisabPin : security.adminPin;
  const hisabMode = security.hisabLockMode || 'pin';
  const showBiometricBtn = isHisab
    ? hisabMode === 'biometric' || hisabMode === 'both' || security.biometricEnabled
    : security.biometricEnabled;
  const showPinForm = !isHisab || hisabMode !== 'biometric' || !bioAvailable || !!expectedPin;

  const titleMap = {
    hisab: lang === 'bn' ? 'হাদি হিসাব আনলক করুন' : 'Unlock Hadi Hisab',
    admin_login: lang === 'bn' ? 'অ্যাডমিন প্যানেল লগইন' : 'Admin Panel Login',
    admin_logout: lang === 'bn' ? 'অ্যাডমিন থেকে লগআউট যাচাই' : 'Verify Admin Logout',
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (expectedPin && pinInput.trim() === expectedPin) {
      const cb = lockRequest.onSuccess;
      closeLockModal();
      cb();
    } else {
      setError(t.wrongPin);
    }
  };

  const handleBiometric = async () => {
    setError('');
    setBioStatus(lang === 'bn' ? 'ফিঙ্গারপ্রিন্ট যাচাই হচ্ছে...' : 'Verifying biometric...');

    if (!security.biometricCredentialId) {
      const newCred = await registerBiometricCredential(uid);
      if (newCred) {
        setSecurity((prev) => ({ ...prev, biometricCredentialId: newCred, biometricEnabled: true }));
        const cb = lockRequest.onSuccess;
        closeLockModal();
        cb();
        return;
      }
    }

    const res = await verifyBiometricCredential(security.biometricCredentialId);
    if (res.ok) {
      const cb = lockRequest.onSuccess;
      closeLockModal();
      cb();
    } else {
      setBioStatus('');
      setError(
        lang === 'bn'
          ? 'ফিঙ্গারপ্রিন্ট যাচাই সম্পন্ন হয়নি — নিচে পাসওয়ার্ড/পিন ব্যবহার করুন।'
          : 'Biometric failed or unavailable — please enter your Password / PIN below.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">{titleMap[lockRequest.target]}</h3>
              <p className="text-xs text-slate-400">{t.unlockTitle}</p>
            </div>
          </div>
          <button
            onClick={closeLockModal}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            aria-label={t.cancel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {showBiometricBtn && (
          <div className="mb-4">
            <button
              type="button"
              onClick={handleBiometric}
              className="w-full min-h-[48px] flex items-center justify-center gap-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] font-semibold text-sm transition-colors active:scale-[0.98]"
            >
              <Fingerprint className="w-5 h-5" />
              <span>{t.useBiometric}</span>
            </button>
            {!bioAvailable && (
              <p className="mt-1.5 text-[11px] text-slate-400 text-center">
                {lang === 'bn'
                  ? 'ডিভাইসে বায়োমেট্রিক না থাকলে সরাসরি নিচের পাসওয়ার্ড ব্যবহার করুন'
                  : 'If biometric is unavailable on this browser, use your PIN below'}
              </p>
            )}
            {bioStatus && <p className="mt-2 text-xs text-amber-300 text-center">{bioStatus}</p>}
          </div>
        )}

        {showBiometricBtn && showPinForm && (
          <div className="relative flex items-center py-2 mb-3">
            <div className="flex-grow border-t border-white/10" />
            <span className="mx-3 text-xs text-slate-400">{t.orUsePin}</span>
            <div className="flex-grow border-t border-white/10" />
          </div>
        )}

        {showPinForm && (
          <form onSubmit={handlePinSubmit} className="space-y-3">
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                inputMode="text"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setError('');
                }}
                placeholder={t.enterPin}
                autoFocus
                className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                {isHisab
                  ? lang === 'bn'
                    ? 'সেটিংসে আপনার সেট করা পিন দিন'
                    : 'Enter the PIN you configured in Settings'
                  : lang === 'bn'
                    ? 'ডিফল্ট পিন: 1234 (সেটিংস থেকে যেকোনো সময় বদলানো যাবে)'
                    : 'Default PIN: 1234 (customizable anytime in Settings)'}
              </span>
            </p>

            {error && (
              <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <div className="flex gap-2.5 pt-1 pb-safe">
              <button
                type="button"
                onClick={closeLockModal}
                className="flex-1 min-h-[46px] rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium transition-colors"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07111a] text-sm font-bold transition-colors"
              >
                {t.unlockBtn}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
