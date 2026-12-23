import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

const SEGMENTS = [
  { label: '0x', mult: 0, fill: '#0A130F' },
  { label: '1.5x', mult: 1.5, fill: '#0E4D39' },
  { label: '0.5x', mult: 0.5, fill: '#121D18' },
  { label: '3.0x', mult: 3, fill: '#062E22' },
  { label: '0x', mult: 0, fill: '#0A130F' },
  { label: '2.0x', mult: 2, fill: '#0E4D39' },
  { label: '1.2x', mult: 1.2, fill: '#121D18' },
  { label: '5.0x', mult: 5, fill: '#0A3B2B' },
  { label: '0.5x', mult: 0.5, fill: '#121D18' },
  { label: '10x', mult: 10, fill: '#8B6914' },
];

export function LuckyWheelGame({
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
  const displayTitle = variantTitle || 'লাকি প্রাইজ হুইল';

  const [betAmount, setBetAmount] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [spinning, setSpinning] = useState<boolean>(false);
  const [outcome, setOutcome] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sliceAngle = 360 / SEGMENTS.length;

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
    setOutcome(null);
    if (soundEnabled) playTone('spin');

    try {
      let targetIdx = 0;
      let mult = 0;
      let payout = 0;

      if (user) {
        const res = await api.playInstantGame('wheel', betAmount, {
          variantName: displayTitle,
        });
        targetIdx = Number(res.details.segmentIndex) || 0;
        mult = res.entry.multiplier;
        payout = res.entry.payout;

        const centerOfSlice = targetIdx * sliceAngle + sliceAngle / 2;
        const targetMod = (360 - centerOfSlice) % 360;
        const currentMod = ((rotation % 360) + 360) % 360;
        const delta = (targetMod - currentMod + 360) % 360;
        setRotation((prev) => prev + 360 * 5 + delta);

        await new Promise((r) => setTimeout(r, 2200));
        updateWallet(res.wallet);
        prependGameHistory(res.entry);
      } else {
        targetIdx = Math.floor(Math.random() * SEGMENTS.length);
        mult = SEGMENTS[targetIdx].mult;
        payout = Math.round(betAmount * mult);

        const centerOfSlice = targetIdx * sliceAngle + sliceAngle / 2;
        const targetMod = (360 - centerOfSlice) % 360;
        const currentMod = ((rotation % 360) + 360) % 360;
        const delta = (targetMod - currentMod + 360) % 360;
        setRotation((prev) => prev + 360 * 5 + delta);

        await new Promise((r) => setTimeout(r, 2200));
        setPracticeBalance((prev) => prev - betAmount + payout);
      }

      const won = payout >= betAmount;
      if (soundEnabled) playTone(payout > 0 ? 'win' : 'loss');
      setOutcome({
        won,
        text:
          payout > 0
            ? `হুইল থেমেছে ${SEGMENTS[targetIdx].label}-এ → +৳${payout.toLocaleString()}`
            : `হুইল থেমেছে 0x-এ (−৳${betAmount.toLocaleString()})`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'হুইল ঘোরানো সম্ভব হয়নি।');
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
          <p className="text-xs text-[#95A79E]">১০-সেগমেন্ট প্রাইজ হুইল · সর্বোচ্চ ১০x বোনাস</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* SVG Wheel Canvas */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="relative w-72 h-72 sm:w-80 sm:h-80">
            <div
              aria-hidden="true"
              className="absolute left-1/2 -top-3 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[22px] border-l-transparent border-r-transparent border-t-[#F6DC8C] drop-shadow"
            />
            <div
              className="w-full h-full rounded-full border-4 border-[#D4AF37] shadow-2xl overflow-hidden"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 2.2s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
              }}
            >
              <svg viewBox="0 0 200 200" className="w-full h-full">
                {SEGMENTS.map((seg, idx) => {
                  const startDeg = idx * sliceAngle - 90;
                  const endDeg = startDeg + sliceAngle;
                  const rad1 = (startDeg * Math.PI) / 180;
                  const rad2 = (endDeg * Math.PI) / 180;
                  const x1 = 100 + 100 * Math.cos(rad1);
                  const y1 = 100 + 100 * Math.sin(rad1);
                  const x2 = 100 + 100 * Math.cos(rad2);
                  const y2 = 100 + 100 * Math.sin(rad2);
                  const midRad = (((startDeg + endDeg) / 2) * Math.PI) / 180;
                  const tx = 100 + 66 * Math.cos(midRad);
                  const ty = 100 + 66 * Math.sin(midRad);
                  const textAngle = (startDeg + endDeg) / 2 + 90;
                  return (
                    <g key={idx}>
                      <path
                        d={`M 100 100 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                        fill={seg.fill}
                        stroke="#D4AF37"
                        strokeWidth="1"
                      />
                      <text
                        x={tx}
                        y={ty}
                        fill={seg.mult >= 5 ? '#FFF8DB' : '#F3D37A'}
                        fontSize="10"
                        fontWeight="700"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${textAngle} ${tx} ${ty})`}
                      >
                        {seg.label}
                      </text>
                    </g>
                  );
                })}
                <circle cx="100" cy="100" r="18" fill="#070A09" stroke="#D4AF37" strokeWidth="2.5" />
              </svg>
            </div>
          </div>
        </div>

        {/* Wheel Controls */}
        <div className="lg:col-span-6 space-y-5">
          {outcome && (
            <div
              className={`p-3.5 rounded-xl text-sm font-medium ${
                outcome.won
                  ? 'bg-emerald-950/80 border border-emerald-600/50 text-emerald-200'
                  : 'bg-[#080D0B] border border-emerald-900/50 text-[#B9C4BE]'
              }`}
            >
              {outcome.text}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-700/50 text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#95A79E]">বাজির পরিমাণ (৳)</label>
            <div className="flex flex-wrap gap-2">
              {[25, 50, 100, 250, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={spinning}
                  onClick={() => setBetAmount(preset)}
                  className={`min-h-[40px] px-3.5 rounded-lg text-xs font-mono-tabular font-medium border cursor-pointer ${
                    betAmount === preset
                      ? 'bg-[#0E4D39] border-[#D4AF37] text-[#F6DC8C]'
                      : 'bg-[#080D0B] border-emerald-900/50 text-[#B9C4BE]'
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
            className="w-full min-h-[48px] rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
          >
            {spinning ? 'চাকা ঘুরছে...' : 'চাকা ঘোরান'}
          </button>

          <p className="text-xs text-[#7E9087]">
            সেগমেন্টসমূহ: 10x (1) · 5x (1) · 3x (1) · 2x (1) · 1.5x (1) · 1.2x (1) · 0.5x (2) · 0x (2)
          </p>
        </div>
      </div>
    </div>
  );
}
