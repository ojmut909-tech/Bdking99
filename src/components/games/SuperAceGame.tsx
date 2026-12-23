import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import origCardA from '../../assets/images/orig_card_a.png';
import origCardAGold from '../../assets/images/orig_card_a_gold.png';
import origCardJ from '../../assets/images/orig_card_j.png';
import origCardK from '../../assets/images/orig_card_k.png';
import origCardKGold from '../../assets/images/orig_card_k_gold.png';
import origCardQ from '../../assets/images/orig_card_q.png';
import origCardWild from '../../assets/images/orig_card_wild.png';
import winCoinsBgImg from '../../assets/images/superace_win_coins_1796654047266.jpg';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig, SuperAceCascadeFrame, SuperAceCell, SuperAceSymbol } from '../../types';

const SKIP_INTRO_STORAGE_KEY = 'bdking99_superace_skip_intro';

const SYMBOLS: Exclude<SuperAceSymbol, 'WILD' | 'SCATTER'>[] = [
  'J',
  'Q',
  'K',
  'A',
  'CLUB',
  'DIAMOND',
  'HEART',
  'SPADE',
];
const WEIGHTS = [24, 21, 18, 15, 11, 8, 6, 4];

const PAYTABLE: Record<Exclude<SuperAceSymbol, 'WILD' | 'SCATTER'>, [number, number, number]> = {
  SPADE: [0.6, 1.5, 3.5],
  HEART: [0.5, 1.25, 2.8],
  DIAMOND: [0.4, 1.0, 2.2],
  CLUB: [0.35, 0.85, 1.8],
  A: [0.25, 0.6, 1.25],
  K: [0.2, 0.5, 1.0],
  Q: [0.15, 0.4, 0.8],
  J: [0.12, 0.3, 0.65],
};

function randomCell(col: number, allowScatter = true): SuperAceCell {
  if (allowScatter && Math.random() < 0.055) {
    return { symbol: 'SCATTER', isGold: false };
  }
  const total = WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  let sym: Exclude<SuperAceSymbol, 'WILD' | 'SCATTER'> = 'J';
  for (let i = 0; i < SYMBOLS.length; i++) {
    r -= WEIGHTS[i];
    if (r <= 0) {
      sym = SYMBOLS[i];
      break;
    }
  }
  const isGold = col >= 1 && col <= 3 && Math.random() < 0.22;
  return { symbol: sym, isGold };
}

function createInitialGrid(): SuperAceCell[][] {
  return Array.from({ length: 5 }, (_, c) => {
    let colHasScatter = false;
    return Array.from({ length: 4 }, () => {
      const cell = randomCell(c, !colHasScatter);
      if (cell.symbol === 'SCATTER') colHasScatter = true;
      return cell;
    });
  });
}

function createShowcaseStartGrid(): SuperAceCell[][] {
  return [
    [
      { symbol: 'A', isGold: false },
      { symbol: 'A', isGold: false },
      { symbol: 'A', isGold: false },
      { symbol: 'A', isGold: false },
    ],
    [
      { symbol: 'K', isGold: true },
      { symbol: 'K', isGold: false },
      { symbol: 'K', isGold: false },
      { symbol: 'K', isGold: false },
    ],
    [
      { symbol: 'Q', isGold: false },
      { symbol: 'Q', isGold: false },
      { symbol: 'Q', isGold: false },
      { symbol: 'Q', isGold: false },
    ],
    [
      { symbol: 'J', isGold: false },
      { symbol: 'J', isGold: false },
      { symbol: 'J', isGold: false },
      { symbol: 'J', isGold: false },
    ],
    [
      { symbol: 'SPADE', isGold: false },
      { symbol: 'SPADE', isGold: false },
      { symbol: 'SPADE', isGold: false },
      { symbol: 'SPADE', isGold: false },
    ],
  ];
}

function simulateGuestRound(bonusMode = false): {
  frames: SuperAceCascadeFrame[];
  totalMultiplier: number;
  scatterKeys: string[];
  freeSpinsAwarded: number;
} {
  let grid = createInitialGrid();
  const scale = bonusMode ? [2, 4, 6, 10] : [1, 2, 3, 5];
  const frames: SuperAceCascadeFrame[] = [];
  let totalRatio = 0;
  let finalScatterKeys: string[] = [];

  for (let step = 0; step < 8; step++) {
    const stepMultiplier = scale[Math.min(step, scale.length - 1)];

    const scatterKeys: string[] = [];
    for (let c = 0; c < 5; c++) {
      for (let r = 0; r < 4; r++) {
        if (grid[c][r].symbol === 'SCATTER') scatterKeys.push(`${c}-${r}`);
      }
    }
    finalScatterKeys = scatterKeys;

    const col0Syms = new Set<Exclude<SuperAceSymbol, 'WILD' | 'SCATTER'>>();
    for (let r = 0; r < 4; r++) {
      const s = grid[0][r].symbol;
      if (s !== 'WILD' && s !== 'SCATTER') col0Syms.add(s);
    }

    const winSet = new Set<string>();
    const flipSet = new Set<string>();
    let baseRatio = 0;

    for (const sym of col0Syms) {
      const matchedCols: number[][] = [];
      for (let c = 0; c < 5; c++) {
        const rowsInCol: number[] = [];
        for (let r = 0; r < 4; r++) {
          const cellSym = grid[c][r].symbol;
          if (cellSym === sym || cellSym === 'WILD') rowsInCol.push(r);
        }
        if (rowsInCol.length === 0) break;
        matchedCols.push(rowsInCol);
      }
      if (matchedCols.length >= 3) {
        const ways = matchedCols.reduce((acc, rows) => acc * rows.length, 1);
        baseRatio += PAYTABLE[sym][matchedCols.length - 3] * ways;
        matchedCols.forEach((rows, c) => {
          rows.forEach((r) => {
            const key = `${c}-${r}`;
            winSet.add(key);
            if (grid[c][r].isGold) flipSet.add(key);
          });
        });
      }
    }

    const stepPayoutRatio = Math.round(baseRatio * stepMultiplier * 100) / 100;
    frames.push({
      grid: grid.map((col) => col.map((cell) => ({ ...cell }))),
      winningKeys: Array.from(winSet),
      flippedWildKeys: Array.from(flipSet),
      scatterKeys,
      stepMultiplier,
      stepPayoutRatio,
    });

    if (winSet.size === 0) break;
    totalRatio += stepPayoutRatio;

    const nextGrid: SuperAceCell[][] = [];
    for (let c = 0; c < 5; c++) {
      const survivors: SuperAceCell[] = [];
      let colHasScatter = false;
      for (let r = 0; r < 4; r++) {
        const key = `${c}-${r}`;
        if (flipSet.has(key)) survivors.push({ symbol: 'WILD', isGold: false });
        else if (!winSet.has(key)) {
          const cell = { ...grid[c][r] };
          if (cell.symbol === 'SCATTER') colHasScatter = true;
          survivors.push(cell);
        }
      }
      const fresh = Array.from({ length: 4 - survivors.length }, () => {
        const cell = randomCell(c, !colHasScatter);
        if (cell.symbol === 'SCATTER') colHasScatter = true;
        return cell;
      });
      nextGrid.push([...fresh, ...survivors]);
    }
    grid = nextGrid;
  }

  return {
    frames,
    totalMultiplier: Math.min(1500, Math.round(totalRatio * 100) / 100),
    scatterKeys: finalScatterKeys,
    freeSpinsAwarded: finalScatterKeys.length >= 3 ? 10 : 0,
  };
}

const MAHJONG_GLYPHS: Record<
  Exclude<SuperAceSymbol, 'WILD' | 'SCATTER'>,
  { glyph: string; label: string; color: string }
> = {
  SPADE: { glyph: '🀄', label: 'রেড', color: 'text-rose-600' },
  HEART: { glyph: '🀅', label: 'গ্রিন', color: 'text-emerald-700' },
  DIAMOND: { glyph: '🀆', label: 'হোয়াইট', color: 'text-sky-700' },
  CLUB: { glyph: '🀐', label: 'বাঁশ', color: 'text-emerald-800' },
  A: { glyph: '🀇', label: 'ওয়ান', color: 'text-rose-700' },
  K: { glyph: '🀙', label: 'ডট', color: 'text-indigo-700' },
  Q: { glyph: '🀑', label: '২ বাঁশ', color: 'text-emerald-700' },
  J: { glyph: '🀚', label: '২ ডট', color: 'text-slate-800' },
};

const ROYAL_CARD_IMAGES: Partial<Record<SuperAceSymbol, string>> = {
  A: origCardA,
  K: origCardK,
  Q: origCardQ,
  J: origCardJ,
  WILD: origCardWild,
};

const ROYAL_GOLD_IMAGES: Partial<Record<SuperAceSymbol, string>> = {
  A: origCardAGold,
  K: origCardKGold,
};

function SuitEmblem({ sym }: { sym: 'SPADE' | 'HEART' | 'DIAMOND' | 'CLUB' }) {
  if (sym === 'SPADE') {
    return (
      <svg viewBox="0 0 64 70" className="w-[62%] h-[62%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]">
        <defs>
          <linearGradient id="spadeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B2538" />
            <stop offset="100%" stopColor="#080D16" />
          </linearGradient>
        </defs>
        <path
          d="M32 5 C20 19 6 30 6 43 C6 51 13 56 21 56 C25 56 28 54 30 51 L25 65 L39 65 L34 51 C36 54 39 56 43 56 C51 56 58 51 58 43 C58 30 44 19 32 5 Z"
          fill="url(#spadeFill)"
        />
      </svg>
    );
  }
  if (sym === 'HEART') {
    return (
      <svg viewBox="0 0 64 64" className="w-[62%] h-[62%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.22)]">
        <defs>
          <linearGradient id="heartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B42025" />
            <stop offset="100%" stopColor="#7F1317" />
          </linearGradient>
        </defs>
        <path
          d="M32 57 C18 46 6 34 6 21 C6 12 13 6 21 6 C26 6 30 9 32 13 C34 9 38 6 43 6 C51 6 58 12 58 21 C58 34 46 46 32 57 Z"
          fill="url(#heartFill)"
        />
      </svg>
    );
  }
  if (sym === 'DIAMOND') {
    return (
      <svg viewBox="0 0 64 68" className="w-[62%] h-[62%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]">
        <defs>
          <linearGradient id="diamondFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D65628" />
            <stop offset="100%" stopColor="#A93814" />
          </linearGradient>
        </defs>
        <path d="M32 5 L56 34 L32 63 L8 34 Z" fill="url(#diamondFill)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 70" className="w-[62%] h-[62%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.22)]">
      <defs>
        <linearGradient id="clubFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2868AC" />
          <stop offset="100%" stopColor="#18477B" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="19" r="12" fill="url(#clubFill)" />
      <circle cx="18" cy="38" r="12" fill="url(#clubFill)" />
      <circle cx="46" cy="38" r="12" fill="url(#clubFill)" />
      <path d="M29 41 L24 65 L40 65 L35 41 Z" fill="url(#clubFill)" />
    </svg>
  );
}

function CardFace({
  cell,
  isWinning,
  isFlippingWild,
  isScatterHighlight,
  dimmed,
  isMahjong,
  dropPhase,
  col,
  row,
  turbo,
}: {
  cell: SuperAceCell;
  isWinning: boolean;
  isFlippingWild: boolean;
  isScatterHighlight?: boolean;
  dimmed?: boolean;
  isMahjong?: boolean;
  dropPhase: 'idle' | 'fall_out' | 'drop_in';
  col: number;
  row: number;
  turbo: boolean;
}) {
  const sym = cell.symbol;
  const isWild = sym === 'WILD';
  const isScatter = sym === 'SCATTER';
  const cardPhoto = !isMahjong
    ? cell.isGold && ROYAL_GOLD_IMAGES[sym]
      ? ROYAL_GOLD_IMAGES[sym]
      : ROYAL_CARD_IMAGES[sym]
    : undefined;
  const hasDedicatedGoldPhoto = Boolean(cell.isGold && ROYAL_GOLD_IMAGES[sym]);

  const cardSurface = isScatter
    ? 'bg-transparent border-transparent shadow-none overflow-visible'
    : isWild
      ? 'bg-[#D97706] border-[#FDE047] shadow-[0_0_12px_rgba(250,204,21,0.75)]'
      : cell.isGold
        ? 'border-[#EAB308] ring-1 ring-inset ring-[#FEF08A]/80'
        : isMahjong
          ? 'bg-gradient-to-b from-[#ECFDF5] via-[#F8FAFC] to-[#D1FAE5] border-emerald-400'
          : 'border-[#BCC6D4] shadow-[inset_0_1px_0_#FFFFFF,0_2px_5px_rgba(0,0,0,0.48)]';

  const cardBgStyle =
    !isScatter && !isWild && !isMahjong
      ? cell.isGold
        ? {
            background:
              'linear-gradient(155deg, #FFF5C0 0%, #F7CE5B 42%, #DDA42A 78%, #FCE38A 100%)',
          }
        : {
            background: 'linear-gradient(180deg, #FFFFFF 0%, #F1F5FA 65%, #DCE3EE 100%)',
          }
      : undefined;

  const renderBody = () => {
    if (isScatter) {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center overflow-visible">
          {/* Pure Soft Radial Golden Halo (No Boxy Backdrop) */}
          <div
            className="absolute -inset-3 rounded-full blur-[8px] opacity-85 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(254,240,138,0.9) 0%, rgba(245,158,11,0.5) 45%, transparent 72%)',
            }}
          />
          <svg
            viewBox="0 0 96 96"
            className="relative z-10 w-[108%] h-[108%] -rotate-6 drop-shadow-[0_4px_10px_rgba(245,158,11,0.95)]"
          >
            <defs>
              <linearGradient id="scatterCoinFace" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFDF0" />
                <stop offset="35%" stopColor="#FDE047" />
                <stop offset="80%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient id="scatterRim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
            <ellipse cx="50" cy="46" rx="35" ry="37" fill="#92400E" />
            <circle cx="46" cy="43" r="36" fill="url(#scatterRim)" stroke="#B45309" strokeWidth="2" />
            <circle
              cx="46"
              cy="43"
              r="32"
              fill="none"
              stroke="#FFFBEB"
              strokeWidth="4.5"
              strokeDasharray="9 5"
              opacity="0.95"
            />
            <circle cx="46" cy="43" r="27" fill="url(#scatterCoinFace)" stroke="#F59E0B" strokeWidth="1.8" />
            <text
              x="46"
              y="55"
              textAnchor="middle"
              fill="#FFFBEB"
              fontSize="40"
              fontWeight="900"
              fontFamily="Georgia, serif"
              stroke="#B45309"
              strokeWidth="1.6"
            >
              $
            </text>
          </svg>
          <span
            className="relative z-20 -mt-5 text-[12px] sm:text-[13px] font-black tracking-tight text-[#FEF08A] uppercase leading-none whitespace-nowrap"
            style={{
              WebkitTextStroke: '3.5px #B91C1C',
              paintOrder: 'stroke fill',
              textShadow: '0 2px 6px rgba(0,0,0,0.9)',
            }}
          >
            SCATTER
          </span>
        </div>
      );
    }

    if (cardPhoto) {
      return (
        <img
          src={cardPhoto}
          alt={sym}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-fill select-none pointer-events-none ${
            cell.isGold && !isWild && !hasDedicatedGoldPhoto ? 'mix-blend-multiply brightness-[1.06]' : ''
          }`}
        />
      );
    }

    if (isMahjong) {
      if (isWild) {
        return (
          <div className="relative w-full h-full flex flex-col items-center justify-center p-1">
            <span className="px-1.5 py-0.5 rounded bg-gradient-to-b from-[#DC2626] to-[#7F1D1D] text-[10px] font-black tracking-wider text-[#FEF08A] border border-[#FEF08A] shadow">
              WILD
            </span>
          </div>
        );
      }
      const mj = MAHJONG_GLYPHS[sym];
      return (
        <div className="flex flex-col items-center justify-center">
          <span className={`text-2xl sm:text-3xl leading-none ${mj.color}`}>{mj.glyph}</span>
          <span className="text-[9px] font-bold text-slate-700 mt-0.5">{mj.label}</span>
        </div>
      );
    }

    return <SuitEmblem sym={sym as 'SPADE' | 'HEART' | 'DIAMOND' | 'CLUB'} />;
  };

  const showCornerPip = isMahjong && !isWild && !isScatter;
  const isRedPip = sym === 'HEART' || sym === 'DIAMOND';

  const motionClass =
    dropPhase === 'fall_out'
      ? 'animate-superace-fall'
      : dropPhase === 'drop_in'
        ? 'animate-superace-drop'
        : isFlippingWild
          ? 'animate-superace-flip'
          : '';

  const motionStyle =
    dropPhase === 'fall_out'
      ? {
          animationDuration: `${turbo ? 140 : 250}ms`,
          animationDelay: `${col * (turbo ? 18 : 42) + (3 - row) * (turbo ? 10 : 20)}ms`,
        }
      : dropPhase === 'drop_in'
        ? {
            animationDuration: `${turbo ? 210 : 420}ms`,
            animationDelay: `${col * (turbo ? 32 : 85) + (3 - row) * (turbo ? 14 : 32)}ms`,
          }
        : undefined;

  return (
    <div
      style={{ ...cardBgStyle, ...motionStyle }}
      className={`relative w-full h-full rounded-[4px] sm:rounded-[5px] border flex flex-col items-center justify-center shadow-[0_2px_5px_rgba(0,0,0,0.55)] transition-all duration-200 select-none ${
        isScatter ? '' : 'overflow-hidden'
      } ${cardSurface} ${motionClass} ${
        isScatterHighlight
          ? 'scale-110 z-30'
          : isWinning || isFlippingWild
            ? 'ring-2 ring-[#FDE047] scale-[1.03] shadow-[0_0_18px_rgba(250,204,21,0.95)] z-10'
            : dimmed
              ? 'opacity-40'
              : ''
      }`}
    >
      {cell.isGold && !isWild && !isScatter && !hasDedicatedGoldPhoto && (
        <>
          <span className="absolute top-[2px] left-[2px] w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#FFFBEB] to-[#D97706] border border-[#92400E]/40 z-10 shadow" />
          <span className="absolute top-[2px] right-[2px] w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#FFFBEB] to-[#D97706] border border-[#92400E]/40 z-10 shadow" />
          <span className="absolute bottom-[2px] left-[2px] w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#FFFBEB] to-[#D97706] border border-[#92400E]/40 z-10 shadow" />
          <span className="absolute bottom-[2px] right-[2px] w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#FFFBEB] to-[#D97706] border border-[#92400E]/40 z-10 shadow" />
        </>
      )}

      {showCornerPip && (
        <span
          className={`absolute top-[2px] left-[4px] text-[13px] sm:text-[15px] font-black leading-none z-10 ${
            isRedPip ? 'text-[#7F1D1D]' : 'text-[#111827]'
          }`}
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          {sym}
        </span>
      )}

      {renderBody()}
    </div>
  );
}

export function SuperAceGame({
  config,
  variantTitle,
  themeKey,
  onBack,
}: {
  config?: GameConfig;
  variantTitle?: string;
  providerBadge?: string;
  themeKey?: string;
  onBack?: () => void;
}) {
  const isMahjong = themeKey === 'mahjong';
  const displayTitle = variantTitle || 'SuperAce';
  const {
    user,
    wallet,
    practiceBalance,
    setPracticeBalance,
    soundEnabled,
    setSoundEnabled,
    updateWallet,
    prependGameHistory,
    openAuthModal,
  } = useAuth();

  const minBet = config?.minBet ?? 10;
  const maxBet = config?.maxBet ?? 10000;
  const activeBalance = user && wallet ? wallet.balance : practiceBalance;

  const [skipIntroSaved, setSkipIntroSaved] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SKIP_INTRO_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  // 4 authentic stages matching JILI SuperAce screenshots:
  // 'splash' (JILI black screen) -> 'intro' (green sunburst carousel) -> 'tap_play' (dimmed board + PLAY) -> 'playing'
  const [stage, setStage] = useState<'splash' | 'intro' | 'tap_play' | 'playing'>(() =>
    isMahjong ? 'playing' : skipIntroSaved ? 'tap_play' : 'splash'
  );
  const [splashProgress, setSplashProgress] = useState(20);
  const [introProgress, setIntroProgress] = useState(0);
  const [introSlide, setIntroSlide] = useState<0 | 1>(0);
  const [dontShowAgain, setDontShowAgain] = useState(skipIntroSaved);

  const [betAmount, setBetAmount] = useState<number>(10);
  const [turbo, setTurbo] = useState(false);
  const [autoSpinRemaining, setAutoSpinRemaining] = useState<number>(0);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState<number>(0);
  const [showBetModal, setShowBetModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showBonusModal, setShowBonusModal] = useState(false);

  const [grid, setGrid] = useState<SuperAceCell[][]>(() =>
    isMahjong ? createInitialGrid() : createShowcaseStartGrid()
  );
  const [dropPhase, setDropPhase] = useState<'idle' | 'fall_out' | 'drop_in'>('idle');
  const [dropEpoch, setDropEpoch] = useState(0);
  const [winningKeys, setWinningKeys] = useState<string[]>([]);
  const [flipWildKeys, setFlipWildKeys] = useState<string[]>([]);
  const [scatterHighlightKeys, setScatterHighlightKeys] = useState<string[]>([]);
  const [activeCombo, setActiveCombo] = useState<number>(1);
  const [spinning, setSpinning] = useState(false);
  const [lastWinAmount, setLastWinAmount] = useState<number>(0);
  const [displayWinAmount, setDisplayWinAmount] = useState<number>(0);
  const [celebrationTargetWin, setCelebrationTargetWin] = useState<number | null>(null);
  const [celebrationDisplayWin, setCelebrationDisplayWin] = useState<number>(0);
  const [celebrationSubtitle, setCelebrationSubtitle] = useState<string>('আপনি জিতেছেন');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const autoSpinRef = useRef(autoSpinRemaining);
  autoSpinRef.current = autoSpinRemaining;
  const freeSpinsRef = useRef(freeSpinsLeft);
  freeSpinsRef.current = freeSpinsLeft;
  const spinningRef = useRef(spinning);
  spinningRef.current = spinning;
  const bonusActiveRef = useRef(false);
  const bonusTotalWinRef = useRef(0);
  const celebSkipRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Smooth count-up for bottom dock WIN display
  useEffect(() => {
    if (lastWinAmount <= 0) {
      setDisplayWinAmount(0);
      return;
    }
    const startVal = 0;
    const target = lastWinAmount;
    const duration = 680;
    const startTime = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayWinAmount(startVal + (target - startVal) * eased);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [lastWinAmount]);

  // Slow count-up for full-screen golden CONGRATS coin-pile celebration overlay
  useEffect(() => {
    if (celebrationTargetWin === null || celebrationTargetWin <= 0) {
      setCelebrationDisplayWin(0);
      return;
    }
    celebSkipRef.current = false;
    const target = celebrationTargetWin;
    const duration = 2400;
    const startTime = performance.now();
    let lastSoundAt = 0;
    let raf = 0;
    const tick = (now: number) => {
      if (celebSkipRef.current) {
        setCelebrationDisplayWin(target);
        return;
      }
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 2.2);
      setCelebrationDisplayWin(target * eased);
      if (soundEnabled && t < 1 && now - lastSoundAt > 240) {
        lastSoundAt = now;
        playTone('spin');
      }
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setCelebrationDisplayWin(target);
        if (soundEnabled) playTone('win');
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [celebrationTargetWin, soundEnabled]);

  // Stage 1: Black JILI splash progress (~2.1s realistic boot) -> Stage 2
  useEffect(() => {
    if (stage !== 'splash') return;
    setSplashProgress(8);
    const start = Date.now();
    const timer = window.setInterval(() => {
      const pct = Math.min(100, 8 + ((Date.now() - start) / 2100) * 92);
      setSplashProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        setStage('intro');
      }
    }, 45);
    return () => window.clearInterval(timer);
  }, [stage]);

  // Stage 2: Green sunburst loading bar 0 -> 100% (~3.2s unhurried load)
  useEffect(() => {
    if (stage !== 'intro') return;
    setIntroProgress(0);
    const start = Date.now();
    const timer = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / 3200) * 100);
      setIntroProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [stage]);

  const handleContinueFromIntro = () => {
    try {
      if (dontShowAgain) {
        localStorage.setItem(SKIP_INTRO_STORAGE_KEY, '1');
        setSkipIntroSaved(true);
      } else {
        localStorage.removeItem(SKIP_INTRO_STORAGE_KEY);
        setSkipIntroSaved(false);
      }
    } catch {
      // ignore storage errors
    }
    setStage('tap_play');
  };

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const playCascadeSequence = useCallback(
    async (frames: SuperAceCascadeFrame[]) => {
      const dropTotalMs = turbo ? 360 : 780;
      const winPauseMs = turbo ? 260 : 560;
      for (let i = 0; i < frames.length; i++) {
        if (!mountedRef.current) return;
        const frame = frames[i];
        setWinningKeys([]);
        setFlipWildKeys([]);
        setScatterHighlightKeys([]);
        setGrid(frame.grid);
        setActiveCombo(frame.stepMultiplier);
        setDropPhase('drop_in');
        setDropEpoch((e) => e + 1);
        await sleep(dropTotalMs);

        if (!mountedRef.current) return;
        setDropPhase('idle');
        setWinningKeys(frame.winningKeys);
        setFlipWildKeys(frame.flippedWildKeys);

        if (frame.winningKeys.length > 0) {
          if (soundEnabled) playTone('win');
          await sleep(winPauseMs);
        } else {
          await sleep(turbo ? 90 : 180);
        }
      }
      if (mountedRef.current) {
        setDropPhase('idle');
        setWinningKeys([]);
        setFlipWildKeys([]);
      }
    },
    [soundEnabled, turbo]
  );

  const handleSpin = useCallback(async () => {
    setError(null);
    if (spinningRef.current || celebrationTargetWin !== null) return;
    if (config && !config.enabled) {
      setError('এই গেমটি সাময়িকভাবে বন্ধ আছে।');
      setAutoSpinRemaining(0);
      return;
    }

    const isFreeSpin = freeSpinsRef.current > 0;
    const wagerForRound = betAmount;

    if (!isFreeSpin && (wagerForRound < minBet || wagerForRound > maxBet)) {
      setError(`বাজির পরিমাণ ৳${minBet} থেকে ৳${maxBet} এর মধ্যে হতে হবে।`);
      setAutoSpinRemaining(0);
      return;
    }
    if (!isFreeSpin && activeBalance < wagerForRound) {
      setError('অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই।');
      setAutoSpinRemaining(0);
      return;
    }

    const remainingAfterThis = isFreeSpin ? Math.max(0, freeSpinsRef.current - 1) : 0;
    if (isFreeSpin) {
      setFreeSpinsLeft(remainingAfterThis);
      freeSpinsRef.current = remainingAfterThis;
    }

    setSpinning(true);
    spinningRef.current = true;
    setLastWinAmount(0);
    setBannerMsg(null);
    setWinningKeys([]);
    setFlipWildKeys([]);
    setScatterHighlightKeys([]);
    setActiveCombo(isFreeSpin ? 2 : 1);
    setDropPhase('fall_out');
    if (soundEnabled) playTone('spin');

    try {
      const fallWait = sleep(turbo ? 210 : 420);

      let payout = 0;
      let mult = 0;
      let awardedSpins = 0;
      let scatterKeys: string[] = [];
      let nextFreeSpinsCount = remainingAfterThis;

      if (user) {
        const [res] = await Promise.all([
          api.playInstantGame('super_ace', wagerForRound, {
            variantName: displayTitle,
            useFreeSpin: isFreeSpin,
          }),
          fallWait,
        ]);

        const frames = (res.details.frames as SuperAceCascadeFrame[]) || [];
        if (frames.length > 0) {
          await playCascadeSequence(frames);
        } else {
          setDropPhase('idle');
        }

        updateWallet(res.wallet);
        prependGameHistory(res.entry);

        payout = res.entry.payout;
        mult = res.entry.multiplier;
        awardedSpins = Number(res.details.freeSpinsAwarded || 0);
        scatterKeys = Array.isArray(res.details.scatterKeys)
          ? (res.details.scatterKeys as string[])
          : [];
        if (typeof res.details.freeSpinsRemaining === 'number') {
          nextFreeSpinsCount = res.details.freeSpinsRemaining;
        }
      } else {
        await fallWait;
        const sim = simulateGuestRound(isFreeSpin);
        await playCascadeSequence(sim.frames);

        payout = Math.round(wagerForRound * sim.totalMultiplier);
        mult = sim.totalMultiplier;
        awardedSpins = sim.freeSpinsAwarded;
        scatterKeys = sim.scatterKeys;
        nextFreeSpinsCount = remainingAfterThis + awardedSpins;
        setPracticeBalance((prev) => prev - (isFreeSpin ? 0 : wagerForRound) + payout);
      }

      if (!mountedRef.current) return;

      setLastWinAmount(payout);
      if (isFreeSpin) {
        bonusTotalWinRef.current += payout;
      }

      if (awardedSpins > 0 && scatterKeys.length >= 3) {
        setScatterHighlightKeys(scatterKeys);
        if (soundEnabled) playTone('win');
        if (!bonusActiveRef.current) {
          bonusActiveRef.current = true;
          bonusTotalWinRef.current = payout;
        }
        setFreeSpinsLeft(nextFreeSpinsCount);
        freeSpinsRef.current = nextFreeSpinsCount;
        setBannerMsg(`৩টি SCATTER! +${awardedSpins}টি ফ্রি স্পিন পেয়েছেন!`);
        await sleep(1400);
        if (mountedRef.current) setScatterHighlightKeys([]);
      } else {
        if (payout <= 0 && soundEnabled) playTone('loss');
        setBannerMsg(
          payout > 0
            ? `${isFreeSpin ? 'বোনাস জয়!' : 'সুপার কম্বো জয়!'} (${mult}x) +৳${payout.toLocaleString()}`
            : null
        );
      }

      // Check end of Free Spins session or Big Win to pop golden CONGRATS slow count-up screen
      if (bonusActiveRef.current && nextFreeSpinsCount === 0) {
        const finalBonusTotal = bonusTotalWinRef.current;
        bonusActiveRef.current = false;
        bonusTotalWinRef.current = 0;
        if (finalBonusTotal > 0) {
          setCelebrationSubtitle('ফ্রি স্পিনে আপনি জিতেছেন');
          setCelebrationTargetWin(finalBonusTotal);
        }
      } else if (!isFreeSpin && awardedSpins === 0 && payout >= wagerForRound * 1.5) {
        setCelebrationSubtitle('আপনি জিতেছেন');
        setCelebrationTargetWin(payout);
      }
    } catch (err) {
      setDropPhase('idle');
      setError(err instanceof Error ? err.message : 'স্পিন সম্পন্ন করা যায়নি।');
      setAutoSpinRemaining(0);
    } finally {
      if (mountedRef.current) {
        setSpinning(false);
        spinningRef.current = false;
      }
    }
  }, [
    activeBalance,
    betAmount,
    celebrationTargetWin,
    config,
    displayTitle,
    maxBet,
    minBet,
    playCascadeSequence,
    prependGameHistory,
    setPracticeBalance,
    soundEnabled,
    turbo,
    updateWallet,
    user,
  ]);

  // Trigger next auto-spin or free-spin cleanly when spin finishes
  useEffect(() => {
    if (spinning || stage !== 'playing' || celebrationTargetWin !== null) return;
    if (freeSpinsLeft > 0 || autoSpinRemaining > 0) {
      const t = window.setTimeout(() => {
        if (!mountedRef.current || spinningRef.current) return;
        if (freeSpinsRef.current > 0) {
          void handleSpin();
        } else if (autoSpinRef.current > 0) {
          setAutoSpinRemaining((n) => Math.max(0, n - 1));
          void handleSpin();
        }
      }, turbo ? 280 : 700);
      return () => window.clearTimeout(t);
    }
  }, [autoSpinRemaining, celebrationTargetWin, freeSpinsLeft, handleSpin, spinning, stage, turbo]);

  const handleBuyBonus = async () => {
    setError(null);
    const bonusCost = betAmount * 30;
    if (activeBalance < bonusCost) {
      setError(`বোনাস কিনতে ৳${bonusCost.toLocaleString()} প্রয়োজন।`);
      setShowBonusModal(false);
      return;
    }
    setShowBonusModal(false);

    try {
      if (user) {
        const res = await api.playInstantGame('super_ace', betAmount, {
          variantName: displayTitle,
          action: 'buy_bonus',
        });
        updateWallet(res.wallet);
        prependGameHistory(res.entry);
        const total = Number(res.details.freeSpinsRemaining || 10);
        bonusActiveRef.current = true;
        bonusTotalWinRef.current = 0;
        setFreeSpinsLeft(total);
        freeSpinsRef.current = total;
      } else {
        setPracticeBalance((prev) => prev - bonusCost);
        bonusActiveRef.current = true;
        bonusTotalWinRef.current = 0;
        setFreeSpinsLeft((prev) => prev + 10);
        freeSpinsRef.current += 10;
      }
      setBannerMsg('বোনাস চালু! ১০টি ফ্রি স্পিন (×2 → ×10 গুণক)');
      if (soundEnabled) playTone('win');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বোনাস কেনা যায়নি।');
    }
  };

  const winSet = new Set(winningKeys);
  const flipSet = new Set(flipWildKeys);
  const scatterSet = new Set(scatterHighlightKeys);
  const multiplierTrack = freeSpinsLeft > 0 ? [2, 4, 6, 10] : [1, 2, 3, 5];

  // STAGE 1: Black JILI Boot Screen (Screenshot 1)
  if (stage === 'splash') {
    return (
      <div className="min-h-[86vh] sm:min-h-[640px] max-w-md mx-auto bg-[#040405] flex flex-col items-center justify-center px-6 relative select-none">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="হোমে ফিরে যান"
            className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
        <div className="flex flex-col items-center gap-3">
          <span
            className="text-5xl font-black tracking-tight bg-gradient-to-b from-[#FFF3A6] via-[#FACC15] to-[#B45309] bg-clip-text text-transparent drop-shadow-[0_4px_16px_rgba(245,158,11,0.45)]"
            style={{ fontFamily: 'serif' }}
          >
            JILI
          </span>
          <div className="w-32 h-1.5 rounded-full bg-[#1C1917] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#FDE047] to-[#F59E0B] transition-all duration-75"
              style={{ width: `${splashProgress}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  // STAGE 2: Green Sunburst Intro Carousel (Screenshots 2 & 3)
  if (stage === 'intro') {
    return (
      <div
        className="min-h-[88vh] sm:min-h-[660px] max-w-md mx-auto relative overflow-hidden flex flex-col items-center justify-between py-8 px-4 select-none sm:rounded-2xl"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, #D9F99D 0%, #65A30D 38%, #15803D 72%, #052E16 100%)',
        }}
      >
        {/* Sunburst Rays */}
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            backgroundImage:
              'repeating-conic-gradient(from 0deg at 50% 45%, rgba(255,255,200,0.35) 0deg 10deg, transparent 10deg 22deg)',
          }}
        />

        {/* Floating Golden Coins around Edges */}
        <div className="pointer-events-none absolute -top-4 -left-4 w-20 h-20 rounded-full bg-gradient-to-br from-[#FEF08A] to-[#CA8A04] border-4 border-[#FDE047] flex items-center justify-center text-3xl font-black text-[#FFFBEB] opacity-90 rotate-12 shadow-xl">
          $
        </div>
        <div className="pointer-events-none absolute top-10 -right-5 w-16 h-16 rounded-full bg-gradient-to-br from-[#FEF08A] to-[#CA8A04] border-4 border-[#FDE047] flex items-center justify-center text-2xl font-black text-[#FFFBEB] opacity-90 -rotate-12 shadow-xl">
          $
        </div>
        <div className="pointer-events-none absolute bottom-16 -left-5 w-16 h-16 rounded-full bg-gradient-to-br from-[#FEF08A] to-[#CA8A04] border-4 border-[#FDE047] flex items-center justify-center text-2xl font-black text-[#FFFBEB] opacity-85 rotate-45 shadow-xl">
          $
        </div>
        <div className="pointer-events-none absolute bottom-6 -right-4 w-20 h-20 rounded-full bg-gradient-to-br from-[#FEF08A] to-[#CA8A04] border-4 border-[#FDE047] flex items-center justify-center text-3xl font-black text-[#FFFBEB] opacity-85 -rotate-12 shadow-xl">
          $
        </div>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="হোমে ফিরে যান"
            className="absolute top-3 left-3 z-20 w-9 h-9 rounded-full bg-black/35 text-white flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        {/* Top Metallic Logo + Volatility Chilis */}
        <div className="relative z-10 text-center mt-4">
          <h1 className="text-4xl font-black tracking-tight bg-gradient-to-b from-[#FFFBEB] via-[#FDE68A] to-[#B45309] bg-clip-text text-transparent drop-shadow-[0_3px_2px_rgba(0,0,0,0.85)]">
            SuperAce
          </h1>
          <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 text-xs font-bold text-white">
            <span>অস্থিরতা:</span>
            <Flame className="w-3.5 h-3.5 text-red-500 fill-red-500" />
            <Flame className="w-3.5 h-3.5 text-red-500 fill-red-500" />
            <Flame className="w-3.5 h-3.5 text-white/35" />
            <Flame className="w-3.5 h-3.5 text-white/35" />
            <Flame className="w-3.5 h-3.5 text-white/35" />
          </div>
        </div>

        {/* Center Feature Showcase Carousel */}
        <div className="relative z-10 w-full flex items-center justify-between gap-2 my-3">
          <button
            type="button"
            aria-label="আগের"
            onClick={() => setIntroSlide((s) => (s === 0 ? 1 : 0))}
            className="w-8 h-8 rounded-full bg-black/25 text-[#FDE047] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex-1 flex flex-col items-center">
            {introSlide === 0 ? (
              <div className="relative w-[225px] h-[175px] rounded-lg bg-[#0B2B28]/90 border-2 border-[#FDE047]/60 p-2 grid grid-cols-4 gap-1.5 shadow-2xl items-center">
                {(
                  [
                    { symbol: 'K', isGold: false },
                    { symbol: 'A', isGold: true },
                    { symbol: 'Q', isGold: false },
                    { symbol: 'DIAMOND', isGold: false },
                    { symbol: 'A', isGold: false },
                    { symbol: 'WILD', isGold: false },
                    { symbol: 'J', isGold: false },
                    { symbol: 'HEART', isGold: false },
                    { symbol: 'K', isGold: false },
                    { symbol: 'WILD', isGold: false },
                    { symbol: 'Q', isGold: false },
                    { symbol: 'WILD', isGold: false },
                  ] as SuperAceCell[]
                ).map((c, i) => (
                  <CardFace
                    key={i}
                    cell={c}
                    isWinning={c.symbol === 'WILD'}
                    isFlippingWild={false}
                    dropPhase="idle"
                    col={i % 4}
                    row={Math.floor(i / 4)}
                    turbo={false}
                  />
                ))}
              </div>
            ) : (
              <div className="relative w-[225px] h-[175px] rounded-lg bg-[#0B2B28]/90 border-2 border-[#FDE047]/60 p-2 grid grid-cols-4 gap-1.5 shadow-2xl overflow-hidden items-center">
                {(
                  [
                    { symbol: 'SPADE', isGold: false },
                    { symbol: 'A', isGold: false },
                    { symbol: 'K', isGold: false },
                    { symbol: 'Q', isGold: false },
                    { symbol: 'SPADE', isGold: false },
                    { symbol: 'J', isGold: false },
                    { symbol: 'Q', isGold: false },
                    { symbol: 'A', isGold: false },
                    { symbol: 'K', isGold: false },
                    { symbol: 'Q', isGold: false },
                    { symbol: 'SPADE', isGold: false },
                    { symbol: 'J', isGold: false },
                  ] as SuperAceCell[]
                ).map((c, i) => (
                  <CardFace
                    key={i}
                    cell={c}
                    isWinning={false}
                    isFlippingWild={false}
                    dropPhase="idle"
                    col={i % 4}
                    row={Math.floor(i / 4)}
                    turbo={false}
                  />
                ))}
                {/* Rising Multiplier Overlay matching Screenshot 3 */}
                <div className="absolute inset-0 bg-gradient-to-tr from-black/50 via-transparent to-amber-500/35 flex flex-col items-end justify-center pr-3 pointer-events-none">
                  <span className="text-4xl font-black text-[#FEF08A] drop-shadow-[0_2px_6px_rgba(220,38,38,0.95)] leading-none">
                    x10
                  </span>
                  <span className="text-[11px] font-extrabold text-white bg-red-600/90 px-1.5 rounded mt-0.5">
                    কম্বো ৪
                  </span>
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="text-sm font-black text-[#FEF08A] bg-red-700/90 px-1.5 rounded">
                      x2
                    </span>
                    <span className="text-base font-black text-[#FEF08A] bg-red-700/90 px-1.5 rounded">
                      x4
                    </span>
                    <span className="text-lg font-black text-[#FEF08A] bg-red-700/90 px-1.5 rounded">
                      x6
                    </span>
                  </div>
                </div>
              </div>
            )}

            <p className="mt-3 text-center text-xs font-bold text-white drop-shadow max-w-[260px]">
              {introSlide === 0
                ? 'গোল্ডেন কার্ড জিতলে সেটি সেই একই জায়গায় WILD কার্ডে রূপান্তরিত হয়!'
                : 'বেশি কম্বো মিললে উপরের গুণক ২x → ৪x → ৬x → ১০x পর্যন্ত বাড়তে থাকে!'}
            </p>

            {/* Pagination Dots */}
            <div className="flex items-center gap-1.5 mt-2">
              {[0, 1].map((dot) => (
                <button
                  key={dot}
                  type="button"
                  onClick={() => setIntroSlide(dot as 0 | 1)}
                  className={`w-2 h-2 rounded-full transition-colors cursor-pointer ${
                    introSlide === dot ? 'bg-[#FEF08A]' : 'bg-white/35'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            aria-label="পরের"
            onClick={() => setIntroSlide((s) => (s === 0 ? 1 : 0))}
            className="w-8 h-8 rounded-full bg-black/25 text-[#FDE047] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Bottom Progress Bar / Continue Button + Don't Show + JILI Footer */}
        <div className="relative z-10 w-full max-w-[260px] flex flex-col items-center gap-3">
          {introProgress < 100 ? (
            <div className="w-full space-y-1.5 text-center">
              <div className="w-full h-2.5 rounded-full bg-black/45 border border-white/20 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#38BDF8] to-[#22D3EE] transition-all duration-75"
                  style={{ width: `${introProgress}%` }}
                />
              </div>
              <p className="text-xs font-bold text-white">লোড হচ্ছে... {Math.round(introProgress)}%</p>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleContinueFromIntro}
              className="w-44 h-11 rounded-xl bg-gradient-to-b from-[#65A30D] to-[#365314] border-2 border-[#D9F99D] text-white font-bold text-base shadow-[0_6px_18px_rgba(0,0,0,0.45)] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              চালু করুন
            </button>
          )}

          <button
            type="button"
            onClick={() => setDontShowAgain((v) => !v)}
            className="inline-flex items-center gap-2 text-xs text-white/95 cursor-pointer"
          >
            <span
              className={`w-4 h-4 rounded border flex items-center justify-center ${
                dontShowAgain ? 'bg-[#22C55E] border-white' : 'bg-black/35 border-white/50'
              }`}
            >
              {dontShowAgain && <Check className="w-3 h-3 text-white" />}
            </span>
            <span>আবার দেখাবেন না</span>
          </button>

          <div className="pt-1 flex items-center justify-center gap-4 text-[11px] font-black text-white/90">
            <span className="text-[#FDE047] tracking-wider text-sm">JILI</span>
            <span>MGA</span>
            <span>RNG Certified</span>
          </div>
        </div>
      </div>
    );
  }

  // STAGE 3 & 4: Authentic SuperAce Game Board + Optional Tap-To-Play Dimmed Overlay
  return (
    <div className="h-[100dvh] max-h-[100dvh] sm:h-[780px] sm:max-h-[92vh] max-w-[430px] mx-auto bg-[#0B0D1D] sm:rounded-2xl overflow-hidden shadow-2xl flex flex-col relative select-none border border-[#D4AF37]/30">
      {/* Top Dark Indigo Damask Wallpaper Zone */}
      <div className="bg-jili-damask shrink-0 relative h-12 px-3 flex items-center justify-between border-b border-[#2D1408]">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              aria-label="হোমে ফিরে যান"
              onClick={onBack}
              className="w-7 h-7 rounded-full bg-black/50 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          {freeSpinsLeft > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#DC2626] to-[#F59E0B] border border-[#FEF08A]/70 text-[10px] font-black text-white shadow animate-pulse">
              ফ্রি স্পিন: {freeSpinsLeft}
            </span>
          )}
        </div>

        {/* Glossy Faceted Red Ruby BUY BONUS Badge matching Original */}
        <button
          type="button"
          disabled={spinning}
          onClick={() => setShowBonusModal(true)}
          aria-label="বোনাস কিনুন"
          className="relative w-14 h-11 flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform disabled:opacity-50"
        >
          <svg viewBox="0 0 76 62" className="w-full h-full drop-shadow-[0_3px_10px_rgba(220,38,38,0.85)]">
            <defs>
              <linearGradient id="rubyGem" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FF5F6D" />
                <stop offset="50%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </linearGradient>
            </defs>
            <polygon
              points="18,6 58,6 72,22 64,52 12,52 4,22"
              fill="url(#rubyGem)"
              stroke="#FDE047"
              strokeWidth="2.4"
            />
            <polygon points="22,12 54,12 63,23 57,46 19,46 13,23" fill="#B91C1C" opacity="0.65" />
            <polygon points="18,6 38,14 58,6 48,18 28,18" fill="#FCA5A5" opacity="0.5" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center -rotate-6 leading-none pointer-events-none">
            <span
              className="text-[9.5px] font-black text-[#FEF08A] tracking-tight"
              style={{
                WebkitTextStroke: '2px #7F1D1D',
                paintOrder: 'stroke fill',
              }}
            >
              বোনাস
            </span>
            <span
              className="text-[10.5px] font-black text-white -mt-0.5"
              style={{
                WebkitTextStroke: '2.5px #7F1D1D',
                paintOrder: 'stroke fill',
              }}
            >
              কিনুন
            </span>
          </div>
        </button>
      </div>

      {/* 3D Mahogany Wood Header Beam + Protruding Left JILI Tab */}
      <div className="shrink-0 relative bg-[#1B0605]">
        {/* Left-Edge Protruding Vertical JILI Tab with Red Dot */}
        <button
          type="button"
          onClick={() => setShowSettingsModal(true)}
          aria-label="JILI মেনু"
          className="absolute left-0 top-1 z-20 w-6 h-11 rounded-r-lg bg-gradient-to-b from-[#3E2412] via-[#261408] to-[#1A0C04] border-y border-r border-[#C89B3C]/75 shadow-[2px_3px_8px_rgba(0,0,0,0.85)] flex items-center justify-center cursor-pointer"
        >
          <span
            className="text-[10px] font-black text-[#FDE047] -rotate-90 tracking-wider"
            style={{ fontFamily: 'serif' }}
          >
            JILI
          </span>
          <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#EF4444] shadow-[0_0_5px_#EF4444]" />
        </button>

        {/* Rich Carved Mahogany Wood Top Beam */}
        <div
          className="h-5 border-t border-[#9A4E1A]/70 border-b-2 border-[#160602] shadow-[inset_0_2px_4px_rgba(255,210,160,0.18)]"
          style={{
            background:
              'repeating-linear-gradient(2deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px), linear-gradient(180deg, #62260C 0%, #481A07 52%, #2B0D03 100%)',
          }}
        />

        {/* Recessed Dark Crimson Plate with SuperAce Logo & Brushed-Gold Multiplier Pill */}
        <div
          className="pt-0.5 pb-1.5 px-3 text-center relative"
          style={{
            background: 'linear-gradient(180deg, #1E0505 0%, #3E0B09 48%, #150404 100%)',
          }}
        >
          <h2
            className="text-[22px] sm:text-[24px] font-black tracking-tight leading-none bg-gradient-to-b from-[#FFFDF2] via-[#FDE68A] to-[#C2781A] bg-clip-text text-transparent"
            style={{
              fontFamily: '"Arial Black", "Impact", system-ui, sans-serif',
              filter: 'drop-shadow(0 2px 1px #000) drop-shadow(0 0 8px rgba(245,158,11,0.35))',
            }}
          >
            {isMahjong ? displayTitle : 'SuperAce'}
          </h2>

          {/* Metallic Gold Multiplier Capsule Track (×1 ×2 ×3 ×5) */}
          <div
            className="mt-1 mx-auto inline-flex items-center justify-center gap-5 sm:gap-6 px-6 py-0.5 rounded-full border border-[#5A3908] shadow-[inset_0_3px_6px_rgba(40,20,0,0.65),0_2px_4px_rgba(0,0,0,0.8)] relative z-20"
            style={{
              background: 'linear-gradient(180deg, #E2B85B 0%, #BE8D2F 52%, #8C6015 100%)',
            }}
          >
            {multiplierTrack.map((mult) => {
              const active = activeCombo === mult;
              return (
                <span
                  key={mult}
                  className={`font-black text-sm sm:text-base leading-none transition-all duration-200 ${
                    active ? 'scale-125 text-[#FFFBEB]' : 'text-[#2B1404]/90'
                  }`}
                  style={
                    active
                      ? {
                          WebkitTextStroke: '2px #DC2626',
                          paintOrder: 'stroke fill',
                          filter: 'drop-shadow(0 0 8px rgba(239,68,68,0.95))',
                        }
                      : undefined
                  }
                >
                  ×{mult}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5 Layered 3D Playing-Card Shoe Dispensers Overlapping Top of Felt */}
      <div className="shrink-0 bg-[#082220] px-1.5 -mt-1.5 pt-1 pb-0.5 grid grid-cols-5 gap-[5px] relative z-10 border-b border-black/80 shadow-md">
        {[0, 1, 2, 3, 4].map((c) => (
          <div
            key={c}
            className="h-[18px] rounded-t-[3px] border border-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_3px_5px_rgba(0,0,0,0.7)] relative flex items-end justify-center overflow-hidden"
            style={{
              background:
                'repeating-linear-gradient(0deg, #F8FAFC 0px, #F8FAFC 1.5px, #94A3B8 1.5px, #94A3B8 3px)',
            }}
          >
            <div className="w-[46%] h-2.5 rounded-t-full bg-[#090E1A] border-t border-x border-slate-300/60 shadow-inner" />
          </div>
        ))}
      </div>

      {/* Dark Teal Casino Felt + Vertical Column Dividers + Responsive 5x4 Grid Fitting 100dvh */}
      <div
        className="flex-1 min-h-0 px-1.5 pt-1.5 pb-1 flex flex-col justify-between overflow-hidden relative"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, #114742 0%, #0B322F 55%, #061E1C 100%)',
        }}
      >
        {/* Responsive 5x4 Card Grid bounded inside remaining felt height */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
          <div className="relative w-full h-full max-h-[440px] grid grid-cols-5 gap-[5px]">
            {/* Subtle Vertical Felt Reel Dividers */}
            {[1, 2, 3, 4].map((lineIdx) => (
              <div
                key={lineIdx}
                className="pointer-events-none absolute top-0 bottom-0 w-px bg-black/35"
                style={{ left: `${lineIdx * 20}%` }}
              />
            ))}

            {Array.from({ length: 5 }, (_, col) => (
              <div key={col} className="h-full grid grid-rows-4 gap-[5px] min-h-0">
                {Array.from({ length: 4 }, (_, row) => {
                  const key = `${col}-${row}`;
                  const cell = grid[col]?.[row] || { symbol: 'A', isGold: false };
                  return (
                    <CardFace
                      key={`${key}-${dropEpoch}`}
                      cell={cell}
                      isWinning={winSet.has(key)}
                      isFlippingWild={flipSet.has(key)}
                      isScatterHighlight={scatterSet.has(key)}
                      dimmed={scatterSet.size >= 3 && !scatterSet.has(key)}
                      isMahjong={isMahjong}
                      dropPhase={dropPhase}
                      col={col}
                      row={row}
                      turbo={turbo}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Felt WIN Readout Strip */}
        <div className="shrink-0 pt-1 pb-0.5 flex items-center justify-center min-h-[24px]">
          {error ? (
            <span className="text-[11px] font-bold text-rose-200 bg-rose-950/85 px-3 py-0.5 rounded-full border border-rose-500/50">
              {error}
            </span>
          ) : bannerMsg ? (
            <span className="text-[11px] font-black text-[#FEF08A] bg-black/55 px-3 py-0.5 rounded-full border border-[#FACC15]/60 shadow">
              {bannerMsg}
            </span>
          ) : (
            <div className="flex items-center gap-6 text-sm font-black tracking-wide">
              <span className="text-[#FACC15] drop-shadow">জয়</span>
              <span className="font-mono-tabular text-white drop-shadow">
                {displayWinAmount.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Arched Mahogany Wood Rail + Damask Control Deck */}
      <div className="shrink-0 bg-jili-damask relative">
        {/* Curved Wood Trim Arch */}
        <div
          className="h-4 w-full rounded-t-[100%_18px] border-t-2 border-[#D4AF37]/80 shadow-[0_-4px_12px_rgba(0,0,0,0.65)]"
          style={{
            background: 'linear-gradient(180deg, #5A220A 0%, #371305 60%, #1B0802 100%)',
          }}
        />

        <div className="px-3 pb-1.5 -mt-2 relative z-10">
          <div className="flex items-start justify-between gap-2 max-w-sm mx-auto">
            {/* 1. Settings Gear */}
            <button
              type="button"
              aria-label="সেটিংস"
              onClick={() => setShowSettingsModal(true)}
              className="mt-1.5 w-9 h-9 rounded-full bg-[#4B3A45]/85 border border-white/15 text-[#CBD5E1] hover:text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>

            {/* 2. Bet Coins Selector */}
            <button
              type="button"
              disabled={spinning}
              onClick={() => setShowBetModal(true)}
              className="mt-1.5 flex flex-col items-center gap-0.5 cursor-pointer disabled:opacity-50"
            >
              <span className="w-9 h-9 rounded-full bg-[#242D3F] border border-[#64748B]/60 text-emerald-400 flex items-center justify-center shadow-lg">
                <Coins className="w-[18px] h-[18px]" />
              </span>
              <span className="text-[10.5px] font-bold text-slate-200 font-mono-tabular">
                বাজি {betAmount}
              </span>
            </button>

            {/* 3. Center Giant Glowing 3D Golden JILI Spin Button */}
            <button
              type="button"
              disabled={spinning}
              onClick={() => void handleSpin()}
              aria-label="স্পিন করুন"
              className={`-mt-6 relative w-[70px] h-[70px] rounded-full bg-gradient-to-b from-[#FEF08A] via-[#EAB308] to-[#9A5B04] border-[3px] border-[#FFFBEB] shadow-[0_0_24px_rgba(245,158,11,0.75),inset_0_2px_6px_rgba(255,255,255,0.85)] flex items-center justify-center cursor-pointer active:scale-95 transition-transform disabled:opacity-85 ${
                spinning ? 'animate-pulse' : ''
              }`}
            >
              <span className="absolute inset-[4px] rounded-full bg-gradient-to-b from-[#FDE047] via-[#D97706] to-[#B45309] border border-[#FEF08A]/70 pointer-events-none" />
              {/* Clean Circular Spin Arrow SVG around JILI */}
              <svg
                viewBox="0 0 64 64"
                className={`relative z-10 w-12 h-12 drop-shadow ${spinning ? 'animate-spin' : ''}`}
              >
                <path
                  d="M47 22 A18 18 0 1 0 49 38"
                  fill="none"
                  stroke="#FFFBEB"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  opacity="0.92"
                />
                <polygon points="52,24 41,24 48,14" fill="#FFFBEB" />
              </svg>
              <span
                className="absolute z-20 text-[13px] font-black text-[#FDE047] tracking-tight"
                style={{
                  fontFamily: 'serif',
                  WebkitTextStroke: '1.5px #78350F',
                  paintOrder: 'stroke fill',
                }}
              >
                JILI
              </span>
            </button>

            {/* 4. Auto Spin */}
            <button
              type="button"
              onClick={() => setAutoSpinRemaining((prev) => (prev > 0 ? 0 : 10))}
              className="mt-1.5 flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span
                className={`w-9 h-9 rounded-full border flex items-center justify-center shadow-lg transition-colors ${
                  autoSpinRemaining > 0
                    ? 'bg-amber-500 border-yellow-200 text-slate-950 font-black'
                    : 'bg-[#462E22] border-[#C89B3C]/50 text-[#FDE047]'
                }`}
              >
                {autoSpinRemaining > 0 ? (
                  <span className="text-xs font-mono-tabular">{autoSpinRemaining}</span>
                ) : (
                  <RotateCw className="w-[18px] h-[18px]" />
                )}
              </span>
              <span className="text-[10px] font-bold text-slate-300">অটো</span>
            </button>

            {/* 5. Turbo Spin */}
            <button
              type="button"
              onClick={() => setTurbo((t) => !t)}
              className="mt-1.5 flex flex-col items-center gap-0.5 cursor-pointer"
            >
              <span
                className={`w-9 h-9 rounded-full border flex items-center justify-center shadow-lg transition-colors ${
                  turbo
                    ? 'bg-[#FACC15] border-white text-slate-950'
                    : 'bg-[#462E35] border-[#C89B3C]/50 text-[#FDE047]'
                }`}
              >
                <Zap className="w-[18px] h-[18px]" />
              </span>
              <span className="text-[10px] font-bold text-slate-300">টার্বো</span>
            </button>
          </div>

          {/* Bottom LV0 Balance + Wi-Fi Status Strip */}
          <div className="mt-1.5 pt-0.5 flex items-center justify-between text-xs px-1">
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded bg-gradient-to-b from-[#475569] to-[#1E293B] border border-white/20 text-[10px] font-black font-mono-tabular text-slate-200">
                LV0
              </span>
              <span className="text-[#FACC15] font-bold">ব্যালেন্স</span>
              <span className="font-mono-tabular font-black text-white">
                {activeBalance.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!user && (
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="text-[10px] text-[#FDE047] underline cursor-pointer"
                >
                  সেভ করতে সাইন ইন
                </button>
              )}
              <Wifi className="w-4 h-4 text-[#22C55E]" />
            </div>
          </div>
        </div>
      </div>

      {/* STAGE 3: Dimmed Tap-To-Play Overlay */}
      {stage === 'tap_play' && (
        <div className="absolute inset-0 z-30 bg-black/70 backdrop-blur-[2px] flex flex-col items-center justify-center gap-4 px-6">
          <h3
            className="text-4xl font-black tracking-tight bg-gradient-to-b from-[#FFFDF2] via-[#FDE68A] to-[#B45309] bg-clip-text text-transparent"
            style={{
              fontFamily: '"Arial Black", "Impact", system-ui, sans-serif',
              filter: 'drop-shadow(0 3px 3px rgba(0,0,0,0.95))',
            }}
          >
            SuperAce
          </h3>
          <button
            type="button"
            onClick={() => {
              if (soundEnabled) playTone('spin');
              setStage('playing');
              setDropPhase('drop_in');
              setDropEpoch((e) => e + 1);
              window.setTimeout(() => {
                if (mountedRef.current) setDropPhase('idle');
              }, 850);
            }}
            className="w-44 h-12 rounded-xl bg-gradient-to-b from-[#FDE047] via-[#F59E0B] to-[#C2410C] border-2 border-[#FEF08A] text-white font-black text-xl tracking-wider shadow-[0_0_28px_rgba(245,158,11,0.75)] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          >
            খেলুন (PLAY)
          </button>
        </div>
      )}

      {/* Bet Selector Sheet */}
      {showBetModal && (
        <div className="absolute inset-0 z-40 bg-black/75 flex items-end sm:items-center justify-center p-3">
          <div className="w-full rounded-2xl bg-[#161930] border border-[#FACC15]/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#FEF08A]">বাজির পরিমাণ বাছাই করুন</span>
              <button
                type="button"
                onClick={() => setShowBetModal(false)}
                className="w-7 h-7 rounded-full bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[10, 20, 50, 100, 200, 500, 1000, 2000, 5000].map((amt) => {
                const safeAmt = Math.min(maxBet, amt);
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setBetAmount(safeAmt);
                      setShowBetModal(false);
                    }}
                    className={`h-10 rounded-xl font-mono-tabular text-sm font-bold border cursor-pointer ${
                      betAmount === safeAmt
                        ? 'bg-gradient-to-b from-[#FACC15] to-[#D97706] text-slate-950 border-white'
                        : 'bg-[#0D1021] text-slate-200 border-white/15 hover:border-[#FACC15]'
                    }`}
                  >
                    ৳{safeAmt.toLocaleString()}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Settings & Paytable Modal */}
      {showSettingsModal && (
        <div className="absolute inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full rounded-2xl bg-[#161930] border border-[#FACC15]/45 p-4 space-y-3 text-xs text-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#FEF08A]">গেম সেটিংস ও নিয়ম</span>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="w-7 h-7 rounded-full bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#0D1021] border border-white/10">
              <span className="flex items-center gap-2 font-semibold">
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#FACC15]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-500" />
                )}
                <span>গেম সাউন্ড</span>
              </span>
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                  soundEnabled ? 'bg-[#22C55E] text-white' : 'bg-slate-700 text-slate-300'
                }`}
              >
                {soundEnabled ? 'চালু' : 'বন্ধ'}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#0D1021] border border-white/10 space-y-1.5">
              <p className="font-bold text-[#FEF08A]">কীভাবে জিতবেন:</p>
              <p>• বাম থেকে ডানে পরপর ৩টি বা বেশি একই কার্ড মিললেই জয়।</p>
              <p>• গোল্ডেন কার্ড জিতলে পরের ক্যাসকেডে সেটি WILD হয়ে যায়।</p>
              <p>• বোর্ডে ৩টি বা বেশি SCATTER ($) পড়লে ১০টি ফ্রি স্পিন পাবেন।</p>
              <p>• প্রতি ক্যাসকেডে গুণক ×1 → ×2 → ×3 → ×5 (ফ্রি স্পিনে ×10 পর্যন্ত) বাড়ে।</p>
            </div>

            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem(SKIP_INTRO_STORAGE_KEY);
                } catch {
                  // ignore
                }
                setShowSettingsModal(false);
                setStage('splash');
              }}
              className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold cursor-pointer"
            >
              ইন্ট্রো স্ক্রিন আবার দেখুন
            </button>
          </div>
        </div>
      )}

      {/* Buy Bonus Modal */}
      {showBonusModal && (
        <div className="absolute inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full rounded-2xl bg-gradient-to-b from-[#3B1506] to-[#161930] border-2 border-[#FDE047] p-4 space-y-3 text-center">
            <h4 className="text-lg font-black text-[#FEF08A]">বোনাস রাউন্ড কিনুন</h4>
            <p className="text-xs text-slate-200">
              ১০টি ফ্রি স্পিন চালু করুন যেখানে গুণক থাকবে <strong>×2 → ×4 → ×6 → ×10</strong>!
            </p>
            <p className="text-base font-mono-tabular font-black text-[#FACC15]">
              খরচ: ৳{(betAmount * 30).toLocaleString()}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowBonusModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 text-slate-200 font-bold text-xs cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => void handleBuyBonus()}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#EF4444] to-[#F59E0B] text-white font-black text-xs border border-[#FDE047] cursor-pointer"
              >
                কিনুন ও খেলুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Golden CONGRATS Slow Count-Up Coin-Pile Win Celebration */}
      {celebrationTargetWin !== null && (
        <div
          onClick={() => {
            if (celebrationDisplayWin < celebrationTargetWin - 0.01) {
              celebSkipRef.current = true;
              setCelebrationDisplayWin(celebrationTargetWin);
            } else {
              setCelebrationTargetWin(null);
            }
          }}
          className="absolute inset-0 z-50 cursor-pointer select-none overflow-hidden"
        >
          <img
            src={winCoinsBgImg}
            alt="জয়ের উৎসব"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {/* Bold Outlined Title Above Center Glow Ribbon */}
          <div className="absolute inset-x-0 top-[25%] flex flex-col items-center text-center px-4 pointer-events-none">
            <h2
              className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-tight"
              style={{
                WebkitTextStroke: '3px #5C2406',
                paintOrder: 'stroke fill',
                textShadow: '0 4px 12px rgba(0,0,0,0.55)',
              }}
            >
              অভিনন্দন!
            </h2>
            <p
              className="text-2xl sm:text-3xl font-black text-white mt-0.5"
              style={{
                WebkitTextStroke: '2.5px #5C2406',
                paintOrder: 'stroke fill',
                textShadow: '0 3px 10px rgba(0,0,0,0.55)',
              }}
            >
              {celebrationSubtitle}
            </p>
          </div>

          {/* Slow Count-Up Golden Amount Directly Inside Center Glowing Ribbon */}
          <div className="absolute inset-x-0 top-[44.5%] h-[11%] flex items-center justify-center px-3 pointer-events-none">
            <span
              className="font-mono-tabular text-5xl sm:text-6xl font-black text-[#FDE047] tracking-tight"
              style={{
                WebkitTextStroke: '3px #5C2406',
                paintOrder: 'stroke fill',
                textShadow: '0 4px 14px rgba(120,53,15,0.9)',
              }}
            >
              {celebrationDisplayWin.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          {/* Discreet Collect / Skip Button Below Ribbon Without Blocking Coin Pile */}
          <div className="absolute inset-x-0 top-[60%] flex justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (celebrationDisplayWin < celebrationTargetWin - 0.01) {
                  celebSkipRef.current = true;
                  setCelebrationDisplayWin(celebrationTargetWin);
                } else {
                  setCelebrationTargetWin(null);
                }
              }}
              className="px-7 py-2 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#D97706] border-2 border-white text-[#451A03] font-black text-sm shadow-2xl cursor-pointer active:scale-95"
            >
              {celebrationDisplayWin < celebrationTargetWin - 0.01 ? 'পুরোটা দেখুন' : 'সংগ্রহ করুন'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
