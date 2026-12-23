import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ClipboardList,
  Clock,
  Copy,
  Lightbulb,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, subscribeDepositAccountsFs } from '../lib/api';
import type { DepositAccountConfig, DepositMethodId } from '../types';

const PRESET_AMOUNTS = [50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000];

const FALLBACK_ACCOUNTS: DepositAccountConfig[] = [
  {
    id: 'send_money_nagad',
    provider: 'Nagad',
    label: 'Send Money Nagad',
    accountType: 'Send Money (Personal)',
    accountNumber: '01700000001',
    enabled: true,
  },
  {
    id: 'nagad',
    provider: 'Nagad',
    label: 'NAGAD',
    accountType: 'Cash Out / Personal',
    accountNumber: '01700000002',
    enabled: true,
  },
  {
    id: 'send_money_bkash',
    provider: 'Bkash',
    label: 'Send Money Bkash',
    accountType: 'Send Money (Personal)',
    accountNumber: '01800000001',
    enabled: true,
  },
  {
    id: 'bkash',
    provider: 'Bkash',
    label: 'Bkash',
    accountType: 'Send Money / Personal',
    accountNumber: '01800000002',
    enabled: true,
  },
];

function ModeIcon({ id }: { id: DepositMethodId }) {
  if (id === 'send_money_nagad') {
    return (
      <div className="w-11 h-11 rounded-lg bg-[#0052CC] flex flex-col items-center justify-center shadow-xs px-1">
        <svg viewBox="0 0 32 22" className="w-6 h-4">
          <circle cx="16" cy="11" r="8" fill="#F97316" />
          <path d="M12 11 C12 7 20 7 20 11 C18 14 14 14 12 11 Z" fill="#FFFFFF" />
        </svg>
        <span className="text-[5.5px] font-bold text-white leading-tight text-center">
          Send Money Nagad
        </span>
      </div>
    );
  }
  if (id === 'nagad') {
    return (
      <div className="w-11 h-11 rounded-lg bg-white flex flex-col items-center justify-center">
        <svg viewBox="0 0 36 28" className="w-8 h-6">
          <circle cx="18" cy="12" r="10" fill="#F97316" />
          <path d="M12 12 C13 6 23 6 24 12 C21 17 15 17 12 12 Z" fill="#EA580C" />
          <circle cx="18" cy="11" r="4" fill="#FDE047" />
        </svg>
        <span className="text-[9px] font-extrabold text-[#DC2626] leading-none">নগদ</span>
      </div>
    );
  }
  if (id === 'send_money_bkash') {
    return (
      <div className="w-11 h-11 rounded-lg bg-[#C91663] flex flex-col items-center justify-center shadow-xs px-1">
        <svg viewBox="0 0 32 22" className="w-6 h-4">
          <polygon points="8,16 18,4 22,12 14,16" fill="#FFFFFF" />
          <polygon points="18,4 26,8 22,12" fill="#FDA4AF" />
        </svg>
        <span className="text-[5.5px] font-bold text-white leading-tight text-center">
          Send Money Bkash
        </span>
      </div>
    );
  }
  return (
    <div className="w-11 h-11 rounded-lg bg-[#E2136E] flex flex-col items-center justify-center shadow-xs px-1">
      <svg viewBox="0 0 32 22" className="w-6 h-4">
        <polygon points="8,16 18,4 22,12 14,16" fill="#FFFFFF" />
        <polygon points="18,4 26,8 22,12" fill="#FBCFE8" />
      </svg>
      <span className="text-[6px] font-bold text-white leading-none">bKash</span>
    </div>
  );
}

export function DepositPage() {
  const {
    user,
    transactions,
    updateWallet,
    prependTransaction,
    openAuthModal,
    setActivePage,
  } = useAuth();

  const [accounts, setAccounts] = useState<DepositAccountConfig[]>(FALLBACK_ACCOUNTS);
  const [selectedId, setSelectedId] = useState<DepositMethodId>('bkash');
  const [amountInput, setAmountInput] = useState<string>('50');
  const [step, setStep] = useState<1 | 2>(1);

  // Step 2 Payment Submission State
  const [senderNumber, setSenderNumber] = useState<string>('');
  const [trxId, setTrxId] = useState<string>('');
  const [countdownSec, setCountdownSec] = useState<number>(900);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [copiedNum, setCopiedNum] = useState<boolean>(false);
  const [recordsOpen, setRecordsOpen] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeDepositAccountsFs((nextAccounts) => {
      if (Array.isArray(nextAccounts) && nextAccounts.length > 0) {
        setAccounts(nextAccounts);
      }
    });
    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (step !== 2) return;
    setCountdownSec(900);
    const id = window.setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [step]);

  const enabledAccounts = accounts.filter((a) => a.enabled);
  const selectedAccount =
    accounts.find((a) => a.id === selectedId) || enabledAccounts[0] || FALLBACK_ACCOUNTS[3];

  const parsedAmount = Math.floor(Number(amountInput) || 0);
  const depositHistory = transactions.filter((t) => t.type === 'deposit_demo');

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleNextStep = () => {
    setFeedback(null);
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!selectedAccount.enabled) {
      setFeedback({
        type: 'err',
        text: 'এই পেমেন্ট মাধ্যমটি বর্তমানে বন্ধ আছে। অনুগ্রহ করে অন্য মাধ্যম বেছে নিন।',
      });
      return;
    }
    if (parsedAmount < 50 || parsedAmount > 100000) {
      setFeedback({
        type: 'err',
        text: 'সর্বনিম্ন ডিপোজিট ৫০ টাকা (৫০ থেকে ১,০০,০০০ টাকা)।',
      });
      return;
    }
    setSenderNumber(user.phone || '');
    setTrxId('');
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyAccountNumber = async () => {
    try {
      await navigator.clipboard.writeText(selectedAccount.accountNumber);
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedNum(true);
    window.setTimeout(() => setCopiedNum(false), 2000);
  };

  const handleConfirmDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!user) {
      openAuthModal('login');
      return;
    }
    const cleanTrx = trxId.trim().toUpperCase();
    if (cleanTrx.length < 5) {
      setFeedback({
        type: 'err',
        text: 'অনুগ্রহ করে সঠিক ট্রানজেকশন আইডি (TRX ID) লিখুন।',
      });
      return;
    }
    const cleanSender = senderNumber.trim();
    if (cleanSender && !/^01[3-9][0-9]{8}$/.test(cleanSender.replace(/[^0-9]/g, ''))) {
      setFeedback({
        type: 'err',
        text: 'সঠিক ১১ সংখ্যার প্রেরক মোবাইল নাম্বার দিন।',
      });
      return;
    }

    setSubmitting(true);
    try {
      const noteText = cleanSender
        ? `TRX ID: ${cleanTrx} · প্রেরক: ${cleanSender}`
        : `TRX ID: ${cleanTrx}`;

      const res = await api.requestDemoDeposit({
        coinPackage: `${selectedAccount.label} (৳ ${parsedAmount.toLocaleString()})`,
        amount: parsedAmount,
        channel: `${selectedAccount.label} · ${selectedAccount.accountNumber}`,
        note: noteText,
      });

      updateWallet(res.wallet);
      prependTransaction(res.transaction);
      setTrxId('');
      setStep(1);
      setFeedback({
        type: 'ok',
        text: `৳ ${parsedAmount.toLocaleString()} ডিপোজিট অনুরোধ (TRX: ${cleanTrx}) সফলভাবে জমা হয়েছে! অ্যাডমিন যাচাইয়ের পর ব্যালেন্স যুক্ত হবে।`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'ডিপোজিট অনুরোধ জমা দেওয়া যায়নি।',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-56px)] lg:min-h-0 bg-[#F5F6FA] text-[#1E2430] lg:rounded-2xl lg:overflow-hidden lg:shadow-2xl lg:max-w-lg lg:mx-auto border-0 lg:border lg:border-white/10 flex flex-col">
      {/* Top Dark Teal-Navy Header Bar matching Screenshot */}
      <div className="bg-[#0B2836] text-white h-[44px] px-3 flex items-center justify-between sticky top-0 z-20 shrink-0">
        <button
          type="button"
          onClick={() => {
            if (step === 2) {
              setStep(1);
              setFeedback(null);
            } else {
              setActivePage('profile');
            }
          }}
          aria-label="Back"
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5 text-white" />
        </button>

        <h1 className="font-sans text-[15px] font-semibold tracking-normal">
          {step === 1 ? 'জমা দিন' : `${selectedAccount.label} পেমেন্ট`}
        </h1>

        <button
          type="button"
          onClick={() => setRecordsOpen(true)}
          aria-label="জমা রেকর্ড"
          title="জমা রেকর্ড"
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer relative"
        >
          <ClipboardList className="w-4 h-4 text-white" />
          {depositHistory.length > 0 && (
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#FFD166]" />
          )}
        </button>
      </div>

      {feedback && (
        <div
          className={`mx-3 mt-2.5 p-2.5 rounded-xl border flex items-start gap-2 text-xs font-medium shrink-0 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-red-50 border-red-300 text-red-700'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* STEP 1: Mode & Amount Selection matching Screenshot_20261206-182007 */}
      {step === 1 && (
        <div className="flex-1 flex flex-col justify-between">
          <div className="p-3 space-y-4">
            {/* আমানতের মোড */}
            <section className="space-y-2.5">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
                <h2 className="font-sans text-[13.5px] font-semibold text-[#222222]">
                  আমানতের মোড
                </h2>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {accounts.map((mode) => {
                  const isSelected = selectedAccount.id === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      disabled={!mode.enabled}
                      onClick={() => {
                        setSelectedId(mode.id);
                        setFeedback(null);
                      }}
                      className={`relative rounded-xl bg-white border pt-3 pb-2 px-1 flex flex-col items-center justify-between gap-1.5 shadow-xs transition-all cursor-pointer overflow-hidden disabled:opacity-45 ${
                        isSelected
                          ? 'border-[#EF233C] ring-1 ring-[#EF233C]/30'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {/* Top-Left Orange Thumbs-up Tag */}
                      <span className="absolute top-0 left-0 bg-gradient-to-br from-[#FB923C] to-[#F97316] text-white text-[8px] font-bold px-1 py-0.5 rounded-br-md leading-none">
                        👍
                      </span>

                      <ModeIcon id={mode.id} />

                      <span
                        className={`text-[10.5px] font-semibold leading-tight text-center ${
                          isSelected ? 'text-[#EF233C]' : 'text-[#2B303A]'
                        }`}
                      >
                        {mode.label}
                      </span>

                      {/* Bottom-Right Red Checkmark Corner */}
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 right-0 w-4 h-4 bg-[#EF233C]"
                          style={{ clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }}
                        >
                          <Check className="w-2.5 h-2.5 text-white absolute bottom-[1px] right-[1px]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* ডিপোজিট নির্দেশনা */}
            <section className="space-y-1.5 text-[12px] text-[#374151] leading-relaxed px-0.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#1E2430]">
                <Lightbulb className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <span>ডিপোজিট নির্দেশনা</span>
              </div>
              <p>
                আপনার <strong className="text-[#111827]">【{selectedAccount.label}】</strong> অ্যাপ
                থেকে টাকা ট্রান্সফার করুন।
              </p>
              <p>
                পেমেন্ট সম্পন্ন হলে সঠিক <strong>TRX ID</strong> লিখে সাবমিট করুন।
              </p>
              <p className="text-[#4B5563]">
                ⚠️ ভুল TRX ID দিলে ডিপোজিট সম্পন্ন হতে বিলম্ব হতে পারে।
              </p>
            </section>

            {/* জমা পরিমাণ */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#EF233C]" />
                  <h2 className="font-sans text-[13.5px] font-semibold text-[#222222]">
                    জমা পরিমাণ
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-[10.5px] font-bold text-[#EF233C]">
                  মিনিমাম ৳ ৫০
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {PRESET_AMOUNTS.map((amt) => {
                  const isSelected = parsedAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmountInput(String(amt))}
                      className={`relative py-2 rounded-lg bg-white border text-[12px] font-semibold tabular-nums overflow-hidden cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-[#EF233C] text-[#EF233C]'
                          : 'border-gray-200 text-[#222222] hover:border-gray-300'
                      }`}
                    >
                      {amt.toLocaleString()}
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-[#EF233C]"
                          style={{ clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }}
                        >
                          <Check className="w-2 h-2 text-white absolute bottom-[1px] right-[1px]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-[#1E2430]">
                  ৳
                </span>
                <input
                  type="number"
                  min={50}
                  max={100000}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="৫০ - ১,০০,০০০"
                  className="w-full min-h-[42px] pl-7 pr-3 rounded-xl bg-white border border-gray-200 text-sm tabular-nums font-semibold text-[#111827] focus:outline-none focus:border-[#EF233C]"
                />
              </div>
            </section>

            {/* পেমেন্ট বিবরণ */}
            <section className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
                <h2 className="font-sans text-[13.5px] font-semibold text-[#222222]">
                  পেমেন্ট বিবরণ
                </h2>
              </div>

              <div className="rounded-xl bg-white border border-gray-200 divide-y divide-gray-100 px-3.5">
                <div className="py-2.5 flex items-center justify-between text-xs">
                  <span className="text-[#6B7280] font-medium">জমা পরিমাণ</span>
                  <span className="tabular-nums font-semibold text-[#374151]">
                    ৳ {parsedAmount > 0 ? parsedAmount.toLocaleString() : '0'}.00
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[#6B7280] font-medium">প্রকৃত পেমেন্ট পরিমাণ</span>
                    <span className="w-5 h-5 rounded-full bg-[#38BDF8] text-white flex items-center justify-center">
                      <ChevronDown className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <span className="tabular-nums font-bold text-[#EF233C]">
                    ৳ {parsedAmount > 0 ? parsedAmount.toLocaleString() : '0'}.00
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Sticky Bottom Red পরবর্তী Button */}
          <div className="sticky bottom-0 pt-2 bg-[#F5F6FA]">
            <button
              type="button"
              onClick={handleNextStep}
              className="w-full py-3.5 bg-[#F02D2D] hover:bg-[#D91B24] text-white text-[15px] font-semibold shadow-lg transition-colors cursor-pointer"
            >
              পরবর্তী
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Admin Bkash / Nagad Payment Gateway Screen */}
      {step === 2 && (
        <form onSubmit={handleConfirmDeposit} className="p-3 space-y-3.5 flex-1">
          {/* Provider Banner & Amount */}
          <div
            className={`rounded-2xl p-4 text-white shadow-md ${
              selectedAccount.provider === 'Bkash'
                ? 'bg-gradient-to-r from-[#D81B60] to-[#E91E63]'
                : 'bg-gradient-to-r from-[#EA580C] to-[#F97316]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ModeIcon id={selectedAccount.id} />
                <div>
                  <p className="text-xs text-white/90">{selectedAccount.accountType}</p>
                  <p className="text-base font-bold">{selectedAccount.label}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-white/90 flex items-center justify-end gap-1">
                  <Clock className="w-3 h-3" />
                  <span className="tabular-nums">{formatTimer(countdownSec)}</span>
                </p>
                <p className="tabular-nums text-xl font-extrabold mt-0.5">
                  ৳ {parsedAmount.toLocaleString()}.00
                </p>
              </div>
            </div>
          </div>

          {/* Admin Bkash / Nagad Number Box with Copy */}
          <div className="rounded-2xl bg-white border border-gray-200 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#4B5563]">
                নিচের {selectedAccount.provider} নাম্বারে টাকা পাঠান
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-semibold">
                {selectedAccount.accountType}
              </span>
            </div>

            <div className="rounded-xl bg-[#F3F6FA] border border-[#DCE4F0] p-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-[10.5px] text-[#6B7280]">{selectedAccount.provider} নাম্বার</p>
                <p className="tabular-nums text-lg font-extrabold text-[#111827] tracking-wide">
                  {selectedAccount.accountNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyAccountNumber()}
                className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  copiedNum
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0B2836] hover:bg-[#143D52] text-white'
                }`}
              >
                {copiedNum ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedNum ? 'কপি হয়েছে' : 'কপি করুন'}</span>
              </button>
            </div>

            <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] p-2.5 text-[11px] text-[#92400E] space-y-1">
              <p>
                ১. আপনার <strong>{selectedAccount.provider}</strong> অ্যাপ থেকে{' '}
                <strong>৳ {parsedAmount.toLocaleString()}</strong> টাকা পাঠান।
              </p>
              <p>
                ২. টাকা পাঠানো সম্পন্ন হলে আপনার নাম্বার এবং <strong>TRX ID</strong> নিচে লিখে
                সাবমিট করুন।
              </p>
            </div>
          </div>

          {/* Sender Number & TRX ID Inputs */}
          <div className="rounded-2xl bg-white border border-gray-200 p-4 space-y-3 shadow-xs">
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                আপনার {selectedAccount.provider} নাম্বার (যেই নাম্বার থেকে পাঠিয়েছেন)
              </label>
              <input
                type="tel"
                inputMode="numeric"
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F9FAFB] border border-gray-300 text-sm tabular-nums font-semibold text-[#111827] focus:outline-none focus:border-[#EF233C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                ট্রানজেকশন আইডি (TRX ID) <span className="text-[#EF233C]">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={trxId}
                onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                placeholder="উদাহরণ: 8N7A2K9X1P"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F9FAFB] border border-gray-300 text-sm tabular-nums font-bold text-[#111827] uppercase focus:outline-none focus:border-[#EF233C]"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 min-h-[44px] rounded-xl bg-gray-100 hover:bg-gray-200 text-[#374151] text-xs font-semibold cursor-pointer"
              >
                ফিরে যান
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 min-h-[44px] rounded-xl bg-[#F02D2D] hover:bg-[#D91B24] text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'জমা হচ্ছে...' : 'পেমেন্ট নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Deposit Records Modal */}
      {recordsOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setRecordsOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden text-[#1E2430]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B2836] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="font-sans text-sm font-bold">জমা রেকর্ড ({depositHistory.length})</h3>
              <button
                type="button"
                onClick={() => setRecordsOpen(false)}
                className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-[65vh] overflow-y-auto space-y-2.5">
              {depositHistory.length === 0 ? (
                <p className="text-xs text-gray-500 py-8 text-center">
                  এখনো কোনো জমা রেকর্ড নেই।
                </p>
              ) : (
                depositHistory.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 rounded-xl bg-[#F8FAFC] border border-gray-200 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1E2430] truncate">{tx.channel}</p>
                      {tx.note && (
                        <p className="text-[11px] text-[#4B5563] mt-0.5 tabular-nums break-all">
                          {tx.note}
                        </p>
                      )}
                      <p className="text-[10px] text-gray-400 mt-1 tabular-nums">
                        {new Date(tx.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="tabular-nums text-sm font-bold text-[#111827]">
                        +৳ {tx.amount.toLocaleString()}
                      </p>
                      <span
                        className={`inline-block text-[10.5px] font-semibold mt-0.5 ${
                          tx.status === 'approved'
                            ? 'text-emerald-600'
                            : tx.status === 'rejected'
                              ? 'text-red-600'
                              : 'text-amber-600'
                        }`}
                      >
                        {tx.status === 'approved'
                          ? 'অনুমোদিত'
                          : tx.status === 'rejected'
                            ? 'বাতিল'
                            : 'অপেক্ষমান'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
