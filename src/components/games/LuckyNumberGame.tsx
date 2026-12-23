import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

type LuckyBetType = 'exact' | 'low' | 'high' | 'even' | 'odd';

export function LuckyNumberGame({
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
  const maxBet = config?.maxBet ?? 5000;
  const activeBalance = user && wallet ? wallet.balance : practiceBalance;
  const displayTitle = variantTitle || 'লাকি নাম্বার ড্র';

  const [betAmount, setBetAmount] = useState<number>(100);
  const [betType, setBetType] = useState<LuckyBetType>('exact');
  const [chosenNumber, setChosenNumber] = useState<number>(7);
  const [drawing, setDrawing] = useState<boolean>(false);
  const [drawnNumber, setDrawnNumber] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDraw = async () => {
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

    setDrawing(true);
    setOutcome(null);
    if (soundEnabled) playTone('spin');

    try {
      if (user) {
        const res = await api.playInstantGame('lucky_number', betAmount, {
          betType,
          chosenNumber,
          variantName: displayTitle,
        });
        await new Promise((r) => setTimeout(r, 420));
        const draw = Number(res.details.draw);
        const won = Boolean(res.details.win);
        setDrawnNumber(draw);
        updateWallet(res.wallet);
        prependGameHistory(res.entry);
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setOutcome({
          won,
          text: won
            ? `ড্র হয়েছে #${draw} · জয়! +৳${res.entry.payout.toLocaleString()}`
            : `ড্র হয়েছে #${draw} · মেলেনি (−৳${betAmount.toLocaleString()})`,
        });
      } else {
        await new Promise((r) => setTimeout(r, 420));
        const draw = Math.floor(Math.random() * 12) + 1;
        let win = false;
        let mult = 0;
        if (betType === 'exact') {
          win = draw === chosenNumber;
          mult = win ? 10 : 0;
        } else if (betType === 'low') {
          win = draw <= 6;
          mult = win ? 1.9 : 0;
        } else if (betType === 'high') {
          win = draw >= 7;
          mult = win ? 1.9 : 0;
        } else if (betType === 'even') {
          win = draw % 2 === 0;
          mult = win ? 1.9 : 0;
        } else {
          win = draw % 2 === 1;
          mult = win ? 1.9 : 0;
        }
        const payout = Math.round(betAmount * mult);
        setDrawnNumber(draw);
        setPracticeBalance((prev) => prev - betAmount + payout);
        if (soundEnabled) playTone(win ? 'win' : 'loss');
        setOutcome({
          won: win,
          text: win
            ? `ড্র হয়েছে #${draw} · জয়! +৳${payout.toLocaleString()}`
            : `ড্র হয়েছে #${draw} · মেলেনি (−৳${betAmount.toLocaleString()})`,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ড্র সম্পন্ন করা যায়নি।');
    } finally {
      setDrawing(false);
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
          <p className="text-xs text-[#95A79E]">
            সঠিক সংখ্যা মিললে ১০x · রেঞ্জ বা জোড়/বিজোড়ে ১.৯x জয়
          </p>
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

      {/* Draw Display & Number Grid */}
      <div className="rounded-xl bg-[#070A09] border border-emerald-900/50 p-5 mb-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="text-xs text-[#8FA097]">সর্বশেষ ফলাফল</p>
            <p className="font-mono-tabular text-3xl font-bold text-[#F6DC8C]">
              {drawnNumber !== null ? `#${drawnNumber}` : '--'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#8FA097]">মাল্টিপ্লায়ার</p>
            <p className="font-mono-tabular text-xl font-bold text-emerald-400">
              {betType === 'exact' ? '10.0x' : '1.9x'}
            </p>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
          {[
            { id: 'exact' as LuckyBetType, label: 'সঠিক সংখ্যা (10x)' },
            { id: 'low' as LuckyBetType, label: '১ – ৬ (1.9x)' },
            { id: 'high' as LuckyBetType, label: '৭ – ১২ (1.9x)' },
            { id: 'even' as LuckyBetType, label: 'জোড় (1.9x)' },
            { id: 'odd' as LuckyBetType, label: 'বিজোড় (1.9x)' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBetType(opt.id)}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                betType === opt.id
                  ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                  : 'bg-[#0B120F] border-emerald-900/50 text-[#B9C4BE] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* 1-12 Number Tiles */}
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => {
            const isHighlighted =
              (betType === 'exact' && chosenNumber === num) ||
              (betType === 'low' && num <= 6) ||
              (betType === 'high' && num >= 7) ||
              (betType === 'even' && num % 2 === 0) ||
              (betType === 'odd' && num % 2 === 1);
            const isDrawn = drawnNumber === num;
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setBetType('exact');
                  setChosenNumber(num);
                }}
                className={`min-h-[48px] rounded-xl font-mono-tabular text-base font-bold border transition-all cursor-pointer ${
                  isDrawn
                    ? 'bg-gold-metallic text-[#070A09] border-[#FFF3C4]'
                    : isHighlighted
                      ? 'bg-[#0E4D39] border-[#D4AF37]/80 text-[#F6DC8C]'
                      : 'bg-[#0D1411] border-emerald-950 text-[#95A79E] hover:border-emerald-700'
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>

        {outcome && (
          <div
            className={`mt-4 p-3 rounded-lg text-center text-sm font-medium ${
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

      <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#95A79E]">বাজির পরিমাণ (৳)</label>
          <div className="flex flex-wrap gap-2">
            {[25, 50, 100, 250].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setBetAmount(p)}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-mono-tabular border cursor-pointer ${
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
              className="w-28 min-h-[40px] px-3 rounded-lg bg-[#080D0B] border border-emerald-900/50 text-sm font-mono-tabular text-[#F5F2EA]"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={drawing}
          onClick={handleDraw}
          className="min-h-[48px] px-8 rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          {drawing ? 'ড্র হচ্ছে...' : 'বাজি ধরুন (ড্র)'}
        </button>
      </div>
    </div>
  );
}
