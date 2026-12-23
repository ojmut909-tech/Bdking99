import { Banknote, Coins, Flame, RotateCw } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

const SAMPLE_DIGITS = [
  ['-', '5', '0'],
  ['1', '0', '0'],
  ['2', '0', '0'],
  ['5', '0', '0'],
  ['-', '-', '-'],
  ['1', '5', '0'],
];
const WHEEL_MULTS = [1, 2, 3, 5, 10];

function getMoneyTheme(themeKey?: string) {
  switch (themeKey) {
    case 'crazy_seven':
      return {
        shell: 'from-[#450A0A] via-[#2A0707] to-[#120404] border-rose-500/40',
        titleColor: 'text-rose-100',
        reelFrame: 'bg-[#1D0505] border-amber-400/50',
        digitBox: 'from-[#FFFBEB] via-[#FEF08A] to-[#FDE047] border-rose-600 text-rose-800',
        subtitle: '৭৭৭ ক্যাশ রিল + ১০x পর্যন্ত বোনাস হুইল!',
      };
    case 'coin_flip':
      return {
        shell: 'from-[#451A03] via-[#271103] to-[#110802] border-amber-400/45',
        titleColor: 'text-amber-100',
        reelFrame: 'bg-[#1B0D02] border-amber-400/50',
        digitBox: 'from-[#FFFFFF] via-[#FEF9C3] to-[#FDE047] border-amber-600 text-amber-950',
        subtitle: 'কয়েন ডিজিট ম্যাচ করে জিতে নিন ১০০x পর্যন্ত পুরস্কার!',
      };
    default:
      return {
        shell: 'from-[#064E3B] via-[#042F22] to-[#021710] border-emerald-400/40',
        titleColor: 'text-emerald-100',
        reelFrame: 'bg-[#032017] border-[#FACC15]/55',
        digitBox: 'from-[#ECFDF5] via-[#D1FAE5] to-[#A7F3D0] border-emerald-700 text-emerald-950',
        subtitle: '৩ রিলে যে সংখ্যা উঠবে ঠিক তত % রিটার্ন × ডানপাশের বোনাস হুইল!',
      };
  }
}

export function MoneyComingGame({
  config,
  variantTitle,
  providerBadge,
  themeKey,
}: {
  config?: GameConfig;
  variantTitle?: string;
  providerBadge?: string;
  themeKey?: string;
}) {
  const displayTitle = variantTitle || 'মানি কামিং (Money Coming)';
  const theme = getMoneyTheme(themeKey);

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

  const [betAmount, setBetAmount] = useState<number>(100);
  const [digits, setDigits] = useState<string[]>(['1', '0', '0']);
  const [wheelMult, setWheelMult] = useState<number>(2);
  const [spinning, setSpinning] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    if (soundEnabled) playTone('spin');

    const spinTimer = window.setInterval(() => {
      setDigits(SAMPLE_DIGITS[Math.floor(Math.random() * SAMPLE_DIGITS.length)]);
      setWheelMult(WHEEL_MULTS[Math.floor(Math.random() * WHEEL_MULTS.length)]);
    }, 75);

    try {
      if (user) {
        const res = await api.playInstantGame('money_coming', betAmount, {
          variantName: displayTitle,
        });
        await new Promise((r) => setTimeout(r, 520));
        window.clearInterval(spinTimer);

        const nextDigits = (res.details.digits as string[]) || ['-', '-', '-'];
        const wMult = Number(res.details.wheelMult) || 1;
        setDigits(nextDigits);
        setWheelMult(wMult);

        updateWallet(res.wallet);
        prependGameHistory(res.entry);

        const won = res.entry.payout > 0;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text: won
            ? `ক্যাশ জয়! [${nextDigits.join('')}] × ${wMult}x হুইল → +৳${res.entry.payout.toLocaleString()}`
            : `রিল খালি (বোনাস হুইল ${wMult}x) · −৳${betAmount.toLocaleString()}`,
        });
      } else {
        await new Promise((r) => setTimeout(r, 520));
        window.clearInterval(spinTimer);

        const tiers = [
          { digits: ['-', '-', '-'], baseMult: 0, weight: 50 },
          { digits: ['-', '5', '0'], baseMult: 0.5, weight: 25 },
          { digits: ['1', '0', '0'], baseMult: 1.0, weight: 12 },
          { digits: ['1', '5', '0'], baseMult: 1.5, weight: 5 },
          { digits: ['2', '0', '0'], baseMult: 2.0, weight: 5 },
          { digits: ['5', '0', '0'], baseMult: 5.0, weight: 2 },
          { digits: ['10', '0', '0'], baseMult: 10.0, weight: 1 },
        ];
        const tTot = tiers.reduce((a, b) => a + b.weight, 0);
        let tr = Math.random() * tTot;
        let picked = tiers[0];
        for (const t of tiers) {
          tr -= t.weight;
          if (tr <= 0) {
            picked = t;
            break;
          }
        }
        const wheelOpts = [
          { mult: 1, w: 64 },
          { mult: 2, w: 22 },
          { mult: 3, w: 8 },
          { mult: 5, w: 4 },
          { mult: 10, w: 2 },
        ];
        const wTot = wheelOpts.reduce((a, b) => a + b.w, 0);
        let wr = Math.random() * wTot;
        let wMult = 1;
        for (const w of wheelOpts) {
          wr -= w.w;
          if (wr <= 0) {
            wMult = w.mult;
            break;
          }
        }

        const payout = Math.round(betAmount * picked.baseMult * wMult);
        setDigits(picked.digits);
        setWheelMult(wMult);
        setPracticeBalance((prev) => prev - betAmount + payout);

        const won = payout > 0;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text: won
            ? `ক্যাশ জয়! [${picked.digits.join('')}] × ${wMult}x হুইল → +৳${payout.toLocaleString()}`
            : `রিল খালি · −৳${betAmount.toLocaleString()}`,
        });
      }
    } catch (err) {
      window.clearInterval(spinTimer);
      setError(err instanceof Error ? err.message : 'স্পিন করা যায়নি।');
    } finally {
      setSpinning(false);
    }
  };

  const displayPercent =
    digits.every((d) => d === '-') ? '0' : digits.map((d) => (d === '-' ? '' : d)).join('');

  return (
    <div className={`rounded-2xl bg-gradient-to-b ${theme.shell} border p-4 md:p-6 shadow-2xl`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-green-700 flex items-center justify-center shadow-lg">
            {themeKey === 'crazy_seven' ? (
              <Flame className="w-5 h-5 text-white" />
            ) : themeKey === 'coin_flip' ? (
              <Coins className="w-5 h-5 text-white" />
            ) : (
              <Banknote className="w-5 h-5 text-white" />
            )}
          </div>
          <div>
            <h2 className={`font-display text-xl md:text-2xl font-bold ${theme.titleColor} flex items-center gap-2`}>
              <span>{displayTitle}</span>
              <span className="text-[11px] font-sans px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/40">
                {providerBadge || 'JILI ক্যাশ'}
              </span>
            </h2>
            <p className="text-xs text-emerald-100/75">{theme.subtitle}</p>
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

      {/* Mechanical 3-Digit Cash Reel + Bonus Wheel */}
      <div className={`rounded-2xl border-2 ${theme.reelFrame} p-4 sm:p-6 mb-4`}>
        <div className="max-w-xl mx-auto grid grid-cols-12 gap-3 items-center">
          {/* 3 Cash Number Reels */}
          <div className="col-span-8 sm:col-span-9">
            <div className="text-center text-[11px] font-bold text-amber-300 mb-2">
              ক্যাশ সংখ্যা রিল ({displayPercent === '0' ? 'খালি' : `${displayPercent}% রিটার্ন`})
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {digits.map((digit, i) => (
                <div
                  key={i}
                  className={`aspect-[0.82] rounded-xl border-2 bg-gradient-to-b ${theme.digitBox} flex items-center justify-center shadow-inner transition-transform ${
                    spinning ? 'scale-95 opacity-85' : ''
                  }`}
                >
                  <span className="text-4xl sm:text-5xl font-mono-tabular font-black leading-none">
                    {digit === '-' ? '·' : digit}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 4th Right-Side Bonus Wheel */}
          <div className="col-span-4 sm:col-span-3 flex flex-col items-center justify-center">
            <span className="text-[11px] font-bold text-amber-300 mb-2 text-center">বোনাস হুইল</span>
            <div
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-[#FDE047] via-[#F59E0B] to-[#B45309] border-4 border-white flex flex-col items-center justify-center shadow-[0_0_24px_rgba(250,204,21,0.55)] ${
                spinning ? 'animate-spin' : ''
              }`}
            >
              <span className="text-2xl sm:text-3xl font-mono-tabular font-black text-slate-950">
                {wheelMult}x
              </span>
              <span className="text-[9px] font-bold text-slate-900 uppercase">গুণ</span>
            </div>
          </div>
        </div>

        <div className="mt-4 min-h-[36px] flex items-center justify-center">
          {resultMsg ? (
            <div
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold ${
                resultMsg.won
                  ? 'bg-emerald-500/25 border border-emerald-400 text-emerald-100'
                  : 'bg-black/40 border border-white/10 text-slate-300'
              }`}
            >
              {resultMsg.text}
            </div>
          ) : (
            <p className="text-xs text-emerald-100/75 text-center">
              উদাহরণ: রিলে [১][০][০] এবং হুইলে ২x উঠলে পাবেন বাজির ২০০% জয়!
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
      <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4 bg-black/35 border border-white/10 rounded-xl p-3.5 sm:p-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-emerald-100/85">বাজির পরিমাণ (৳)</label>
            <span className="text-xs font-mono-tabular font-bold text-amber-300">
              ব্যালেন্স: ৳{activeBalance.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[10, 25, 50, 100, 500, 1000].map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={spinning}
                onClick={() => setBetAmount(preset)}
                className={`h-9 px-2.5 rounded-lg text-xs font-mono-tabular font-semibold border cursor-pointer ${
                  betAmount === preset
                    ? 'bg-emerald-700 border-amber-300 text-white'
                    : 'bg-black/40 border-white/15 text-slate-200 hover:text-white'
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
              className="w-24 h-9 px-2.5 rounded-lg bg-black/50 border border-white/15 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={spinning}
          onClick={() => void handleSpin()}
          className="min-h-[52px] px-8 rounded-xl bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#EAB308] text-slate-950 font-black text-base shadow-lg hover:brightness-110 disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
          <span>{spinning ? 'ঘুরছে...' : 'স্পিন করুন'}</span>
        </button>
      </div>
    </div>
  );
}
