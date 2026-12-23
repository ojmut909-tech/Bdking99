import { Crown, Flame, Shield, Sparkles, Star, Trophy, Zap } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

interface SlotSymbolDef {
  label: string;
  glyph: string;
  cellBg: string;
  textColor: string;
}

interface SlotTheme {
  shell: string;
  board: string;
  accentText: string;
  badge: string;
  subtitle: string;
  symbols: [
    SlotSymbolDef,
    SlotSymbolDef,
    SlotSymbolDef,
    SlotSymbolDef,
    SlotSymbolDef,
    SlotSymbolDef,
    SlotSymbolDef,
  ];
}

const SLOT_THEMES: Record<string, SlotTheme> = {
  boxing: {
    shell: 'from-[#450A0A] via-[#260606] to-[#0D0303] border-rose-500/45',
    board: 'bg-[#170404] border-rose-500/45',
    accentText: 'text-amber-300',
    badge: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    subtitle: 'বক্সিং রিং ৫×৩ স্লট · চ্যাম্পিয়ন বেল্ট ও স্ক্যাটার বোনাস!',
    symbols: [
      { label: 'J', glyph: 'J', cellBg: 'from-slate-900 to-slate-950 border-slate-700', textColor: 'text-slate-200' },
      { label: 'Q', glyph: 'Q', cellBg: 'from-slate-900 to-slate-950 border-slate-700', textColor: 'text-rose-300' },
      { label: 'বেল', glyph: '🔔', cellBg: 'from-amber-950 to-slate-950 border-amber-500/40', textColor: 'text-amber-300' },
      { label: 'গ্লাভস', glyph: '🥊', cellBg: 'from-rose-950 to-red-950 border-rose-400/50', textColor: 'text-rose-200' },
      { label: 'বেল্ট', glyph: '🏆', cellBg: 'from-amber-900 to-yellow-950 border-amber-400/60', textColor: 'text-yellow-300' },
      { label: 'WILD', glyph: '👑', cellBg: 'from-red-700 to-amber-700 border-yellow-300', textColor: 'text-yellow-200' },
      { label: 'SCATTER', glyph: '⚡', cellBg: 'from-purple-900 to-rose-900 border-pink-300', textColor: 'text-pink-200' },
    ],
  },
  western: {
    shell: 'from-[#451A03] via-[#291103] to-[#110701] border-amber-500/45',
    board: 'bg-[#190A02] border-amber-500/45',
    accentText: 'text-amber-200',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    subtitle: 'ওয়াইল্ড ওয়েস্ট বাউন্টি স্লট · গোল্ড ব্যাগ ও শেরিফ ওয়াইল্ড!',
    symbols: [
      { label: 'বোতল', glyph: '🍾', cellBg: 'from-stone-900 to-stone-950 border-stone-700', textColor: 'text-amber-200' },
      { label: 'কম্পাস', glyph: '🧭', cellBg: 'from-stone-900 to-stone-950 border-amber-800', textColor: 'text-amber-300' },
      { label: 'হ্যাট', glyph: '🤠', cellBg: 'from-amber-950 to-stone-950 border-amber-600/50', textColor: 'text-amber-200' },
      { label: 'গোল্ড ব্যাগ', glyph: '💰', cellBg: 'from-yellow-950 to-amber-950 border-yellow-500/50', textColor: 'text-yellow-300' },
      { label: 'পিস্তল', glyph: '🔫', cellBg: 'from-orange-950 to-red-950 border-orange-400/60', textColor: 'text-orange-200' },
      { label: 'WILD', glyph: '⭐', cellBg: 'from-amber-600 to-yellow-700 border-white', textColor: 'text-white' },
      { label: 'SCATTER', glyph: '💎', cellBg: 'from-rose-900 to-amber-900 border-amber-300', textColor: 'text-amber-200' },
    ],
  },
  aztec: {
    shell: 'from-[#3B2F0B] via-[#1F1A06] to-[#0B0902] border-yellow-500/45',
    board: 'bg-[#141104] border-yellow-500/45',
    accentText: 'text-yellow-300',
    badge: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/40',
    subtitle: 'প্রাচীন আজটেক ধনভাণ্ডার · সূর্যমন্দির ও গোল্ডেন আইডল!',
    symbols: [
      { label: 'পাতা', glyph: '🌿', cellBg: 'from-emerald-950 to-slate-950 border-emerald-700/50', textColor: 'text-emerald-300' },
      { label: 'কয়েন', glyph: '🪙', cellBg: 'from-amber-950 to-slate-950 border-amber-600/50', textColor: 'text-amber-300' },
      { label: 'জেড', glyph: '🟢', cellBg: 'from-teal-950 to-emerald-950 border-teal-400/50', textColor: 'text-teal-200' },
      { label: 'জাগুয়ার', glyph: '🐆', cellBg: 'from-orange-950 to-amber-950 border-orange-400/50', textColor: 'text-orange-200' },
      { label: 'মাস্ক', glyph: '🗿', cellBg: 'from-yellow-900 to-amber-950 border-yellow-400/60', textColor: 'text-yellow-200' },
      { label: 'WILD', glyph: '☀️', cellBg: 'from-amber-500 to-orange-700 border-yellow-200', textColor: 'text-white' },
      { label: 'SCATTER', glyph: '🔺', cellBg: 'from-emerald-800 to-teal-950 border-yellow-300', textColor: 'text-yellow-200' },
    ],
  },
  candy: {
    shell: 'from-[#581C87] via-[#3B0764] to-[#1A032D] border-pink-400/45',
    board: 'bg-[#25063D] border-pink-400/45',
    accentText: 'text-pink-200',
    badge: 'bg-pink-500/20 text-pink-200 border-pink-400/40',
    subtitle: 'মিষ্টি ক্যান্ডি ও সুগার টেডি ৫×৩ স্লট · ১০০০x মাল্টিপ্লায়ার!',
    symbols: [
      { label: 'চেরি', glyph: '🍒', cellBg: 'from-rose-950 to-purple-950 border-rose-500/40', textColor: 'text-rose-200' },
      { label: 'স্ট্রবেরি', glyph: '🍓', cellBg: 'from-pink-950 to-purple-950 border-pink-500/40', textColor: 'text-pink-200' },
      { label: 'ডোনাট', glyph: '🍩', cellBg: 'from-fuchsia-950 to-purple-950 border-fuchsia-400/50', textColor: 'text-fuchsia-200' },
      { label: 'কাপকেক', glyph: '🧁', cellBg: 'from-violet-900 to-purple-950 border-violet-400/50', textColor: 'text-violet-200' },
      { label: 'সুগার টেডি', glyph: '🧸', cellBg: 'from-sky-900 to-indigo-950 border-sky-300/60', textColor: 'text-sky-200' },
      { label: 'WILD', glyph: '🍭', cellBg: 'from-pink-600 to-fuchsia-700 border-yellow-300', textColor: 'text-white' },
      { label: 'SCATTER', glyph: '🍬', cellBg: 'from-amber-600 to-rose-700 border-white', textColor: 'text-white' },
    ],
  },
  egypt: {
    shell: 'from-[#1E293B] via-[#0F172A] to-[#050810] border-amber-400/45',
    board: 'bg-[#090F1D] border-amber-400/45',
    accentText: 'text-amber-300',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    subtitle: 'মিশরের আনুবিস ও ফারাও রত্ন · পিরামিড স্ক্যাটার বোনাস!',
    symbols: [
      { label: 'আঙ্খ', glyph: '☥', cellBg: 'from-slate-900 to-slate-950 border-slate-700', textColor: 'text-amber-200' },
      { label: 'চোখ', glyph: '👁️', cellBg: 'from-slate-900 to-slate-950 border-sky-700/50', textColor: 'text-sky-300' },
      { label: 'স্কারাব', glyph: '🪲', cellBg: 'from-cyan-950 to-slate-950 border-cyan-500/50', textColor: 'text-cyan-200' },
      { label: 'মুকুট', glyph: '🏺', cellBg: 'from-amber-950 to-slate-950 border-amber-500/50', textColor: 'text-amber-300' },
      { label: 'আনুবিস', glyph: '🐺', cellBg: 'from-indigo-950 to-slate-950 border-amber-400/60', textColor: 'text-amber-200' },
      { label: 'WILD', glyph: '👑', cellBg: 'from-amber-600 to-yellow-700 border-yellow-200', textColor: 'text-white' },
      { label: 'SCATTER', glyph: '🐪', cellBg: 'from-sky-800 to-indigo-950 border-amber-300', textColor: 'text-amber-200' },
    ],
  },
  olympus: {
    shell: 'from-[#1E1B4B] via-[#172554] to-[#090D1F] border-sky-400/45',
    board: 'bg-[#0B1330] border-sky-400/45',
    accentText: 'text-sky-200',
    badge: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    subtitle: 'জিউসের অলিম্পাস দরজা · বজ্রপাত ও ৫০০০x পর্যন্ত জয়!',
    symbols: [
      { label: 'নীলা', glyph: '🔷', cellBg: 'from-blue-950 to-slate-950 border-blue-600/40', textColor: 'text-sky-300' },
      { label: 'পান্না', glyph: '💚', cellBg: 'from-emerald-950 to-slate-950 border-emerald-500/40', textColor: 'text-emerald-300' },
      { label: 'আংটি', glyph: '💍', cellBg: 'from-indigo-950 to-slate-950 border-indigo-400/50', textColor: 'text-indigo-200' },
      { label: 'বালিঘড়ি', glyph: '⏳', cellBg: 'from-amber-950 to-indigo-950 border-amber-400/50', textColor: 'text-amber-200' },
      { label: 'রাজমুকুট', glyph: '👑', cellBg: 'from-yellow-900 to-indigo-950 border-yellow-400/60', textColor: 'text-yellow-200' },
      { label: 'WILD', glyph: '⚡', cellBg: 'from-sky-500 to-indigo-700 border-yellow-300', textColor: 'text-yellow-200' },
      { label: 'SCATTER', glyph: '🔱', cellBg: 'from-amber-600 to-purple-800 border-white', textColor: 'text-white' },
    ],
  },
  garuda: {
    shell: 'from-[#7C2D12] via-[#431407] to-[#1A0702] border-orange-400/45',
    board: 'bg-[#290B03] border-orange-400/45',
    accentText: 'text-amber-200',
    badge: 'bg-orange-500/20 text-orange-200 border-orange-400/40',
    subtitle: 'গরুড় যোদ্ধা ও ড্রাগন অগ্নি-রিল · ৫০০x সোনার পাখি জয়!',
    symbols: [
      { label: 'পাখা', glyph: '🪶', cellBg: 'from-stone-900 to-stone-950 border-amber-700/40', textColor: 'text-amber-200' },
      { label: 'ঢাক', glyph: '🥁', cellBg: 'from-red-950 to-stone-950 border-red-600/40', textColor: 'text-rose-200' },
      { label: 'ড্রাগন', glyph: '🐉', cellBg: 'from-orange-950 to-red-950 border-orange-500/50', textColor: 'text-orange-200' },
      { label: 'ফিনিক্স', glyph: '🔥', cellBg: 'from-rose-900 to-amber-950 border-rose-400/50', textColor: 'text-amber-200' },
      { label: 'গরুড়', glyph: '🦅', cellBg: 'from-amber-900 to-yellow-950 border-yellow-400/60', textColor: 'text-yellow-200' },
      { label: 'WILD', glyph: '🛡️', cellBg: 'from-amber-600 to-red-700 border-yellow-200', textColor: 'text-white' },
      { label: 'SCATTER', glyph: '🌟', cellBg: 'from-yellow-600 to-orange-700 border-white', textColor: 'text-white' },
    ],
  },
  empire: {
    shell: 'from-[#4C1D95] via-[#2E1065] to-[#110524] border-purple-400/45',
    board: 'bg-[#1D093E] border-amber-400/45',
    accentText: 'text-amber-200',
    badge: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
    subtitle: 'গোল্ডেন সাম্রাজ্য ৫×৩ স্লট · ১০ পে-লাইনে সম্রাটের ধন!',
    symbols: [
      { label: 'A', glyph: 'A', cellBg: 'from-purple-950 to-slate-950 border-purple-700/40', textColor: 'text-purple-200' },
      { label: 'K', glyph: 'K', cellBg: 'from-purple-950 to-slate-950 border-purple-700/40', textColor: 'text-amber-200' },
      { label: 'তলোয়ার', glyph: '⚔️', cellBg: 'from-indigo-950 to-purple-950 border-indigo-400/50', textColor: 'text-indigo-200' },
      { label: 'ঢাল', glyph: '🛡️', cellBg: 'from-fuchsia-950 to-purple-950 border-fuchsia-400/50', textColor: 'text-fuchsia-200' },
      { label: 'রাজমুকুট', glyph: '👑', cellBg: 'from-amber-900 to-purple-950 border-amber-400/60', textColor: 'text-amber-200' },
      { label: 'WILD', glyph: '🦁', cellBg: 'from-amber-500 to-purple-700 border-yellow-200', textColor: 'text-white' },
      { label: 'SCATTER', glyph: '🏛️', cellBg: 'from-rose-700 to-amber-700 border-white', textColor: 'text-white' },
    ],
  },
};

function randomGrid(): number[][] {
  const weights = [24, 21, 18, 15, 11, 5, 6];
  const tot = weights.reduce((a, b) => a + b, 0);
  const pick = () => {
    let r = Math.random() * tot;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  };
  return Array.from({ length: 5 }, () => Array.from({ length: 3 }, () => pick()));
}

const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 1, 2, 1],
  [1, 2, 1, 0, 1],
  [0, 1, 1, 1, 0],
];

export function ThemedVideoSlotGame({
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
  const theme = SLOT_THEMES[themeKey || 'empire'] || SLOT_THEMES.empire;
  const displayTitle = variantTitle || 'গোল্ডেন এম্পায়ার';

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
  const [turbo, setTurbo] = useState(false);
  const [grid, setGrid] = useState<number[][]>(() => [
    [4, 2, 0],
    [4, 5, 1],
    [4, 6, 2],
    [3, 5, 4],
    [6, 3, 1],
  ]);
  const [winPositions, setWinPositions] = useState<Set<string>>(new Set());
  const [spinning, setSpinning] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const highlightWinCells = (linesHit: number[], scatterPos: string[]) => {
    const keys = new Set<string>(scatterPos);
    linesHit.forEach((lineIdx) => {
      PAYLINES[lineIdx]?.forEach((r, c) => keys.add(`${c}-${r}`));
    });
    setWinPositions(keys);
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
    setWinPositions(new Set());
    if (soundEnabled) playTone('spin');

    const spinTimer = window.setInterval(() => {
      setGrid(randomGrid());
    }, 80);

    try {
      if (user) {
        const res = await api.playInstantGame('video_slot', betAmount, {
          themeKey,
          variantName: displayTitle,
        });
        await new Promise((r) => setTimeout(r, turbo ? 240 : 560));
        window.clearInterval(spinTimer);

        const nextGrid = (res.details.grid as number[][]) || randomGrid();
        const winLines = (res.details.winningLines as number[]) || [];
        const scatters = (res.details.scatterPositions as string[]) || [];
        setGrid(nextGrid);
        highlightWinCells(winLines, scatters.length >= 3 ? scatters : []);
        updateWallet(res.wallet);
        prependGameHistory(res.entry);

        const won = res.entry.payout > 0;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text: won
            ? `${res.entry.outcomeSummary} → +৳${res.entry.payout.toLocaleString()}`
            : `কোনো পে-লাইন মেলেনি · −৳${betAmount.toLocaleString()}`,
        });
      } else {
        await new Promise((r) => setTimeout(r, turbo ? 240 : 560));
        window.clearInterval(spinTimer);

        const nextGrid = randomGrid();
        const paytable: Record<number, [number, number, number]> = {
          0: [0.2, 0.5, 1.5],
          1: [0.25, 0.7, 2.0],
          2: [0.4, 1.0, 3.0],
          3: [0.6, 1.6, 5.0],
          4: [1.0, 2.8, 9.0],
          5: [2.0, 6.0, 20.0],
        };
        let totalMult = 0;
        const winLines: number[] = [];
        PAYLINES.forEach((line, lineIdx) => {
          const lineSyms = line.map((r, c) => nextGrid[c][r]);
          if (lineSyms[0] === 6) return;
          let target = lineSyms[0];
          if (target === 5) {
            const nonW = lineSyms.find((s) => s !== 5 && s !== 6);
            target = nonW !== undefined ? nonW : 5;
          }
          let count = 0;
          for (const s of lineSyms) {
            if (s === target || s === 5) count += 1;
            else break;
          }
          if (count >= 3 && paytable[target]) {
            totalMult += paytable[target][count - 3];
            winLines.push(lineIdx);
          }
        });
        const scatterPos: string[] = [];
        for (let c = 0; c < 5; c++) {
          for (let r = 0; r < 3; r++) {
            if (nextGrid[c][r] === 6) scatterPos.push(`${c}-${r}`);
          }
        }
        if (scatterPos.length >= 3) {
          totalMult += scatterPos.length === 3 ? 3 : scatterPos.length === 4 ? 10 : 35;
        }
        const mult = Math.min(120, Math.round(totalMult * 100) / 100);
        const payout = Math.round(betAmount * mult);

        setGrid(nextGrid);
        highlightWinCells(winLines, scatterPos.length >= 3 ? scatterPos : []);
        setPracticeBalance((prev) => prev - betAmount + payout);
        const won = payout > 0;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text: won
            ? `${winLines.length} পে-লাইন (${mult}x) → +৳${payout.toLocaleString()}`
            : `কোনো পে-লাইন মেলেনি · −৳${betAmount.toLocaleString()}`,
        });
      }
    } catch (err) {
      window.clearInterval(spinTimer);
      setError(err instanceof Error ? err.message : 'স্পিন সম্পন্ন করা যায়নি।');
    } finally {
      setSpinning(false);
    }
  };

  const renderIcon = () => {
    switch (themeKey) {
      case 'boxing':
        return <Trophy className="w-5 h-5 text-white" />;
      case 'olympus':
        return <Zap className="w-5 h-5 text-white" />;
      case 'garuda':
        return <Flame className="w-5 h-5 text-white" />;
      case 'candy':
        return <Sparkles className="w-5 h-5 text-white" />;
      case 'aztec':
        return <Shield className="w-5 h-5 text-white" />;
      case 'western':
        return <Star className="w-5 h-5 text-white" />;
      default:
        return <Crown className="w-5 h-5 text-white" />;
    }
  };

  return (
    <div className={`rounded-2xl bg-gradient-to-b ${theme.shell} border p-4 md:p-6 shadow-2xl`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 flex items-center justify-center shadow-lg">
            {renderIcon()}
          </div>
          <div>
            <h2 className={`font-display text-xl md:text-2xl font-bold ${theme.accentText} flex items-center gap-2`}>
              <span>{displayTitle}</span>
              <span className={`text-[11px] font-sans px-2 py-0.5 rounded border ${theme.badge}`}>
                {providerBadge || '১০ পে-লাইন'}
              </span>
            </h2>
            <p className="text-xs text-slate-200/75">{theme.subtitle}</p>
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

      {/* 5x3 Action Video Slot Board */}
      <div className={`rounded-xl border-2 ${theme.board} p-2.5 sm:p-4 mb-4 shadow-inner`}>
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 max-w-2xl mx-auto">
          {Array.from({ length: 5 }, (_, col) => (
            <div key={col} className="flex flex-col gap-1.5 sm:gap-2.5">
              {Array.from({ length: 3 }, (_, row) => {
                const symIdx = grid[col]?.[row] ?? 0;
                const def = theme.symbols[symIdx] || theme.symbols[0];
                const isWin = winPositions.has(`${col}-${row}`);
                return (
                  <div
                    key={`${col}-${row}`}
                    className={`aspect-square rounded-xl border-2 bg-gradient-to-b ${def.cellBg} flex flex-col items-center justify-center p-1 transition-all duration-150 ${
                      isWin
                        ? 'ring-2 ring-amber-300 scale-105 shadow-[0_0_16px_rgba(251,191,36,0.7)] z-10'
                        : spinning
                          ? 'scale-95 opacity-80'
                          : ''
                    }`}
                  >
                    <span className={`text-2xl sm:text-3xl font-black leading-none ${def.textColor}`}>
                      {def.glyph}
                    </span>
                    <span className="mt-1 text-[9px] sm:text-[10px] font-bold text-white/85 truncate max-w-full">
                      {def.label}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Result Banner */}
        <div className="mt-4 min-h-[36px] flex items-center justify-center">
          {resultMsg ? (
            <div
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold ${
                resultMsg.won
                  ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                  : 'bg-black/45 border border-white/10 text-slate-300'
              }`}
            >
              {resultMsg.text}
            </div>
          ) : (
            <p className="text-[11px] text-slate-300/75 text-center">
              বাম থেকে ডানে ৩টি মিললে জয় · ৩+ স্ক্যাটার ({theme.symbols[6].glyph}) পেলে সরাসরি বোনাস!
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
      <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4 bg-black/40 border border-white/10 rounded-xl p-3.5 sm:p-4">
        <div className="space-y-2 flex-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-200">বাজির পরিমাণ (৳)</label>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono-tabular font-bold text-amber-300">
                ৳{activeBalance.toLocaleString()}
              </span>
              <button
                type="button"
                onClick={() => setTurbo((t) => !t)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                  turbo
                    ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                    : 'bg-black/50 border-white/15 text-slate-300'
                }`}
              >
                <Zap className="w-3 h-3" />
                <span>টার্বো {turbo ? 'চালু' : 'বন্ধ'}</span>
              </button>
            </div>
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
                    ? 'bg-amber-600 border-amber-300 text-white'
                    : 'bg-black/45 border-white/15 text-slate-200 hover:text-white'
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
          className="min-h-[52px] px-8 rounded-xl bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#EAB308] text-slate-950 font-black text-base shadow-lg hover:brightness-110 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
        >
          {spinning ? 'ঘুরছে...' : 'স্পিন করুন'}
        </button>
      </div>
    </div>
  );
}
