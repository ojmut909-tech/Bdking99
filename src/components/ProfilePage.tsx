import {
  Aperture,
  ArrowLeft,
  Award,
  Check,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Copy,
  LogOut,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { BetHistoryView } from './BetHistoryView';
import { TransactionRecordView } from './TransactionRecordView';

type ProfilePanelId = 'bet_history' | 'deposit_record' | 'withdraw_record' | 'my_card';

interface MemberMenuItem {
  id: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

export function ProfilePage() {
  const {
    user,
    wallet,
    refreshAccount,
    updateWallet,
    prependTransaction,
    logout,
    setActivePage,
  } = useAuth();

  const [activePanel, setActivePanel] = useState<ProfilePanelId | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [claimingBonus, setClaimingBonus] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  if (!user || !wallet) {
    return null;
  }

  const joinedDate = new Date(user.createdAt).toISOString().slice(0, 10);
  const vipLevel =
    wallet.totalWagered >= 50000
      ? 'VIP ৫'
      : wallet.totalWagered >= 20000
        ? 'VIP ৪'
        : wallet.totalWagered >= 10000
          ? 'VIP ৩'
          : wallet.totalWagered >= 5000
            ? 'VIP ২'
            : wallet.totalWagered >= 1000
              ? 'VIP ১'
              : 'VIP ০';

  const handleCopyUsername = async () => {
    try {
      await navigator.clipboard.writeText(`${user.username} (${user.uid})`);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleRefreshBalance = async () => {
    setRefreshing(true);
    await refreshAccount();
    setRefreshing(false);
  };

  const handleClaimSignInBonus = async () => {
    setClaimingBonus(true);
    setBannerMsg(null);
    try {
      const res = await api.claimDailyBonus();
      updateWallet(res.wallet);
      prependTransaction(res.transaction);
      setBannerMsg('৳ ১,০০০ বোনাস আপনার অ্যাকাউন্টে যোগ হয়েছে।');
    } catch (err) {
      setBannerMsg(err instanceof Error ? err.message : 'বোনাস সংগ্রহ করা যায়নি।');
    } finally {
      setClaimingBonus(false);
    }
  };

  const menuItems: MemberMenuItem[] = [
    {
      id: 'bet_history',
      label: 'বাজির ইতিহাস',
      Icon: Aperture,
      action: () => setActivePanel('bet_history'),
    },
    {
      id: 'deposit_record',
      label: 'জমা রেকর্ড',
      Icon: ClipboardList,
      action: () => setActivePanel('deposit_record'),
    },
    {
      id: 'withdraw_record',
      label: 'উত্তোলন রেকর্ড',
      Icon: ClipboardCheck,
      action: () => setActivePanel('withdraw_record'),
    },
    ...(user.role === 'admin'
      ? [
          {
            id: 'admin_panel',
            label: 'অ্যাডমিন প্যানেল',
            Icon: ShieldCheck,
            action: () => setActivePage('admin'),
          },
        ]
      : []),
    {
      id: 'logout',
      label: 'লগআউট',
      Icon: LogOut,
      action: () => {
        void logout();
      },
    },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto min-h-[calc(100vh-3.5rem)] lg:min-h-0 lg:rounded-2xl overflow-hidden bg-white text-[#22262A] shadow-2xl lg:border lg:border-[#E2D4A6]/40 flex flex-col">
      {/* Top Deep Maroon Header Bar */}
      <div className="bg-[#4A0404] text-white h-12 px-4 flex items-center justify-between">
        <button
          type="button"
          aria-label="Back to Home"
          onClick={() => (activePanel ? setActivePanel(null) : setActivePage('home'))}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-semibold tracking-wide">আমার অ্যাকাউন্ট</h1>
        <div className="w-10" />
      </div>

      {/* Golden VIP Member Card Section */}
      <div className="bg-[#F6F7F9] px-4 pt-4 pb-5">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F4E1A1] via-[#E1BE60] to-[#C89C32] p-5 shadow-md text-[#1F2421]">
          {/* Subtle Crown Emblem Watermark on Right */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            className="absolute -right-2 top-3 w-36 h-36 opacity-20 pointer-events-none"
          >
            <circle cx="60" cy="60" r="46" fill="none" stroke="#9B7315" strokeWidth="8" />
            <path d="M36 74 L42 46 L60 58 L78 46 L84 74 Z" fill="#9B7315" />
          </svg>

          {/* Top-Right Crimson Sign-In Bonus Ribbon */}
          <button
            type="button"
            disabled={claimingBonus}
            onClick={handleClaimSignInBonus}
            className="absolute top-0 right-0 bg-[#C92A37] hover:bg-[#B2222E] text-white text-xs font-semibold px-4 py-2 rounded-bl-2xl flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-60"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{claimingBonus ? 'চেক-ইন...' : 'সাইন ইন'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Avatar + VIP + Username + Join Date */}
          <div className="relative z-10 flex items-center gap-4">
            <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-white p-1 shadow shrink-0 flex items-center justify-center overflow-hidden">
              <svg viewBox="0 0 80 80" className="w-full h-full rounded-full bg-[#EFE7D6]">
                <circle cx="40" cy="30" r="15" fill="#C99E34" />
                <path d="M16 70 C18 52 62 52 64 70 Z" fill="#8B6914" />
              </svg>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#5F666D]/90 text-white text-xs font-semibold">
                <Award className="w-3.5 h-3.5 text-[#F6DC8C]" />
                <span>{vipLevel}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-bold text-[#1A1E1C] truncate">
                  {user.username}
                </span>
                <button
                  type="button"
                  aria-label="Copy Username and UID"
                  onClick={handleCopyUsername}
                  className="p-1 rounded hover:bg-black/10 text-[#1F2421] cursor-pointer"
                >
                  {copiedText ? (
                    <Check className="w-4 h-4 text-emerald-800" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <p className="text-xs font-medium text-[#3A3528]">
                যোগদান করেছেন: <span className="font-mono-tabular">{joinedDate}</span>
              </p>
            </div>
          </div>

          {/* Balance Row with Refresh */}
          <div className="relative z-10 mt-5 flex items-center justify-between">
            <div>
              <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#1A1E1C]">
                ৳ {wallet.balance.toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              aria-label="Refresh Balance"
              onClick={handleRefreshBalance}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-black/10 text-[#4F4A3B] cursor-pointer"
            >
              <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* 3 Metallic Gold Action Pills: জমা দিন / উত্তোলন / আমার কার্ড */}
          <div className="relative z-10 mt-4 grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setActivePage('deposit')}
              className="min-h-[40px] px-3 rounded-full bg-gradient-to-b from-[#FAF0C8] to-[#DFBF68] border border-[#C59D34] shadow-sm text-xs sm:text-sm font-semibold text-[#232018] hover:brightness-105 cursor-pointer whitespace-nowrap"
            >
              জমা দিন
            </button>
            <button
              type="button"
              onClick={() => setActivePage('withdraw')}
              className="min-h-[40px] px-3 rounded-full bg-gradient-to-b from-[#FAF0C8] to-[#DFBF68] border border-[#C59D34] shadow-sm text-xs sm:text-sm font-semibold text-[#232018] hover:brightness-105 cursor-pointer whitespace-nowrap"
            >
              উত্তোলন
            </button>
            <button
              type="button"
              onClick={() => setActivePanel('my_card')}
              className="min-h-[40px] px-3 rounded-full bg-gradient-to-b from-[#FAF0C8] to-[#DFBF68] border border-[#C59D34] shadow-sm text-xs sm:text-sm font-semibold text-[#232018] hover:brightness-105 cursor-pointer whitespace-nowrap"
            >
              আমার কার্ড
            </button>
          </div>
        </div>

        {bannerMsg && (
          <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
            <span>{bannerMsg}</span>
            <button
              type="button"
              onClick={() => setBannerMsg(null)}
              className="text-emerald-700 font-semibold cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Full-screen Bet History View */}
      {activePanel === 'bet_history' && (
        <BetHistoryView onBack={() => setActivePanel(null)} />
      )}

      {/* Full-screen Deposit Record View */}
      {activePanel === 'deposit_record' && (
        <TransactionRecordView mode="deposit" onBack={() => setActivePanel(null)} />
      )}

      {/* Full-screen Withdraw Record View */}
      {activePanel === 'withdraw_record' && (
        <TransactionRecordView mode="withdraw" onBack={() => setActivePanel(null)} />
      )}

      {/* Inline Card Preview Drawer */}
      {activePanel === 'my_card' && (
        <div className="bg-white border-t border-b border-[#E7EAEE] px-4 py-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#1F2421]">আমার কার্ড</h2>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              className="min-h-[36px] px-3 rounded-lg bg-[#F2F4F7] text-xs font-medium text-[#3C4247] hover:bg-[#E5E8EC] cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
          <div className="space-y-3 text-xs">
            <div className="p-4 rounded-xl bg-gradient-to-br from-[#F2DD97] via-[#DFBC5B] to-[#C99E34] text-[#1F2421] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold">BDKING99 VIP CARD</span>
                <span className="font-mono-tabular font-semibold">{vipLevel}</span>
              </div>
              <p className="font-mono-tabular text-base font-bold tracking-wider">{user.uid}</p>
              <div className="flex items-center justify-between pt-1">
                <span>{user.username}</span>
                <span className="font-mono-tabular font-bold">
                  ৳ {wallet.balance.toLocaleString()}
                </span>
              </div>
            </div>
            <p className="text-[#6B7278]">
              আপনার অ্যাকাউন্টের VIP ও ব্যালেন্স তথ্য কার্ড।
            </p>
          </div>
        </div>
      )}

      {/* White Member Center Section (সদস্য সেন্টার) */}
      <div className="bg-white px-4 py-6 flex-1">
        <div className="mb-5">
          <span className="inline-block px-3 py-1 rounded-full bg-[#E9ECEF] text-xs font-semibold text-[#495057]">
            সদস্য সেন্টার
          </span>
        </div>

        <div className="grid grid-cols-4 gap-x-2 gap-y-6">
          {menuItems.map((item) => {
            const Icon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="flex flex-col items-center text-center gap-2 group cursor-pointer focus-visible:outline-none"
              >
                <div className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#FBF3DC] border border-[#EBD69C]/70 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Icon className="w-6 h-6 text-[#C7922B]" />
                </div>
                <span className="text-xs leading-snug font-medium text-[#22262A] max-w-[82px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
