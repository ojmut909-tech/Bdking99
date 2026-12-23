import { Crown, Diamond, Flame, Gem, Sparkles, Zap } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

type GemSymbol = 'RUBY' | 'SAPPHIRE' | 'EMERALD' | 'CROWN' | 'SEVEN' | 'A' | 'K' | 'Q';

const GEM_META: Record<
  GemSymbol,
  { label: string; pay: string; color: string; bg: string; Icon?: React.ComponentType<{ className?: string }> }
> = {
  RUBY: {
    label: 'রুবি',
    pay: '10x',
    color: 'text-rose-400',
    bg: 'from-rose-950/90 to-red-950/90 border-rose-500/40',
    Icon: Gem,
  },
  SAPPHIRE: {
    label: 'নীলা',
    pay: '6x',
    color: 'text-sky-400',
    bg: 'from-sky-950/90 to-blue-950/90 border-sky-500/40',
    Icon: Diamond,
  },
  EMERALD: {
    label: 'পান্না',
    pay: '4x',
    color: 'text-emerald-400',
    bg: 'from-emerald-950/90 to-green-950/90 border-emerald-500/40',
    Icon: Sparkles,
  },
  CROWN: {
    label: 'মুকুট',
    pay: '2.5x',
    color: 'text-[#FDE047]',
    bg: 'from-amber-950/90 to-yellow-950/90 border-amber-400/40',
    Icon: Crown,
  },
  SEVEN: {
    label: '৭৭৭',
    pay: '1.8x',
    color: 'text-orange-400',
    bg: 'from-orange-950/90 to-amber-950/90 border-orange-400/40',
    Icon: Flame,
  },
  A: {
    label: 'A',
    pay: '1.2x',
    color: 'text-amber-200',
    bg: 'from-slate-900 to-slate-950 border-amber-500/30',
  },
  K: {
    label: 'K',
    pay: '0.9x',
    color: 'text-purple-300',
    bg: 'from-slate-900 to-slate-950 border-purple-500/30',
  },
  Q: {
    label: 'Q',
    pay: '0.7x',
    color: 'text-cyan-200',
    bg: 'from-slate-900 to-slate-950 border-cyan-500/30',
  },
};

const SYMS: GemSymbol[] = ['RUBY', 'SAPPHIRE', 'EMERALD', 'CROWN', 'SEVEN', 'A', 'K', 'Q'];
const WEIGHTS = [4, 6, 9, 12, 15, 18, 20, 22];
const WHEEL_MULTS = [1, 2, 3, 5, 10, 15];

function randomGem(): GemSymbol {
  const total = WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SYMS.length; i++) {
    r -= WEIGHTS[i];
    if (r <= 0) return SYMS[i];
  }
  return 'Q';
}

function randomGrid(): GemSymbol[][] {
  return Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => randomGem()));
}

const LINES: number[][][] = [
  [[0, 0], [0, 1], [0, 2]],
  [[1, 0], [1, 1], [1, 2]],
  [[2, 0], [2, 1], [2, 2]],
  [[0, 0], [1, 1], [2, 2]],
  [[2, 0], [1, 1], [0, 2]],
];

export function FortuneGemsGame({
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
  const displayTitle = variantTitle || 'ফরচুন জেমস (Fortune Gems)';

  const [betAmount, setBetAmount] = useState<number>(50);
  const [turbo, setTurbo] = useState<boolean>(false);
  const [grid, setGrid] = useState<GemSymbol[][]>(() => [
    ['RUBY', 'CROWN', 'SAPPHIRE'],
    ['EMERALD', 'RUBY', 'EMERALD'],
    ['SEVEN', 'A', 'RUBY'],
  ]);
  const [wheelMult, setWheelMult] = useState<number>(5);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [spinning, setSpinning] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const highlightLines = (linesHit: number[]) => {
    const keys = new Set<string>();
    linesHit.forEach((lineIdx) => {
      LINES[lineIdx]?.forEach(([r, c]) => keys.add(`${r}-${c}`));
    });
    setWinningCells(keys);
  };

  const handleSpin = async () => {
    setError(null);
    if (spinning) return;
    if (config && !config.enabled) {
      setError('এই গেমটি সাময়িকভাবে বন্ধ আছে।');
      return;
    }
    if (betAmount < minBet || betAmount > maxBet) {
      setError(`বাজির পরিমাণ ৳${minBet} থেকে ৳${maxBet.toLocaleString()} এর মধ্যে হতে হবে।`);
      return;
    }
    if (activeBalance < betAmount) {
      setError('আপনার অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই।');
      return;
    }

    setSpinning(true);
    setResultMsg(null);
    setWinningCells(new Set());
    if (soundEnabled) playTone('spin');

    const spinTimer = window.setInterval(() => {
      setGrid(randomGrid());
      setWheelMult(WHEEL_MULTS[Math.floor(Math.random() * WHEEL_MULTS.length)]);
    }, 80);

    try {
      if (user) {
        const res = await api.playInstantGame('fortune_gems', betAmount, {
          variantName: displayTitle,
        });
        await new Promise((r) => setTimeout(r, turbo ? 260 : 600));
        window.clearInterval(spinTimer);

        const nextGrid = (res.details.grid as GemSymbol[][]) || randomGrid();
        const wMult = Number(res.details.wheelMultiplier) || 1;
        const winLines = (res.details.winningLines as number[]) || [];

        setGrid(nextGrid);
        setWheelMult(wMult);
        highlightLines(winLines);
        updateWallet(res.wallet);
        prependGameHistory(res.entry);

        const won = res.entry.payout > 0;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text: won
            ? `অভিনন্দন! (${res.entry.multiplier}x · হুইল ${wMult}x) জয় +৳${res.entry.payout.toLocaleString()}`
            : `কোনো লাইন মেলেনি (হুইল ${wMult}x) · −৳${betAmount.toLocaleString()}`,
        });
      } else {
        await new Promise((r) => setTimeout(r, turbo ? 260 : 600));
        window.clearInterval(spinTimer);

        const nextGrid = randomGrid();
        const wWeights = [40, 28, 16, 9, 5, 2];
        const wTot = wWeights.reduce((a, b) => a + b, 0);
        let wr = Math.random() * wTot;
        let wMult = 1;
        for (let i = 0; i < WHEEL_MULTS.length; i++) {
          wr -= wWeights[i];
          if (wr <= 0) {
            wMult = WHEEL_MULTS[i];
            break;
          }
        }
        const payMap: Record<GemSymbol, number> = {
          RUBY: 10,
          SAPPHIRE: 6,
          EMERALD: 4,
          CROWN: 2.5,
          SEVEN: 1.8,
          A: 1.2,
          K: 0.9,
          Q: 0.7,
        };
        let baseMult = 0;
        const winLines: number[] = [];
        LINES.forEach((coords, idx) => {
          const [a, b, c] = coords;
          if (
            nextGrid[a[0]][a[1]] === nextGrid[b[0]][b[1]] &&
            nextGrid[b[0]][b[1]] === nextGrid[c[0]][c[1]]
          ) {
            baseMult += payMap[nextGrid[a[0]][a[1]]];
            winLines.push(idx);
          }
        });
        const mult = Math.round(baseMult * wMult * 100) / 100;
        const payout = Math.round(betAmount * mult);

        setGrid(nextGrid);
        setWheelMult(wMult);
        highlightLines(winLines);
        setPracticeBalance((prev) => prev - betAmount + payout);
        const won = payout > 0;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text: won
            ? `জয়! (${mult}x · হুইল ${wMult}x) +৳${payout.toLocaleString()}`
            : `লাইন মেলেনি (হুইল ${wMult}x) · −৳${betAmount.toLocaleString()}`,
        });
      }
    } catch (err) {
      window.clearInterval(spinTimer);
      setError(err instanceof Error ? err.message : 'স্পিন সম্পন্ন করা যায়নি।');
    } finally {
      setSpinning(false);
    }
  };

  return (
    <div className="rounded-2xl bg-gradient-to-b from-[#2B1907] via-[#170E05] to-[#0B0805] border border-[#FACC15]/40 p-4 md:p-6 shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FDE047] to-[#D97706] flex items-center justify-center shadow-lg">
            <Gem className="w-5 h-5 text-[#271504]" />
          </div>
          <div>
            <h2 className="font-display text-xl md:text-2xl font-bold text-[#FEF08A] flex items-center gap-2">
              <span>{displayTitle}</span>
              <span className="text-[11px] font-sans px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40">
                {providerBadge || 'JILI স্টাইল'}
              </span>
            </h2>
            <p className="text-xs text-amber-200/75">
              ৩×৩ জেম রিল + ৪র্থ মাল্টিপ্লায়ার হুইল (১৫x পর্যন্ত অতিরিক্ত গুণ!)
            </p>
          </div>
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

      {/* 3x3 Reel + 4th Multiplier Reel */}
      <div className="rounded-xl bg-[#0D0804] border-2 border-[#D4AF37]/50 p-3 sm:p-5 mb-4">
        <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-xl mx-auto items-stretch">
          {/* 3x3 Symbol Grid occupying first 3 columns */}
          <div className="col-span-3 grid grid-cols-3 gap-2 sm:gap-2.5">
            {grid.map((row, rIdx) =>
              row.map((sym, cIdx) => {
                const meta = GEM_META[sym];
                const Icon = meta.Icon;
                const isWin = winningCells.has(`${rIdx}-${cIdx}`);
                return (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    className={`aspect-square rounded-xl border bg-gradient-to-b ${meta.bg} flex flex-col items-center justify-center gap-1 transition-all duration-150 ${
                      isWin
                        ? 'ring-2 ring-[#FDE047] scale-105 shadow-[0_0_20px_rgba(250,204,21,0.7)]'
                        : spinning
                          ? 'scale-95 opacity-80'
                          : ''
                    }`}
                  >
                    {Icon ? (
                      <Icon className={`w-7 h-7 sm:w-9 sm:h-9 ${meta.color}`} />
                    ) : (
                      <span className={`text-2xl sm:text-3xl font-black ${meta.color}`}>{sym}</span>
                    )}
                    <span className="text-[10px] font-semibold text-amber-100/80">{meta.label}</span>
                  </div>
                );
              })
            )}
          </div>

          {/* 4th Multiplier Wheel Column */}
          <div className="col-span-1 rounded-xl bg-gradient-to-b from-[#451A03] via-[#78350F] to-[#451A03] border-2 border-[#FACC15] flex flex-col items-center justify-between py-3 px-1.5 text-center shadow-inner">
            <span className="text-[10px] font-bold text-amber-200 leading-tight">বোনাস গুণ</span>
            <div className="my-auto flex flex-col items-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#FDE047] to-[#D97706] border-2 border-white flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.5)]">
                <span className="text-xl sm:text-2xl font-mono-tabular font-black text-slate-950">
                  {wheelMult}x
                </span>
              </div>
            </div>
            <span className="text-[9.5px] font-medium text-amber-200/85">১x – ১৫x</span>
          </div>
        </div>

        {/* Result Banner */}
        <div className="mt-4 min-h-[38px] flex items-center justify-center">
          {resultMsg ? (
            <div
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold ${
                resultMsg.won
                  ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                  : 'bg-[#1D1208] border border-amber-900/50 text-amber-200/75'
              }`}
            >
              {resultMsg.text}
            </div>
          ) : (
            <p className="text-[11px] sm:text-xs text-amber-200/70 text-center">
              যেকোনো লাইনে ৩টি মিললে ডানপাশের মাল্টিপ্লায়ার হুইল দিয়ে জয় গুণ হবে!
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-700/50 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Betting Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4 bg-[#120A04] border border-amber-900/50 rounded-xl p-3.5 sm:p-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-amber-200/85">বাজির পরিমাণ (৳)</label>
            <button
              type="button"
              onClick={() => setTurbo((t) => !t)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                turbo
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-[#1D1107] border-amber-900 text-amber-200/70'
              }`}
            >
              <Zap className="w-3 h-3" />
              <span>টার্বো {turbo ? 'চালু' : 'বন্ধ'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[10, 25, 50, 100, 500, 1000].map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={spinning}
                onClick={() => setBetAmount(preset)}
                className={`h-9 px-2.5 rounded-lg text-xs font-mono-tabular font-semibold border transition-colors cursor-pointer ${
                  betAmount === preset
                    ? 'bg-[#78350F] border-[#FACC15] text-[#FEF08A]'
                    : 'bg-[#090502] border-amber-900/60 text-amber-100/80 hover:text-white'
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
              className="w-24 h-9 px-2.5 rounded-lg bg-[#090502] border border-amber-900/60 text-sm font-mono-tabular text-white focus:outline-none focus:border-[#FACC15]"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={spinning}
          onClick={() => void handleSpin()}
          className="min-h-[52px] px-8 rounded-xl bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#EAB308] text-slate-950 font-black text-base shadow-lg shadow-amber-500/25 hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          {spinning ? 'ঘুরছে...' : 'স্পিন করুন'}
        </button>
      </div>
    </div>
  );
}
