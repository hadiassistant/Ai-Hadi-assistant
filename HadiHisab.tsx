import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OwnTransaction, PartyMember } from '../../types';
import { formatMoney, formatNum } from '../../utils/i18n';

type HisabTab = 'own' | 'creditors' | 'debtors';
type PeriodFilter = 'day' | 'week' | 'month' | 'year';

export const HadiHisab: React.FC = () => {
  const {
    lang,
    ownTransactions,
    setOwnTransactions,
    creditors,
    setCreditors,
    debtors,
    setDebtors,
    subView,
    setSubView,
  } = useApp();

  const [tab, setTab] = useState<HisabTab>('own');
  const [period, setPeriod] = useState<PeriodFilter>('month');

  // Own account form
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txCategory, setTxCategory] = useState('সাধারণ');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Add Member form (Creditors/Debtors)
  const [memberName, setMemberName] = useState('');
  const [memberAmount, setMemberAmount] = useState('');

  // Inline +/- modal inside card action
  const [txModal, setTxModal] = useState<{
    listType: 'creditors' | 'debtors';
    memberId: string;
    memberName: string;
    action: 'add' | 'deduct';
  } | null>(null);
  const [partyDeltaAmount, setPartyDeltaAmount] = useState('');
  const [partyDeltaNote, setPartyDeltaNote] = useState('');

  const now = new Date();
  const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const toLocalISO = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayISO = toLocalISO(localMidnight);
  const currentMonth = todayISO.slice(0, 7);
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = toLocalISO(prevMonthDate).slice(0, 7);

  // Weekly boundary: strictly Saturday (6) to Friday (5)
  const daysSinceSaturday = (localMidnight.getDay() + 1) % 7;
  const weekStartDate = new Date(
    localMidnight.getFullYear(),
    localMidnight.getMonth(),
    localMidnight.getDate() - daysSinceSaturday
  );
  const weekEndDate = new Date(
    weekStartDate.getFullYear(),
    weekStartDate.getMonth(),
    weekStartDate.getDate() + 6
  );
  const weekStartISO = toLocalISO(weekStartDate);
  const weekEndISO = toLocalISO(weekEndDate);

  const stats = useMemo(() => {
    let weekExpense = 0;
    let monthIncome = 0;
    let monthExpense = 0;
    let prevMonthExpense = 0;

    for (const tx of ownTransactions) {
      if (tx.type === 'expense' && tx.dateISO >= weekStartISO && tx.dateISO <= weekEndISO) {
        weekExpense += tx.amount;
      }
      if (tx.dateISO.startsWith(currentMonth)) {
        if (tx.type === 'income') monthIncome += tx.amount;
        else monthExpense += tx.amount;
      }
      if (tx.dateISO.startsWith(prevMonth) && tx.type === 'expense') {
        prevMonthExpense += tx.amount;
      }
    }

    const diffFromLastMonth = monthExpense - prevMonthExpense;
    return { weekExpense, monthIncome, monthExpense, prevMonthExpense, diffFromLastMonth };
  }, [ownTransactions, weekStartISO, weekEndISO, currentMonth, prevMonth]);

  const filteredOwn = useMemo(() => {
    const curYear = todayISO.slice(0, 4);
    return ownTransactions
      .filter((tx) => {
        if (period === 'day') return tx.dateISO === todayISO;
        if (period === 'week') return tx.dateISO >= weekStartISO && tx.dateISO <= weekEndISO;
        if (period === 'month') return tx.dateISO.startsWith(currentMonth);
        return tx.dateISO.startsWith(curYear);
      })
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO) || b.createdAt - a.createdAt);
  }, [ownTransactions, period, todayISO, weekStartISO, weekEndISO, currentMonth]);

  const handleAddOwn = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(txAmount);
    if (!amt || amt <= 0) return;
    const item: OwnTransaction = {
      id: `tx-${Date.now()}`,
      type: txType,
      amount: amt,
      note: txNote.trim() || (txType === 'expense' ? 'খরচ' : 'জমা'),
      category: txCategory,
      dateISO: txDate || todayISO,
      createdAt: Date.now(),
    };
    setOwnTransactions((prev) => [item, ...prev]);
    setTxAmount('');
    setTxNote('');
  };

  const handleBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      ownTransactions,
      creditors,
      debtors,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Hadi_Hisab_Backup_${todayISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetOwn = () => {
    setOwnTransactions([]);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const name = memberName.trim();
    const amt = Number(memberAmount);
    if (!name || isNaN(amt) || amt < 0) return;

    const newMember: PartyMember = {
      id: `pm-${Date.now()}`,
      name,
      balance: amt,
      createdAt: Date.now(),
      history: amt > 0
        ? [
            {
              id: `ph-${Date.now()}`,
              action: 'add',
              amount: amt,
              note: lang === 'bn' ? 'প্রাথমিক হিসাব' : 'Initial balance',
              timestamp: Date.now(),
            },
          ]
        : [],
    };

    if (tab === 'creditors') {
      setCreditors((prev) => [newMember, ...prev]);
    } else {
      setDebtors((prev) => [newMember, ...prev]);
    }
    setMemberName('');
    setMemberAmount('');
  };

  const handlePartyUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txModal) return;
    const amt = Number(partyDeltaAmount);
    if (!amt || amt <= 0) return;

    const updater = (list: PartyMember[]) =>
      list.map((m) => {
        if (m.id !== txModal.memberId) return m;
        const nextBal = txModal.action === 'add' ? m.balance + amt : Math.max(0, m.balance - amt);
        return {
          ...m,
          balance: nextBal,
          history: [
            {
              id: `ph-${Date.now()}`,
              action: txModal.action,
              amount: amt,
              note:
                partyDeltaNote.trim() ||
                (txModal.action === 'add'
                  ? lang === 'bn'
                    ? 'টাকা যোগ করা হয়েছে'
                    : 'Amount added'
                  : lang === 'bn'
                    ? 'টাকা কাটা / পরিশোধ হয়েছে'
                    : 'Amount deducted'),
              timestamp: Date.now(),
            },
            ...m.history,
          ],
        };
      });

    if (txModal.listType === 'creditors') setCreditors(updater);
    else setDebtors(updater);

    setTxModal(null);
    setPartyDeltaAmount('');
    setPartyDeltaNote('');
  };

  // Sub-view: Detailed Transaction History of a clicked Member
  if (subView && subView.startsWith('hisab-member:')) {
    const [, listType, memberId] = subView.split(':') as ['hisab-member', 'creditors' | 'debtors', string];
    const list = listType === 'creditors' ? creditors : debtors;
    const member = list.find((m) => m.id === memberId);

    if (!member) {
      return (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-6 text-center text-sm text-slate-400">
          {lang === 'bn' ? 'মেম্বার পাওয়া যায়নি' : 'Member not found'}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">
              {listType === 'creditors'
                ? lang === 'bn'
                  ? 'যারা টাকা পায় (দেনা)'
                  : 'Creditor (Payable)'
                : lang === 'bn'
                  ? 'যাদের কাছে পাই (পাওনা)'
                  : 'Debtor (Receivable)'}
            </p>
            <h2 className="text-lg font-bold text-slate-100 mt-0.5">{member.name}</h2>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">{lang === 'bn' ? 'বর্তমান ব্যালেন্স' : 'Current Balance'}</div>
            <div className="text-xl font-bold text-amber-400 font-mono-num">{formatMoney(member.balance, lang)}</div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-100">
              {lang === 'bn' ? 'তারিখ ও সময়সহ সম্পূর্ণ হিস্ট্রি' : 'Full Timestamped History'}
            </h3>
            <button
              onClick={() => {
                if (listType === 'creditors') setCreditors((p) => p.filter((x) => x.id !== member.id));
                else setDebtors((p) => p.filter((x) => x.id !== member.id));
                setSubView(null);
              }}
              className="min-h-[38px] px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'কার্ড মুছুন' : 'Delete'}</span>
            </button>
          </div>

          {member.history.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              {lang === 'bn' ? 'এখনো কোনো লেনদেন হিস্ট্রি নেই' : 'No transaction history yet'}
            </p>
          ) : (
            <div className="space-y-2">
              {member.history.map((h) => {
                const dt = new Date(h.timestamp);
                const dateStr = dt.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                });
                return (
                  <div
                    key={h.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#07111a] border border-white/10 p-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-100">{h.note}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{dateStr}</div>
                    </div>
                    <div
                      className={`text-sm font-bold font-mono-num ${
                        h.action === 'add' ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {h.action === 'add' ? '+' : '-'} {formatMoney(h.amount, lang)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  const activePartyList = tab === 'creditors' ? creditors : debtors;
  const totalPartySum = activePartyList.reduce((s, m) => s + m.balance, 0);

  return (
    <div className="space-y-4">
      {/* 3 Sub-tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#0c1a26] border border-white/10">
        <button
          onClick={() => setTab('own')}
          className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors px-2 ${
            tab === 'own' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300 hover:text-white'
          }`}
        >
          {lang === 'bn' ? 'নিজের হিসাব' : 'Own Account'}
        </button>
        <button
          onClick={() => setTab('creditors')}
          className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors px-2 ${
            tab === 'creditors' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300 hover:text-white'
          }`}
        >
          {lang === 'bn' ? 'যারা টাকা পায়' : 'Creditors'}
        </button>
        <button
          onClick={() => setTab('debtors')}
          className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors px-2 ${
            tab === 'debtors' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300 hover:text-white'
          }`}
        >
          {lang === 'bn' ? 'যাদের কাছে পাই' : 'Debtors'}
        </button>
      </div>

      {tab === 'own' && (
        <>
          {/* Summary KPI cards */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-3.5">
              <div className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'এই সপ্তাহে খরচ (শনি–শুক্র)' : 'This Week (Sat–Fri)'}
              </div>
              <div className="text-lg font-bold text-rose-400 font-mono-num mt-1">
                {formatMoney(stats.weekExpense, lang)}
              </div>
            </div>
            <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-3.5">
              <div className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'এই মাসে জমা / খরচ' : 'Month Income / Expense'}
              </div>
              <div className="text-sm font-bold text-emerald-400 font-mono-num mt-1">
                +{formatMoney(stats.monthIncome, lang)}
              </div>
              <div className="text-sm font-bold text-rose-400 font-mono-num">
                -{formatMoney(stats.monthExpense, lang)}
              </div>
            </div>
          </div>

          {/* Monthly Comparison */}
          <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Wallet className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="text-xs text-slate-200">
                {stats.diffFromLastMonth > 0
                  ? lang === 'bn'
                    ? `গত মাসের চেয়ে এই মাসে ${formatMoney(stats.diffFromLastMonth, lang)} বেশি খরচ হয়েছে`
                    : `${formatMoney(stats.diffFromLastMonth, lang)} more spent than last month`
                  : stats.diffFromLastMonth < 0
                    ? lang === 'bn'
                      ? `গত মাসের চেয়ে এই মাসে ${formatMoney(Math.abs(stats.diffFromLastMonth), lang)} কম খরচ হয়েছে`
                      : `${formatMoney(Math.abs(stats.diffFromLastMonth), lang)} less spent than last month`
                    : lang === 'bn'
                      ? 'গত মাসের সাথে খরচের পরিমাণ সমান রয়েছে'
                      : 'Spending matches last month'}
              </div>
            </div>
          </div>

          {/* Add Own Transaction */}
          <form onSubmit={handleAddOwn} className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTxType('expense')}
                className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
                  txType === 'expense'
                    ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                    : 'bg-[#07111a] border-white/10 text-slate-400'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>{lang === 'bn' ? 'খরচ' : 'Expense'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTxType('income')}
                className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
                  txType === 'income'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-[#07111a] border-white/10 text-slate-400'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4" />
                <span>{lang === 'bn' ? 'জমা' : 'Income'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="1"
                step="any"
                required
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder={lang === 'bn' ? 'টাকার পরিমাণ' : 'Amount (৳)'}
                className="min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
              />
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                className="min-h-[44px] px-2.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
              >
                <option value="সাধারণ">{lang === 'bn' ? 'সাধারণ' : 'General'}</option>
                <option value="বাজার">{lang === 'bn' ? 'বাজার' : 'Groceries'}</option>
                <option value="যাতায়াত">{lang === 'bn' ? 'যাতায়াত' : 'Transport'}</option>
                <option value="বিল">{lang === 'bn' ? 'বিল ও ভাড়া' : 'Bills'}</option>
                <option value="আয়">{lang === 'bn' ? 'বেতন / আয়' : 'Salary / Income'}</option>
              </select>
              <input
                type="text"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                placeholder={lang === 'bn' ? 'কী বিবরণে খরচ/জমা...' : 'Note / description...'}
                className="col-span-2 min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold transition-colors"
            >
              {lang === 'bn' ? 'হিসাবে যোগ করুন' : 'Save Transaction'}
            </button>
          </form>

          {/* Period Filter & Backup/Reset */}
          <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1 bg-[#07111a] p-1 rounded-xl border border-white/10">
                {(['day', 'week', 'month', 'year'] as PeriodFilter[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      period === p ? 'bg-amber-500 text-[#07111a]' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {p === 'day'
                      ? lang === 'bn'
                        ? 'দিন'
                        : 'Day'
                      : p === 'week'
                        ? lang === 'bn'
                          ? 'সপ্তাহ'
                          : 'Week'
                        : p === 'month'
                          ? lang === 'bn'
                            ? 'মাস'
                            : 'Month'
                          : lang === 'bn'
                            ? 'বছর'
                            : 'Year'}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={handleBackupJson}
                  className="min-h-[38px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-200 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>JSON</span>
                </button>
                <button
                  onClick={handleResetOwn}
                  className="min-h-[38px] px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-xs text-rose-300 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
                </button>
              </div>
            </div>

            {filteredOwn.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                {lang === 'bn' ? 'এই সময়ের কোনো লেনদেন পাওয়া যায়নি' : 'No records for this period'}
              </p>
            ) : (
              <div className="space-y-2">
                {filteredOwn.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#07111a] border border-white/10 p-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-100">{tx.note}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {formatNum(tx.dateISO, lang)} · {tx.category}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-bold font-mono-num ${
                          tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'} {formatMoney(tx.amount, lang)}
                      </span>
                      <button
                        onClick={() => setOwnTransactions((p) => p.filter((x) => x.id !== tx.id))}
                        className="p-1.5 text-slate-500 hover:text-rose-400"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {(tab === 'creditors' || tab === 'debtors') && (
        <>
          {/* Prominent Summary KPI Banner: Total Member Count + Grand Total Amount */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/25 p-3.5">
              <div className="text-[11px] text-slate-400">
                {tab === 'creditors'
                  ? lang === 'bn'
                    ? 'মোট পাওনাদার (যারা টাকা পায়)'
                    : 'Total Creditors'
                  : lang === 'bn'
                    ? 'মোট দেনাদার (যাদের কাছে পাই)'
                    : 'Total Debtors'}
              </div>
              <div className="text-xl font-bold text-slate-100 font-mono-num mt-1">
                {formatNum(activePartyList.length, lang)} {lang === 'bn' ? 'জন' : 'Members'}
              </div>
            </div>

            <div className="rounded-2xl bg-[#0c1a26] border border-emerald-500/25 p-3.5">
              <div className="text-[11px] text-slate-400">
                {tab === 'creditors'
                  ? lang === 'bn'
                    ? 'সবার মিলিয়ে মোট দেনা'
                    : 'Combined Payable'
                  : lang === 'bn'
                    ? 'সবার মিলিয়ে মোট পাওনা'
                    : 'Combined Receivable'}
              </div>
              <div
                className={`text-xl font-bold font-mono-num mt-1 ${
                  tab === 'creditors' ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {formatMoney(totalPartySum, lang)}
              </div>
            </div>
          </div>

          {/* Add New Member */}
          <form onSubmit={handleAddMember} className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <UserPlus className="w-4 h-4 text-amber-400" />
                <span>{lang === 'bn' ? 'নতুন মেম্বার অ্যাড করুন' : 'Add New Member'}</span>
              </div>
              <span className="text-xs font-bold text-amber-400 font-mono-num">
                {formatNum(activePartyList.length, lang)} {lang === 'bn' ? 'জন' : ''} · {formatMoney(totalPartySum, lang)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder={lang === 'bn' ? 'ব্যক্তির নাম লিখুন' : 'Person name'}
                className="min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
              />
              <input
                type="number"
                min="0"
                step="any"
                required
                value={memberAmount}
                onChange={(e) => setMemberAmount(e.target.value)}
                placeholder={lang === 'bn' ? 'টাকার পরিমাণ' : 'Amount'}
                className="min-h-[44px] px-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold transition-colors"
            >
              {lang === 'bn' ? 'যোগ করুন' : 'Add Member'}
            </button>
          </form>

          {/* Member Cards: Tap middle for full history; strictly 2 buttons at bottom */}
          {activePartyList.length === 0 ? (
            <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-6 text-center text-xs text-slate-400">
              {lang === 'bn' ? 'তালিকায় এখনো কোনো মেম্বার যোগ করা হয়নি' : 'No members added yet'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {activePartyList.map((m) => (
                <div key={m.id} className="rounded-2xl bg-[#0c1a26] border border-white/10 overflow-hidden">
                  {/* Clickable middle area - NO extra buttons in the middle */}
                  <button
                    type="button"
                    onClick={() => setSubView(`hisab-member:${tab}:${m.id}`)}
                    className="w-full text-left px-4 py-4 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors"
                  >
                    <div>
                      <div className="text-base font-bold text-slate-100">{m.name}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {lang === 'bn' ? 'বিস্তারিত হিস্ট্রি দেখতে এখানে চাপুন' : 'Tap here for full transaction history'}
                      </div>
                    </div>
                    <div className="text-lg font-bold text-amber-400 font-mono-num">
                      {formatMoney(m.balance, lang)}
                    </div>
                  </button>

                  {/* Strictly 2 buttons at bottom */}
                  <div className="grid grid-cols-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setTxModal({ listType: tab, memberId: m.id, memberName: m.name, action: 'add' });
                        setPartyDeltaAmount('');
                        setPartyDeltaNote('');
                      }}
                      className="min-h-[46px] flex items-center justify-center gap-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/10 border-r border-white/10 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'টাকা যোগ করুন' : 'Add Amount'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTxModal({ listType: tab, memberId: m.id, memberName: m.name, action: 'deduct' });
                        setPartyDeltaAmount('');
                        setPartyDeltaNote('');
                      }}
                      className="min-h-[46px] flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/10 transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'টাকা কাটুন' : 'Deduct Amount'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Amount Update Modal */}
      {txModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <form
            onSubmit={handlePartyUpdate}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0c1a26] border border-amber-500/30 p-5 space-y-3 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-100">
              {txModal.memberName} —{' '}
              {txModal.action === 'add'
                ? lang === 'bn'
                  ? '+ টাকা যোগ করুন'
                  : '+ Add Amount'
                : lang === 'bn'
                  ? '- টাকা কাটুন'
                  : '- Deduct Amount'}
            </h3>
            <input
              type="number"
              min="1"
              step="any"
              required
              autoFocus
              value={partyDeltaAmount}
              onChange={(e) => setPartyDeltaAmount(e.target.value)}
              placeholder={lang === 'bn' ? 'টাকার পরিমাণ লিখুন' : 'Enter amount'}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm font-mono-num focus:outline-none focus:border-amber-500"
            />
            <input
              type="text"
              value={partyDeltaNote}
              onChange={(e) => setPartyDeltaNote(e.target.value)}
              placeholder={lang === 'bn' ? 'নোট / বিবরণ (ঐচ্ছিক)' : 'Note (optional)'}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-xs focus:outline-none focus:border-amber-500"
            />
            <div className="flex gap-2 pb-safe">
              <button
                type="button"
                onClick={() => setTxModal(null)}
                className="flex-1 min-h-[46px] rounded-xl bg-white/5 text-slate-300 text-sm font-medium"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[46px] rounded-xl bg-amber-500 text-[#07111a] text-sm font-bold"
              >
                {lang === 'bn' ? 'নিশ্চিত করুন' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
