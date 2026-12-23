import { Crown, Diamond, Flame, Gem, Spade, Trophy } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

type SlotSymbol = 'CROWN' | 'SEVEN' | 'EMERALD' | 'CHALICE' | 'SPADE' | 'CHERRY';

const SYMBOL_META: Record<
  SlotSymbol,
  { label: string; tripleMult: string; Icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  CROWN: { label: 'মুকুট', tripleMult: '12x', Icon: Crown, color: 'text-[#F6DC8C]' },
  SEVEN: { label: '৭৭৭', tripleMult: '8x', Icon: Flame, color: 'text-amber-400' },
  EMERALD: { label: 'পান্না', tripleMult: '5x', Icon: Gem, color: 'text-emerald-400' },
  CHALICE: { label: 'ট্রফি', tripleMult: '3.5x', Icon: Trophy, color: 'text-[#D4AF37]' },
  SPADE: { label: 'স্পেড', tripleMult: '3x', Icon: Spade, color: 'text-slate-200' },
  CHERRY: { label: 'রুবি', tripleMult: '2.5x', Icon: Diamond, color: 'text-rose-400' },
};

const SYMBOLS: SlotSymbol[] = ['CROWN', 'SEVEN', 'EMERALD', 'CHALICE', 'SPADE', 'CHERRY'];

export function SlotMachineGame({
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
  const displayTitle = variantTitle || 'রয়্যাল ক্রাউন স্লটস';

  const [betAmount, setBetAmount] = useState<number>(100);
  const [reels, setReels] = useState<SlotSymbol[]>(['CROWN', 'SEVEN', 'EMERALD']);
  const [spinning, setSpinning] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSpin = async () => {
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

    setSpinning(true);
    setResultMsg(null);
    if (soundEnabled) playTone('spin');

    const spinInterval = window.setInterval(() => {
      setReels([
        SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
        SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
        SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
      ]);
    }, 85);

    try {
      if (user) {
        const res = await api.playInstantGame('slots', betAmount, {
          variantName: displayTitle,
        });
        await new Promise((r) => setTimeout(r, 520));
        window.clearInterval(spinInterval);
        const nextReels = (res.details.reels as SlotSymbol[]) || ['CROWN', 'CROWN', 'EMERALD'];
        setReels(nextReels);
        updateWallet(res.wallet);
        prependGameHistory(res.entry);

        const won = res.entry.payout > 0;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text: won
            ? `অভিনন্দন! ${res.entry.multiplier}x জয় → +৳${res.entry.payout.toLocaleString()}`
            : `কোনো সারি মেলেনি (−৳${betAmount.toLocaleString()})`,
        });
      } else {
        await new Promise((r) => setTimeout(r, 600));
        window.clearInterval(spinInterval);
        const nextReels: SlotSymbol[] = [
          SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
          SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
          SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
        ];
        setReels(nextReels);
        let mult = 0;
        if (nextReels[0] === nextReels[1] && nextReels[1] === nextReels[2]) {
          const map: Record<SlotSymbol, number> = {
            CROWN: 12,
            SEVEN: 8,
            EMERALD: 5,
            CHALICE: 3.5,
            SPADE: 3,
            CHERRY: 2.5,
          };
          mult = map[nextReels[0]];
        } else if (
          (nextReels[0] === nextReels[1] ||
            nextReels[1] === nextReels[2] ||
            nextReels[0] === nextReels[2]) &&
          nextReels.some((s) => s === 'CROWN' || s === 'SEVEN' || s === 'EMERALD')
        ) {
          mult = 1.5;
        }
        const payout = Math.round(betAmount * mult);
        setPracticeBalance((prev) => prev - betAmount + payout);
        const won = payout > 0;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text: won
            ? `জয়! ${mult}x রিটার্ন (+৳${payout.toLocaleString()})`
            : `কোনো সারি মেলেনি (−৳${betAmount.toLocaleString()})`,
        });
      }
    } catch (err) {
      window.clearInterval(spinInterval);
      setError(err instanceof Error ? err.message : 'স্পিন সম্পন্ন করা যায়নি।');
    } finally {
      setSpinning(false);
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
            ৩-রিল ক্লাসিক স্লট · সর্বনিম্ন ৳{minBet} / সর্বোচ্চ ৳{maxBet.toLocaleString()}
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

      {/* Slot Reels Cabinet */}
      <div className="rounded-xl bg-[#070A09] border border-[#D4AF37]/40 p-5 md:p-8 mb-6">
        <div className="grid grid-cols-3 gap-3 md:gap-5 max-w-lg mx-auto">
          {reels.map((sym, idx) => {
            const meta = SYMBOL_META[sym];
            const Icon = meta.Icon;
            return (
              <div
                key={idx}
                className={`aspect-square rounded-xl bg-gradient-to-b from-[#0E1E17] to-[#08100D] border border-[#D4AF37]/35 flex flex-col items-center justify-center gap-2 transition-transform duration-150 ${
                  spinning ? 'scale-95 opacity-85' : 'scale-100 opacity-100'
                }`}
              >
                <Icon className={`w-10 h-10 md:w-12 md:h-12 ${meta.color}`} />
                <span className="text-xs font-medium text-[#C4D0C9]">{meta.label}</span>
              </div>
            );
          })}
        </div>

        {/* Result Banner */}
        <div className="mt-5 min-h-[42px] flex items-center justify-center">
          {resultMsg ? (
            <div
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                resultMsg.won
                  ? 'bg-emerald-950/80 border border-emerald-600/50 text-emerald-200'
                  : 'bg-[#121916] border border-emerald-900/50 text-[#A9B7AF]'
              }`}
            >
              {resultMsg.text}
            </div>
          ) : (
            <p className="text-xs text-[#7E9087]">
              ৩টি একসাথে মিললে ১২x পর্যন্ত · রয়্যাল জোড়ায় ১.৫x বোনাস
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-700/50 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4">
        <div className="space-y-2 flex-1">
          <label className="block text-xs font-medium text-[#95A79E]">বাজির পরিমাণ (৳)</label>
          <div className="flex flex-wrap items-center gap-2">
            {[25, 50, 100, 250, 500].map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={spinning}
                onClick={() => setBetAmount(preset)}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-mono-tabular font-medium border transition-colors cursor-pointer ${
                  betAmount === preset
                    ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                    : 'bg-[#080D0B] border-emerald-900/50 text-[#B9C4BE] hover:text-white'
                }`}
              >
                {preset}
              </button>
            ))}
            <input
              type="number"
              min={minBet}
              max={maxBet}
              disabled={spinning}
              value={betAmount}
              onChange={(e) => setBetAmount(Math.max(1, Number(e.target.value) || 0))}
              className="w-28 min-h-[40px] px-3 rounded-lg bg-[#080D0B] border border-emerald-900/50 text-sm font-mono-tabular text-[#F5F2EA] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={spinning}
          onClick={handleSpin}
          className="min-h-[48px] px-8 rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          {spinning ? 'ঘুরছে...' : 'স্পিন করুন'}
        </button>
      </div>

      {/* Paytable Row */}
      <div className="mt-6 pt-5 border-t border-emerald-950 grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
        {SYMBOLS.map((sym) => {
          const meta = SYMBOL_META[sym];
          const Icon = meta.Icon;
          return (
            <div key={sym} className="p-2 rounded-lg bg-[#080D0B] border border-emerald-950">
              <Icon className={`w-4 h-4 mx-auto mb-1 ${meta.color}`} />
              <p className="text-[11px] text-[#95A79E]">{meta.label}</p>
              <p className="text-xs font-mono-tabular font-semibold text-[#F6DC8C]">
                3x = {meta.tripleMult}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
