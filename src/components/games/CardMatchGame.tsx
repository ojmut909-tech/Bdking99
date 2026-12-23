import { Crown, Diamond, Flame, Gem, Spade, Trophy } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

const SYMBOL_ICONS: Record<string, { label: string; Icon: React.ComponentType<{ className?: string }>; color: string }> = {
  CROWN: { label: 'মুকুট', Icon: Crown, color: 'text-[#F6DC8C]' },
  EMERALD: { label: 'পান্না', Icon: Gem, color: 'text-emerald-400' },
  SPADE: { label: 'স্পেড', Icon: Spade, color: 'text-slate-200' },
  DIAMOND: { label: 'হীরা', Icon: Diamond, color: 'text-sky-300' },
  CHALICE: { label: 'ট্রফি', Icon: Trophy, color: 'text-[#D4AF37]' },
  SEVEN: { label: '৭৭৭', Icon: Flame, color: 'text-amber-400' },
};

const BASE_SYMBOLS = ['CROWN', 'EMERALD', 'SPADE', 'DIAMOND', 'CHALICE', 'SEVEN'];

export function CardMatchGame({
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

  const minBet = config?.minBet ?? 25;
  const maxBet = config?.maxBet ?? 5000;
  const activeBalance = user && wallet ? wallet.balance : practiceBalance;
  const displayTitle = variantTitle || 'রয়্যাল কার্ড ম্যাচ';

  const [betAmount, setBetAmount] = useState<number>(100);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [practiceDeck, setPracticeDeck] = useState<string[] | null>(null);
  const [revealedMap, setRevealedMap] = useState<Record<number, string>>({});
  const [matchedIndices, setMatchedIndices] = useState<number[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [attemptsUsed, setAttemptsUsed] = useState<number>(0);
  const [maxAttempts] = useState<number>(10);
  const [status, setStatus] = useState<'idle' | 'active' | 'won' | 'lost'>('idle');
  const [loading, setLoading] = useState<boolean>(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const flipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    };
  }, []);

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

    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    setLoading(true);
    setOutcome(null);
    setRevealedMap({});
    setMatchedIndices([]);
    setSelectedIndices([]);
    setAttemptsUsed(0);

    try {
      if (user) {
        const res = await api.startCards(betAmount);
        setSessionId(res.sessionId);
        setPracticeDeck(null);
        updateWallet(res.wallet);
        setStatus('active');
      } else {
        const deck = [...BASE_SYMBOLS, ...BASE_SYMBOLS];
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        setPracticeBalance((prev) => prev - betAmount);
        setPracticeDeck(deck);
        setSessionId(null);
        setStatus('active');
      }
      if (soundEnabled) playTone('click');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'গেম শুরু করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  const handleCardClick = async (idx: number) => {
    if (status !== 'active' || loading) return;
    if (matchedIndices.includes(idx) || selectedIndices.includes(idx)) return;
    if (selectedIndices.length >= 2) return;

    if (soundEnabled) playTone('click');
    const nextSelected = [...selectedIndices, idx];
    setSelectedIndices(nextSelected);

    if (practiceDeck) {
      setRevealedMap((prev) => ({ ...prev, [idx]: practiceDeck[idx] }));
    }

    if (nextSelected.length < 2) return;

    const [firstIdx, secondIdx] = nextSelected;
    setLoading(true);

    try {
      if (user && sessionId) {
        const res = await api.matchCardsPair(sessionId, firstIdx, secondIdx);
        setRevealedMap((prev) => ({
          ...prev,
          [firstIdx]: res.firstSymbol,
          [secondIdx]: res.secondSymbol,
        }));
        setAttemptsUsed(res.attemptsUsed);
        setMatchedIndices(res.matchedIndices);

        if (res.status === 'won') {
          setStatus('won');
          updateWallet(res.wallet);
          if (res.entry) prependGameHistory(res.entry);
          if (soundEnabled) playTone('win');
          setOutcome(
            `অভিনন্দন! ${res.attemptsUsed} চালেই ৬ জোড়া মিলিয়েছেন! ${res.multiplier}x (+৳${res.payout.toLocaleString()})`
          );
          setSelectedIndices([]);
        } else if (res.status === 'lost') {
          setStatus('lost');
          updateWallet(res.wallet);
          if (res.entry) prependGameHistory(res.entry);
          if (soundEnabled) playTone('loss');
          setOutcome(`চাল শেষ! (${res.matchedIndices.length / 2}/৬ জোড়া মিলেছে)`);
          setSelectedIndices([]);
        } else if (res.matched) {
          setSelectedIndices([]);
        } else {
          flipTimerRef.current = window.setTimeout(() => {
            setSelectedIndices([]);
          }, 650);
        }
      } else if (practiceDeck) {
        const symA = practiceDeck[firstIdx];
        const symB = practiceDeck[secondIdx];
        const matched = symA === symB;
        const nextAttempts = attemptsUsed + 1;
        setAttemptsUsed(nextAttempts);

        const nextMatched = matched ? [...matchedIndices, firstIdx, secondIdx] : matchedIndices;
        if (matched) setMatchedIndices(nextMatched);

        if (nextMatched.length === 12) {
          const mult =
            nextAttempts <= 7 ? 3.5 : nextAttempts <= 8 ? 2.5 : nextAttempts <= 9 ? 1.8 : 1.4;
          const payout = Math.round(betAmount * mult);
          setPracticeBalance((prev) => prev + payout);
          setStatus('won');
          if (soundEnabled) playTone('win');
          setOutcome(`জয়! ${nextAttempts} চালেই সব জোড়া মিলেছে → +৳${payout.toLocaleString()}`);
          setSelectedIndices([]);
        } else if (nextAttempts >= maxAttempts) {
          setStatus('lost');
          if (soundEnabled) playTone('loss');
          setOutcome(`চাল শেষ! (${nextMatched.length / 2}/৬ জোড়া মিলেছে)`);
          setSelectedIndices([]);
        } else if (matched) {
          setSelectedIndices([]);
        } else {
          flipTimerRef.current = window.setTimeout(() => {
            setSelectedIndices([]);
          }, 650);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'কার্ড খোলা ব্যর্থ হয়েছে।');
      setSelectedIndices([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[#0D1411] border border-[#D4AF37]/25 p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F5F2EA] flex items-center gap-2">
            <span>{displayTitle}</span>
            {providerBadge && (
              <span className="text-[11px] font-sans px-2 py-0.5 rounded bg-amber-500/20 text-[#F6DC8C] border border-amber-400/35">
                {providerBadge}
              </span>
            )}
          </h2>
          <p className="text-xs text-[#95A79E]">১০ চালের মধ্যে ৬ জোড়া কার্ড মিলিয়ে ৩.৫x পর্যন্ত জিতুন</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono-tabular">
          <span className="text-[#C4D0C9]">
            জোড়া: <strong className="text-[#F6DC8C]">{matchedIndices.length / 2}/6</strong>
          </span>
          <span className="text-[#C4D0C9]">
            চাল: <strong className="text-[#F6DC8C]">{attemptsUsed}/{maxAttempts}</strong>
          </span>
        </div>
      </div>

      {!user && (
        <div className="mb-4 flex items-center justify-end">
          <button
            type="button"
            onClick={() => openAuthModal('register')}
            className="text-xs font-medium text-[#F3D37A] hover:underline cursor-pointer"
          >
            প্র্যাকটিস মোড · সেভ করতে সাইন ইন করুন
          </button>
        </div>
      )}

      {/* 4x3 Card Grid */}
      <div className="rounded-xl bg-[#070A09] border border-emerald-900/50 p-4 md:p-6 mb-5">
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-w-xl mx-auto">
          {Array.from({ length: 12 }, (_, idx) => {
            const isMatched = matchedIndices.includes(idx);
            const isSelected = selectedIndices.includes(idx);
            const isFaceUp = isMatched || isSelected;
            const symbolKey = revealedMap[idx];
            const meta = symbolKey ? SYMBOL_ICONS[symbolKey] : null;
            const Icon = meta?.Icon;

            return (
              <button
                key={idx}
                type="button"
                disabled={status !== 'active' || isFaceUp}
                onClick={() => handleCardClick(idx)}
                className={`aspect-[4/3] min-h-[76px] rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer ${
                  isMatched
                    ? 'bg-[#0E4D39]/70 border-[#D4AF37] text-[#F6DC8C]'
                    : isSelected
                      ? 'bg-[#12261E] border-[#D4AF37]/80 text-[#F5F2EA]'
                      : status === 'active'
                        ? 'bg-[#0D1A15] border-emerald-800/60 hover:border-[#D4AF37]/60 text-[#D4AF37]/60'
                        : 'bg-[#0B120F] border-emerald-950 text-[#3B4C44]'
                }`}
              >
                {isFaceUp && Icon && meta ? (
                  <>
                    <Icon className={`w-7 h-7 ${meta.color}`} />
                    <span className="text-[11px] font-medium text-[#E4EAE6]">{meta.label}</span>
                  </>
                ) : (
                  <Crown className="w-6 h-6 opacity-40" />
                )}
              </button>
            );
          })}
        </div>

        {outcome && (
          <div
            className={`mt-5 p-3 rounded-lg text-center text-sm font-medium ${
              status === 'won'
                ? 'bg-emerald-950/80 border border-emerald-600/50 text-emerald-200'
                : 'bg-[#121916] border border-emerald-900/50 text-[#B9C4BE]'
            }`}
          >
            {outcome}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-700/50 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Deal / Bet Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#95A79E]">বাজির পরিমাণ (৳)</label>
          <div className="flex flex-wrap gap-2">
            {[25, 100, 250, 500].map((p) => (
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
              className="w-28 min-h-[40px] px-3 rounded-lg bg-[#080D0B] border border-emerald-900/50 text-sm font-mono-tabular text-[#F5F2EA]"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={status === 'active' || loading}
          onClick={startRound}
          className="min-h-[48px] px-7 rounded-lg bg-gold-metallic text-[#070A09] font-semibold text-sm hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          {status === 'active'
            ? 'খেলা চলছে...'
            : status === 'idle'
              ? 'বাজি ধরে কার্ড ডিল করুন'
              : 'আবার খেলুন'}
        </button>
      </div>
    </div>
  );
}
