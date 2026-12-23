import { Crosshair, Fish, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

type TargetTier = 'small' | 'medium' | 'boss' | 'dragon';

interface SwimmingFish {
  uid: string;
  tier: TargetTier;
  nameBn: string;
  multText: string;
  topPct: number;
  leftPct: number;
  facingRight: boolean;
  emoji: string;
  badgeColor: string;
}

const FISH_BLUEPRINTS: Omit<SwimmingFish, 'uid' | 'topPct' | 'leftPct' | 'facingRight'>[] = [
  { tier: 'small', nameBn: 'গোল্ড ফিশ', multText: '2x', emoji: '🐠', badgeColor: 'bg-sky-500/80' },
  { tier: 'small', nameBn: 'সিলভার ফিশ', multText: '2x', emoji: '🐟', badgeColor: 'bg-cyan-500/80' },
  { tier: 'medium', nameBn: 'জায়ান্ট কচ্ছপ', multText: '4x', emoji: '🐢', badgeColor: 'bg-emerald-500/85' },
  { tier: 'medium', nameBn: 'পাফার ফিশ', multText: '4x', emoji: '🐡', badgeColor: 'bg-teal-500/85' },
  { tier: 'boss', nameBn: 'গোল্ডেন শার্ক', multText: '12x', emoji: '🦈', badgeColor: 'bg-amber-500/90 text-slate-950' },
  { tier: 'dragon', nameBn: 'ড্রাগন বস', multText: '45x–90x', emoji: '🐉', badgeColor: 'bg-rose-600/95' },
];

const DINO_BLUEPRINTS: Omit<SwimmingFish, 'uid' | 'topPct' | 'leftPct' | 'facingRight'>[] = [
  { tier: 'small', nameBn: 'বেবি ডাইনো', multText: '2x', emoji: '🦎', badgeColor: 'bg-emerald-500/85' },
  { tier: 'small', nameBn: 'টেরোড্যাক্টিল', multText: '2x', emoji: '🦅', badgeColor: 'bg-lime-600/85' },
  { tier: 'medium', nameBn: 'ভেলোসির‍্যাপ্টর', multText: '4x', emoji: '🦖', badgeColor: 'bg-green-600/90' },
  { tier: 'medium', nameBn: 'ট্রাইসেরাটপস', multText: '4x', emoji: '🦕', badgeColor: 'bg-teal-600/90' },
  { tier: 'boss', nameBn: 'সোনালী স্টেগো', multText: '12x', emoji: '🐊', badgeColor: 'bg-amber-500/95 text-slate-950' },
  { tier: 'dragon', nameBn: 'টি-রেক্স বস', multText: '45x–90x', emoji: '🦖', badgeColor: 'bg-rose-600/95' },
];

const DRAGON_REEF_BLUEPRINTS: Omit<SwimmingFish, 'uid' | 'topPct' | 'leftPct' | 'facingRight'>[] = [
  { tier: 'small', nameBn: 'গোল্ড কোই', multText: '2x', emoji: '🐠', badgeColor: 'bg-amber-500/85 text-slate-950' },
  { tier: 'small', nameBn: 'জেলি স্টার', multText: '2x', emoji: '🪼', badgeColor: 'bg-orange-500/85' },
  { tier: 'medium', nameBn: 'অগ্নি কচ্ছপ', multText: '4x', emoji: '🐢', badgeColor: 'bg-red-500/85' },
  { tier: 'medium', nameBn: 'অক্টোপাস', multText: '4x', emoji: '🐙', badgeColor: 'bg-rose-500/85' },
  { tier: 'boss', nameBn: 'সিলভার ড্রাগন', multText: '12x', emoji: '🦈', badgeColor: 'bg-yellow-500/95 text-slate-950' },
  { tier: 'dragon', nameBn: 'মহা ড্রাগন', multText: '45x–90x', emoji: '🐉', badgeColor: 'bg-rose-600/95' },
];

function createPondFish(themeKey?: string): SwimmingFish[] {
  const pool =
    themeKey === 'dino'
      ? DINO_BLUEPRINTS
      : themeKey === 'dragon_reef'
        ? DRAGON_REEF_BLUEPRINTS
        : FISH_BLUEPRINTS;
  const slots: { tierIdx: number; top: number; left: number; right: boolean }[] = [
    { tierIdx: 0, top: 18, left: 16, right: true },
    { tierIdx: 1, top: 68, left: 24, right: false },
    { tierIdx: 2, top: 44, left: 48, right: true },
    { tierIdx: 3, top: 22, left: 74, right: false },
    { tierIdx: 4, top: 64, left: 72, right: false },
    { tierIdx: 5, top: 36, left: 22, right: true },
    { tierIdx: 0, top: 76, left: 52, right: true },
  ];
  return slots.map((s, idx) => {
    const bp = pool[s.tierIdx];
    return {
      ...bp,
      uid: `fish-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      topPct: s.top,
      leftPct: s.left,
      facingRight: s.right,
    };
  });
}

export function MegaFishingGame({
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
  const displayTitle = variantTitle || 'মেগা ফিশিং (Mega Fishing)';

  const [betAmount, setBetAmount] = useState<number>(25);
  const [pondFish, setPondFish] = useState<SwimmingFish[]>(() => createPondFish(themeKey));
  const [firingId, setFiringId] = useState<string | null>(null);
  const [splashMsg, setSplashMsg] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPondFish(createPondFish(themeKey));
  }, [themeKey]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPondFish((prev) =>
        prev.map((f) => {
          const step = f.tier === 'dragon' ? 5 : f.tier === 'boss' ? 7 : 9;
          let nextLeft = f.leftPct + (f.facingRight ? step : -step);
          let nextFacing = f.facingRight;
          if (nextLeft > 86) {
            nextLeft = 86;
            nextFacing = false;
          } else if (nextLeft < 10) {
            nextLeft = 10;
            nextFacing = true;
          }
          const deltaTop = (Math.random() - 0.5) * 10;
          const nextTop = Math.max(14, Math.min(78, f.topPct + deltaTop));
          return { ...f, leftPct: nextLeft, topPct: nextTop, facingRight: nextFacing };
        })
      );
    }, 900);
    return () => window.clearInterval(timer);
  }, []);

  const handleShoot = async (fish: SwimmingFish) => {
    setError(null);
    if (firingId) return;
    if (config && !config.enabled) {
      setError('এই গেমটি সাময়িকভাবে বন্ধ আছে।');
      return;
    }
    if (betAmount < minBet || betAmount > maxBet) {
      setError(`ক্যানন পাওয়ার ৳${minBet} থেকে ৳${maxBet.toLocaleString()} এর মধ্যে হতে হবে।`);
      return;
    }
    if (activeBalance < betAmount) {
      setError('গুলি ছোড়ার জন্য পর্যাপ্ত ব্যালেন্স নেই।');
      return;
    }

    setFiringId(fish.uid);
    if (soundEnabled) playTone('click');

    try {
      if (user) {
        const res = await api.playInstantGame('mega_fishing', betAmount, {
          targetTier: fish.tier,
          variantName: displayTitle,
        });
        updateWallet(res.wallet);
        prependGameHistory(res.entry);

        const hit = Boolean(res.details.hit);
        const crit = Boolean(res.details.crit);
        if (soundEnabled) playTone(hit ? 'win' : 'loss');
        setSplashMsg({
          won: hit,
          text: hit
            ? `দারুণ শিকার! ${fish.nameBn}${crit ? ' (ক্রিটিক্যাল ২x!)' : ''} ধরা পড়েছে → +৳${res.entry.payout.toLocaleString()}`
            : `লক্ষ্যভ্রষ্ট! ${fish.nameBn} জাল ছিঁড়ে পালিয়ে গেছে (−৳${betAmount.toLocaleString()})`,
        });
      } else {
        const cfg: Record<TargetTier, { prob: number; mult: number }> = {
          small: { prob: 0.46, mult: 2 },
          medium: { prob: 0.24, mult: 4 },
          boss: { prob: 0.085, mult: 12 },
          dragon: { prob: 0.024, mult: 45 },
        };
        const c = cfg[fish.tier];
        const hit = Math.random() < c.prob;
        const crit = hit && Math.random() < 0.12;
        const payout = hit ? Math.round(betAmount * c.mult * (crit ? 2 : 1)) : 0;
        setPracticeBalance((prev) => prev - betAmount + payout);
        if (soundEnabled) playTone(hit ? 'win' : 'loss');
        setSplashMsg({
          won: hit,
          text: hit
            ? `দারুণ শিকার! ${fish.nameBn} → +৳${payout.toLocaleString()}`
            : `${fish.nameBn} পালিয়ে গেছে (−৳${betAmount.toLocaleString()})`,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'গুলি চালানো সম্ভব হয়নি।');
    } finally {
      window.setTimeout(() => setFiringId(null), 180);
    }
  };

  const tankTheme =
    themeKey === 'dino'
      ? {
          shell: 'from-[#064E3B] via-[#052E16] to-[#021208] border-emerald-400/35',
          tank: 'from-[#0B3B24] via-[#072617] to-[#03120B] border-emerald-400/40',
          desc: 'জুরাসিক ডাইনোসরদের লক্ষ্য করে ক্যানন ফায়ার করুন · টি-রেক্স বসে ৯০x জয়!',
        }
      : themeKey === 'dragon_reef'
        ? {
            shell: 'from-[#451A03] via-[#271103] to-[#110802] border-amber-400/35',
            tank: 'from-[#5B2108] via-[#3A1405] to-[#1C0902] border-amber-400/40',
            desc: 'গোল্ডেন ড্রাগন ও সাগরের মহারত্ন শিকার করুন · ৯০x পর্যন্ত জয়!',
          }
        : {
            shell: 'from-[#062C46] via-[#041D30] to-[#03121E] border-sky-400/35',
            tank: 'from-[#074469] via-[#052E4A] to-[#031A2C] border-sky-400/40',
            desc: 'যেকোনো মাছে ট্যাপ করে ক্যানন ফায়ার করুন · ড্রাগন বস ধরলে ৯০x পর্যন্ত জয়!',
          };

  return (
    <div className={`rounded-2xl bg-gradient-to-b ${tankTheme.shell} border p-4 md:p-6 shadow-2xl`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-700 flex items-center justify-center shadow-lg">
            <Fish className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-display text-xl md:text-2xl font-bold text-sky-100 flex items-center gap-2">
              <span>{displayTitle}</span>
              <span className="text-[11px] font-sans px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/40">
                {providerBadge || 'JILI ফিশিং'}
              </span>
            </h2>
            <p className="text-xs text-sky-200/75">{tankTheme.desc}</p>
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

      {/* Interactive Underwater Tank */}
      <div className={`relative rounded-2xl overflow-hidden bg-gradient-to-b ${tankTheme.tank} border-2 h-[270px] sm:h-[310px] mb-4 select-none`}>
        {/* Water Caustics & Bubbles */}
        <div
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, rgba(56,189,248,0.45), transparent 40%), radial-gradient(circle at 80% 35%, rgba(14,165,233,0.4), transparent 45%)',
          }}
        />

        {/* Swimming Fish Targets */}
        {pondFish.map((fish) => {
          const isTargeted = firingId === fish.uid;
          return (
            <button
              key={fish.uid}
              type="button"
              onClick={() => void handleShoot(fish)}
              style={{ top: `${fish.topPct}%`, left: `${fish.leftPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 transition-all duration-700 ease-in-out cursor-crosshair group ${
                isTargeted ? 'scale-125 z-20' : 'hover:scale-110 z-10'
              }`}
            >
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular font-black text-white shadow ${fish.badgeColor}`}
              >
                {fish.multText}
              </span>
              <span
                className={`text-3xl sm:text-4xl drop-shadow-lg transition-transform ${
                  fish.facingRight ? '-scale-x-100' : ''
                }`}
              >
                {fish.emoji}
              </span>
              <span className="text-[9px] font-semibold text-sky-100 bg-black/45 px-1.5 rounded opacity-90 group-hover:opacity-100">
                {fish.nameBn}
              </span>
              {isTargeted && (
                <Crosshair className="w-8 h-8 text-amber-300 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-ping" />
              )}
            </button>
          );
        })}

        {/* Bottom Center Turret */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
          <div className="px-3 py-1 rounded-t-xl bg-gradient-to-t from-amber-600 to-yellow-400 border-2 border-white/70 shadow-lg flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-slate-950" />
            <span className="text-[11px] font-mono-tabular font-black text-slate-950">
              ক্যানন ৳{betAmount}
            </span>
          </div>
        </div>
      </div>

      {/* Result Splash */}
      <div className="mb-4 min-h-[38px] flex items-center justify-center">
        {splashMsg ? (
          <div
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold ${
              splashMsg.won
                ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                : 'bg-[#041624] border border-sky-800/60 text-sky-200/80'
            }`}
          >
            {splashMsg.text}
          </div>
        ) : (
          <p className="text-xs text-sky-200/75 text-center">
            নিচের ক্যানন পাওয়ার বেছে নিন, তারপর পুকুরের মাছে ট্যাপ করে গুলি করুন!
          </p>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-700/50 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Cannon Stake Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#041524] border border-sky-900/60 rounded-xl p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-sky-200/85">প্রতি শটের বাজি:</span>
          {[10, 25, 50, 100, 500].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setBetAmount(preset)}
              className={`h-9 px-3 rounded-lg text-xs font-mono-tabular font-semibold border cursor-pointer ${
                betAmount === preset
                  ? 'bg-sky-600 border-amber-300 text-white'
                  : 'bg-[#03101B] border-sky-900 text-sky-200 hover:text-white'
              }`}
            >
              ৳{preset}
            </button>
          ))}
        </div>

        <div className="text-xs font-mono-tabular font-bold text-amber-300">
          ব্যালেন্স: ৳{activeBalance.toLocaleString()}
        </div>
      </div>
    </div>
  );
}
