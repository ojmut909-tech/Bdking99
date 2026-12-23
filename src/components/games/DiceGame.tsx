import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

export function DiceGame({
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

  const minBet = config?.minBet ?? 10;
  const maxBet = config?.maxBet ?? 10000;
  const activeBalance = user && wallet ? wallet.balance : practiceBalance;
  const displayTitle = variantTitle || 'হাই-লো ডাইস (Dice)';

  const [betAmount, setBetAmount] = useState<number>(100);
  const [direction, setDirection] = useState<'over' | 'under'>('over');
  const [target, setTarget] = useState<number>(50);
  const [rolling, setRolling] = useState<boolean>(false);
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const winChance = direction === 'over' ? 100 - target : target;
  const estMultiplier = Math.max(1.05, Math.floor((0.97 / (winChance / 100)) * 100) / 100);

  const handleRoll = async () => {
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

    setRolling(true);
    setOutcome(null);
    if (soundEnabled) playTone('spin');

    try {
      if (user) {
        const res = await api.playInstantGame('dice', betAmount, {
          direction,
          target,
          variantName: displayTitle,
        });
        await new Promise((r) => setTimeout(r, 320));
        const roll = Number(res.details.roll);
        const won = Boolean(res.details.win);
        setLastRoll(roll);
        updateWallet(res.wallet);
        prependGameHistory(res.entry);
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setOutcome({
          won,
          text: won
            ? `রোল ${roll} · জয়! +৳${res.entry.payout.toLocaleString()}`
            : `রোল ${roll} · মেলেনি (−৳${betAmount.toLocaleString()})`,
        });
      } else {
        await new Promise((r) => setTimeout(r, 320));
        const roll = Math.floor(Math.random() * 100) + 1;
        const won = direction === 'over' ? roll > target : roll < target;
        const payout = won ? Math.round(betAmount * estMultiplier) : 0;
        setLastRoll(roll);
        setPracticeBalance((prev) => prev - betAmount + payout);
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setOutcome({
          won,
          text: won
            ? `রোল ${roll} · জয়! +৳${payout.toLocaleString()}`
            : `রোল ${roll} · মেলেনি (−৳${betAmount.toLocaleString()})`,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'রোল সম্পন্ন করা যায়নি।');
    } finally {
      setRolling(false);
    }
  };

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
          <p className="text-xs text-[#95A79E]">১–১০০ ডাইস রোল · টার্গেট ও জয়ের সম্ভাবনা বেছে নিন</p>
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

      {/* Dice Readout */}
      <div className="rounded-xl bg-[#070A09] border border-emerald-900/50 p-6 mb-6">
        <div className="grid grid-cols-3 gap-4 text-center mb-6">
          <div>
            <p className="text-xs text-[#8FA097] mb-1">জয়ের সুযোগ</p>
            <p className="font-mono-tabular text-xl md:text-2xl font-bold text-[#F5F2EA]">
              {winChance}%
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8FA097] mb-1">ফলাফল</p>
            <p
              className={`font-mono-tabular text-3xl md:text-4xl font-bold ${
                lastRoll === null
                  ? 'text-[#5F7068]'
                  : outcome?.won
                    ? 'text-emerald-400'
                    : 'text-[#D4AF37]'
              }`}
            >
              {lastRoll !== null ? lastRoll : '--'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#8FA097] mb-1">মাল্টিপ্লায়ার</p>
            <p className="font-mono-tabular text-xl md:text-2xl font-bold text-[#F6DC8C]">
              {estMultiplier}x
            </p>
          </div>
        </div>

        {/* Range Slider */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[#B9C4BE]">
            <span>১</span>
            <span className="font-mono-tabular font-semibold text-[#F3D37A]">
              টার্গেট {target} এর {direction === 'over' ? 'বেশি (Over)' : 'কম (Under)'}
            </span>
            <span>১০০</span>
          </div>
          <input
            type="range"
            min={10}
            max={90}
            value={target}
            onChange={(e) => setTarget(Number(e.target.value))}
            className="w-full accent-[#D4AF37] cursor-pointer"
          />
        </div>

        {outcome && (
          <div
            className={`mt-5 p-3 rounded-lg text-center text-sm font-medium ${
              outcome.won
                ? 'bg-emerald-950/80 border border-emerald-600/50 text-emerald-200'
                : 'bg-[#121916] border border-emerald-900/50 text-[#A9B7AF]'
            }`}
          >
            {outcome.text}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-700/50 text-sm text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4 space-y-1.5">
          <label className="block text-xs font-medium text-[#95A79E]">বাজির ধরন</label>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#080D0B] border border-emerald-900/50">
            <button
              type="button"
              onClick={() => setDirection('over')}
              className={`min-h-[40px] rounded-md text-xs font-medium cursor-pointer ${
                direction === 'over'
                  ? 'bg-[#0E4D39] text-[#F6DC8C]'
                  : 'text-[#95A79E] hover:text-white'
              }`}
            >
              বেশি (Over)
            </button>
            <button
              type="button"
              onClick={() => setDirection('under')}
              className={`min-h-[40px] rounded-md text-xs font-medium cursor-pointer ${
                direction === 'under'
                  ? 'bg-[#0E4D39] text-[#F6DC8C]'
                  : 'text-[#95A79E] hover:text-white'
              }`}
            >
              কম (Under)
            </button>
          </div>
        </div>

        <div className="md:col-span-5 space-y-1.5">
          <label className="block text-xs font-medium text-[#95A79E]">বাজির পরিমাণ (৳)</label>
          <div className="flex gap-2">
            {[50, 100, 500].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setBetAmount(p)}
                className={`min-h-[44px] px-3 rounded-lg text-xs font-mono-tabular border cursor-pointer ${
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
              value={betAmount}
              onChange={(e) => setBetAmount(Math.max(1, Number(e.target.value) || 0))}
              className="flex-1 min-w-[80px] min-h-[44px] px-3 rounded-lg bg-[#080D0B] border border-emerald-900/50 text-sm font-mono-tabular text-[#F5F2EA] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>

        <div className="md:col-span-3">
          <button
            type="button"
            disabled={rolling}
            onClick={handleRoll}
            className="w-full min-h-[44px] rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
          >
            {rolling ? 'রোল হচ্ছে...' : 'রোল করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}
