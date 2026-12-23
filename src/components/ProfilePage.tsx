import {
  Aperture,
  ArrowLeft,
  AtSign,
  Award,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Copy,
  FileSpreadsheet,
  Gift,
  HelpCircle,
  History,
  LogOut,
  MessageSquarePlus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Smartphone,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

type ProfilePanelId =
  | 'rewards'
  | 'bet_history'
  | 'profit_loss'
  | 'deposit_record'
  | 'withdraw_record'
  | 'tx_history'
  | 'my_account'
  | 'security'
  | 'missions'
  | 'rebate'
  | 'mail'
  | 'feedback'
  | 'download_app'
  | 'customer_service'
  | 'help_center'
  | 'my_card';

interface MemberMenuItem {
  id: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  action: () => void;
}

export function ProfilePage() {
  const {
    user,
    wallet,
    gameHistory,
    transactions,
    predictions,
    referrals,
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
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  if (!user || !wallet) {
    return null;
  }

  const joinedDate = new Date(user.createdAt).toISOString().slice(0, 10);
  const vipLevel =
    wallet.totalWagered >= 50000
      ? 'VIP ৫'
      : wallet.totalWagered >= 20000
        ? 'VIP ৪'
        : wallet.totalWagered >= 5000
          ? 'VIP ৩'
          : 'VIP ২';

  const depositRecords = transactions.filter((t) => t.type === 'deposit_demo');
  const withdrawRecords = transactions.filter((t) => t.type === 'withdraw_demo');
  const netProfitLoss = wallet.totalWon - wallet.totalWagered;
  const estRebate = Math.floor(wallet.totalWagered * 0.015);
  const mailCount = transactions.length + 1;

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

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setFeedbackSent(true);
    setFeedbackText('');
  };

  const menuItems: MemberMenuItem[] = [
    {
      id: 'rewards',
      label: 'আমার পুরস্কার',
      Icon: Award,
      badge: 1,
      action: () => setActivePanel('rewards'),
    },
    {
      id: 'bet_history',
      label: 'বাজির ইতিহাস',
      Icon: Aperture,
      action: () => setActivePanel('bet_history'),
    },
    {
      id: 'profit_loss',
      label: 'লাভ এবং লস',
      Icon: FileSpreadsheet,
      action: () => setActivePanel('profit_loss'),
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
    {
      id: 'tx_history',
      label: 'লেনদেনের ইতিহাস',
      Icon: History,
      action: () => setActivePanel('tx_history'),
    },
    {
      id: 'my_account',
      label: 'আমার অ্যাকাউন্ট',
      Icon: User,
      action: () => setActivePanel('my_account'),
    },
    {
      id: 'security',
      label: 'সুরক্ষা কেন্দ্র',
      Icon: Shield,
      action: () => setActivePanel('security'),
    },
    {
      id: 'invite',
      label: 'বন্ধুদের আমন্ত্রণ জানান',
      Icon: UserPlus,
      action: () => setActivePage('refer'),
    },
    {
      id: 'missions',
      label: 'মিশন',
      Icon: Gift,
      badge: 1,
      action: () => setActivePanel('missions'),
    },
    {
      id: 'rebate',
      label: 'রিবেট',
      Icon: RefreshCw,
      action: () => setActivePanel('rebate'),
    },
    {
      id: 'mail',
      label: 'মেইল',
      Icon: AtSign,
      badge: mailCount,
      action: () => setActivePanel('mail'),
    },
    {
      id: 'feedback',
      label: 'পরামর্শ',
      Icon: MessageSquarePlus,
      action: () => {
        setFeedbackSent(false);
        setActivePanel('feedback');
      },
    },
    {
      id: 'download_app',
      label: 'অ্যাপ ডাউনলোড করুন',
      Icon: Smartphone,
      action: () => setActivePanel('download_app'),
    },
    {
      id: 'customer_service',
      label: 'কাস্টমার সার্ভিস',
      Icon: HelpCircle,
      action: () => setActivePanel('customer_service'),
    },
    {
      id: 'help_center',
      label: 'সাহায্য কেন্দ্র',
      Icon: HelpCircle,
      action: () => setActivePanel('help_center'),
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
      action: () => logout(),
    },
  ];

  const renderPanelContent = () => {
    switch (activePanel) {
      case 'rewards':
        return (
          <div className="space-y-4">
            <p className="text-xs text-[#5B636A]">
              ডেইলি চেক-ইন বোনাস ও রেফারেল পুরস্কার সংগ্রহ করুন।
            </p>
            <div className="p-4 rounded-xl bg-[#FBF3DC] border border-[#E5CA7B] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#1F2421]">ডেইলি সাইন-ইন বোনাস</p>
                <p className="text-xs text-[#5A4A1F]">প্রতিবার ক্লিকে +৳ ১,০০০ বোনাস পান</p>
              </div>
              <button
                type="button"
                disabled={claimingBonus}
                onClick={handleClaimSignInBonus}
                className="min-h-[40px] px-4 rounded-full bg-[#C92A37] text-white text-xs font-semibold hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                {claimingBonus ? 'সংগ্রহ হচ্ছে...' : 'সংগ্রহ করুন'}
              </button>
            </div>
            {referrals.length > 0 && (
              <div className="text-xs text-[#2E3439]">
                মোট রেফারেল পুরস্কার: <strong>৳ {referrals.length * 1000}</strong>
              </div>
            )}
            <button
              type="button"
              onClick={() => setActivePage('support')}
              className="w-full min-h-[40px] rounded-xl bg-[#0E4D39] text-[#F6DC8C] text-xs font-semibold cursor-pointer hover:brightness-110"
            >
              সাপোর্ট সেন্টার খুলুন
            </button>
          </div>
        );

      case 'bet_history':
        return (
          <div className="space-y-4">
            <p className="text-xs text-[#5B636A]">
              ক্যাসিনো গেম ({gameHistory.length}) ও স্পোর্টস ({predictions.length}) এর ইতিহাস।
            </p>
            {gameHistory.length === 0 && predictions.length === 0 ? (
              <p className="text-sm text-[#6B7278] py-4 text-center">
                এখনো কোনো বাজির ইতিহাস নেই।
              </p>
            ) : (
              <div className="divide-y divide-[#ECEEF1] max-h-72 overflow-y-auto">
                {gameHistory.slice(0, 15).map((g) => (
                  <div key={g.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#1F2421]">{g.gameName}</p>
                      <p className="text-[#6B7278]">{g.outcomeSummary}</p>
                    </div>
                    <div className="text-right font-mono-tabular">
                      <p className="text-[#5B636A]">বাজি: {g.betAmount}</p>
                      <p className={g.payout > 0 ? 'text-emerald-700 font-bold' : 'text-[#6B7278]'}>
                        রিটার্ন: {g.payout}
                      </p>
                    </div>
                  </div>
                ))}
                {predictions.slice(0, 10).map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#1F2421]">{p.matchLabel}</p>
                      <p className="text-[#6B7278]">
                        পিক: {p.pickLabel} ({p.odds.toFixed(2)}x) · {p.status}
                      </p>
                    </div>
                    <div className="text-right font-mono-tabular">
                      <p className="text-[#5B636A]">স্টেক: {p.stake}</p>
                      <p className="text-[#1F2421] font-semibold">পেইআউট: {p.actualPayout}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'profit_loss':
        return (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#E6E9ED]">
              <p className="text-[#6B7278]">মোট বাজি (Wagered)</p>
              <p className="font-mono-tabular text-lg font-bold text-[#1F2421] mt-1">
                ৳ {wallet.totalWagered.toLocaleString()}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#E6E9ED]">
              <p className="text-[#6B7278]">মোট জয় (Won)</p>
              <p className="font-mono-tabular text-lg font-bold text-emerald-700 mt-1">
                ৳ {wallet.totalWon.toLocaleString()}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#E6E9ED]">
              <p className="text-[#6B7278]">মোট জমা</p>
              <p className="font-mono-tabular text-lg font-bold text-[#1F2421] mt-1">
                ৳ {wallet.totalDeposited.toLocaleString()}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#E6E9ED]">
              <p className="text-[#6B7278]">নেট লাভ / লস</p>
              <p
                className={`font-mono-tabular text-lg font-bold mt-1 ${
                  netProfitLoss >= 0 ? 'text-emerald-700' : 'text-[#C92A37]'
                }`}
              >
                {netProfitLoss >= 0 ? '+' : ''}
                {netProfitLoss.toLocaleString()}
              </p>
            </div>
          </div>
        );

      case 'deposit_record':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#5B636A]">জমার তালিকা</p>
              <button
                type="button"
                onClick={() => setActivePage('deposit')}
                className="text-xs font-semibold text-[#8B1A1A] hover:underline cursor-pointer"
              >
                নতুন জমা অনুরোধ →
              </button>
            </div>
            {depositRecords.length === 0 ? (
              <p className="text-sm text-[#6B7278] py-4 text-center">কোনো জমা রেকর্ড পাওয়া যায়নি।</p>
            ) : (
              <div className="divide-y divide-[#ECEEF1] max-h-64 overflow-y-auto">
                {depositRecords.map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-[#1F2421]">{tx.coinPackage}</p>
                      <p className="text-[#6B7278]">
                        {tx.channel} · {new Date(tx.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono-tabular font-bold text-emerald-700">
                        +{tx.amount.toLocaleString()}
                      </p>
                      <p className="capitalize text-[#5B636A]">{tx.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'withdraw_record':
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#5B636A]">উত্তোলন তালিকা</p>
              <button
                type="button"
                onClick={() => setActivePage('withdraw')}
                className="text-xs font-semibold text-[#8B1A1A] hover:underline cursor-pointer"
              >
                নতুন উত্তোলন অনুরোধ →
              </button>
            </div>
            {withdrawRecords.length === 0 ? (
              <p className="text-sm text-[#6B7278] py-4 text-center">
                কোনো উত্তোলন রেকর্ড পাওয়া যায়নি।
              </p>
            ) : (
              <div className="divide-y divide-[#ECEEF1] max-h-64 overflow-y-auto">
                {withdrawRecords.map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-[#1F2421]">{tx.channel}</p>
                      <p className="text-[#6B7278]">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono-tabular font-bold text-[#C92A37]">
                        -{tx.amount.toLocaleString()}
                      </p>
                      <p className="capitalize text-[#5B636A]">{tx.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'tx_history':
        return transactions.length === 0 ? (
          <p className="text-sm text-[#6B7278] py-4 text-center">কোনো লেনদেনের ইতিহাস নেই।</p>
        ) : (
          <div className="divide-y divide-[#ECEEF1] max-h-72 overflow-y-auto">
            {transactions.map((tx) => (
              <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-[#1F2421]">{tx.coinPackage}</p>
                  <p className="text-[#6B7278]">
                    {tx.channel} · {new Date(tx.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono-tabular font-bold text-[#1F2421]">
                    {tx.type === 'withdraw_demo' ? '-' : '+'}
                    {tx.amount.toLocaleString()}
                  </p>
                  <p className="capitalize text-[#5B636A]">{tx.status}</p>
                </div>
              </div>
            ))}
          </div>
        );

      case 'my_account':
        return (
          <dl className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between py-1.5 border-b border-[#ECEEF1]">
              <dt className="text-[#6B7278]">ইউজারনেম</dt>
              <dd className="font-semibold text-[#1F2421]">{user.username}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#ECEEF1]">
              <dt className="text-[#6B7278]">ইউনিক আইডি</dt>
              <dd className="font-mono-tabular font-semibold text-[#1F2421]">{user.uid}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#ECEEF1]">
              <dt className="text-[#6B7278]">{user.phone ? 'ফোন নাম্বার' : 'ইমেইল'}</dt>
              <dd className="font-mono-tabular text-[#1F2421]">{user.phone || user.email}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#ECEEF1]">
              <dt className="text-[#6B7278]">রেফারেল কোড</dt>
              <dd className="font-mono-tabular font-semibold text-[#8B6914]">
                {user.referralCode}
              </dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-[#6B7278]">যোগদান করেছেন</dt>
              <dd className="font-mono-tabular text-[#1F2421]">{joinedDate}</dd>
            </div>
          </dl>
        );

      case 'security':
        return (
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-emerald-900">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>পাসওয়ার্ড সার্ভার-সাইড scrypt এনক্রিপশন দ্বারা সুরক্ষিত।</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[#ECEEF1]">
              <span className="text-[#6B7278]">অ্যাকাউন্ট স্ট্যাটাস</span>
              <span className="font-semibold text-emerald-700 capitalize">{user.status}</span>
            </div>
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => setActivePage('admin')}
                className="w-full min-h-[42px] rounded-lg bg-[#4A0404] text-white text-xs font-semibold cursor-pointer"
              >
                অ্যাডমিন ড্যাশবোর্ড খুলুন
              </button>
            )}
          </div>
        );

      case 'missions':
        return (
          <div className="space-y-3 text-xs">
            {[
              {
                title: '১টি ক্যাসিনো গেম খেলুন',
                done: gameHistory.length > 0,
                reward: '+৳ ৫০০ মাইলফলক বোনাস',
              },
              {
                title: '১টি স্পোর্টস প্রেডিকশন দিন',
                done: predictions.length > 0,
                reward: 'লাইভ অডস আনলক',
              },
              {
                title: '১ জন বন্ধুকে আমন্ত্রণ জানান',
                done: referrals.length > 0,
                reward: '+৳ ১,০০০ রেফারেল বোনাস',
              },
            ].map((m) => (
              <div
                key={m.title}
                className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E6E9ED] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-[#1F2421]">{m.title}</p>
                  <p className="text-[#6B7278]">{m.reward}</p>
                </div>
                <span
                  className={`font-semibold ${m.done ? 'text-emerald-700' : 'text-[#B58C1F]'}`}
                >
                  {m.done ? 'সম্পন্ন' : 'চলমান'}
                </span>
              </div>
            ))}
          </div>
        );

      case 'rebate':
        return (
          <div className="space-y-3 text-xs">
            <p className="text-[#5B636A]">
              আপনার মোট গেমপ্লে ভলিউমের ওপর ১.৫% রিবেট হিসাব:
            </p>
            <div className="p-4 rounded-xl bg-[#FBF3DC] border border-[#E5CA7B] flex items-center justify-between">
              <span className="font-semibold text-[#1F2421]">আনুমানিক রিবেট</span>
              <span className="font-mono-tabular text-lg font-bold text-[#8B6914]">
                {estRebate.toLocaleString()} কয়েন
              </span>
            </div>
          </div>
        );

      case 'mail':
        return (
          <div className="space-y-2.5 text-xs max-h-64 overflow-y-auto">
            <div className="p-3 rounded-xl bg-[#FBF3DC]/60 border border-[#EAD59B]">
              <p className="font-semibold text-[#1F2421]">BDKING99-এ স্বাগতম!</p>
              <p className="text-[#5B636A] mt-0.5">
                আপনার অ্যাকাউন্ট ({user.uid}) সফলভাবে সক্রিয় হয়েছে।
              </p>
            </div>
            {transactions.slice(0, 6).map((tx) => (
              <div key={tx.id} className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E6E9ED]">
                <p className="font-semibold text-[#1F2421]">
                  {tx.coinPackage} ({tx.status})
                </p>
                <p className="text-[#6B7278] mt-0.5">{tx.adminNote || tx.channel}</p>
              </div>
            ))}
          </div>
        );

      case 'feedback':
        return (
          <form onSubmit={handleFeedbackSubmit} className="space-y-3">
            {feedbackSent && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>আপনার পরামর্শ জমা হয়েছে। ধন্যবাদ!</span>
              </div>
            )}
            <textarea
              rows={3}
              required
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="আপনার মতামত বা পরামর্শ লিখুন..."
              className="w-full p-3 rounded-xl bg-[#F7F8FA] border border-[#DCE0E6] text-sm text-[#1F2421] focus:outline-none focus:border-[#C99E34]"
            />
            <button
              type="submit"
              className="w-full min-h-[42px] rounded-lg bg-[#4A0404] text-white text-xs font-semibold cursor-pointer"
            >
              পরামর্শ পাঠান
            </button>
          </form>
        );

      case 'download_app':
        return (
          <div className="space-y-2 text-xs text-[#3C4247] leading-relaxed">
            <p className="font-semibold text-[#1F2421]">মোবাইলে BDKING99 শর্টকাট যুক্ত করুন:</p>
            <p>
              ব্রাউজার মেনু থেকে <strong>Add to Home Screen</strong> নির্বাচন করলে এটি ফুল-স্ক্রিন
              অ্যাপের মতো আপনার ফোনে সেভ হয়ে যাবে।
            </p>
          </div>
        );

      case 'customer_service':
        return (
          <div className="space-y-3 text-xs text-[#3C4247] leading-relaxed">
            <p className="font-semibold text-[#1F2421]">২৪/৭ সহায়তা কেন্দ্র</p>
            <p>
              যেকোনো সহায়তার জন্য সরাসরি টেলিগ্রামে যোগাযোগ করুন অথবা সাপোর্ট টিকেট জমা দিন।
            </p>
            <a
              href="https://t.me/bdking99X"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[40px] rounded-lg bg-[#229ED9] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:brightness-110 transition-all"
            >
              <span>টেলিগ্রাম: @bdking99X</span>
            </a>
            <button
              type="button"
              onClick={() => setActivePage('support')}
              className="w-full min-h-[40px] rounded-lg bg-[#4A0404] text-white text-xs font-semibold cursor-pointer"
            >
              সাপোর্ট সেন্টারে যান
            </button>
          </div>
        );

      case 'help_center':
        return (
          <div className="space-y-2 text-xs text-[#3C4247] leading-relaxed">
            <p className="font-semibold text-[#1F2421]">BDKING99 ব্যবহার নির্দেশিকা</p>
            <p>
              ১. ক্যাসিনো পেজে ৬টি গেম (Slots, Wheel, Dice, Card Match, Lucky Number, Mines)
              খেলতে পারবেন।
            </p>
            <p>২. স্পোর্টস পেজে ফুটবল ও ক্রিকেটের অডস দিয়ে প্রেডিকশন করতে পারবেন।</p>
          </div>
        );

      case 'my_card':
        return (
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
        );

      default:
        return null;
    }
  };

  const activePanelTitle: Record<ProfilePanelId, string> = {
    rewards: 'আমার পুরস্কার',
    bet_history: 'বাজির ইতিহাস',
    profit_loss: 'লাভ এবং লস',
    deposit_record: 'জমা রেকর্ড',
    withdraw_record: 'উত্তোলন রেকর্ড',
    tx_history: 'লেনদেনের ইতিহাস',
    my_account: 'আমার অ্যাকাউন্ট',
    security: 'সুরক্ষা কেন্দ্র',
    missions: 'মিশন',
    rebate: 'রিবেট',
    mail: 'মেইল',
    feedback: 'পরামর্শ',
    download_app: 'অ্যাপ ডাউনলোড করুন',
    customer_service: 'কাস্টমার সার্ভিস',
    help_center: 'সাহায্য কেন্দ্র',
    my_card: 'আমার কার্ড',
  };

  return (
    <div className="w-full max-w-4xl mx-auto min-h-[calc(100vh-3.5rem)] lg:min-h-0 lg:rounded-2xl overflow-hidden bg-white text-[#22262A] shadow-2xl lg:border lg:border-[#E2D4A6]/40 flex flex-col">
      {/* Top Deep Maroon Header Bar matching Screenshot */}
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
            <path
              d="M36 74 L42 46 L60 58 L78 46 L84 74 Z"
              fill="#9B7315"
            />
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
                  {copiedText ? <Check className="w-4 h-4 text-emerald-800" /> : <Copy className="w-4 h-4" />}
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

      {/* Inline Detail Drawer when any Member Center Icon is Selected */}
      {activePanel && (
        <div className="bg-white border-t border-b border-[#E7EAEE] px-4 py-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#1F2421]">{activePanelTitle[activePanel]}</h2>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              className="min-h-[36px] px-3 rounded-lg bg-[#F2F4F7] text-xs font-medium text-[#3C4247] hover:bg-[#E5E8EC] cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
          {renderPanelContent()}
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
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-[#EF233C] text-white font-mono-tabular text-[11px] font-bold flex items-center justify-center shadow">
                      {item.badge}
                    </span>
                  )}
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
