import { AlertTriangle, Gem, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

function calcPracticeMult(safeReveals: number, mineCount: number): number {
  if (safeReveals <= 0) return 1;
  let mult = 0.97;
  for (let k = 0; k < safeReveals; k++) {
    mult *= (25 - k) / (25 - mineCount - k);
  }
  return Math.round(mult * 100) / 100;
}

export function MinesGame({
  config,
  variantTitle,
  providerBadge,
}: {
  config?: GameConfig;
  variantTitle?: string;
  providerBadge?: string;
}) {
  const {
    user,
    wallet,
    practiceBalance,
    setPracticeBalance,
    soundEnabled,
    updateWallet,
    prependGameHistory,
    openAuthModal,
  } = useAuth();

  const minBet = config?.minBet ?? 20;
  const maxBet = config?.maxBet ?? 5000;
  const activeBalance = user && wallet ? wallet.balance : practiceBalance;
  const displayTitle = variantTitle || 'মাইনস (Mines)';

  const [betAmount, setBetAmount] = useState<number>(100);
  const [mineCount, setMineCount] = useState<number>(3);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [practiceMines, setPracticeMines] = useState<number[]>([]);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [exposedMines, setExposedMines] = useState<number[]>([]);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [status, setStatus] = useState<'idle' | 'active' | 'busted' | 'cashed_out'>('idle');
  const [loading, setLoading] = useState<boolean>(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startRound = async () => {
    setError(null);
    if (config && !config.enabled) {
      setError('এই গেমটি সাময়িকভাবে বন্ধ আছে।');
      return;
    }
    if (betAmount < minBet || betAmount > maxBet) {
      setError(`বাজির পরিমাণ ৳${minBet} থেকে ৳${maxBet.toLocaleString()} এর মধ্যে হতে হবে।`);
      return;
    }
    if (activeBalance < betAmount) {
      setError('অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই।');
      return;
    }

    setLoading(true);
    setOutcome(null);
    setRevealed([]);
    setExposedMines([]);
    setMultiplier(1);

    try {
      if (user) {
        const res = await api.startMines(betAmount, mineCount);
        setSessionId(res.sessionId);
        setPracticeMines([]);
        updateWallet(res.wallet);
        setStatus('active');
      } else {
        const indices = Array.from({ length: 25 }, (_, i) => i);
        for (let i = indices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [indices[i], indices[j]] = [indices[j], indices[i]];
        }
        setPracticeBalance((prev) => prev - betAmount);
        setPracticeMines(indices.slice(0, mineCount));
        setSessionId(null);
        setStatus('active');
      }
      if (soundEnabled) playTone('click');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'মাইনস শুরু করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  const handleTileClick = async (idx: number) => {
    if (status !== 'active' || loading || revealed.includes(idx)) return;
    setLoading(true);
    setError(null);

    try {
      if (user && sessionId) {
        const res = await api.revealMinesTile(sessionId, idx);
        setRevealed(res.revealed);
        setMultiplier(res.multiplier);

        if (res.status === 'busted') {
          setStatus('busted');
          setExposedMines(res.mines || []);
          updateWallet(res.wallet);
          if (res.entry) prependGameHistory(res.entry);
          if (soundEnabled) playTone('loss');
          setOutcome(
            `বোমা ফুটেছে! ${res.revealed.length}টি হীরা খোলার পর বাজি শেষ (−৳${betAmount.toLocaleString()})`
          );
        } else if (res.status === 'cashed_out') {
          setStatus('cashed_out');
          setExposedMines(res.mines || []);
          updateWallet(res.wallet);
          if (res.entry) prependGameHistory(res.entry);
          if (soundEnabled) playTone('win');
          setOutcome(
            `সম্পূর্ণ বোর্ড ক্লিয়ার! ${res.multiplier}x জয় → +৳${res.payout.toLocaleString()}`
          );
        } else {
          if (soundEnabled) playTone('click');
        }
      } else {
        if (practiceMines.includes(idx)) {
          setStatus('busted');
          setExposedMines(practiceMines);
          setMultiplier(0);
          if (soundEnabled) playTone('loss');
          setOutcome(`বোমা ফুটেছে! (${revealed.length}টি হীরা খুলেছিলেন)`);
        } else {
          const nextRev = [...revealed, idx];
          const nextMult = calcPracticeMult(nextRev.length, mineCount);
          setRevealed(nextRev);
          setMultiplier(nextMult);
          if (nextRev.length >= 25 - mineCount) {
            const payout = Math.round(betAmount * nextMult);
            setPracticeBalance((prev) => prev + payout);
            setStatus('cashed_out');
            setExposedMines(practiceMines);
            if (soundEnabled) playTone('win');
            setOutcome(`বোর্ড ক্লিয়ার! ${nextMult}x → +৳${payout.toLocaleString()}`);
          } else {
            if (soundEnabled) playTone('click');
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'টাইল খোলা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  const handleCashout = async () => {
    if (status !== 'active' || revealed.length === 0 || loading) return;
    setLoading(true);
    setError(null);

    try {
      if (user && sessionId) {
        const res = await api.cashoutMines(sessionId);
        setStatus('cashed_out');
        setExposedMines(res.mines);
        updateWallet(res.wallet);
        prependGameHistory(res.entry);
        if (soundEnabled) playTone('win');
        setOutcome(
          `ক্যাশ আউট সফল! ${res.revealed.length} হীরা @ ${res.multiplier}x → +৳${res.payout.toLocaleString()}`
        );
      } else {
        const payout = Math.round(betAmount * multiplier);
        setPracticeBalance((prev) => prev + payout);
        setStatus('cashed_out');
        setExposedMines(practiceMines);
        if (soundEnabled) playTone('win');
        setOutcome(
          `ক্যাশ আউট সফল! ${revealed.length} হীরা @ ${multiplier}x → +৳${payout.toLocaleString()}`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ক্যাশ আউট ব্যর্থ হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  const potentialPayout = Math.round(betAmount * multiplier);

  return (
    <div className="rounded-2xl bg-[#0D1411] border border-[#D4AF37]/25 p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F5F2EA] flex items-center gap-2">
            <span>{displayTitle}</span>
            {providerBadge && (
              <span className="text-[11px] font-sans px-2 py-0.5 rounded bg-amber-500/20 text-[#F6DC8C] border border-amber-400/35">
                {providerBadge}
              </span>
            )}
          </h2>
          <p className="text-xs text-[#95A79E]">বোমা এড়িয়ে হীরা খুঁজুন এবং যেকোনো সময় ক্যাশ আউট করুন</p>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => openAuthModal('register')}
            className="text-xs font-medium text-[#F3D37A] hover:underline cursor-pointer"
          >
            প্র্যাকটিস মোড · সেভ করতে সাইন ইন করুন
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 rounded-xl bg-[#070A09] border border-emerald-900/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#8FA097]">বর্তমান মাল্টিপ্লায়ার</span>
              <span className="font-mono-tabular text-lg font-bold text-[#F6DC8C]">
                {multiplier.toFixed(2)}x
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#8FA097]">সম্ভাব্য জয়</span>
              <span className="font-mono-tabular text-base font-semibold text-emerald-400">
                ৳{potentialPayout.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#95A79E]">বোমার সংখ্যা</label>
            <div className="grid grid-cols-3 gap-2">
              {[3, 5, 7].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  disabled={status === 'active'}
                  onClick={() => setMineCount(cnt)}
                  className={`min-h-[42px] rounded-lg text-xs font-mono-tabular font-medium border cursor-pointer disabled:opacity-50 ${
                    mineCount === cnt
                      ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                      : 'bg-[#080D0B] border-emerald-900/50 text-[#B9C4BE]'
                  }`}
                >
                  {cnt}টি বোমা
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#95A79E]">বাজির পরিমাণ (৳)</label>
            <div className="flex flex-wrap gap-2">
              {[25, 50, 100, 250].map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={status === 'active'}
                  onClick={() => setBetAmount(p)}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-mono-tabular border cursor-pointer disabled:opacity-50 ${
                    betAmount === p
                      ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                      : 'bg-[#080D0B] border-emerald-900/50 text-[#B9C4BE]'
                  }`}
                >
                  {p}
                </button>
              ))}
              <input
                type="number"
                min={minBet}
                max={maxBet}
                disabled={status === 'active'}
                value={betAmount}
                onChange={(e) => setBetAmount(Math.max(1, Number(e.target.value) || 0))}
                className="w-24 min-h-[40px] px-3 rounded-lg bg-[#080D0B] border border-emerald-900/50 text-sm font-mono-tabular text-[#F5F2EA]"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-700/50 text-xs text-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {status === 'active' ? (
            <button
              type="button"
              disabled={revealed.length === 0 || loading}
              onClick={handleCashout}
              className="w-full min-h-[48px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm disabled:opacity-50 transition-colors cursor-pointer"
            >
              {revealed.length === 0
                ? 'প্রথমে অন্তত ১টি হীরা খুলুন'
                : `ক্যাশ আউট ৳${potentialPayout.toLocaleString()}`}
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={startRound}
              className="w-full min-h-[48px] rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
            >
              {status === 'idle' ? 'বাজি ধরুন (শুরু করুন)' : 'আবার খেলুন'}
            </button>
          )}
        </div>

        {/* 5x5 Tile Grid */}
        <div className="lg:col-span-7">
          <div className="rounded-xl bg-[#070A09] border border-emerald-900/50 p-4">
            <div className="grid grid-cols-5 gap-2.5 max-w-md mx-auto">
              {Array.from({ length: 25 }, (_, idx) => {
                const isSafe = revealed.includes(idx);
                const isMine = exposedMines.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={status !== 'active' || isSafe || loading}
                    onClick={() => handleTileClick(idx)}
                    aria-label={`বক্স ${idx + 1}`}
                    className={`aspect-square min-h-[46px] rounded-xl border flex items-center justify-center transition-all duration-150 cursor-pointer ${
                      isMine
                        ? 'bg-red-950/80 border-red-500/70 text-red-400'
                        : isSafe
                          ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                          : status === 'active'
                            ? 'bg-[#0E1814] border-emerald-800/50 hover:border-[#D4AF37]/60 hover:bg-[#13221C]'
                            : 'bg-[#0B110F] border-emerald-950'
                    }`}
                  >
                    {isMine ? (
                      <ShieldAlert className="w-5 h-5" />
                    ) : isSafe ? (
                      <Gem className="w-5 h-5" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-800/60" />
                    )}
                  </button>
                );
              })}
            </div>

            {outcome && (
              <div
                className={`mt-4 p-3 rounded-lg text-center text-sm font-medium ${
                  status === 'cashed_out'
                    ? 'bg-emerald-950/80 border border-emerald-600/50 text-emerald-200'
                    : 'bg-red-950/60 border border-red-800/50 text-red-200'
                }`}
              >
                {outcome}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
