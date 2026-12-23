import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  Clock,
  Plus,
  RefreshCw,
  Trash2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { BoundWallet, EWalletProvider } from '../types';

const PROVIDERS: {
  id: EWalletProvider;
  label: string;
  bnLabel: string;
  gradient: string;
  badgeColor: string;
  pillBg: string;
}[] = [
  {
    id: 'Bkash',
    label: 'Bkash',
    bnLabel: 'বিকাশ (Bkash)',
    gradient: 'from-[#C2185B] via-[#E91E63] to-[#F06292]',
    badgeColor: 'text-[#E91E63]',
    pillBg: 'bg-pink-50 border-pink-300 text-[#C2185B]',
  },
  {
    id: 'Nagad',
    label: 'Nagad',
    bnLabel: 'নগদ (Nagad)',
    gradient: 'from-[#6B5CE7] via-[#4C8CE5] to-[#2EC4B6]',
    badgeColor: 'text-[#F57C00]',
    pillBg: 'bg-orange-50 border-orange-300 text-[#E65100]',
  },
  {
    id: 'Rocket',
    label: 'Rocket',
    bnLabel: 'রকেট (Rocket)',
    gradient: 'from-[#5E35B1] via-[#7E57C2] to-[#26A69A]',
    badgeColor: 'text-[#6A1B9A]',
    pillBg: 'bg-purple-50 border-purple-300 text-[#5E35B1]',
  },
];

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function maskWalletNumber(num: string): string {
  const digits = num.trim();
  if (digits.length <= 4) return digits;
  return `${'*'.repeat(Math.max(7, digits.length - 4))}${digits.slice(-4)}`;
}

export function WithdrawPage() {
  const {
    user,
    wallet,
    boundWallets,
    transactions,
    updateWallet,
    addBoundWalletLocal,
    removeBoundWalletLocal,
    prependTransaction,
    refreshAccount,
    openAuthModal,
    setActivePage,
  } = useAuth();

  const [selectedWalletId, setSelectedWalletId] = useState<string>('');
  const [amount, setAmount] = useState<string>('200');
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [newProvider, setNewProvider] = useState<EWalletProvider>('Nagad');
  const [newNumber, setNewNumber] = useState<string>('');
  const [addingWallet, setAddingWallet] = useState<boolean>(false);
  const [addError, setAddError] = useState<string>('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);

  const withdrawHistory = transactions.filter((t) => t.type === 'withdraw_demo');
  const currentBalance = user && wallet ? wallet.balance : 0;
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayWithdrawCount = withdrawHistory.filter((t) => t.createdAt.startsWith(todayStr)).length;
  const remainingDaily = Math.max(0, 99 - todayWithdrawCount);

  useEffect(() => {
    if (boundWallets.length === 0) {
      setSelectedWalletId('');
      return;
    }
    if (!boundWallets.some((bw) => bw.id === selectedWalletId)) {
      setSelectedWalletId(boundWallets[0].id);
    }
  }, [boundWallets, selectedWalletId]);

  const selectedWallet: BoundWallet | undefined = boundWallets.find(
    (bw) => bw.id === selectedWalletId
  );

  const parsedAmount = Math.floor(Number(amount) || 0);

  const handleRefreshBalance = async () => {
    setRefreshing(true);
    setFeedback(null);
    try {
      await refreshAccount();
      setFeedback({ type: 'ok', text: 'ব্যালেন্স রিফ্রেশ হয়েছে।' });
    } catch {
      setFeedback({ type: 'err', text: 'ব্যালেন্স রিফ্রেশ করতে সমস্যা হয়েছে।' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddBoundWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    if (!user) {
      openAuthModal('login');
      return;
    }
    const cleaned = newNumber.replace(/[\s-]/g, '').trim();
    if (!/^01[3-9][0-9]{8}$/.test(cleaned) && !/^\+?[0-9]{10,15}$/.test(cleaned)) {
      setAddError('সঠিক ১১ সংখ্যার মোবাইল নাম্বার দিন (যেমন 017XXXXXXXX)।');
      return;
    }

    setAddingWallet(true);
    try {
      const res = await api.addBoundWallet({
        provider: newProvider,
        accountNumber: cleaned,
      });
      addBoundWalletLocal(res.boundWallet);
      setSelectedWalletId(res.boundWallet.id);
      setNewNumber('');
      setAddModalOpen(false);
      setFeedback({
        type: 'ok',
        text: `${res.boundWallet.provider} (${maskWalletNumber(
          res.boundWallet.accountNumber
        )}) সফলভাবে যুক্ত হয়েছে!`,
      });
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'E-wallet নাম্বার এড করা যায়নি।');
    } finally {
      setAddingWallet(false);
    }
  };

  const handleRemoveWallet = async (walletId: string) => {
    setDeletingId(walletId);
    setFeedback(null);
    try {
      await api.removeBoundWallet(walletId);
      removeBoundWalletLocal(walletId);
      setFeedback({ type: 'ok', text: 'আবদ্ধ E-wallet নাম্বারটি মুছে ফেলা হয়েছে।' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'নাম্বারটি মুছতে সমস্যা হয়েছে।',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!selectedWallet) {
      setAddModalOpen(true);
      setFeedback({
        type: 'err',
        text: 'প্রথমে অন্তত একটি Bkash, Nagad বা Rocket নাম্বার এড করুন।',
      });
      return;
    }
    if (parsedAmount < 200 || parsedAmount > 100000) {
      setFeedback({
        type: 'err',
        text: 'মিনিমাম উত্তোলন ২০০ টাকা (২০০ থেকে ১,০০,০০০ টাকা)।',
      });
      return;
    }
    if (currentBalance < parsedAmount) {
      setFeedback({
        type: 'err',
        text: `পর্যাপ্ত ব্যালেন্স নেই। আপনার বর্তমান ব্যালেন্স ৳ ${currentBalance.toLocaleString()}।`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const channelLabel = `${selectedWallet.provider} (${maskWalletNumber(
        selectedWallet.accountNumber
      )})`;
      const res = await api.requestDemoWithdraw({
        amount: parsedAmount,
        channel: channelLabel,
        note: note.trim() || `${selectedWallet.provider} উত্তোলন অনুরোধ`,
      });
      updateWallet(res.wallet);
      prependTransaction(res.transaction);
      setNote('');
      setFeedback({
        type: 'ok',
        text: `${selectedWallet.provider}-এ ৳ ${parsedAmount.toLocaleString()} উত্তোলনের অনুরোধ জমা হয়েছে (অপেক্ষমান)।`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'উত্তোলন অনুরোধ জমা দেওয়া যায়নি।',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-56px)] lg:min-h-0 bg-[#F7F8FA] text-[#222222] lg:rounded-2xl lg:overflow-hidden lg:shadow-2xl lg:max-w-xl lg:mx-auto border-0 lg:border lg:border-white/10">
      {/* Compact Maroon Top Bar */}
      <div className="bg-[#4A0404] text-white h-[44px] px-2.5 flex items-center justify-between sticky top-0 z-20">
        <button
          type="button"
          onClick={() => setActivePage('profile')}
          aria-label="Back to Profile"
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5 text-white" />
        </button>
        <h1 className="font-sans text-[15px] font-semibold tracking-normal">উত্তোলন</h1>
        <button
          type="button"
          onClick={() => setHistoryOpen(true)}
          aria-label="উত্তোলনের রেকর্ড"
          title="উত্তোলনের রেকর্ড"
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer relative"
        >
          <ClipboardList className="w-4 h-4 text-white" />
          {withdrawHistory.length > 0 && (
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#FFD166]" />
          )}
        </button>
      </div>

      {/* Compact Sub-tab Strip: E wallet */}
      <div className="bg-white border-b border-gray-200 px-3">
        <div className="flex items-center justify-center">
          <div className="inline-flex items-center gap-2 py-1.5 px-5 border-b-2 border-[#D91B24]">
            <span className="w-6 h-6 rounded-full bg-[#FF0088] flex items-center justify-center shadow-xs">
              <Wallet className="w-3.5 h-3.5 text-white" />
            </span>
            <span className="text-[13px] font-semibold text-[#D91B24]">E wallet</span>
          </div>
        </div>
      </div>

      {/* Compact Bound E-Wallets Section */}
      <section className="bg-white px-3 pt-2.5 pb-3.5 relative">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-sans text-[13px] font-medium text-[#333333]">
            আবদ্ধ E wallet ({boundWallets.length}/4)
          </h2>
          {boundWallets.length > 0 && boundWallets.length < 4 && (
            <button
              type="button"
              onClick={() => {
                setAddError('');
                setAddModalOpen(true);
              }}
              className="text-[11px] font-semibold text-[#D91B24] hover:underline cursor-pointer"
            >
              + নাম্বার এড করুন
            </button>
          )}
        </div>

        {boundWallets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-[#FAFAFC] px-3 py-2.5 flex items-center justify-between gap-2">
            <p className="text-[11.5px] text-gray-600 leading-snug">
              Bkash, Nagad বা Rocket নাম্বার যুক্ত নেই
            </p>
            <button
              type="button"
              onClick={() => {
                setAddError('');
                setAddModalOpen(true);
              }}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#DC1C24] text-white text-[11px] font-semibold shadow-xs hover:bg-[#B8141B] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              নাম্বার এড করুন
            </button>
          </div>
        ) : (
          <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x">
            {boundWallets.map((bw) => {
              const meta =
                PROVIDERS.find((p) => p.id === bw.provider) || PROVIDERS[1];
              const isSelected = bw.id === selectedWalletId;
              return (
                <div
                  key={bw.id}
                  onClick={() => setSelectedWalletId(bw.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedWalletId(bw.id);
                    }
                  }}
                  className={`relative shrink-0 w-[215px] rounded-xl px-3 py-2.5 text-white bg-gradient-to-r ${
                    meta.gradient
                  } shadow-sm snap-start overflow-hidden cursor-pointer transition-all ${
                    isSelected
                      ? 'ring-2 ring-offset-1 ring-[#DC1C24]'
                      : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  <div className="pointer-events-none absolute -right-2 -bottom-4 text-[78px] font-black leading-none text-white/15 select-none">
                    E
                  </div>

                  <div className="relative z-10 flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-6 h-6 rounded-md bg-white flex items-center justify-center font-extrabold text-xs shadow-xs ${meta.badgeColor}`}
                      >
                        E
                      </span>
                      <span className="text-[13.5px] font-semibold">{bw.provider}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {isSelected && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/25 text-[9.5px] font-semibold">
                          <Check className="w-2.5 h-2.5" /> নির্বাচিত
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label="মুছে ফেলুন"
                        disabled={deletingId === bw.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleRemoveWallet(bw.id);
                        }}
                        className="p-1 rounded-full bg-black/20 hover:bg-black/35 text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <p className="relative z-10 font-mono-tabular text-[15px] font-bold tracking-wider mb-1">
                    {maskWalletNumber(bw.accountNumber)}
                  </p>

                  <p className="relative z-10 font-mono-tabular text-[10px] text-white/90">
                    {formatDateTime(bw.createdAt)}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Compact Floating Red + Button */}
        <button
          type="button"
          aria-label="নতুন E wallet নাম্বার এড করুন"
          onClick={() => {
            if (boundWallets.length >= 4) {
              setFeedback({
                type: 'err',
                text: 'সর্বোচ্চ ৪টি E-wallet নাম্বার এড করা যায়।',
              });
              return;
            }
            setAddError('');
            setAddModalOpen(true);
          }}
          className="absolute right-3 -bottom-4 z-10 w-9 h-9 rounded-full bg-[#DC1C24] hover:bg-[#B8141B] text-white shadow-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
        >
          <Plus className="w-5 h-5 stroke-[2.2]" />
        </button>
      </section>

      {/* Main Content Area: Compact spacing */}
      <section className="px-3 pt-3.5 pb-6 space-y-3 bg-[#F7F8FA] border-t border-gray-200">
        {feedback && (
          <div
            className={`p-2.5 rounded-lg border flex items-start gap-2 text-[11.5px] font-medium ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-red-50 border-red-300 text-red-700'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Compact Guidelines Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 space-y-1.5 text-[11.5px] leading-snug text-[#666666] shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-gray-100">
            <span className="text-[#444444] font-semibold">উত্তোলন সময়: ২৪ ঘণ্টা</span>
            <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-[10.5px] font-bold text-[#DC1C24]">
              মিনিমাম ৳ ২০০
            </span>
          </div>

          <p>
            <span className="text-[#DC1C24] mr-1">♥♥</span>
            আপনার <span className="font-semibold text-[#E91E63]">Bkash</span> বা{' '}
            <span className="font-semibold text-[#F59E0B]">Nagad</span> অ্যাকাউন্টের KYC (তথ্য
            হালনাগাদ) সম্পূর্ণ হয়েছে কিনা, তা নিশ্চিত করুন।
          </p>

          <p>
            <span className="text-[#DC1C24] mr-1">♥♥</span>
            দ্রুত ও মসৃণ লেনদেনের জন্য <span className="font-semibold text-[#E91E63]">Bkash</span>{' '}
            এবং <span className="font-semibold text-[#F59E0B]">Nagad</span> ব্যবহার করুন।
          </p>

          <p>
            <span className="text-[#DC1C24] mr-1">♥♥</span>
            প্রতিদিন সকাল <span className="font-semibold text-[#0F9D58]">৯:০০</span> টা থেকে রাত{' '}
            <span className="font-semibold text-[#0F9D58]">৮:০০</span> টা পর্যন্ত,{' '}
            <span className="font-semibold text-[#6A1B9A]">Rocket</span>-এ{' '}
            <span className="font-semibold text-[#0F9D58]">৳ ২০০</span> এবং তার বেশি উত্তোলন সাপোর্ট
            করা হয়।
          </p>
        </div>

        {/* Compact Daily Limits & Wallet Balance */}
        <div className="space-y-0.5 pt-0.5">
          <p className="text-[11.5px] text-[#8C8C8C]">
            দৈনিক উত্তোলন 99 (বার), অবশিষ্ট উত্তোলন {remainingDaily} (বার)
          </p>
          <p className="text-[12.5px] font-medium text-[#222222]">
            প্রধান ওয়ালেট :{' '}
            <span className="font-mono-tabular font-semibold">
              ৳ {currentBalance.toLocaleString()}
            </span>
          </p>
          <p className="text-[12.5px] font-medium text-[#222222]">
            উপলব্ধ পরিমাণ :{' '}
            <span className="font-mono-tabular font-semibold">
              ৳ {currentBalance.toLocaleString()}
            </span>
          </p>

          <div className="pt-1.5 flex justify-center">
            <button
              type="button"
              onClick={handleRefreshBalance}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#DCEBFF] hover:bg-[#CCE0FF] text-[#1A73E8] text-[12px] font-medium transition-colors cursor-pointer"
            >
              <span className="w-4 h-4 rounded-full bg-[#1A73E8] text-white flex items-center justify-center">
                <RefreshCw className={`w-2.5 h-2.5 ${refreshing ? 'animate-spin' : ''}`} />
              </span>
              আপনার ব্যালেন্স রিফ্রেশ করুন
            </button>
          </div>
        </div>

        {/* Compact Withdrawal Request Form (Min 200) */}
        <form
          onSubmit={handleWithdrawSubmit}
          className="bg-white rounded-xl border border-gray-200 p-3 space-y-2.5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
            <h3 className="font-sans text-xs font-semibold text-[#222222]">
              উত্তোলনের পরিমাণ
            </h3>
            <span className="text-[11px] font-semibold text-[#D91B24]">মিনিমাম ২০০ টাকা</span>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F8FA] border border-gray-200 px-2.5 py-1.5">
            {selectedWallet ? (
              <>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="px-1.5 py-0.5 rounded bg-[#4A0404] text-white text-[10px] font-semibold">
                    {selectedWallet.provider}
                  </span>
                  <span className="font-mono-tabular text-xs font-semibold text-[#222222] truncate">
                    {maskWalletNumber(selectedWallet.accountNumber)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAddError('');
                    setAddModalOpen(true);
                  }}
                  className="text-[11px] font-semibold text-[#1A73E8] hover:underline shrink-0 cursor-pointer"
                >
                  যোগ/পরিবর্তন
                </button>
              </>
            ) : (
              <>
                <span className="text-[11px] text-gray-600">কোনো E-wallet নির্বাচিত নেই</span>
                <button
                  type="button"
                  onClick={() => {
                    setAddError('');
                    setAddModalOpen(true);
                  }}
                  className="text-[11px] font-semibold text-[#DC1C24] hover:underline shrink-0 cursor-pointer"
                >
                  + নাম্বার এড করুন
                </button>
              </>
            )}
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[200, 500, 1000, 2500].map((preset) => {
              const active = parsedAmount === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className={`py-1.5 rounded-md text-[11px] font-mono-tabular font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4A0404] text-white border-[#4A0404]'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-[#4A0404]'
                  }`}
                >
                  ৳ {preset}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500">
                ৳
              </span>
              <input
                type="number"
                min={200}
                max={100000}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="সর্বনিম্ন ২০০"
                className="w-full min-h-[38px] pl-7 pr-3 rounded-lg bg-[#FAFAFC] border border-gray-300 text-xs font-mono-tabular font-semibold text-[#111111] focus:outline-none focus:border-[#4A0404]"
              />
            </div>

            <input
              type="text"
              maxLength={120}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="নোট (ঐচ্ছিক)"
              className="w-full min-h-[38px] px-3 rounded-lg bg-[#FAFAFC] border border-gray-300 text-xs text-[#222222] placeholder:text-gray-400 focus:outline-none focus:border-[#4A0404]"
            />
          </div>

          {parsedAmount > 0 && parsedAmount < 200 && (
            <p className="text-[11px] text-[#DC1C24]">সর্বনিম্ন উত্তোলনের পরিমাণ ২০০ টাকা।</p>
          )}
          {user && parsedAmount > currentBalance && (
            <p className="text-[11px] text-[#DC1C24]">
              আপনার ব্যালেন্স (৳ {currentBalance.toLocaleString()}) এর চেয়ে বেশি।
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || (Boolean(user) && parsedAmount > currentBalance)}
            className="w-full min-h-[40px] rounded-lg bg-[#4A0404] hover:bg-[#620707] text-white font-semibold text-xs shadow-sm disabled:opacity-50 transition-all cursor-pointer"
          >
            {submitting ? 'জমা হচ্ছে...' : 'উত্তোলন নিশ্চিত করুন'}
          </button>
        </form>

        {/* Compact Turnover Table Section */}
        <div className="pt-1 space-y-1.5 text-center">
          <h3 className="font-sans text-[13px] font-medium text-[#333333]">
            উত্তোলনের টার্নওভারের প্রয়োজনীয়তা
          </h3>
          <p className="text-[11.5px] font-semibold text-[#C85A00]">
            উত্তোলনের জন্য প্রয়োজনীয় টার্নওভার পূরণ করুন !
          </p>

          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden text-[11px]">
            <div className="grid grid-cols-2 bg-[#ECEEEF] text-[#555555] font-medium border-b border-gray-200">
              <div className="py-1.5 px-2.5 border-r border-gray-200">খেলার ধরন</div>
              <div className="py-1.5 px-2.5">বাকি টার্নওভার</div>
            </div>
            <div className="grid grid-cols-2 text-[#444444] border-b border-gray-100">
              <div className="py-1.5 px-2.5 border-r border-gray-100">স্লট ও ক্যাসিনো</div>
              <div className="py-1.5 px-2.5 font-mono-tabular text-emerald-700 font-semibold">
                ৳ 0.00
              </div>
            </div>
            <div className="grid grid-cols-2 text-[#444444]">
              <div className="py-1.5 px-2.5 border-r border-gray-100">স্পোর্টস প্রিডিকশন</div>
              <div className="py-1.5 px-2.5 font-mono-tabular text-emerald-700 font-semibold">
                ৳ 0.00
              </div>
            </div>
          </div>
        </div>

        {/* Compact Inline Recent Withdraw History */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-sans text-xs font-semibold text-[#222222]">
              উত্তোলনের রেকর্ড
            </h3>
            <span className="text-[11px] text-gray-500">মোট {withdrawHistory.length}টি</span>
          </div>

          {withdrawHistory.length === 0 ? (
            <p className="text-[11px] text-gray-500 text-center py-2.5">
              এখনো কোনো উত্তোলনের অনুরোধ নেই।
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {withdrawHistory.slice(0, 5).map((tx) => (
                <div key={tx.id} className="py-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-semibold text-[#222222] truncate">
                      {tx.channel}
                    </p>
                    <p className="text-[10px] text-gray-500">{formatDateTime(tx.createdAt)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-tabular text-[11.5px] font-bold text-[#222222]">
                      -৳ {tx.amount.toLocaleString()}
                    </p>
                    {tx.status === 'approved' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-600 font-medium">
                        <CheckCircle2 className="w-2.5 h-2.5" /> অনুমোদিত
                      </span>
                    )}
                    {tx.status === 'pending' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-600 font-medium">
                        <Clock className="w-2.5 h-2.5" /> অপেক্ষমান
                      </span>
                    )}
                    {tx.status === 'rejected' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-red-600 font-medium">
                        <XCircle className="w-2.5 h-2.5" /> বাতিল (ফেরত)
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Add Bkash / Nagad / Rocket Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white text-[#222222] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#4A0404] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="font-sans text-sm font-semibold">নতুন E-wallet নাম্বার এড করুন</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddBoundWallet} className="p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  পেমেন্ট মাধ্যম নির্বাচন করুন
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {PROVIDERS.map((p) => {
                    const active = newProvider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setNewProvider(p.id)}
                        className={`py-2 px-2 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? `${p.pillBg} ring-2 ring-offset-1 ring-[#4A0404]`
                            : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {p.bnLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  {newProvider} মোবাইল নাম্বার (১১ সংখ্যা)
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  value={newNumber}
                  onChange={(e) => setNewNumber(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#F7F8FA] border border-gray-300 font-mono-tabular text-sm font-semibold text-[#111111] focus:outline-none focus:border-[#4A0404]"
                />
                <p className="text-[10.5px] text-gray-500 mt-1">
                  সর্বোচ্চ ৪টি নাম্বার যুক্ত করা যাবে।
                </p>
              </div>

              {addError && (
                <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {addError}
                </div>
              )}

              <button
                type="submit"
                disabled={addingWallet}
                className="w-full min-h-[42px] rounded-lg bg-[#DC1C24] hover:bg-[#B8141B] text-white font-semibold text-xs shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
              >
                {addingWallet ? 'যুক্ত হচ্ছে...' : `${newProvider} নাম্বার সেভ করুন`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Full Withdraw History Modal */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[80vh] bg-white text-[#222222] rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#4A0404] text-white px-4 py-3 flex items-center justify-between shrink-0">
              <h3 className="font-sans text-sm font-semibold">উত্তোলনের রেকর্ড</h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 overflow-y-auto flex-1 space-y-2">
              {withdrawHistory.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-8">
                  এখনো কোনো উত্তোলনের রেকর্ড নেই।
                </p>
              ) : (
                withdrawHistory.map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-lg border border-gray-200 bg-[#FAFAFC] p-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#222222]">{tx.channel}</p>
                      <p className="text-[10.5px] text-gray-500 mt-0.5">
                        {formatDateTime(tx.createdAt)}
                      </p>
                      {tx.note && <p className="text-[10.5px] text-gray-600 mt-0.5">{tx.note}</p>}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-tabular text-xs font-bold text-[#4A0404]">
                        -৳ {tx.amount.toLocaleString()}
                      </p>
                      <span
                        className={`text-[10.5px] font-semibold ${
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
                            ? 'বাতিল (কয়েন ফেরত)'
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
