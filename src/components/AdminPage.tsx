import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Gamepad2,
  Gift,
  KeyRound,
  Lock,
  Phone,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type {
  AdminDashboardStats,
  AdminUserDetail,
  AdminUserRow,
  DemoTransaction,
  DepositAccountConfig,
  GameConfig,
  GameId,
  PredictionPick,
  ReferralRecord,
  SportMatch,
} from '../types';

type AdminTab =
  | 'users'
  | 'transactions'
  | 'payments'
  | 'overview'
  | 'games'
  | 'sports'
  | 'referrals';

export function AdminPage() {
  const { user, applySession, refreshCatalog, refreshAccount } = useAuth();

  const [adminStatus, setAdminStatus] = useState<{
    loading: boolean;
    envConfigured: boolean;
    claimed: boolean;
  }>({ loading: true, envConfigured: false, claimed: true });

  // Auth forms
  const [identifier, setIdentifier] = useState('BDKING_Admin');
  const [username, setUsername] = useState('BDKING_Admin');
  const [email, setEmail] = useState('admin@bdking99.com');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard data
  const [tab, setTab] = useState<AdminTab>('users');
  const [dataLoading, setDataLoading] = useState(false);
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [games, setGames] = useState<GameConfig[]>([]);
  const [transactions, setTransactions] = useState<DemoTransaction[]>([]);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [matches, setMatches] = useState<SportMatch[]>([]);
  const [depositAccounts, setDepositAccounts] = useState<DepositAccountConfig[]>([]);
  const [savingPaymentId, setSavingPaymentId] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<
    Record<string, { type: 'ok' | 'err'; text: string }>
  >({});
  const [txFilter, setTxFilter] = useState<'all' | 'pending'>('pending');
  const [userSearch, setUserSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');

  // Member ID Control Drawer state
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [memberDetail, setMemberDetail] = useState<AdminUserDetail | null>(null);
  const [memberLoading, setMemberLoading] = useState(false);
  const [memberBanner, setMemberBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Member control form fields
  const [coinDelta, setCoinDelta] = useState<string>('1000');
  const [exactBalance, setExactBalance] = useState<string>('');
  const [coinReason, setCoinReason] = useState<string>('অ্যাডমিন ব্যালেন্স আপডেট');
  const [newPassword, setNewPassword] = useState<string>('');
  const [actionBusy, setActionBusy] = useState(false);

  const [actionBanner, setActionBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadAdminStatus = useCallback(async () => {
    try {
      const s = await api.getAdminStatus();
      setAdminStatus({ loading: false, envConfigured: s.envConfigured, claimed: s.claimed });
    } catch {
      setAdminStatus({ loading: false, envConfigured: false, claimed: false });
    }
  }, []);

  const loadOverview = useCallback(async () => {
    setDataLoading(true);
    try {
      const res = await api.getAdminOverview();
      setStats(res.stats);
      setUsers(res.users);
      setGames(res.games);
      setTransactions(res.transactions);
      setReferrals(res.referrals);
      setMatches(res.matches);
      setDepositAccounts(res.depositAccounts || []);
    } catch (err) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'অ্যাডমিন তথ্য লোড করা যায়নি।',
      });
    } finally {
      setDataLoading(false);
    }
  }, []);

  const loadMemberDetail = useCallback(async (userId: string) => {
    setMemberLoading(true);
    try {
      const detail = await api.getAdminUserDetail(userId);
      setMemberDetail(detail);
      setExactBalance(String(detail.wallet.balance));
    } catch (err) {
      setMemberBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'মেম্বারের তথ্য লোড করা যায়নি।',
      });
    } finally {
      setMemberLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminStatus();
  }, [loadAdminStatus]);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadOverview();
    }
  }, [user, loadOverview]);

  const openMemberControl = (userId: string) => {
    setSelectedMemberId(userId);
    setMemberBanner(null);
    setNewPassword('');
    setCoinReason('অ্যাডমিন ব্যালেন্স আপডেট');
    void loadMemberDetail(userId);
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await api.claimAdmin({ username, email, password });
      await applySession(res.token, res.user, res.wallet);
      await loadAdminStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'অ্যাডমিন অ্যাকাউন্ট তৈরি করা যায়নি।');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await api.adminLogin({ identifier, password });
      await applySession(res.token, res.user, res.wallet);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'অ্যাডমিন লগইন ব্যর্থ হয়েছে।');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleReviewTx = async (txId: string, decision: 'approved' | 'rejected') => {
    setActionBanner(null);
    setMemberBanner(null);
    try {
      await api.adminReviewTransaction(
        txId,
        decision,
        decision === 'approved' ? 'অ্যাডমিন কর্তৃক অনুমোদিত' : 'অ্যাডমিন কর্তৃক বাতিল'
      );
      const msg =
        decision === 'approved'
          ? 'লেনদেন সফলভাবে অনুমোদন করা হয়েছে।'
          : 'লেনদেন বাতিল করা হয়েছে (প্রযোজ্য ক্ষেত্রে কয়েন ফেরত গেছে)।';
      setActionBanner({ type: 'ok', text: msg });
      setMemberBanner({ type: 'ok', text: msg });
      await loadOverview();
      if (selectedMemberId) await loadMemberDetail(selectedMemberId);
      await refreshAccount();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'লেনদেন আপডেট ব্যর্থ হয়েছে।';
      setActionBanner({ type: 'err', text: msg });
      setMemberBanner({ type: 'err', text: msg });
    }
  };

  const handleToggleUserStatus = async (targetUserId: string, nextStatus: 'active' | 'suspended') => {
    setActionBanner(null);
    setMemberBanner(null);
    setActionBusy(true);
    try {
      await api.adminUpdateUserStatus(targetUserId, nextStatus);
      const msg =
        nextStatus === 'active'
          ? 'মেম্বার আইডি সক্রিয় করা হয়েছে।'
          : 'মেম্বার আইডি স্থগিত (Suspended) করা হয়েছে।';
      setActionBanner({ type: 'ok', text: msg });
      setMemberBanner({ type: 'ok', text: msg });
      await loadOverview();
      if (selectedMemberId === targetUserId) await loadMemberDetail(targetUserId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।';
      setActionBanner({ type: 'err', text: msg });
      setMemberBanner({ type: 'err', text: msg });
    } finally {
      setActionBusy(false);
    }
  };

  const handleAdjustCoins = async (deltaValue: number) => {
    if (!selectedMemberId) return;
    if (!Number.isInteger(deltaValue) || deltaValue === 0) {
      setMemberBanner({ type: 'err', text: 'সঠিক পূর্ণসংখ্যা কয়েন পরিমাণ লিখুন।' });
      return;
    }
    setMemberBanner(null);
    setActionBusy(true);
    try {
      await api.adminAdjustUserCoins(selectedMemberId, deltaValue, coinReason);
      const msg = `ব্যালেন্স ${deltaValue > 0 ? '+' : ''}${deltaValue.toLocaleString()} কয়েন পরিবর্তন হয়েছে।`;
      setMemberBanner({ type: 'ok', text: msg });
      setActionBanner({ type: 'ok', text: msg });
      await loadOverview();
      await loadMemberDetail(selectedMemberId);
      await refreshAccount();
    } catch (err) {
      setMemberBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'ব্যালেন্স পরিবর্তন ব্যর্থ হয়েছে।',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSetExactBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) return;
    const target = Math.floor(Number(exactBalance));
    if (Number.isNaN(target) || target < 0) {
      setMemberBanner({ type: 'err', text: '০ বা তার বেশি পূর্ণসংখ্যা ব্যালেন্স লিখুন।' });
      return;
    }
    setMemberBanner(null);
    setActionBusy(true);
    try {
      await api.adminSetUserBalance(selectedMemberId, target, coinReason);
      const msg = `মেম্বারের ব্যালেন্স ৳ ${target.toLocaleString()} সেট করা হয়েছে।`;
      setMemberBanner({ type: 'ok', text: msg });
      setActionBanner({ type: 'ok', text: msg });
      await loadOverview();
      await loadMemberDetail(selectedMemberId);
      await refreshAccount();
    } catch (err) {
      setMemberBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'ব্যালেন্স সেট করা যায়নি।',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetMemberPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) return;
    if (newPassword.trim().length < 6) {
      setMemberBanner({ type: 'err', text: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }
    setMemberBanner(null);
    setActionBusy(true);
    try {
      await api.adminResetUserPassword(selectedMemberId, newPassword.trim());
      setNewPassword('');
      setMemberBanner({ type: 'ok', text: 'মেম্বারের পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।' });
    } catch (err) {
      setMemberBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'পাসওয়ার্ড পরিবর্তন করা যায়নি।',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleRemoveMemberWallet = async (walletId: string) => {
    if (!selectedMemberId) return;
    setMemberBanner(null);
    setActionBusy(true);
    try {
      await api.adminRemoveBoundWallet(walletId);
      setMemberBanner({ type: 'ok', text: 'মেম্বারের E-wallet নাম্বারটি মুছে ফেলা হয়েছে।' });
      await loadMemberDetail(selectedMemberId);
    } catch (err) {
      setMemberBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'ওয়ালেট নাম্বার মুছতে সমস্যা হয়েছে।',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveDepositAccount = async (acc: DepositAccountConfig) => {
    setActionBanner(null);
    setSavingPaymentId(acc.id);
    setPaymentStatus((prev) => {
      const next = { ...prev };
      delete next[acc.id];
      return next;
    });
    try {
      const res = await api.adminUpdateDepositAccount({
        id: acc.id,
        accountNumber: acc.accountNumber,
        accountType: acc.accountType,
        enabled: acc.enabled,
      });
      setDepositAccounts(res.accounts);
      const okMsg = `${acc.label} নাম্বার (${acc.accountNumber}) সফলভাবে সেভ হয়েছে!`;
      setActionBanner({ type: 'ok', text: okMsg });
      setPaymentStatus((prev) => ({ ...prev, [acc.id]: { type: 'ok', text: 'সেভ হয়েছে!' } }));
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'নাম্বার সেভ করা যায়নি।';
      setActionBanner({ type: 'err', text: errMsg });
      setPaymentStatus((prev) => ({ ...prev, [acc.id]: { type: 'err', text: errMsg } }));
    } finally {
      setSavingPaymentId(null);
    }
  };

  const handleToggleGame = async (game: GameConfig) => {
    setActionBanner(null);
    try {
      await api.adminUpdateGame(game.id, { enabled: !game.enabled });
      setActionBanner({
        type: 'ok',
        text: `${game.name} এখন ${!game.enabled ? 'চালু' : 'বন্ধ'} করা হয়েছে।`,
      });
      await loadOverview();
      await refreshCatalog();
    } catch (err) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'গেম আপডেট ব্যর্থ হয়েছে।',
      });
    }
  };

  const handleUpdateBetLimits = async (gameId: GameId, minBet: number, maxBet: number) => {
    setActionBanner(null);
    try {
      await api.adminUpdateGame(gameId, { minBet, maxBet });
      setActionBanner({ type: 'ok', text: 'গেম লিমিট আপডেট হয়েছে।' });
      await loadOverview();
      await refreshCatalog();
    } catch (err) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'লিমিট আপডেট ব্যর্থ হয়েছে।',
      });
    }
  };

  const handleSettleMatch = async (matchId: string, result: PredictionPick) => {
    setActionBanner(null);
    try {
      const res = await api.adminSettleMatch(matchId, result);
      setActionBanner({
        type: 'ok',
        text: `ম্যাচ সেটেল হয়েছে (${result.toUpperCase()})। মোট ${res.settledCount}টি স্লিপ আপডেট হয়েছে।`,
      });
      await loadOverview();
      await refreshCatalog();
      await refreshAccount();
    } catch (err) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'ম্যাচ সেটেল ব্যর্থ হয়েছে।',
      });
    }
  };

  // Gate: Non-admin view
  if (user?.role !== 'admin') {
    if (adminStatus.loading) {
      return (
        <div className="max-w-md mx-auto rounded-2xl bg-[#0D1411] border border-emerald-900/45 p-8 text-center text-sm text-[#95A79E]">
          অ্যাডমিন নিরাপত্তা যাচাই করা হচ্ছে...
        </div>
      );
    }

    const showFirstRunClaim = !adminStatus.envConfigured && !adminStatus.claimed;

    return (
      <div className="max-w-md mx-auto rounded-2xl bg-[#0D1411] border border-[#D4AF37]/30 p-6 md:p-8 space-y-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0E4D39] border border-[#D4AF37]/40 flex items-center justify-center">
            <Lock className="w-5 h-5 text-[#F6DC8C]" />
          </div>
          <div>
            <p className="text-xs text-[#D4AF37] font-medium">BDKING99 অ্যাডমিন সিস্টেম</p>
            <h1 className="font-sans text-xl font-bold text-[#F5F2EA]">
              {showFirstRunClaim ? 'প্রথমবার অ্যাডমিন অ্যাকাউন্ট তৈরি' : 'অ্যাডমিন লগইন'}
            </h1>
          </div>
        </div>

        <p className="text-xs text-[#B9C4BE] leading-relaxed">
          {showFirstRunClaim
            ? 'এই সাইটের প্রধান অ্যাডমিন অ্যাকাউন্ট তৈরি করুন। এটি তৈরি হয়ে গেলে প্রতিটি মেম্বারের আইডি, ব্যালেন্স ও লেনদেন নিয়ন্ত্রণ করতে পারবেন।'
            : adminStatus.envConfigured
              ? 'অ্যাডমিন প্যানেল আনলক করতে সার্ভারের ADMIN_PASSCODE দিন।'
              : 'আপনার অ্যাডমিন ইউজারনেম বা ইমেইল এবং পাসওয়ার্ড দিয়ে লগইন করুন।'}
        </p>

        {authError && (
          <div className="p-3 rounded-lg bg-red-950/60 border border-red-700/50 text-xs text-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        {showFirstRunClaim ? (
          <form onSubmit={handleClaimAdmin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#B9C4BE] mb-1">
                অ্যাডমিন ইউজারনেম
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#B9C4BE] mb-1">
                অ্যাডমিন ইমেইল
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#B9C4BE] mb-1">
                পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="শক্তিশালী পাসওয়ার্ড লিখুন"
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA]"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[46px] rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {authLoading ? 'তৈরি হচ্ছে...' : 'অ্যাডমিন প্যানেল তৈরি করুন'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminLogin} className="space-y-4">
            {!adminStatus.envConfigured && (
              <div>
                <label className="block text-xs font-medium text-[#B9C4BE] mb-1">
                  অ্যাডমিন ইউজারনেম বা ইমেইল
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA]"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#B9C4BE] mb-1">
                {adminStatus.envConfigured ? 'অ্যাডমিন পাসকোড' : 'অ্যাডমিন পাসওয়ার্ড'}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#070A09] border border-emerald-900/60 text-sm text-[#F5F2EA]"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[46px] rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {authLoading ? 'যাচাই হচ্ছে...' : 'অ্যাডমিন প্যানেল খুলুন'}
            </button>
          </form>
        )}
      </div>
    );
  }

  const pendingCount = transactions.filter((t) => t.status === 'pending').length;
  const filteredTx =
    txFilter === 'pending' ? transactions.filter((t) => t.status === 'pending') : transactions;

  const filteredUsers = users.filter(({ user: u }) => {
    const matchesSearch =
      u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.phone && u.phone.toLowerCase().includes(userSearch.toLowerCase())) ||
      (u.email && u.email.toLowerCase().includes(userSearch.toLowerCase())) ||
      u.uid.toLowerCase().includes(userSearch.toLowerCase());
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-4 sm:space-y-6 pb-24 lg:pb-8">
      {/* Top Admin Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0B1713] via-[#0E241C] to-[#0B1713] border border-[#D4AF37]/30 p-3.5 md:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-[#D4AF37] font-medium mb-0.5">
            সদস্য, লেনদেন ও গেম নিয়ন্ত্রণ কেন্দ্র
          </p>
          <h1 className="font-sans text-lg sm:text-2xl md:text-3xl font-bold text-[#F5F2EA]">
            BDKING99 অ্যাডমিন প্যানেল
          </h1>
        </div>
        <button
          type="button"
          disabled={dataLoading}
          onClick={() => void loadOverview()}
          className="min-h-[38px] px-3.5 rounded-xl bg-[#0E4D39] border border-[#D4AF37]/40 text-xs font-semibold text-[#F6DC8C] flex items-center gap-1.5 hover:bg-[#136148] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* Quick Summary Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-[#0D1411] border border-emerald-900/45 flex items-center justify-between">
            <div>
              <p className="text-xs text-[#8FA097]">মোট মেম্বার</p>
              <p className="font-mono-tabular text-xl font-bold text-[#F6DC8C]">
                {stats.totalUsers}
              </p>
            </div>
            <Users className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div className="p-4 rounded-xl bg-[#0D1411] border border-emerald-900/45 flex items-center justify-between">
            <div>
              <p className="text-xs text-[#8FA097]">সক্রিয় আইডি</p>
              <p className="font-mono-tabular text-xl font-bold text-emerald-400">
                {stats.activeUsers}
              </p>
            </div>
            <UserCheck className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="p-4 rounded-xl bg-[#0D1411] border border-emerald-900/45 flex items-center justify-between">
            <div>
              <p className="text-xs text-[#8FA097]">মোট ব্যালেন্স</p>
              <p className="font-mono-tabular text-xl font-bold text-[#F6DC8C]">
                ৳ {stats.totalCoinsInCirculation.toLocaleString()}
              </p>
            </div>
            <Coins className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <button
            type="button"
            onClick={() => setTab('transactions')}
            className="p-4 rounded-xl bg-[#0D1411] border border-emerald-900/45 hover:border-[#D4AF37]/50 flex items-center justify-between text-left cursor-pointer transition-colors"
          >
            <div>
              <p className="text-xs text-[#8FA097]">অপেক্ষমান অনুরোধ</p>
              <p className="font-mono-tabular text-xl font-bold text-amber-300">
                {pendingCount}
              </p>
            </div>
            <Wallet className="w-5 h-5 text-amber-300" />
          </button>
        </div>
      )}

      {actionBanner && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs md:text-sm ${
            actionBanner.type === 'ok'
              ? 'bg-emerald-950/70 border-emerald-600/50 text-emerald-200'
              : 'bg-red-950/60 border-red-700/50 text-red-200'
          }`}
        >
          {actionBanner.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{actionBanner.text}</span>
        </div>
      )}

      {/* Navigation Tabs (All visible on mobile without sideways scroll) */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-2">
        {[
          { id: 'payments' as AdminTab, label: 'বিকাশ / নগদ নাম্বার' },
          { id: 'users' as AdminTab, label: `মেম্বার নিয়ন্ত্রণ (${users.length})` },
          { id: 'transactions' as AdminTab, label: `জমা ও উত্তোলন (${pendingCount})` },
          { id: 'games' as AdminTab, label: 'গেম সেটিংস' },
          { id: 'sports' as AdminTab, label: 'স্পোর্টস সেটেলমেন্ট' },
          { id: 'overview' as AdminTab, label: 'পরিসংখ্যান' },
          { id: 'referrals' as AdminTab, label: `রেফারেল (${referrals.length})` },
        ].map((item, idx, arr) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold text-center border cursor-pointer transition-colors ${
              idx === arr.length - 1 ? 'col-span-2 sm:col-span-1' : ''
            } ${
              tab === item.id
                ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                : 'bg-[#0D1411] border-emerald-900/50 text-[#B9C4BE] hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* 1. Member ID Control Tab */}
      {tab === 'users' && (
        <section className="rounded-2xl bg-[#0D1411] border border-emerald-900/45 p-4 md:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="font-sans text-lg font-bold text-[#F5F2EA]">
                সব মেম্বারের আইডি ও ব্যালেন্স নিয়ন্ত্রণ
              </h2>
              <p className="text-xs text-[#8FA097]">
                যেকোনো মেম্বারের পাশে &ldquo;আইডি নিয়ন্ত্রণ&rdquo; বাটনে ক্লিক করে ব্যালেন্স, পাসওয়ার্ড, E-wallet ও স্ট্যাটাস নিয়ন্ত্রণ করুন
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-4 h-4 text-[#7E9087] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="আইডি, নাম বা নাম্বার খুঁজুন..."
                  className="w-full sm:w-64 min-h-[40px] pl-9 pr-3 rounded-xl bg-[#080D0B] border border-emerald-900/50 text-xs text-[#F5F2EA]"
                />
              </div>

              <div className="flex rounded-xl bg-[#080D0B] border border-emerald-950 p-1">
                {[
                  { id: 'all' as const, label: 'সব' },
                  { id: 'active' as const, label: 'সক্রিয়' },
                  { id: 'suspended' as const, label: 'স্থগিত' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      statusFilter === f.id
                        ? 'bg-[#0E4D39] text-[#F6DC8C]'
                        : 'text-[#8FA097] hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <p className="text-sm text-[#8FA097] py-10 text-center">
              কোনো মেম্বার আইডি পাওয়া যায়নি।
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredUsers.map(({ user: u, wallet: w }) => (
                <div
                  key={u.id}
                  className="rounded-xl bg-[#080D0B] border border-emerald-900/50 hover:border-[#D4AF37]/40 p-4 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#F5F2EA] truncate">
                          {u.username}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#13261E] border border-emerald-800/50 font-mono-tabular text-[11px] text-[#F6DC8C]">
                          {u.uid}
                        </span>
                        {u.role === 'admin' && (
                          <span className="px-2 py-0.5 rounded bg-[#D4AF37]/20 text-[#F6DC8C] text-[10px] font-bold">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#8FA097] mt-1 flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-[#D4AF37]" />
                        <span>{u.phone || u.email || 'তথ্য নেই'}</span>
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono-tabular text-base font-bold text-[#F6DC8C]">
                        ৳ {w.balance.toLocaleString()}
                      </p>
                      <span
                        className={`inline-block text-[11px] font-semibold ${
                          u.status === 'active' ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {u.status === 'active' ? '● সক্রিয়' : '● স্থগিত'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-950/80">
                    <span className="text-[11px] text-[#7E9087]">
                      রেফার: {u.referralCode}
                    </span>
                    <div className="flex items-center gap-2">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleUserStatus(
                              u.id,
                              u.status === 'active' ? 'suspended' : 'active'
                            )
                          }
                          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                            u.status === 'active'
                              ? 'bg-red-950/40 border-red-800/50 text-red-300 hover:bg-red-900/50'
                              : 'bg-emerald-950/60 border-emerald-700/50 text-emerald-300 hover:bg-emerald-900/50'
                          }`}
                        >
                          {u.status === 'active' ? 'স্থগিত করুন' : 'সক্রিয় করুন'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openMemberControl(u.id)}
                        className="min-h-[34px] px-3.5 rounded-lg bg-gold-metallic text-[#070A09] text-xs font-bold flex items-center gap-1.5 hover:brightness-110 cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        আইডি নিয়ন্ত্রণ
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 2. Deposit & Withdraw Management */}
      {tab === 'transactions' && (
        <section className="rounded-2xl bg-[#0D1411] border border-emerald-900/45 p-4 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-lg font-bold text-[#F5F2EA]">
              জমা ও উত্তোলন অনুরোধ তালিকা
            </h2>
            <div className="flex gap-1 p-1 rounded-xl bg-[#080D0B] border border-emerald-950">
              <button
                type="button"
                onClick={() => setTxFilter('pending')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  txFilter === 'pending' ? 'bg-[#0E4D39] text-[#F6DC8C]' : 'text-[#95A79E]'
                }`}
              >
                অপেক্ষমান ({pendingCount})
              </button>
              <button
                type="button"
                onClick={() => setTxFilter('all')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  txFilter === 'all' ? 'bg-[#0E4D39] text-[#F6DC8C]' : 'text-[#95A79E]'
                }`}
              >
                সব লেনদেন
              </button>
            </div>
          </div>

          {filteredTx.length === 0 ? (
            <p className="text-sm text-[#8FA097] py-8 text-center">
              কোনো লেনদেন পাওয়া যায়নি।
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-emerald-950 text-xs text-[#8FA097]">
                    <th className="py-2.5 pr-4 font-medium">মেম্বার</th>
                    <th className="py-2.5 pr-4 font-medium">ধরন ও মাধ্যম</th>
                    <th className="py-2.5 pr-4 font-medium text-right">পরিমাণ</th>
                    <th className="py-2.5 pr-4 font-medium">অবস্থা</th>
                    <th className="py-2.5 font-medium text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-950/70">
                  {filteredTx.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => openMemberControl(tx.userId)}
                          className="text-left hover:underline cursor-pointer"
                        >
                          <p className="font-medium text-[#F5F2EA]">{tx.username}</p>
                          <p className="font-mono-tabular text-xs text-[#D4AF37]">{tx.userUid}</p>
                        </button>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#C4D0C9]">
                        <p className="font-semibold">
                          {tx.type === 'deposit_demo'
                            ? 'জমা অনুরোধ'
                            : tx.type === 'withdraw_demo'
                              ? 'উত্তোলন অনুরোধ'
                              : tx.type === 'referral_bonus'
                                ? 'রেফারেল বোনাস'
                                : 'অ্যাডমিন সমন্বয়'}
                        </p>
                        <p className="text-[#7E9087]">{tx.channel}</p>
                        {tx.note && (
                          <p className="text-[11px] text-[#F6DC8C] mt-0.5 tabular-nums">{tx.note}</p>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono-tabular font-semibold text-[#F6DC8C]">
                        ৳ {tx.amount.toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold">
                        <span
                          className={
                            tx.status === 'approved'
                              ? 'text-emerald-400'
                              : tx.status === 'rejected'
                                ? 'text-red-400'
                                : 'text-amber-300'
                          }
                        >
                          {tx.status === 'approved'
                            ? 'অনুমোদিত'
                            : tx.status === 'rejected'
                              ? 'বাতিল'
                              : 'অপেক্ষমান'}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {tx.status === 'pending' ? (
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => void handleReviewTx(tx.id, 'approved')}
                              className="min-h-[34px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              অনুমোদন
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleReviewTx(tx.id, 'rejected')}
                              className="min-h-[34px] px-3 rounded-lg bg-red-900/80 hover:bg-red-800 text-red-100 text-xs font-semibold cursor-pointer"
                            >
                              বাতিল
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-[#5F7068]">সম্পন্ন</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* 2B. Payment Numbers Settings (Bkash / Nagad) */}
      {tab === 'payments' && (
        <section className="rounded-2xl bg-[#0D1411] border border-emerald-900/45 p-4 md:p-6 space-y-4">
          <div>
            <h2 className="font-sans text-lg font-bold text-[#F5F2EA]">
              জমা নেওয়ার বিকাশ ও নগদ নাম্বার সেটিংস
            </h2>
            <p className="text-xs text-[#8FA097] mt-0.5">
              এখানে আপনার নিজের Bkash এবং Nagad নাম্বার বসিয়ে সেভ করুন — মেম্বাররা &ldquo;জমা দিন&rdquo;
              থেকে &ldquo;পরবর্তী&rdquo; বাটনে চাপ দিলে এই নাম্বারগুলো দেখতে পাবে।
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {depositAccounts.map((acc) => (
              <div
                key={acc.id}
                className="rounded-xl bg-[#080D0B] border border-emerald-900/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mb-1 ${
                        acc.provider === 'Bkash'
                          ? 'bg-pink-950/70 text-pink-300 border border-pink-800/50'
                          : 'bg-orange-950/70 text-orange-300 border border-orange-800/50'
                      }`}
                    >
                      {acc.provider}
                    </span>
                    <h3 className="font-sans text-sm font-bold text-[#F5F2EA]">{acc.label}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setDepositAccounts((prev) =>
                        prev.map((item) =>
                          item.id === acc.id ? { ...item, enabled: !item.enabled } : item
                        )
                      )
                    }
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      acc.enabled
                        ? 'bg-emerald-800/80 text-emerald-100'
                        : 'bg-red-950/60 text-red-300'
                    }`}
                  >
                    {acc.enabled ? 'চালু' : 'বন্ধ'}
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-[#8FA097] mb-1">
                    {acc.provider} নাম্বার (১১ সংখ্যা)
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={acc.accountNumber}
                    onChange={(e) =>
                      setDepositAccounts((prev) =>
                        prev.map((item) =>
                          item.id === acc.id ? { ...item, accountNumber: e.target.value } : item
                        )
                      )
                    }
                    placeholder="01XXXXXXXXX"
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#0D1411] border border-emerald-900/60 text-sm font-mono-tabular font-bold text-[#F6DC8C] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-[#8FA097] mb-1">
                    অ্যাকাউন্টের ধরন (যেমন Send Money / Cash Out)
                  </label>
                  <input
                    type="text"
                    value={acc.accountType}
                    onChange={(e) =>
                      setDepositAccounts((prev) =>
                        prev.map((item) =>
                          item.id === acc.id ? { ...item, accountType: e.target.value } : item
                        )
                      )
                    }
                    className="w-full min-h-[38px] px-3 rounded-lg bg-[#0D1411] border border-emerald-900/60 text-xs text-[#F5F2EA] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <button
                  type="button"
                  disabled={savingPaymentId === acc.id}
                  onClick={() => void handleSaveDepositAccount(acc)}
                  className="w-full min-h-[40px] rounded-lg bg-gold-metallic text-[#070A09] font-bold text-xs hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  {savingPaymentId === acc.id ? 'সেভ হচ্ছে...' : 'নাম্বার সেভ করুন'}
                </button>
                {paymentStatus[acc.id] && (
                  <p
                    className={`text-xs font-semibold text-center ${
                      paymentStatus[acc.id].type === 'ok' ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {paymentStatus[acc.id].text}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Full Statistics */}
      {tab === 'overview' && stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'মোট অ্যাকাউন্ট', value: stats.totalUsers, Icon: Users },
            { label: 'সক্রিয় মেম্বার', value: stats.activeUsers, Icon: ShieldCheck },
            {
              label: 'মোট প্রচলিত কয়েন',
              value: `৳ ${stats.totalCoinsInCirculation.toLocaleString()}`,
              Icon: Coins,
            },
            { label: 'মোট ক্যাসিনো রাউন্ড', value: stats.totalGamesPlayed, Icon: Gamepad2 },
            { label: 'স্পোর্টস প্রেডিকশন', value: stats.totalPredictions, Icon: Trophy },
            { label: 'অপেক্ষমান জমা', value: stats.pendingDeposits, Icon: RefreshCw },
            { label: 'অপেক্ষমান উত্তোলন', value: stats.pendingWithdrawals, Icon: RefreshCw },
            {
              label: 'রেফারেল বোনাস কয়েন',
              value: `৳ ${stats.totalReferralBonuses.toLocaleString()}`,
              Icon: Gift,
            },
          ].map(({ label, value, Icon }) => (
            <div
              key={label}
              className="p-5 rounded-xl bg-[#0D1411] border border-emerald-900/45 flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-xs text-[#8FA097] mb-1">{label}</p>
                <p className="font-mono-tabular text-2xl font-bold text-[#F6DC8C]">{value}</p>
              </div>
              <Icon className="w-5 h-5 text-[#D4AF37]/80 shrink-0" />
            </div>
          ))}
        </div>
      )}

      {/* 4. Game Settings */}
      {tab === 'games' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {games.map((g) => (
            <div
              key={g.id}
              className="rounded-xl bg-[#0D1411] border border-emerald-900/45 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-sans text-base font-semibold text-[#F5F2EA]">{g.name}</h3>
                  <p className="text-xs text-[#8FA097]">
                    {g.category} · সর্বোচ্চ {g.maxMultiplier}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleGame(g)}
                  className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    g.enabled
                      ? 'bg-emerald-800/80 text-emerald-100'
                      : 'bg-amber-900/70 text-amber-200'
                  }`}
                >
                  {g.enabled ? 'চালু আছে' : 'বন্ধ আছে'}
                </button>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="text-[#95A79E]">
                  সর্বনিম্ন: <strong className="font-mono-tabular text-[#F5F2EA]">{g.minBet}</strong>
                </span>
                <span className="text-[#95A79E]">
                  সর্বোচ্চ: <strong className="font-mono-tabular text-[#F5F2EA]">{g.maxBet}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void handleUpdateBetLimits(g.id, 10, g.maxBet === 5000 ? 10000 : 5000)}
                  className="ml-auto text-[#D4AF37] hover:underline cursor-pointer"
                >
                  সর্বোচ্চ সীমা পরিবর্তন ({g.maxBet === 5000 ? '১০,০০০' : '৫,০০০'})
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* 5. Sports Settlement */}
      {tab === 'sports' && (
        <section className="rounded-2xl bg-[#0D1411] border border-emerald-900/45 p-5 md:p-6 space-y-4">
          <h2 className="font-sans text-lg font-bold text-[#F5F2EA]">স্পোর্টস ম্যাচ ফলাফল সেটেলমেন্ট</h2>
          <div className="divide-y divide-emerald-950">
            {matches.map((m) => (
              <div
                key={m.id}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-medium text-[#F5F2EA]">
                    {m.homeTeam} vs {m.awayTeam}
                  </p>
                  <p className="text-xs text-[#8FA097]">
                    {m.sport.toUpperCase()} · {m.league} · অবস্থা: {m.status}
                  </p>
                </div>
                {m.status === 'settled' ? (
                  <span className="text-xs font-mono-tabular text-emerald-400">
                    সেটেল সম্পন্ন ({m.result?.toUpperCase()})
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSettleMatch(m.id, 'home')}
                      className="min-h-[36px] px-3 rounded-md bg-[#0E4D39] text-[#F6DC8C] text-xs font-medium cursor-pointer"
                    >
                      {m.homeTeam} জয়ী
                    </button>
                    {m.odds.draw && (
                      <button
                        type="button"
                        onClick={() => void handleSettleMatch(m.id, 'draw')}
                        className="min-h-[36px] px-3 rounded-md bg-[#14201B] text-[#C4D0C9] text-xs font-medium cursor-pointer"
                      >
                        ড্র
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleSettleMatch(m.id, 'away')}
                      className="min-h-[36px] px-3 rounded-md bg-[#0E4D39] text-[#F6DC8C] text-xs font-medium cursor-pointer"
                    >
                      {m.awayTeam} জয়ী
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. Referrals */}
      {tab === 'referrals' && (
        <section className="rounded-2xl bg-[#0D1411] border border-emerald-900/45 p-5 md:p-6">
          <h2 className="font-sans text-lg font-bold text-[#F5F2EA] mb-4">রেফারেল তালিকা</h2>
          {referrals.length === 0 ? (
            <p className="text-sm text-[#8FA097] py-8 text-center">কোনো রেফারেল রেকর্ড নেই।</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-emerald-950 text-xs text-[#8FA097]">
                    <th className="py-2.5 pr-4 font-medium">রেফারার</th>
                    <th className="py-2.5 pr-4 font-medium">আমন্ত্রিত মেম্বার</th>
                    <th className="py-2.5 pr-4 font-medium text-right">বোনাস কয়েন</th>
                    <th className="py-2.5 font-medium text-right">তারিখ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-950/70">
                  {referrals.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4 font-medium text-[#F5F2EA]">{r.referrerUsername}</td>
                      <td className="py-3 pr-4 text-[#C4D0C9]">{r.referredUsername}</td>
                      <td className="py-3 pr-4 text-right font-mono-tabular text-emerald-400">
                        +{r.bonusCoins.toLocaleString()}
                      </td>
                      <td className="py-3 text-right font-mono-tabular text-xs text-[#7E9087]">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Member ID Control Modal / Drawer */}
      {selectedMemberId && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedMemberId(null)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[92vh] bg-[#0B1310] border border-[#D4AF37]/40 rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#0E241C] border-b border-emerald-900/60 px-5 py-3.5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <Settings2 className="w-5 h-5 text-[#D4AF37]" />
                <div>
                  <h3 className="font-sans text-base font-bold text-[#F5F2EA]">
                    মেম্বার আইডি কন্ট্রোল
                  </h3>
                  {memberDetail && (
                    <p className="text-xs text-[#D4AF37]">
                      {memberDetail.user.username} · {memberDetail.user.uid}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMemberId(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 md:p-5 overflow-y-auto flex-1 space-y-5">
              {memberLoading || !memberDetail ? (
                <div className="py-12 text-center text-sm text-[#8FA097]">
                  মেম্বারের সম্পূর্ণ তথ্য লোড হচ্ছে...
                </div>
              ) : (
                <>
                  {memberBanner && (
                    <div
                      className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-medium ${
                        memberBanner.type === 'ok'
                          ? 'bg-emerald-950/80 border-emerald-600/60 text-emerald-200'
                          : 'bg-red-950/70 border-red-700/60 text-red-200'
                      }`}
                    >
                      {memberBanner.type === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                      )}
                      <span>{memberBanner.text}</span>
                    </div>
                  )}

                  {/* Member Profile & Wallet Summary */}
                  <div className="rounded-xl bg-[#080D0B] border border-emerald-900/50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#F5F2EA]">
                          {memberDetail.user.username}{' '}
                          <span className="font-mono-tabular text-xs text-[#D4AF37]">
                            ({memberDetail.user.uid})
                          </span>
                        </p>
                        <p className="text-xs text-[#8FA097] mt-0.5">
                          ফোন: {memberDetail.user.phone || memberDetail.user.email || 'নেই'} · যোগদান:{' '}
                          {new Date(memberDetail.user.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          memberDetail.user.status === 'active'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50'
                            : 'bg-red-950 text-red-300 border border-red-700/50'
                        }`}
                      >
                        {memberDetail.user.status === 'active' ? 'সক্রিয় আইডি' : 'স্থগিত আইডি'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-emerald-950">
                      <div className="p-2.5 rounded-lg bg-[#0D1411]">
                        <p className="text-[10px] text-[#8FA097]">বর্তমান ব্যালেন্স</p>
                        <p className="font-mono-tabular text-sm font-bold text-[#F6DC8C]">
                          ৳ {memberDetail.wallet.balance.toLocaleString()}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#0D1411]">
                        <p className="text-[10px] text-[#8FA097]">মোট জমা</p>
                        <p className="font-mono-tabular text-sm font-bold text-emerald-400">
                          ৳ {memberDetail.wallet.totalDeposited.toLocaleString()}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#0D1411]">
                        <p className="text-[10px] text-[#8FA097]">মোট উত্তোলন</p>
                        <p className="font-mono-tabular text-sm font-bold text-[#C4D0C9]">
                          ৳ {memberDetail.wallet.totalWithdrawn.toLocaleString()}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#0D1411]">
                        <p className="text-[10px] text-[#8FA097]">মোট বাজি</p>
                        <p className="font-mono-tabular text-sm font-bold text-[#C4D0C9]">
                          ৳ {memberDetail.wallet.totalWagered.toLocaleString()}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#0D1411]">
                        <p className="text-[10px] text-[#8FA097]">মোট জয়</p>
                        <p className="font-mono-tabular text-sm font-bold text-emerald-300">
                          ৳ {memberDetail.wallet.totalWon.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Balance Control Section */}
                  <div className="rounded-xl bg-[#080D0B] border border-emerald-900/50 p-4 space-y-3">
                    <h4 className="font-sans text-xs font-bold text-[#F6DC8C] uppercase tracking-wider flex items-center gap-1.5">
                      <Coins className="w-4 h-4 text-[#D4AF37]" />
                      ব্যালেন্স ও কয়েন নিয়ন্ত্রণ
                    </h4>

                    <div className="flex flex-wrap gap-2">
                      {[500, 1000, 5000, -500, -1000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleAdjustCoins(preset)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono-tabular font-bold border cursor-pointer disabled:opacity-50 ${
                            preset > 0
                              ? 'bg-emerald-950/70 border-emerald-700/50 text-emerald-300 hover:bg-emerald-900'
                              : 'bg-red-950/60 border-red-800/50 text-red-300 hover:bg-red-900/60'
                          }`}
                        >
                          {preset > 0 ? `+${preset}` : preset}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] text-[#95A79E]">
                          কাস্টম কয়েন যোগ বা বিয়োগ (+ / -)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            value={coinDelta}
                            onChange={(e) => setCoinDelta(e.target.value)}
                            className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#0D1411] border border-emerald-900/60 text-xs font-mono-tabular text-[#F5F2EA]"
                          />
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => void handleAdjustCoins(Math.floor(Number(coinDelta) || 0))}
                            className="px-3.5 rounded-lg bg-[#0E4D39] text-[#F6DC8C] text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            প্রয়োগ
                          </button>
                        </div>
                      </div>

                      <form onSubmit={handleSetExactBalance} className="space-y-1.5">
                        <label className="block text-[11px] text-[#95A79E]">
                          সরাসরি নতুন ব্যালেন্স সেট করুন (৳)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min={0}
                            required
                            value={exactBalance}
                            onChange={(e) => setExactBalance(e.target.value)}
                            className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#0D1411] border border-emerald-900/60 text-xs font-mono-tabular text-[#F5F2EA]"
                          />
                          <button
                            type="submit"
                            disabled={actionBusy}
                            className="px-3.5 rounded-lg bg-gold-metallic text-[#070A09] text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            সেট করুন
                          </button>
                        </div>
                      </form>
                    </div>

                    <input
                      type="text"
                      value={coinReason}
                      onChange={(e) => setCoinReason(e.target.value)}
                      placeholder="কারণ বা নোট লিখুন..."
                      className="w-full min-h-[36px] px-3 rounded-lg bg-[#0D1411] border border-emerald-900/40 text-xs text-[#C4D0C9]"
                    />
                  </div>

                  {/* Account Status & Password Reset */}
                  <div className="rounded-xl bg-[#080D0B] border border-emerald-900/50 p-4 space-y-3">
                    <h4 className="font-sans text-xs font-bold text-[#F6DC8C] flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-[#D4AF37]" />
                      অ্যাকাউন্ট অ্যাক্সেস ও পাসওয়ার্ড নিয়ন্ত্রণ
                    </h4>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <form onSubmit={handleResetMemberPassword} className="flex-1 flex gap-2">
                        <input
                          type="text"
                          minLength={6}
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="নতুন পাসওয়ার্ড দিন (কমপক্ষে ৬ অক্ষর)"
                          className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#0D1411] border border-emerald-900/60 text-xs text-[#F5F2EA]"
                        />
                        <button
                          type="submit"
                          disabled={actionBusy}
                          className="px-3.5 rounded-lg bg-[#14261F] border border-[#D4AF37]/40 text-[#F6DC8C] text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          পাসওয়ার্ড বদলান
                        </button>
                      </form>

                      {memberDetail.user.role !== 'admin' && (
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() =>
                            void handleToggleUserStatus(
                              memberDetail.user.id,
                              memberDetail.user.status === 'active' ? 'suspended' : 'active'
                            )
                          }
                          className={`min-h-[38px] px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                            memberDetail.user.status === 'active'
                              ? 'bg-red-900/70 hover:bg-red-800 text-red-100'
                              : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                          }`}
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          {memberDetail.user.status === 'active'
                            ? 'আইডি স্থগিত করুন'
                            : 'আইডি সক্রিয় করুন'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Member's Bound E-Wallets */}
                  <div className="rounded-xl bg-[#080D0B] border border-emerald-900/50 p-4 space-y-2.5">
                    <h4 className="font-sans text-xs font-bold text-[#F6DC8C] flex items-center gap-1.5">
                      <Wallet className="w-4 h-4 text-[#D4AF37]" />
                      মেম্বারের যুক্তকৃত E-wallet নাম্বার ({memberDetail.boundWallets.length}/4)
                    </h4>
                    {memberDetail.boundWallets.length === 0 ? (
                      <p className="text-xs text-[#7E9087]">কোনো Bkash, Nagad বা Rocket নাম্বার যুক্ত নেই।</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {memberDetail.boundWallets.map((bw) => (
                          <div
                            key={bw.id}
                            className="p-2.5 rounded-lg bg-[#0D1411] border border-emerald-900/50 flex items-center justify-between gap-2"
                          >
                            <div>
                              <span className="text-xs font-bold text-[#F6DC8C]">{bw.provider}</span>
                              <p className="font-mono-tabular text-xs text-[#F5F2EA]">
                                {bw.accountNumber}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => void handleRemoveMemberWallet(bw.id)}
                              className="p-1.5 rounded-lg bg-red-950/60 hover:bg-red-900 text-red-300 cursor-pointer"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Member's Transactions & Pending Approvals */}
                  <div className="rounded-xl bg-[#080D0B] border border-emerald-900/50 p-4 space-y-2.5">
                    <h4 className="font-sans text-xs font-bold text-[#F6DC8C]">
                      এই মেম্বারের জমা ও উত্তোলন ইতিহাস ({memberDetail.transactions.length})
                    </h4>
                    {memberDetail.transactions.length === 0 ? (
                      <p className="text-xs text-[#7E9087]">কোনো লেনদেন নেই।</p>
                    ) : (
                      <div className="divide-y divide-emerald-950/70 max-h-56 overflow-y-auto">
                        {memberDetail.transactions.map((tx) => (
                          <div
                            key={tx.id}
                            className="py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-[#F5F2EA] truncate">{tx.channel}</p>
                              <p className="text-[10px] text-[#7E9087]">
                                {new Date(tx.createdAt).toLocaleString()} ·{' '}
                                {tx.type === 'withdraw_demo'
                                  ? 'উত্তোলন'
                                  : tx.type === 'deposit_demo'
                                    ? 'জমা'
                                    : tx.type === 'referral_bonus'
                                      ? 'রেফারেল'
                                      : 'অ্যাডমিন সমন্বয়'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono-tabular font-bold text-[#F6DC8C]">
                                ৳ {tx.amount.toLocaleString()}
                              </span>
                              {tx.status === 'pending' ? (
                                <div className="flex gap-1">
                                  <button
                                    type="button"
                                    onClick={() => void handleReviewTx(tx.id, 'approved')}
                                    className="px-2 py-1 rounded bg-emerald-700 text-white text-[10px] font-semibold cursor-pointer"
                                  >
                                    অনুমোদন
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleReviewTx(tx.id, 'rejected')}
                                    className="px-2 py-1 rounded bg-red-800 text-white text-[10px] font-semibold cursor-pointer"
                                  >
                                    বাতিল
                                  </button>
                                </div>
                              ) : (
                                <span
                                  className={`text-[10px] font-semibold ${
                                    tx.status === 'approved' ? 'text-emerald-400' : 'text-red-400'
                                  }`}
                                >
                                  {tx.status === 'approved' ? 'অনুমোদিত' : 'বাতিল'}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
