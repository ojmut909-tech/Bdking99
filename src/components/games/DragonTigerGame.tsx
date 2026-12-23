import { Crown, ShieldCheck, Swords } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

type TableMode = 'dragon_tiger' | 'andar_bahar' | 'baccarat' | 'teen_patti';

interface CardInfo {
  rank: number;
  suit: number;
  value?: number;
}

const SUIT_GLYPHS = ['♠', '♥', '♦', '♣'];

function rankText(r: number): string {
  if (r === 1) return 'A';
  if (r === 11) return 'J';
  if (r === 12) return 'Q';
  if (r === 13) return 'K';
  return String(r);
}

function PlayingCard({ card, label, highlighted }: { card: CardInfo | null; label: string; highlighted?: boolean }) {
  const isRed = card ? card.suit === 1 || card.suit === 2 : false;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="text-[11px] font-bold text-amber-200/90">{label}</span>
      {card ? (
        <div
          className={`w-20 h-28 sm:w-24 sm:h-34 rounded-xl bg-white border-2 flex flex-col items-center justify-between p-2 shadow-xl transition-transform ${
            highlighted ? 'border-amber-400 ring-4 ring-amber-400/50 scale-105' : 'border-slate-300'
          }`}
        >
          <span className={`self-start text-sm font-black leading-none ${isRed ? 'text-rose-600' : 'text-slate-900'}`}>
            {rankText(card.rank)}
          </span>
          <span className={`text-4xl leading-none ${isRed ? 'text-rose-600' : 'text-slate-900'}`}>
            {SUIT_GLYPHS[card.suit] || '♠'}
          </span>
          <span className={`self-end text-sm font-black leading-none ${isRed ? 'text-rose-600' : 'text-slate-900'}`}>
            {rankText(card.rank)}
          </span>
        </div>
      ) : (
        <div className="w-20 h-28 sm:w-24 sm:h-34 rounded-xl bg-gradient-to-br from-[#7F1D1D] to-[#450A0A] border-2 border-amber-400/50 flex items-center justify-center shadow-lg">
          <Crown className="w-7 h-7 text-amber-400/60" />
        </div>
      )}
    </div>
  );
}

export function DragonTigerGame({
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
  const mode: TableMode =
    themeKey === 'andar_bahar'
      ? 'andar_bahar'
      : themeKey === 'baccarat'
        ? 'baccarat'
        : themeKey === 'teen_patti'
          ? 'teen_patti'
          : 'dragon_tiger';

  const displayTitle =
    variantTitle ||
    (mode === 'andar_bahar'
      ? 'আন্দর বাহার (Andar Bahar)'
      : mode === 'baccarat'
        ? 'ব্যাকারাট লাইভ (Baccarat)'
        : mode === 'teen_patti'
          ? 'তিন পাত্তি শোডাউন'
          : 'ড্রাগন টাইগার (Dragon Tiger)');

  const labelA = mode === 'baccarat' ? 'প্লেয়ার' : mode === 'teen_patti' ? 'প্লেয়ার' : mode === 'andar_bahar' ? 'আন্দর' : 'ড্রাগন';
  const labelB = mode === 'baccarat' ? 'ব্যাংকার' : mode === 'teen_patti' ? 'ডিলার' : mode === 'andar_bahar' ? 'বাহার' : 'টাইগার';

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
  const [pick, setPick] = useState<'dragon' | 'tiger' | 'tie' | 'andar' | 'bahar'>(
    mode === 'andar_bahar' ? 'andar' : 'dragon'
  );
  const [dealing, setDealing] = useState(false);
  const [cardA, setCardA] = useState<CardInfo | null>(null);
  const [cardB, setCardB] = useState<CardInfo | null>(null);
  const [jokerCard, setJokerCard] = useState<CardInfo | null>(null);
  const [andarList, setAndarList] = useState<CardInfo[]>([]);
  const [baharList, setBaharList] = useState<CardInfo[]>([]);
  const [winnerSide, setWinnerSide] = useState<string | null>(null);
  const [roadHistory, setRoadHistory] = useState<string[]>(['A', 'B', 'A', 'A', 'B', 'T', 'B']);
  const [resultMsg, setResultMsg] = useState<{ text: string; won: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDeal = async (chosenPick: 'dragon' | 'tiger' | 'tie' | 'andar' | 'bahar') => {
    setError(null);
    if (dealing) return;
    if (config && !config.enabled) {
      setError('এই টেবিলটি সাময়িকভাবে বন্ধ আছে।');
      return;
    }
    if (betAmount < minBet || betAmount > maxBet) {
      setError(`বাজির পরিমাণ ৳${minBet} থেকে ৳${maxBet.toLocaleString()} এর মধ্যে হতে হবে।`);
      return;
    }
    if (activeBalance < betAmount) {
      setError('বাজি ধরার জন্য পর্যাপ্ত ব্যালেন্স নেই।');
      return;
    }

    setPick(chosenPick);
    setDealing(true);
    setWinnerSide(null);
    setResultMsg(null);
    setCardA(null);
    setCardB(null);
    setJokerCard(null);
    setAndarList([]);
    setBaharList([]);
    if (soundEnabled) playTone('spin');

    try {
      if (user) {
        const res = await api.playInstantGame('dragon_tiger', betAmount, {
          mode,
          pick: chosenPick,
          variantName: displayTitle,
        });
        await new Promise((r) => setTimeout(r, 420));

        if (mode === 'andar_bahar') {
          const jk = res.details.joker as CardInfo;
          const seq = (res.details.dealSequence as { side: 'andar' | 'bahar'; rank: number; suit: number }[]) || [];
          const w = String(res.details.winner || 'andar');
          setJokerCard(jk);
          setAndarList(seq.filter((s) => s.side === 'andar'));
          setBaharList(seq.filter((s) => s.side === 'bahar'));
          setWinnerSide(w);
          setRoadHistory((prev) => [w === 'andar' ? 'A' : 'B', ...prev].slice(0, 14));
        } else {
          const ca = res.details.cardA as CardInfo;
          const cb = res.details.cardB as CardInfo;
          const w = String(res.details.winner || 'tie');
          setCardA(ca);
          setCardB(cb);
          setWinnerSide(w);
          setRoadHistory((prev) => [w === 'dragon' ? 'A' : w === 'tiger' ? 'B' : 'T', ...prev].slice(0, 14));
        }

        updateWallet(res.wallet);
        prependGameHistory(res.entry);

        const won = res.entry.payout > 0;
        if (soundEnabled) playTone(won ? 'win' : 'loss');
        setResultMsg({
          won,
          text: won
            ? `${res.entry.outcomeSummary} → +৳${res.entry.payout.toLocaleString()}`
            : `${res.entry.outcomeSummary} · −৳${betAmount.toLocaleString()}`,
        });
      } else {
        await new Promise((r) => setTimeout(r, 420));
        const randCard = (aceHigh: boolean): CardInfo => {
          const rank = Math.floor(Math.random() * 13) + 1;
          const suit = Math.floor(Math.random() * 4);
          return { rank, suit, value: aceHigh && rank === 1 ? 14 : rank };
        };

        if (mode === 'andar_bahar') {
          const jk = randCard(true);
          const aCards: CardInfo[] = [];
          const bCards: CardInfo[] = [];
          let w: 'andar' | 'bahar' = 'andar';
          for (let i = 0; i < 16; i++) {
            const c = randCard(true);
            if (i % 2 === 0) {
              aCards.push(c);
              if (c.rank === jk.rank) {
                w = 'andar';
                break;
              }
            } else {
              bCards.push(c);
              if (c.rank === jk.rank) {
                w = 'bahar';
                break;
              }
            }
            if (i === 15) {
              const forced: CardInfo = { rank: jk.rank, suit: Math.floor(Math.random() * 4) };
              bCards.push(forced);
              w = 'bahar';
            }
          }
          const payout = chosenPick === w ? Math.round(betAmount * 1.95) : 0;
          setJokerCard(jk);
          setAndarList(aCards);
          setBaharList(bCards);
          setWinnerSide(w);
          setRoadHistory((prev) => [w === 'andar' ? 'A' : 'B', ...prev].slice(0, 14));
          setPracticeBalance((prev) => prev - betAmount + payout);
          const won = payout > 0;
          if (soundEnabled) playTone(won ? 'win' : 'loss');
          setResultMsg({
            won,
            text: won
              ? `আন্দর বাহার জয় (${w === 'andar' ? 'আন্দর' : 'বাহার'}) → +৳${payout.toLocaleString()}`
              : `${w === 'andar' ? 'আন্দর' : 'বাহার'} জিতেছে · −৳${betAmount.toLocaleString()}`,
          });
        } else {
          const aceHigh = mode !== 'dragon_tiger';
          const ca = randCard(aceHigh);
          const cb = randCard(aceHigh);
          let w: 'dragon' | 'tiger' | 'tie' = 'tie';
          if ((ca.value || ca.rank) > (cb.value || cb.rank)) w = 'dragon';
          else if ((cb.value || cb.rank) > (ca.value || ca.rank)) w = 'tiger';
          const mult = w === 'tie' ? (chosenPick === 'tie' ? 9 : 0.5) : chosenPick === w ? 2 : 0;
          const payout = Math.round(betAmount * mult);
          setCardA(ca);
          setCardB(cb);
          setWinnerSide(w);
          setRoadHistory((prev) => [w === 'dragon' ? 'A' : w === 'tiger' ? 'B' : 'T', ...prev].slice(0, 14));
          setPracticeBalance((prev) => prev - betAmount + payout);
          const won = payout > 0;
          if (soundEnabled) playTone(won ? 'win' : 'loss');
          setResultMsg({
            won,
            text: won
              ? `${w === 'tie' ? 'টাই জয়' : w === 'dragon' ? labelA + ' জয়' : labelB + ' জয়'} → +৳${payout.toLocaleString()}`
              : `${w === 'dragon' ? labelA : labelB} জিতেছে · −৳${betAmount.toLocaleString()}`,
          });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'কার্ড ডিল করা যায়নি।');
    } finally {
      setDealing(false);
    }
  };

  return (
    <div className="rounded-2xl bg-gradient-to-b from-[#0C3B2B] via-[#07261B] to-[#04140E] border border-[#D4AF37]/45 p-4 md:p-6 shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-amber-600 flex items-center justify-center shadow-lg">
            <Swords className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-display text-xl md:text-2xl font-bold text-[#FEF08A] flex items-center gap-2">
              <span>{displayTitle}</span>
              <span className="text-[11px] font-sans px-2 py-0.5 rounded bg-rose-500/20 text-rose-200 border border-rose-400/40">
                {providerBadge || 'লাইভ টেবিল'}
              </span>
            </h2>
            <p className="text-xs text-emerald-100/75">
              {mode === 'andar_bahar'
                ? 'মাঝের জোকার কার্ডটি যে পাশে আগে মিলবে সেই পক্ষ জিতবে (১.৯৫x)'
                : `বড় কার্ড জিতবে (${labelA} ২x · ${labelB} ২x · টাই ৯x)`}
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

      {/* Live Bead Road History */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
        <span className="text-[11px] text-emerald-200/75 mr-1 shrink-0">স্কোরবোর্ড:</span>
        {roadHistory.map((item, i) => (
          <span
            key={i}
            className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
              item === 'A'
                ? 'bg-rose-600 text-white'
                : item === 'B'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-emerald-500 text-slate-950'
            }`}
          >
            {item === 'A' ? labelA[0] : item === 'B' ? labelB[0] : 'T'}
          </span>
        ))}
      </div>

      {/* Casino Felt Table Arena */}
      <div className="rounded-2xl bg-[#051F16] border-2 border-[#D4AF37]/45 p-4 sm:p-6 mb-4 shadow-inner">
        {mode === 'andar_bahar' ? (
          <div className="space-y-4">
            <div className="flex justify-center">
              <PlayingCard card={jokerCard} label="জোকার কার্ড" />
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div
                className={`rounded-xl p-3 border ${
                  winnerSide === 'andar' ? 'bg-rose-900/40 border-amber-400' : 'bg-black/30 border-emerald-900/50'
                }`}
              >
                <p className="text-xs font-bold text-rose-300 mb-2">আন্দর ({andarList.length} কার্ড)</p>
                <div className="flex flex-wrap justify-center gap-1.5 min-h-[44px]">
                  {andarList.map((c, idx) => (
                    <span key={idx} className="px-2 py-1 rounded bg-white text-slate-950 text-xs font-black">
                      {rankText(c.rank)}
                      {SUIT_GLYPHS[c.suit]}
                    </span>
                  ))}
                </div>
              </div>
              <div
                className={`rounded-xl p-3 border ${
                  winnerSide === 'bahar' ? 'bg-amber-900/40 border-amber-400' : 'bg-black/30 border-emerald-900/50'
                }`}
              >
                <p className="text-xs font-bold text-amber-300 mb-2">বাহার ({baharList.length} কার্ড)</p>
                <div className="flex flex-wrap justify-center gap-1.5 min-h-[44px]">
                  {baharList.map((c, idx) => (
                    <span key={idx} className="px-2 py-1 rounded bg-white text-slate-950 text-xs font-black">
                      {rankText(c.rank)}
                      {SUIT_GLYPHS[c.suit]}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-5 sm:gap-12">
            <PlayingCard card={cardA} label={labelA} highlighted={winnerSide === 'dragon'} />
            <div className="flex flex-col items-center">
              <span className="text-xs font-black text-amber-400 tracking-widest">VS</span>
            </div>
            <PlayingCard card={cardB} label={labelB} highlighted={winnerSide === 'tiger'} />
          </div>
        )}

        <div className="mt-4 min-h-[34px] flex items-center justify-center">
          {resultMsg ? (
            <div
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold ${
                resultMsg.won
                  ? 'bg-emerald-500/25 border border-emerald-400 text-emerald-100'
                  : 'bg-black/45 border border-white/10 text-slate-300'
              }`}
            >
              {resultMsg.text}
            </div>
          ) : (
            <p className="text-xs text-emerald-100/70 text-center">
              নিচের বাজির পরিমাণ সিলেক্ট করে আপনার পছন্দের পক্ষে ট্যাপ করুন!
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-700/50 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Stake & Bet Buttons */}
      <div className="space-y-3 bg-[#041811] border border-emerald-900/60 rounded-xl p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {[10, 50, 100, 500, 1000].map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={dealing}
                onClick={() => setBetAmount(preset)}
                className={`h-8 px-2.5 rounded-lg text-xs font-mono-tabular font-semibold border cursor-pointer ${
                  betAmount === preset
                    ? 'bg-emerald-700 border-amber-300 text-white'
                    : 'bg-black/40 border-emerald-900 text-emerald-100 hover:text-white'
                }`}
              >
                ৳{preset}
              </button>
            ))}
            <input
              type="number"
              min={minBet}
              max={maxBet}
              disabled={dealing}
              value={betAmount}
              onChange={(e) => setBetAmount(Math.max(1, Number(e.target.value) || 0))}
              className="w-20 h-8 px-2 rounded-lg bg-black/50 border border-emerald-900 text-xs font-mono-tabular text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <div className="flex items-center gap-1 text-xs font-mono-tabular text-amber-300">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>৳{activeBalance.toLocaleString()}</span>
          </div>
        </div>

        {mode === 'andar_bahar' ? (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={dealing}
              onClick={() => void handleDeal('andar')}
              className={`min-h-[54px] rounded-xl bg-gradient-to-r from-rose-700 to-red-600 text-white font-black text-base shadow-lg hover:brightness-110 cursor-pointer ${
                pick === 'andar' ? 'ring-2 ring-amber-300' : ''
              }`}
            >
              আন্দর (১.৯৫x)
            </button>
            <button
              type="button"
              disabled={dealing}
              onClick={() => void handleDeal('bahar')}
              className={`min-h-[54px] rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black text-base shadow-lg hover:brightness-110 cursor-pointer ${
                pick === 'bahar' ? 'ring-2 ring-white' : ''
              }`}
            >
              বাহার (১.৯৫x)
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              disabled={dealing}
              onClick={() => void handleDeal('dragon')}
              className="min-h-[54px] rounded-xl bg-gradient-to-r from-rose-700 to-red-600 text-white font-black text-sm sm:text-base shadow-lg hover:brightness-110 cursor-pointer"
            >
              {labelA} (২x)
            </button>
            <button
              type="button"
              disabled={dealing}
              onClick={() => void handleDeal('tie')}
              className="min-h-[54px] rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 text-white font-black text-sm sm:text-base shadow-lg hover:brightness-110 cursor-pointer"
            >
              টাই (৯x)
            </button>
            <button
              type="button"
              disabled={dealing}
              onClick={() => void handleDeal('tiger')}
              className="min-h-[54px] rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black text-sm sm:text-base shadow-lg hover:brightness-110 cursor-pointer"
            >
              {labelB} (২x)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
