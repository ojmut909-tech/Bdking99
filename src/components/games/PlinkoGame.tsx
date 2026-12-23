import { CircleDot, Flame, ShieldCheck, Trophy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

type RiskLevel = 'low' | 'medium' | 'high';

const MULTIPLIER_TABLES: Record<RiskLevel, number[]> = {
  low: [5.6, 2.1, 1.4, 1.1, 1.0, 0.5, 1.0, 1.1, 1.4, 2.1, 5.6],
  medium: [13, 4.0, 2.0, 1.3, 0.7, 0.4, 0.7, 1.3, 2.0, 4.0, 13],
  high: [29, 7.0, 3.0, 1.4, 0.5, 0.2, 0.5, 1.4, 3.0, 7.0, 29],
};

function getThemeColors(themeKey?: string) {
  switch (themeKey) {
    case 'super_elements':
      return {
        shell: 'from-[#172554] via-[#0F172A] to-[#020617] border-amber-400/40',
        board: 'bg-[#091229] border-sky-500/35',
        ballColor: '#FDE047',
        ballGlow: 'rgba(250,204,21,0.8)',
        pegColor: '#38BDF8',
        badge: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
        subtitle: 'বৈদ্যুতিক গোলক ড্রপ · ২৯x পর্যন্ত বোনাস পকেট!',
      };
    case 'goal':
      return {
        shell: 'from-[#064E3B] via-[#052E16] to-[#021208] border-emerald-400/40',
        board: 'bg-[#042416] border-emerald-500/35',
        ballColor: '#FFFFFF',
        ballGlow: 'rgba(52,211,153,0.8)',
        pegColor: '#34D399',
        badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
        subtitle: 'বলটি নিচে নামার সময় বাধা পেরিয়ে গোল পোস্টে ঢুকবে!',
      };
    default:
      return {
        shell: 'from-[#1E1B4B] via-[#0F172A] to-[#090D16] border-indigo-400/35',
        board: 'bg-[#080C17] border-indigo-500/30',
        ballColor: '#FB7185',
        ballGlow: 'rgba(244,63,94,0.85)',
        pegColor: '#94A3B8',
        badge: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
        subtitle: 'কম, মাঝারি বা বেশি ঝুঁকি বেছে বল ছাড়ুন · সর্বোচ্চ ২৯x!',
      };
  }
}

export function PlinkoGame({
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
  const displayTitle = variantTitle || 'প্লিঙ্কো (Plinko)';
  const theme = getThemeColors(themeKey);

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

  const [betAmount, setBetAmount] = useState<number>(50);
  const [risk, setRisk] = useState<RiskLevel>('medium');
  const [dropping, setDropping] = useState(false);
  const [ballPos, setBallPos] = useState<{ x: number; y: number } | null>(null);
  const [landedBucket, setLandedBucket] = useState<number | null>(null);
  const [recentDrops, setRecentDrops] = useState<number[]>([2.0, 0.7, 4.0, 1.3, 13.0, 0.4]);
  const [resultMsg, setResultMsg] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const animateBallPath = async (steps: ('L' | 'R')[], finalBucket: number) => {
    // 10 peg rows, starting at top x=190, y=18
    let rightCount = 0;
    const dx = 14;
    const startY = 20;
    const rowGap = 19;

    setBallPos({ x: 190, y: startY });
    await sleep(75);

    for (let row = 0; row < steps.length; row++) {
      if (!mountedRef.current) return;
      if (steps[row] === 'R') rightCount += 1;
      // Row r has r+3 pegs; cumulative right steps shift from center
      const offset = (rightCount - (row + 1) / 2) * dx * 2;
      setBallPos({
        x: 190 + offset,
        y: startY + (row + 1) * rowGap,
      });
      if (soundEnabled) playTone('click');
      await sleep(75);
    }

    if (mountedRef.current) {
      setLandedBucket(finalBucket);
    }
  };

  const handleDrop = async () => {
    setError(null);
    if (dropping) return;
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

    setDropping(true);
    setLandedBucket(null);
    setResultMsg(null);
    if (soundEnabled) playTone('spin');

    try {
      if (user) {
        const res = await api.playInstantGame('plinko', betAmount, {
          risk,
          variantName: displayTitle,
        });
        const steps = (res.details.steps as ('L' | 'R')[]) || [];
        const bucketIdx = Number(res.details.bucketIndex ?? 5);
        await animateBallPath(steps, bucketIdx);

        updateWallet(res.wallet);
        prependGameHistory(res.entry);

        const mult = res.entry.multiplier;
        setRecentDrops((prev) => [mult, ...prev].slice(0, 10));
        const won = res.entry.payout >= betAmount;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text:
            res.entry.payout > 0
              ? `বল পড়েছে ${mult}x পকেটে → +৳${res.entry.payout.toLocaleString()}`
              : `বল পড়েছে ${mult}x পকেটে`,
        });
      } else {
        const steps: ('L' | 'R')[] = [];
        let bucketIdx = 0;
        for (let i = 0; i < 10; i++) {
          const right = Math.random() < 0.5;
          steps.push(right ? 'R' : 'L');
          if (right) bucketIdx += 1;
        }
        await animateBallPath(steps, bucketIdx);

        const mult = MULTIPLIER_TABLES[risk][bucketIdx] ?? 0.4;
        const payout = Math.round(betAmount * mult);
        setPracticeBalance((prev) => prev - betAmount + payout);
        setRecentDrops((prev) => [mult, ...prev].slice(0, 10));
        const won = payout >= betAmount;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text: `বল পড়েছে ${mult}x পকেটে → +৳${payout.toLocaleString()}`,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বল ড্রপ করা সম্ভব হয়নি।');
    } finally {
      if (mountedRef.current) setDropping(false);
    }
  };

  const activeTable = MULTIPLIER_TABLES[risk];

  return (
    <div className={`rounded-2xl bg-gradient-to-b ${theme.shell} border p-4 md:p-6 shadow-2xl`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-rose-600 flex items-center justify-center shadow-lg">
            {themeKey === 'goal' ? (
              <Trophy className="w-5 h-5 text-white" />
            ) : themeKey === 'super_elements' ? (
              <Flame className="w-5 h-5 text-white" />
            ) : (
              <CircleDot className="w-5 h-5 text-white" />
            )}
          </div>
          <div>
            <h2 className="font-display text-xl md:text-2xl font-bold text-white flex items-center gap-2">
              <span>{displayTitle}</span>
              <span className={`text-[11px] font-sans px-2 py-0.5 rounded border ${theme.badge}`}>
                {providerBadge || 'প্লিঙ্কো পিরামিড'}
              </span>
            </h2>
            <p className="text-xs text-slate-300/80">{theme.subtitle}</p>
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

      {/* Recent Drop Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
        {recentDrops.map((m, idx) => (
          <span
            key={`${m}-${idx}`}
            className={`px-2.5 py-0.5 rounded text-[11px] font-mono-tabular font-bold shrink-0 border ${
              m >= 4
                ? 'bg-rose-500/25 border-rose-400/50 text-rose-200'
                : m >= 1.1
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-800/80 border-slate-700 text-slate-300'
            }`}
          >
            {m}x
          </span>
        ))}
      </div>

      {/* Peg Pyramid Board */}
      <div className={`rounded-xl border ${theme.board} p-3 sm:p-4 mb-4`}>
        <div className="max-w-lg mx-auto">
          <svg viewBox="0 0 380 235" className="w-full h-auto select-none">
            {/* 10 Rows of Pegs (Row r has r + 3 pegs) */}
            {Array.from({ length: 10 }, (_, row) => {
              const count = row + 3;
              const y = 26 + row * 19;
              const spacing = 28;
              const startX = 190 - ((count - 1) * spacing) / 2;
              return Array.from({ length: count }, (__, col) => (
                <circle
                  key={`${row}-${col}`}
                  cx={startX + col * spacing}
                  cy={y}
                  r="3.4"
                  fill={theme.pegColor}
                  opacity="0.9"
                />
              ));
            })}

            {/* Animated Falling Ball */}
            {ballPos && (
              <g>
                <circle
                  cx={ballPos.x}
                  cy={ballPos.y}
                  r="11"
                  fill={theme.ballGlow}
                  opacity="0.35"
                />
                <circle
                  cx={ballPos.x}
                  cy={ballPos.y}
                  r="7"
                  fill={theme.ballColor}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              </g>
            )}
          </svg>

          {/* 11 Bottom Multiplier Buckets */}
          <div className="grid grid-cols-11 gap-1 mt-1">
            {activeTable.map((mult, idx) => {
              const isHit = landedBucket === idx;
              const isEdge = idx <= 1 || idx >= 9;
              const isMid = idx >= 4 && idx <= 6;
              return (
                <div
                  key={idx}
                  className={`py-1.5 rounded-md text-center font-mono-tabular text-[10px] sm:text-xs font-black border transition-transform ${
                    isHit ? 'scale-110 ring-2 ring-white z-10' : ''
                  } ${
                    isEdge
                      ? 'bg-rose-600/85 border-rose-400 text-white'
                      : isMid
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                        : 'bg-orange-500/65 border-orange-400 text-white'
                  }`}
                >
                  {mult}x
                </div>
              );
            })}
          </div>
        </div>

        {/* Result Banner */}
        <div className="mt-3 min-h-[34px] flex items-center justify-center">
          {resultMsg ? (
            <div
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold ${
                resultMsg.won
                  ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-900/80 border border-slate-700 text-slate-300'
              }`}
            >
              {resultMsg.text}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 text-center">
              বল যত বেশি পাশে পড়বে, গুণক (Multiplier) তত বেশি হবে!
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
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#090D16]/85 border border-slate-800 rounded-xl p-3.5 sm:p-4">
        <div className="md:col-span-4 space-y-1.5">
          <label className="text-xs font-medium text-slate-300">ঝুঁকির ধরন (Risk)</label>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'low', label: 'কম' },
                { id: 'medium', label: 'মাঝারি' },
                { id: 'high', label: 'বেশি' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={dropping}
                onClick={() => setRisk(opt.id)}
                className={`h-9 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  risk === opt.id
                    ? 'bg-indigo-600 border-amber-300 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-5 space-y-1.5">
          <label className="text-xs font-medium text-slate-300">বাজির পরিমাণ (৳)</label>
          <div className="flex flex-wrap items-center gap-1.5">
            {[10, 50, 100, 500].map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={dropping}
                onClick={() => setBetAmount(preset)}
                className={`h-9 px-2.5 rounded-lg text-xs font-mono-tabular font-semibold border cursor-pointer ${
                  betAmount === preset
                    ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                {preset}
              </button>
            ))}
            <input
              type="number"
              min={minBet}
              max={maxBet}
              disabled={dropping}
              value={betAmount}
              onChange={(e) => setBetAmount(Math.max(1, Number(e.target.value) || 0))}
              className="w-20 h-9 px-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        <div className="md:col-span-3 flex flex-col justify-between gap-1.5">
          <button
            type="button"
            disabled={dropping}
            onClick={() => void handleDrop()}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-[#16A34A] to-[#22C55E] text-white font-black text-sm shadow-lg hover:brightness-110 disabled:opacity-60 cursor-pointer"
          >
            {dropping ? 'বল পড়ছে...' : 'বল ছাড়ুন (DROP)'}
          </button>
          <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>ব্যালেন্স: ৳{activeBalance.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
