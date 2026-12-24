import {
  ArrowLeft,
  Banknote,
  ChevronLeft,
  FileText,
  HelpCircle,
  History,
  Menu,
  MessageSquare,
  Minus,
  Music,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  UserCircle2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { playTone } from '../../lib/sound';
import type { GameConfig } from '../../types';

type StagePhase = 'countdown' | 'flying' | 'crashed';
type PanelStatus = 'idle' | 'queued' | 'active' | 'cashed_out' | 'lost';

interface BetPanelState {
  tab: 'bet' | 'auto';
  amount: number;
  autoCashout: boolean;
  autoTarget: number;
  status: PanelStatus;
  sessionId: string | null;
  cashedOutMult: number | null;
  payoutWon: number;
}

interface LiveFeedPlayer {
  id: string;
  name: string;
  avatarBg: string;
  avatarText: string;
  bet: number;
  cashoutAt: number | null;
  isUser?: boolean;
}

const WAIT_DURATION_MS = 8000;
const CRASH_PAUSE_MS = 1800;

const INITIAL_HISTORY = [
  6.52, 8.33, 1.83, 17.07, 5.95, 2.21, 1.04, 1.03, 1.22, 1.69, 5.67, 2.48, 1.29, 1.64, 1.17, 2.16,
  1.58, 1.11, 10.53, 1.14, 26.98, 1.01, 2.05, 1.98,
];

interface GeneratedRoundData {
  totalBets: number;
  players: (Omit<LiveFeedPlayer, 'cashoutAt'> & { targetMult: number })[];
}

const AVATAR_POOL = [
  { bg: 'bg-rose-500', text: '😎' },
  { bg: 'bg-amber-500', text: '🕶️' },
  { bg: 'bg-emerald-600', text: '🌴' },
  { bg: 'bg-red-500', text: '🏎️' },
  { bg: 'bg-indigo-500', text: '🎭' },
  { bg: 'bg-sky-500', text: '🦊' },
  { bg: 'bg-pink-500', text: '🌸' },
  { bg: 'bg-yellow-600', text: '🦁' },
  { bg: 'bg-slate-600', text: '⚡' },
  { bg: 'bg-teal-600', text: '🐯' },
  { bg: 'bg-violet-600', text: '🚀' },
  { bg: 'bg-orange-500', text: '🔥' },
];

const HANDLE_PREFIXES = 'abcdefghijkmnpqrstuvwxyz0123456789';
const HANDLE_SUFFIXES = '23456789klmnprs';

function generateRoundData(roundSeed: number): GeneratedRoundData {
  const totalBets = 1350 + Math.floor(Math.random() * 3450);
  const baseStakes = [10000, 7500, 5000, 4000, 3200, 2500, 2000, 1600, 1200, 900, 600, 400];
  const players = baseStakes.map((base, idx) => {
    const c1 = HANDLE_PREFIXES[Math.floor(Math.random() * HANDLE_PREFIXES.length)];
    const c2 = HANDLE_SUFFIXES[Math.floor(Math.random() * HANDLE_SUFFIXES.length)];
    const avatar = AVATAR_POOL[(roundSeed + idx * 3 + Math.floor(Math.random() * 4)) % AVATAR_POOL.length];
    const jitter = idx < 3 ? Math.floor(Math.random() * 4) * 500 : Math.floor(Math.random() * 450);
    const bet = Math.max(100, base + (Math.random() > 0.5 ? jitter : -Math.min(base - 100, Math.floor(jitter / 2))));
    const targetMult = Math.round((1.08 + Math.pow(Math.random(), 1.45) * 4.9) * 100) / 100;
    return {
      id: `r${roundSeed}-p${idx}`,
      name: `${c1}***${c2}`,
      avatarBg: avatar.bg,
      avatarText: avatar.text,
      bet,
      targetMult,
    };
  });
  players.sort((a, b) => b.bet - a.bet);
  return { totalBets, players };
}

function calcGuestCrash(): number {
  const r = Math.random();
  if (r < 0.2) {
    return Number((1.03 + Math.random() * 0.42).toFixed(2));
  }
  const winRoll = Math.random();
  if (winRoll < 0.45) {
    return Number((1.85 + Math.random() * 2.15).toFixed(2));
  }
  if (winRoll < 0.8) {
    return Number((4.0 + Math.random() * 4.5).toFixed(2));
  }
  return Number((8.5 + Math.random() * 14.0).toFixed(2));
}

function multAt(elapsedMs: number): number {
  const sec = Math.max(0, elapsedMs) / 1000;
  return Math.max(1.0, Math.floor(Math.exp(0.115 * sec) * 100) / 100);
}

function getMultColor(val: number): string {
  if (val >= 10) return 'text-[#EC4899]';
  if (val >= 2) return 'text-[#A855F7]';
  return 'text-[#38BDF8]';
}

function createDefaultPanel(defaultBet: number): BetPanelState {
  return {
    tab: 'bet',
    amount: defaultBet,
    autoCashout: false,
    autoTarget: 2.0,
    status: 'idle',
    sessionId: null,
    cashedOutMult: null,
    payoutWon: 0,
  };
}

export function AviatorGame({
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
  const displayTitle = variantTitle || 'Aviator';
  const isClassicAviator = !themeKey || themeKey === 'aviator';
  const {
    user,
    wallet,
    practiceBalance,
    setPracticeBalance,
    soundEnabled,
    setSoundEnabled,
    gameHistory,
    updateWallet,
    prependGameHistory,
    openAuthModal,
  } = useAuth();

  const minBet = config?.minBet ?? 10;
  const maxBet = config?.maxBet ?? 10000;
  const activeBalance = user && wallet ? wallet.balance : practiceBalance;

  const [panels, setPanels] = useState<[BetPanelState, BetPanelState]>([
    createDefaultPanel(10),
    createDefaultPanel(10),
  ]);
  const [showSecondPanel, setShowSecondPanel] = useState(true);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);
  const [activeMenuSection, setActiveMenuSection] = useState<
    null | 'avatar' | 'free_bets' | 'history' | 'limits' | 'how_to' | 'rules' | 'fair'
  >(null);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [animationEnabled, setAnimationEnabled] = useState(true);
  const [userAvatar, setUserAvatar] = useState<{ bg: string; text: string }>({
    bg: 'bg-amber-500',
    text: '🐶',
  });
  const [clientSeed, setClientSeed] = useState('bdk99-fair-8f3c21a');
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<{ id: string; user: string; text: string }[]>([
    { id: 'c1', user: 'r***9', text: 'আজকে ভালো মাল্টিপ্লায়ার উঠছে 🔥' },
    { id: 'c2', user: 'k***2', text: '১৭x ক্যাশ আউট করলাম ভাই!' },
    { id: 'c3', user: 's***6', text: 'সাবধানে অটো ২.০x দিয়ে খেলো' },
  ]);
  const [feedTab, setFeedTab] = useState<'all' | 'previous' | 'top'>('all');

  const [phase, setPhase] = useState<StagePhase>('countdown');
  const [countdownPct, setCountdownPct] = useState<number>(0);
  const [countdownStep, setCountdownStep] = useState<number>(5);
  const [multiplier, setMultiplier] = useState<number>(1.0);
  const [recentCrashes, setRecentCrashes] = useState<number[]>(INITIAL_HISTORY);
  const roundCounterRef = useRef<number>(1);
  const [roundFeed, setRoundFeed] = useState<GeneratedRoundData>(() => generateRoundData(1));
  const roundFeedRef = useRef<GeneratedRoundData>(roundFeed);
  roundFeedRef.current = roundFeed;
  const [previousRoundFeed, setPreviousRoundFeed] = useState<LiveFeedPlayer[]>(() =>
    generateRoundData(0).players.map((p) => ({
      id: p.id,
      name: p.name,
      avatarBg: p.avatarBg,
      avatarText: p.avatarText,
      bet: p.bet,
      cashoutAt: p.targetMult <= 2.3 ? p.targetMult : null,
    }))
  );
  const [error, setError] = useState<string | null>(null);

  const panelsRef = useRef(panels);
  panelsRef.current = panels;
  const phaseRef = useRef<StagePhase>('countdown');
  const userRef = useRef(user);
  userRef.current = user;
  const practiceBalanceRef = useRef(practiceBalance);
  practiceBalanceRef.current = practiceBalance;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const displayTitleRef = useRef(displayTitle);
  displayTitleRef.current = displayTitle;

  const startedAtRef = useRef<number>(0);
  const spectatorCrashRef = useRef<number>(2.0);
  const roundCrashTargetRef = useRef<number | null>(null);
  const settlingPanelRef = useRef<[boolean, boolean]>([false, false]);

  const rafRef = useRef<number | null>(null);
  const tickTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const musicTimerRef = useRef<number | null>(null);
  const startCountdownRef = useRef<() => void>(() => {});

  // Soft ambient background music loop when Music toggle is ON
  useEffect(() => {
    if (!musicEnabled) {
      if (musicTimerRef.current !== null) {
        window.clearInterval(musicTimerRef.current);
        musicTimerRef.current = null;
      }
      return;
    }
    const playSoftNote = () => {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const notes = [220, 261.63, 293.66, 329.63, 392.0];
        osc.frequency.value = notes[Math.floor(Math.random() * notes.length)];
        gain.gain.setValueAtTime(0.015, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.15);
        window.setTimeout(() => void ctx.close(), 1300);
      } catch {
        // ignore audio errors
      }
    };
    playSoftNote();
    musicTimerRef.current = window.setInterval(playSoftNote, 1800);
    return () => {
      if (musicTimerRef.current !== null) {
        window.clearInterval(musicTimerRef.current);
        musicTimerRef.current = null;
      }
    };
  }, [musicEnabled]);

  const craftColors =
    themeKey === 'spaceman'
      ? { curve: '#C084FC', area: '#9333EA', glow: 'rgba(147,51,234,0.38)' }
      : themeKey === 'rocket'
        ? { curve: '#FB923C', area: '#F97316', glow: 'rgba(249,115,22,0.34)' }
        : themeKey === 'cricket_crash'
          ? { curve: '#34D399', area: '#10B981', glow: 'rgba(16,185,129,0.32)' }
          : { curve: '#E51A3D', area: '#E51A3D', glow: 'rgba(124,58,237,0.40)' };

  const stopLoops = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (tickTimerRef.current !== null) {
      window.clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const pushRecentCrash = useCallback((val: number) => {
    setRecentCrashes((prev) => [val, ...prev].slice(0, 24));
  }, []);

  const updatePanel = useCallback((idx: 0 | 1, patch: Partial<BetPanelState>) => {
    setPanels((prev) => {
      const next: [BetPanelState, BetPanelState] = [{ ...prev[0] }, { ...prev[1] }];
      next[idx] = { ...next[idx], ...patch };
      panelsRef.current = next;
      return next;
    });
  }, []);

  const snapshotRoundFeed = useCallback((crashVal: number) => {
    const snap: LiveFeedPlayer[] = roundFeedRef.current.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatarBg: p.avatarBg,
      avatarText: p.avatarText,
      bet: p.bet,
      cashoutAt: p.targetMult <= crashVal ? p.targetMult : null,
    }));
    setPreviousRoundFeed(snap);
  }, []);

  const finishRound = useCallback(
    (crashVal: number) => {
      if (phaseRef.current === 'crashed') return;
      stopLoops();
      phaseRef.current = 'crashed';
      setPhase('crashed');
      setMultiplier(crashVal);
      roundCrashTargetRef.current = null;

      let hadLoss = false;
      setPanels((prev) => {
        const next: [BetPanelState, BetPanelState] = [{ ...prev[0] }, { ...prev[1] }];
        ([0, 1] as const).forEach((i) => {
          if (next[i].status === 'active') {
            hadLoss = true;
            next[i] = { ...next[i], status: 'lost', sessionId: null, payoutWon: 0 };
          }
        });
        panelsRef.current = next;
        return next;
      });

      pushRecentCrash(crashVal);
      snapshotRoundFeed(crashVal);
      if (hadLoss && soundEnabledRef.current) {
        playTone('loss');
      }

      resetTimerRef.current = window.setTimeout(() => {
        startCountdownRef.current();
      }, CRASH_PAUSE_MS);
    },
    [pushRecentCrash, snapshotRoundFeed, stopLoops]
  );

  const handleCashout = useCallback(
    async (idx: 0 | 1) => {
      const panel = panelsRef.current[idx];
      if (phaseRef.current !== 'flying' || panel.status !== 'active' || settlingPanelRef.current[idx]) {
        return;
      }
      settlingPanelRef.current[idx] = true;

      try {
        if (userRef.current && panel.sessionId) {
          const res = await api.cashoutAviator(panel.sessionId);
          updateWallet(res.wallet);
          prependGameHistory(res.entry);

          if (res.crashMultiplier) {
            roundCrashTargetRef.current = res.crashMultiplier;
          }

          if (res.status === 'cashed_out') {
            updatePanel(idx, {
              status: 'cashed_out',
              sessionId: null,
              cashedOutMult: res.currentMultiplier,
              payoutWon: res.payout,
            });
            if (soundEnabledRef.current) playTone('win');
          } else {
            updatePanel(idx, {
              status: 'lost',
              sessionId: null,
              payoutWon: 0,
            });
            if (soundEnabledRef.current) playTone('loss');
          }
        } else {
          const current = Math.max(1.01, multAt(Date.now() - startedAtRef.current));
          if (current >= spectatorCrashRef.current) {
            updatePanel(idx, { status: 'lost', payoutWon: 0 });
            if (soundEnabledRef.current) playTone('loss');
          } else {
            const payout = Math.round(panel.amount * current);
            setPracticeBalance((prev) => prev + payout);
            updatePanel(idx, {
              status: 'cashed_out',
              cashedOutMult: current,
              payoutWon: payout,
            });
            if (soundEnabledRef.current) playTone('win');
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'ক্যাশ আউট সম্পন্ন করা যায়নি।');
      } finally {
        settlingPanelRef.current[idx] = false;
      }
    },
    [prependGameHistory, setPracticeBalance, updatePanel, updateWallet]
  );

  const runSpectatorOrGuestFlight = useCallback(() => {
    spectatorCrashRef.current = calcGuestCrash();
    startedAtRef.current = Date.now();
    phaseRef.current = 'flying';
    setPhase('flying');

    const animateFlight = () => {
      if (phaseRef.current !== 'flying') return;
      const current = multAt(Date.now() - startedAtRef.current);
      if (current >= spectatorCrashRef.current) {
        finishRound(spectatorCrashRef.current);
        return;
      }

      setMultiplier(current);
      ([0, 1] as const).forEach((i) => {
        const p = panelsRef.current[i];
        if (
          p.status === 'active' &&
          p.autoCashout &&
          p.autoTarget >= 1.1 &&
          current >= p.autoTarget &&
          !settlingPanelRef.current[i]
        ) {
          void handleCashout(i);
        }
      });
      rafRef.current = requestAnimationFrame(animateFlight);
    };

    rafRef.current = requestAnimationFrame(animateFlight);
  }, [finishRound, handleCashout]);

  const beginFlight = useCallback(async () => {
    stopLoops();
    setError(null);
    setMultiplier(1.0);
    roundCrashTargetRef.current = null;

    const curPanels = panelsRef.current;
    const queuedIndices = ([0, 1] as const).filter((i) => curPanels[i].status === 'queued');

    // No bet queued -> run seamless live round in spectator mode
    if (queuedIndices.length === 0) {
      runSpectatorOrGuestFlight();
      return;
    }

    if (soundEnabledRef.current) playTone('spin');

    if (userRef.current) {
      let firstSid: string | undefined;
      let startedAny = false;

      for (const i of queuedIndices) {
        try {
          const res = await api.startAviator(curPanels[i].amount, displayTitleRef.current, firstSid);
          if (!firstSid) firstSid = res.sessionId;
          startedAny = true;
          updateWallet(res.wallet);
          updatePanel(i, {
            status: 'active',
            sessionId: res.sessionId,
            cashedOutMult: null,
            payoutWon: 0,
          });
        } catch (err) {
          setError(err instanceof Error ? err.message : 'বাজি শুরু করা যায়নি।');
          updatePanel(i, { status: 'idle', sessionId: null });
        }
      }

      // If starting bet failed completely, still keep the round flying cleanly
      if (!startedAny) {
        runSpectatorOrGuestFlight();
        return;
      }

      startedAtRef.current = Date.now();
      phaseRef.current = 'flying';
      setPhase('flying');

      const animateServer = () => {
        if (phaseRef.current !== 'flying') return;
        const current = multAt(Date.now() - startedAtRef.current);

        // If user cashed out early on all active bets, fly until the round's real crash target
        if (roundCrashTargetRef.current !== null && current >= roundCrashTargetRef.current) {
          finishRound(roundCrashTargetRef.current);
          return;
        }

        setMultiplier(current);
        ([0, 1] as const).forEach((i) => {
          const p = panelsRef.current[i];
          if (
            p.status === 'active' &&
            p.autoCashout &&
            p.autoTarget >= 1.1 &&
            current >= p.autoTarget &&
            !settlingPanelRef.current[i]
          ) {
            void handleCashout(i);
          }
        });

        rafRef.current = requestAnimationFrame(animateServer);
      };
      rafRef.current = requestAnimationFrame(animateServer);

      tickTimerRef.current = window.setInterval(async () => {
        if (phaseRef.current !== 'flying') return;
        const activePanels = ([0, 1] as const).filter(
          (i) => panelsRef.current[i].status === 'active' && panelsRef.current[i].sessionId
        );

        if (activePanels.length === 0) {
          if (roundCrashTargetRef.current === null) {
            const current = multAt(Date.now() - startedAtRef.current);
            roundCrashTargetRef.current = Math.max(
              Math.round((current + 0.15) * 100) / 100,
              calcGuestCrash()
            );
          }
          return;
        }

        for (const i of activePanels) {
          const sid = panelsRef.current[i].sessionId;
          if (!sid || settlingPanelRef.current[i]) continue;
          try {
            const tick = await api.tickAviator(sid);
            if (tick.status === 'crashed') {
              const crashVal = tick.crashMultiplier || tick.currentMultiplier;
              updateWallet(tick.wallet);
              if (tick.entry) prependGameHistory(tick.entry);
              updatePanel(i, { status: 'lost', sessionId: null, payoutWon: 0 });

              const otherIdx: 0 | 1 = i === 0 ? 1 : 0;
              const otherSid = panelsRef.current[otherIdx].sessionId;
              if (panelsRef.current[otherIdx].status === 'active' && otherSid) {
                try {
                  const tick2 = await api.tickAviator(otherSid);
                  updateWallet(tick2.wallet);
                  if (tick2.entry) prependGameHistory(tick2.entry);
                } catch {
                  // ignore
                }
                updatePanel(otherIdx, { status: 'lost', sessionId: null, payoutWon: 0 });
              }

              finishRound(crashVal);
              break;
            }
          } catch {
            // ignore transient poll error
          }
        }
      }, 200);
    } else {
      let totalStake = 0;
      queuedIndices.forEach((i) => {
        totalStake += curPanels[i].amount;
      });
      if (practiceBalanceRef.current < totalStake) {
        setError('প্র্যাকটিস ব্যালেন্স পর্যাপ্ত নয়।');
        queuedIndices.forEach((i) => updatePanel(i, { status: 'idle' }));
        runSpectatorOrGuestFlight();
        return;
      }

      setPracticeBalance((prev) => prev - totalStake);
      queuedIndices.forEach((i) =>
        updatePanel(i, { status: 'active', cashedOutMult: null, payoutWon: 0 })
      );
      runSpectatorOrGuestFlight();
    }
  }, [
    finishRound,
    handleCashout,
    prependGameHistory,
    runSpectatorOrGuestFlight,
    setPracticeBalance,
    stopLoops,
    updatePanel,
    updateWallet,
  ]);

  const startCountdown = useCallback(() => {
    stopLoops();
    roundCounterRef.current += 1;
    const nextFeed = generateRoundData(roundCounterRef.current);
    roundFeedRef.current = nextFeed;
    setRoundFeed(nextFeed);

    phaseRef.current = 'countdown';
    setPhase('countdown');
    setMultiplier(1.0);
    setCountdownPct(0);
    setCountdownStep(5);
    roundCrashTargetRef.current = null;

    setPanels((prev) => {
      const next: [BetPanelState, BetPanelState] = [
        {
          ...prev[0],
          status: prev[0].status === 'queued' ? 'queued' : 'idle',
          sessionId: null,
          cashedOutMult: null,
          payoutWon: 0,
        },
        {
          ...prev[1],
          status: prev[1].status === 'queued' ? 'queued' : 'idle',
          sessionId: null,
          cashedOutMult: null,
          payoutWon: 0,
        },
      ];
      panelsRef.current = next;
      return next;
    });

    const startTime = Date.now();
    countdownTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, (elapsed / WAIT_DURATION_MS) * 100);
      const step = Math.max(1, Math.min(5, Math.ceil(((WAIT_DURATION_MS - elapsed) / WAIT_DURATION_MS) * 5)));
      setCountdownPct(pct);
      setCountdownStep(step);

      if (elapsed >= WAIT_DURATION_MS) {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        void beginFlight();
      }
    }, 60);
  }, [beginFlight, stopLoops]);

  startCountdownRef.current = startCountdown;

  // Start the continuous 5-second automatic round loop immediately on mount
  useEffect(() => {
    startCountdown();
    return () => stopLoops();
  }, [startCountdown, stopLoops]);

  const handlePanelAction = (idx: 0 | 1) => {
    setError(null);
    if (config && !config.enabled) {
      setError('এই গেমটি সাময়িকভাবে বন্ধ আছে।');
      return;
    }
    const panel = panels[idx];

    if (phase === 'flying' && panel.status === 'active') {
      void handleCashout(idx);
      return;
    }

    if (panel.status === 'queued') {
      updatePanel(idx, { status: 'idle' });
      return;
    }

    if (panel.amount < minBet || panel.amount > maxBet) {
      setError(`বাজির পরিমাণ ৳${minBet} থেকে ৳${maxBet.toLocaleString()} এর মধ্যে হতে হবে।`);
      return;
    }

    const otherIdx: 0 | 1 = idx === 0 ? 1 : 0;
    const queuedOther = panels[otherIdx].status === 'queued' ? panels[otherIdx].amount : 0;
    if (activeBalance < panel.amount + queuedOther) {
      setError('অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই।');
      return;
    }

    updatePanel(idx, { status: 'queued', cashedOutMult: null, payoutWon: 0 });
  };

  // Live Bets Feed computed from current flight multiplier
  const livePlayers = useMemo(() => {
    const rows: LiveFeedPlayer[] = [];
    panels.forEach((p, idx) => {
      if (p.status === 'active' || p.status === 'cashed_out' || p.status === 'lost') {
        rows.push({
          id: `user-${idx}`,
          name: user ? `${user.username.slice(0, 2)}***` : 'আপনি (ড্র)',
          avatarBg: userAvatar.bg,
          avatarText: userAvatar.text,
          bet: p.amount,
          cashoutAt: p.cashedOutMult,
          isUser: true,
        });
      }
    });

    const npcRows: LiveFeedPlayer[] = roundFeed.players.map((p) => {
      const hit = phase === 'flying' || phase === 'crashed' ? multiplier >= p.targetMult : false;
      return {
        id: p.id,
        name: p.name,
        avatarBg: p.avatarBg,
        avatarText: p.avatarText,
        bet: p.bet,
        cashoutAt: hit ? p.targetMult : null,
      };
    });

    if (feedTab === 'previous') return previousRoundFeed;
    const combined = [...rows, ...npcRows];
    if (feedTab === 'top') {
      return [...combined].sort((a, b) => b.bet - a.bet);
    }
    return combined;
  }, [feedTab, multiplier, panels, phase, previousRoundFeed, roundFeed.players, user, userAvatar.bg, userAvatar.text]);

  const userQueuedOrActiveCount = panels.filter(
    (p) => p.status === 'queued' || p.status === 'active' || p.status === 'cashed_out'
  ).length;

  const joiningCount = useMemo(() => {
    const base = Math.round(roundFeed.totalBets * (0.14 + 0.86 * (countdownPct / 100)));
    return base + userQueuedOrActiveCount;
  }, [countdownPct, roundFeed.totalBets, userQueuedOrActiveCount]);

  const totalRoundBetsCount = roundFeed.totalBets + userQueuedOrActiveCount;

  const cashedOutBetsCount = useMemo(() => {
    if (phase === 'countdown') return joiningCount;
    const ratio = Math.min(0.86, Math.max(0.05, Math.log(Math.max(1, multiplier)) / Math.log(5.5)));
    return Math.min(totalRoundBetsCount, Math.round(totalRoundBetsCount * ratio));
  }, [joiningCount, multiplier, phase, totalRoundBetsCount]);

  const progressRatioPct = useMemo(() => {
    if (phase === 'countdown') return Math.max(8, Math.round(countdownPct));
    return Math.min(95, Math.max(6, Math.round((cashedOutBetsCount / Math.max(1, totalRoundBetsCount)) * 100)));
  }, [cashedOutBetsCount, countdownPct, phase, totalRoundBetsCount]);

  const totalFeedWin = useMemo(() => {
    if (phase === 'countdown') return 0;
    const visibleWins = livePlayers.reduce((sum, p) => sum + (p.cashoutAt ? p.bet * p.cashoutAt : 0), 0);
    const scaleFactor = 1 + Math.max(0, cashedOutBetsCount / 220);
    return visibleWins * scaleFactor;
  }, [cashedOutBetsCount, livePlayers, phase]);

  // Flight trajectory coordinates
  const flightProgress =
    phase === 'countdown' ? 0 : Math.min(1, Math.log(Math.max(1, multiplier)) / Math.log(7));
  const planeX = 24 + flightProgress * 316;
  const planeY = 178 - Math.pow(flightProgress, 0.85) * 140;
  const ctrlX = 24 + flightProgress * 190;
  const ctrlY = 178 - Math.pow(flightProgress, 1.35) * 34;

  const renderBetCard = (idx: 0 | 1) => {
    const p = panels[idx];
    const isActiveFlying = phase === 'flying' && p.status === 'active';
    const isQueued = p.status === 'queued';
    const isCashed = p.status === 'cashed_out';
    const lockedInputs = isActiveFlying || isQueued;

    return (
      <div
        key={idx}
        className="rounded-2xl bg-[#1B1C20] border border-white/10 p-3 shadow-lg relative"
      >
        <div className="flex items-center justify-center relative mb-2.5">
          <div className="inline-flex items-center bg-[#0D0E11] border border-white/10 rounded-full p-0.5">
            <button
              type="button"
              disabled={lockedInputs}
              onClick={() => updatePanel(idx, { tab: 'bet' })}
              className={`px-6 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                p.tab === 'bet' ? 'bg-[#2C2D33] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              বাজি
            </button>
            <button
              type="button"
              disabled={lockedInputs}
              onClick={() => updatePanel(idx, { tab: 'auto' })}
              className={`px-6 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                p.tab === 'auto' ? 'bg-[#2C2D33] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              অটো
            </button>
          </div>

          {idx === 1 && (
            <button
              type="button"
              aria-label="দ্বিতীয় প্যানেল বন্ধ করুন"
              onClick={() => setShowSecondPanel(false)}
              className="absolute right-0 w-7 h-7 rounded-lg bg-[#26272C] border border-white/10 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-12 gap-2.5 items-stretch">
          <div className="col-span-5 space-y-1.5">
            <div className="flex items-center justify-between bg-[#0B0C0E] border border-white/10 rounded-full px-1.5 h-9">
              <button
                type="button"
                disabled={lockedInputs}
                onClick={() => updatePanel(idx, { amount: Math.max(minBet, p.amount - 10) })}
                className="w-6 h-6 rounded-full bg-[#24262B] text-slate-200 flex items-center justify-center hover:bg-slate-700 cursor-pointer disabled:opacity-40"
              >
                <Minus className="w-3 h-3" />
              </button>
              <input
                type="number"
                min={minBet}
                max={maxBet}
                disabled={lockedInputs}
                value={p.amount}
                onChange={(e) =>
                  updatePanel(idx, {
                    amount: Math.min(maxBet, Math.max(1, Number(e.target.value) || 0)),
                  })
                }
                className="w-16 bg-transparent text-center text-sm font-mono-tabular font-bold text-white focus:outline-none"
              />
              <button
                type="button"
                disabled={lockedInputs}
                onClick={() => updatePanel(idx, { amount: Math.min(maxBet, p.amount + 10) })}
                className="w-6 h-6 rounded-full bg-[#24262B] text-slate-200 flex items-center justify-center hover:bg-slate-700 cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {[100, 200, 500, 10000].map((chip) => {
                const safeChip = Math.min(maxBet, chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    disabled={lockedInputs}
                    onClick={() => updatePanel(idx, { amount: safeChip })}
                    className={`h-7 rounded-full text-[11px] font-mono-tabular font-semibold border transition-colors cursor-pointer disabled:opacity-40 ${
                      p.amount === safeChip
                        ? 'bg-[#2C2E35] border-emerald-500/60 text-white'
                        : 'bg-[#121316] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {safeChip.toLocaleString()}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="col-span-7 flex">
            {isActiveFlying ? (
              <button
                type="button"
                onClick={() => void handleCashout(idx)}
                className="w-full rounded-2xl bg-gradient-to-b from-[#FBBF24] via-[#F59E0B] to-[#D97706] border border-amber-200/60 text-slate-950 font-bold shadow-[0_6px_20px_rgba(245,158,11,0.35)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer flex flex-col items-center justify-center py-2"
              >
                <span className="text-base sm:text-lg font-extrabold leading-tight">ক্যাশ আউট</span>
                <span className="text-sm sm:text-base font-mono-tabular font-black">
                  {Math.round(p.amount * multiplier).toFixed(2)} BDT
                </span>
              </button>
            ) : isQueued ? (
              <button
                type="button"
                onClick={() => handlePanelAction(idx)}
                className="w-full rounded-2xl bg-gradient-to-b from-[#EF4444] to-[#B91C1C] border border-red-300/40 text-white font-bold shadow-lg hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer flex flex-col items-center justify-center py-2"
              >
                <span className="text-base font-bold leading-tight">বাতিল করুন</span>
                <span className="text-[11px] text-red-100 mt-0.5">পরবর্তী রাউন্ডের জন্য</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handlePanelAction(idx)}
                className="w-full rounded-2xl bg-gradient-to-b from-[#34C759] to-[#239B41] border border-emerald-200/50 text-white font-bold shadow-[0_6px_20px_rgba(40,167,69,0.35)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer flex flex-col items-center justify-center py-2"
              >
                <span className="text-lg sm:text-xl font-bold leading-tight">
                  {isCashed ? `জয় +৳${p.payoutWon.toLocaleString()}` : 'বাজি'}
                </span>
                <span className="text-sm sm:text-base font-mono-tabular font-semibold opacity-95">
                  {p.amount.toFixed(2)} BDT
                </span>
              </button>
            )}
          </div>
        </div>

        {p.tab === 'auto' && (
          <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              disabled={lockedInputs}
              onClick={() => updatePanel(idx, { autoCashout: !p.autoCashout })}
              className={`px-3 py-1 rounded-full font-semibold border cursor-pointer ${
                p.autoCashout
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-[#0E0F12] border-white/10 text-slate-400'
              }`}
            >
              অটো ক্যাশ-আউট: {p.autoCashout ? 'চালু' : 'বন্ধ'}
            </button>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">গুণক:</span>
              <input
                type="number"
                step="0.1"
                min="1.1"
                max="100"
                disabled={lockedInputs}
                value={p.autoTarget}
                onChange={(e) =>
                  updatePanel(idx, {
                    autoTarget: Math.max(1.1, Math.min(100, Number(e.target.value) || 2)),
                  })
                }
                className="w-16 h-7 rounded-full bg-[#0B0C0E] border border-white/15 text-center font-mono-tabular font-bold text-white focus:outline-none focus:border-emerald-400"
              />
              <span className="font-bold text-slate-300">x</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  const aviatorHistory = useMemo(
    () => gameHistory.filter((entry) => entry.gameId === 'aviator').slice(0, 15),
    [gameHistory]
  );

  return (
    <div className="sm:rounded-2xl bg-[#0E0F12] sm:border sm:border-white/10 overflow-hidden shadow-2xl max-w-2xl mx-auto relative">
      {/* Backdrop to dismiss open drawer/history on outside tap */}
      {(showInfoDrawer || showAllHistory || showChatDrawer) && (
        <div
          onClick={() => {
            setShowInfoDrawer(false);
            setActiveMenuSection(null);
            setShowAllHistory(false);
            setShowChatDrawer(false);
          }}
          className="fixed inset-0 z-30 bg-black/40"
        />
      )}

      {/* Top Spribe-Style Aviator Header */}
      <div className="h-11 px-3.5 bg-[#141519] border-b border-white/10 flex items-center justify-between relative z-40">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              aria-label="হোমে ফিরে যান"
              onClick={onBack}
              className="w-7 h-7 -ml-1 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <span className="font-black italic text-xl tracking-tight text-[#E11D48] select-none">
            {isClassicAviator ? 'Aviator' : displayTitle}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm font-mono-tabular font-bold text-[#22C55E]">
            {activeBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
            <span className="text-[11px] font-semibold text-slate-300">BDT</span>
          </span>

          <button
            type="button"
            aria-label="মেনু"
            onClick={() => {
              setShowAllHistory(false);
              setShowChatDrawer(false);
              setActiveMenuSection(null);
              setShowInfoDrawer((v) => !v);
            }}
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              showInfoDrawer ? 'bg-white/15 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal('register');
              } else {
                setShowInfoDrawer(false);
                setShowAllHistory(false);
                setShowChatDrawer((v) => !v);
              }
            }}
            aria-label="লাইভ চ্যাট"
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              showChatDrawer
                ? 'bg-white/15 text-white'
                : !user
                  ? 'text-[#F3D37A] hover:text-white'
                  : 'text-slate-300 hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Spribe-Style Hamburger Menu Drawer (≡) */}
      {showInfoDrawer && (
        <div className="absolute top-11 left-0 sm:left-auto sm:right-2 w-[92%] max-w-[360px] z-50 rounded-b-2xl sm:rounded-2xl bg-[#222328] border border-white/15 shadow-2xl overflow-hidden text-sm text-white">
          {activeMenuSection === null ? (
            <>
              {/* Profile + Change Avatar Row */}
              <div className="px-4 py-3 bg-[#2B2C32] border-b border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-full ${userAvatar.bg} flex items-center justify-center text-lg ring-2 ring-white/15 shrink-0`}
                  >
                    {userAvatar.text}
                  </span>
                  <span className="font-bold text-base truncate">
                    {user ? user.username : 'অতিথি প্লেয়ার'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveMenuSection('avatar')}
                  className="px-3 py-1.5 rounded-full bg-[#1C1D22] border border-white/15 text-[11px] font-medium text-slate-200 hover:text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <UserCircle2 className="w-4 h-4 text-slate-400" />
                  <span className="leading-tight text-left">অ্যাভাটার বদলান</span>
                </button>
              </div>

              {/* 3 Toggle Switches (সাউন্ড, মিউজিক, অ্যানিমেশন) */}
              <div className="divide-y divide-white/10 bg-[#1B1C20]">
                <div className="px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-slate-200">
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-slate-400" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-500" />
                    )}
                    <span>সাউন্ড</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={soundEnabled}
                    onClick={() => setSoundEnabled((s) => !s)}
                    className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                      soundEnabled ? 'bg-[#22C55E]' : 'bg-[#3C3E47]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        soundEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-slate-200">
                    <Music className="w-4 h-4 text-slate-400" />
                    <span>মিউজিক</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={musicEnabled}
                    onClick={() => setMusicEnabled((m) => !m)}
                    className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                      musicEnabled ? 'bg-[#22C55E]' : 'bg-[#3C3E47]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        musicEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-slate-200">
                    <Sparkles className="w-4 h-4 text-slate-400" />
                    <span>অ্যানিমেশন</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={animationEnabled}
                    onClick={() => setAnimationEnabled((a) => !a)}
                    className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                      animationEnabled ? 'bg-[#22C55E]' : 'bg-[#3C3E47]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        animationEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Divider Gap + 6 Interactive Menu Links */}
              <div className="border-t-4 border-[#131418] divide-y divide-white/10 bg-[#222328]">
                {[
                  { id: 'free_bets' as const, label: 'ফ্রি বেট', icon: Star },
                  { id: 'history' as const, label: 'আমার বাজির ইতিহাস', icon: History },
                  { id: 'limits' as const, label: 'গেমের সীমা', icon: Banknote },
                  { id: 'how_to' as const, label: 'খেলার নিয়ম', icon: HelpCircle },
                  { id: 'rules' as const, label: 'গেমের নিয়মাবলি', icon: FileText },
                  { id: 'fair' as const, label: 'প্রোভেবলি ফেয়ার সেটিংস', icon: ShieldCheck },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveMenuSection(item.id)}
                      className="w-full px-4 py-3 flex items-center gap-3 text-left text-slate-200 hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                {!showSecondPanel && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowSecondPanel(true);
                      setShowInfoDrawer(false);
                    }}
                    className="w-full px-4 py-3 text-left text-emerald-400 font-semibold hover:bg-white/5 cursor-pointer"
                  >
                    + ২য় বাজির প্যানেল চালু করুন
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="p-4 space-y-3 bg-[#1E1F24]">
              <button
                type="button"
                onClick={() => setActiveMenuSection(null)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>মেনুতে ফিরে যান</span>
              </button>

              {activeMenuSection === 'avatar' && (
                <div className="space-y-2.5">
                  <h4 className="font-bold text-white">পছন্দের অ্যাভাটার বেছে নিন</h4>
                  <div className="grid grid-cols-4 gap-2">
                    {AVATAR_POOL.map((av, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setUserAvatar(av);
                          setActiveMenuSection(null);
                        }}
                        className={`h-12 rounded-xl ${av.bg} flex items-center justify-center text-2xl border-2 cursor-pointer ${
                          userAvatar.text === av.text ? 'border-white scale-105' : 'border-transparent'
                        }`}
                      >
                        {av.text}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeMenuSection === 'free_bets' && (
                <div className="space-y-2 text-xs text-slate-300">
                  <h4 className="text-sm font-bold text-white">ফ্রি বেট ও বোনাস</h4>
                  <p>
                    আপনার বর্তমানে সক্রিয় ব্যালেন্স: <strong className="text-[#22C55E]">৳{activeBalance.toLocaleString()}</strong>।
                  </p>
                  <p className="text-slate-400">
                    প্রতিদিনের ডেইলি বোনাস ও আমন্ত্রণ পুরস্কার প্রোমোশন বা সদস্য পেজ থেকে সংগ্রহ করতে পারবেন।
                  </p>
                </div>
              )}

              {activeMenuSection === 'history' && (
                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-white">আমার বাজির ইতিহাস</h4>
                  {aviatorHistory.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3">এখনো কোনো এভিয়েটর বাজি খেলা হয়নি।</p>
                  ) : (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {aviatorHistory.map((h) => (
                        <div
                          key={h.id}
                          className="p-2 rounded-lg bg-[#141519] border border-white/10 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="text-slate-200 font-medium">{h.outcomeSummary}</p>
                            <p className="text-[10px] text-slate-500">বাজি: ৳{h.betAmount.toLocaleString()}</p>
                          </div>
                          <span
                            className={`font-mono-tabular font-bold ${
                              h.payout > 0 ? 'text-[#22C55E]' : 'text-rose-400'
                            }`}
                          >
                            {h.payout > 0 ? `+৳${h.payout.toLocaleString()}` : '৳0'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeMenuSection === 'limits' && (
                <div className="space-y-2 text-xs">
                  <h4 className="text-sm font-bold text-white">গেমের সীমা</h4>
                  <div className="space-y-1.5 bg-[#141519] p-3 rounded-xl border border-white/10">
                    <div className="flex justify-between">
                      <span className="text-slate-400">সর্বনিম্ন বাজি:</span>
                      <span className="font-mono-tabular font-bold text-white">{minBet.toFixed(2)} BDT</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">সর্বোচ্চ বাজি:</span>
                      <span className="font-mono-tabular font-bold text-white">{maxBet.toLocaleString()}.00 BDT</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">সর্বোচ্চ জয়:</span>
                      <span className="font-mono-tabular font-bold text-[#22C55E]">1,000,000.00 BDT</span>
                    </div>
                  </div>
                </div>
              )}

              {activeMenuSection === 'how_to' && (
                <div className="space-y-2 text-xs text-slate-300">
                  <h4 className="text-sm font-bold text-white">খেলার নিয়ম</h4>
                  <p>১. প্লেন ওড়ার আগে বাজির অ্যামাউন্ট লিখে <strong>বাজি</strong> বাটনে চাপ দিন।</p>
                  <p>২. প্লেন আকাশে উড়ার সাথে সাথে গুণক (১.০০x থেকে উপরে) বাড়তে থাকবে।</p>
                  <p>৩. প্লেন চলে যাওয়ার আগেই <strong>ক্যাশ আউট</strong> চাপলে গুণক অনুযায়ী জয় আপনার ব্যালেন্সে যোগ হবে!</p>
                </div>
              )}

              {activeMenuSection === 'rules' && (
                <div className="space-y-2 text-xs text-slate-300">
                  <h4 className="text-sm font-bold text-white">গেমের নিয়মাবলি</h4>
                  <p>• প্রতি রাউন্ডে ১টি অথবা ২টি প্যানেলে একসাথে আলাদা অ্যামাউন্টে বাজি ধরা যায়।</p>
                  <p>• অটো ট্যাবে গিয়ে পছন্দের গুণক (যেমন ২.০০x) সেট করলে প্লেন ওই গুণকে পৌঁছালে অটোমেটিক ক্যাশ-আউট হবে।</p>
                  <p>• প্লেন ফ্লাই অ্যাওয়ে হয়ে গেলে অবশিষ্ট সক্রিয় বাজি বাতিল হবে।</p>
                </div>
              )}

              {activeMenuSection === 'fair' && (
                <div className="space-y-2 text-xs text-slate-300">
                  <h4 className="text-sm font-bold text-white">প্রোভেবলি ফেয়ার সেটিংস</h4>
                  <p className="text-slate-400">প্রতিটি রাউন্ডের ফলাফল সার্ভার-সাইড সিড ও ক্লায়েন্ট সিডের মাধ্যমে নিরপেক্ষভাবে নির্ধারিত হয়।</p>
                  <div className="p-2.5 rounded-lg bg-[#141519] border border-white/10 font-mono-tabular text-[11px] break-all">
                    সিডিং কী: {clientSeed}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setClientSeed(`bdk99-fair-${Math.random().toString(36).slice(2, 10)}`)
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#2C2D33] text-white font-semibold cursor-pointer"
                  >
                    নতুন সিড তৈরি করুন
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Live Chat Overlay on Chat Icon Click */}
      {showChatDrawer && (
        <div className="absolute top-11 right-2 w-[90%] max-w-[320px] z-50 rounded-2xl bg-[#1E1F24] border border-white/15 shadow-2xl overflow-hidden">
          <div className="px-3.5 py-2.5 bg-[#282930] border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-bold text-white">লাইভ প্লেয়ার চ্যাট</span>
            <button
              type="button"
              onClick={() => setShowChatDrawer(false)}
              className="w-6 h-6 rounded-full bg-[#353740] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-3 space-y-2 max-h-48 overflow-y-auto text-xs">
            {chatMessages.map((m) => (
              <div key={m.id} className="p-2 rounded-lg bg-[#141519] border border-white/5">
                <span className="font-bold text-[#F3D37A] mr-1.5">{m.user}:</span>
                <span className="text-slate-200">{m.text}</span>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = chatInput.trim();
              if (!clean) return;
              setChatMessages((prev) => [
                ...prev.slice(-15),
                { id: String(Date.now()), user: user ? user.username : 'আপনি', text: clean },
              ]);
              setChatInput('');
            }}
            className="p-2 border-t border-white/10 flex gap-1.5 bg-[#15161A]"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="মেসেজ লিখুন..."
              className="flex-1 h-8 px-2.5 rounded-lg bg-[#0B0C0E] border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="w-8 h-8 rounded-lg bg-[#28A745] text-white flex items-center justify-center cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Recent Multipliers Strip + Round History Dropdown Overlay (···) */}
      <div className="relative z-40">
        <div className="px-3 py-2 bg-[#090A0C] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
            {recentCrashes.slice(0, 7).map((val, idx) => (
              <span
                key={`${val}-${idx}`}
                className={`text-xs font-mono-tabular font-bold shrink-0 ${getMultColor(val)}`}
              >
                {val.toFixed(2)}x
              </span>
            ))}
          </div>

          <button
            type="button"
            aria-label="রাউন্ড হিস্ট্রি"
            onClick={() => {
              setShowInfoDrawer(false);
              setShowChatDrawer(false);
              setShowAllHistory((s) => !s);
            }}
            className={`px-2.5 py-0.5 rounded-full border border-white/10 text-xs font-bold shrink-0 cursor-pointer ${
              showAllHistory
                ? 'bg-[#353740] text-white'
                : 'bg-[#1C1D22] text-slate-300 hover:text-white'
            }`}
          >
            ···
          </button>
        </div>

        {/* Round History Popover Card Overlay */}
        {showAllHistory && (
          <div className="absolute top-0 inset-x-0 z-50 rounded-b-2xl bg-[#1F2026]/95 backdrop-blur-md border-b border-white/15 shadow-2xl p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200 tracking-wide">রাউন্ড হিস্ট্রি</span>
              <button
                type="button"
                aria-label="বন্ধ করুন"
                onClick={() => setShowAllHistory(false)}
                className="w-6 h-6 rounded-full bg-[#32343D] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-x-3.5 gap-y-2">
              {recentCrashes.map((val, idx) => (
                <span
                  key={`hist-${val}-${idx}`}
                  className={`text-xs font-mono-tabular font-bold ${getMultColor(val)}`}
                >
                  {val.toFixed(2)}x
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="p-2.5 space-y-2.5">
        {/* Central Radar / Flight Canvas */}
        <div className="relative rounded-2xl overflow-hidden bg-[#0B0C0E] border border-white/10 h-[225px] sm:h-[250px] select-none">
          {animationEnabled && (
            <div
              className="absolute inset-0 pointer-events-none opacity-60"
              style={{
                backgroundImage:
                  'repeating-conic-gradient(from 0deg at 0% 100%, rgba(255,255,255,0.035) 0deg 8deg, transparent 8deg 16deg)',
              }}
            />
          )}

          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background:
                phase === 'crashed'
                  ? 'radial-gradient(circle at 50% 55%, rgba(225,29,72,0.28), transparent 65%)'
                  : phase === 'flying'
                    ? `radial-gradient(circle at 50% 55%, ${craftColors.glow}, transparent 68%)`
                    : 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.03), transparent 60%)',
            }}
          />

          <svg viewBox="0 0 380 200" preserveAspectRatio="none" className="w-full h-full relative z-10">
            {animationEnabled && (phase === 'flying' || phase === 'crashed') && (
              <>
                <defs>
                  <linearGradient id="aviatorFillRed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={craftColors.area} stopOpacity="0.45" />
                    <stop offset="100%" stopColor={craftColors.area} stopOpacity="0.1" />
                  </linearGradient>
                </defs>
                <path
                  d={`M 16 184 Q ${ctrlX} ${ctrlY} ${planeX} ${planeY} L ${planeX} 184 Z`}
                  fill="url(#aviatorFillRed)"
                />
                <path
                  d={`M 16 184 Q ${ctrlX} ${ctrlY} ${planeX} ${planeY}`}
                  fill="none"
                  stroke={craftColors.curve}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </>
            )}

            {animationEnabled && phase !== 'crashed' && (
              <g
                transform={
                  phase === 'countdown'
                    ? 'translate(42 168) rotate(-8)'
                    : `translate(${planeX} ${planeY}) rotate(${-14 - flightProgress * 12})`
                }
              >
                {themeKey === 'spaceman' ? (
                  <>
                    <circle cx="0" cy="-6" r="8" fill="#E9D5FF" stroke="#7E22CE" strokeWidth="2" />
                    <circle cx="2" cy="-6" r="4" fill="#38BDF8" />
                    <rect x="-6" y="2" width="12" height="12" rx="4" fill="#FFFFFF" stroke="#A855F7" strokeWidth="1.5" />
                  </>
                ) : themeKey === 'rocket' ? (
                  <>
                    <polygon points="-20,2 -10,-4 -10,8" fill="#FACC15" />
                    <path d="M-10 -5 L12 -5 L22 1 L12 7 L-10 7 Z" fill="#F97316" stroke="#FEF08A" strokeWidth="1.2" />
                  </>
                ) : themeKey === 'cricket_crash' ? (
                  <circle cx="0" cy="0" r="8.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.8" />
                ) : (
                  <>
                    <path
                      d="M-24 2 L-16 -10 L-10 0 L8 -5 L22 1 L12 8 L-14 8 Z"
                      fill="#E51A3D"
                      stroke="#FF8FA3"
                      strokeWidth="1"
                    />
                    <path d="M-6 -12 L10 -12 L6 -4 L-8 -4 Z" fill="#C8102E" stroke="#FF8FA3" strokeWidth="0.8" />
                    <text x="2" y="4" fontSize="7" fontWeight="900" fill="#18181B">
                      X
                    </text>
                    <circle cx="6" cy="11" r="2.8" fill="#18181B" stroke="#E51A3D" strokeWidth="1.2" />
                    <line x1="23" y1="-9" x2="23" y2="11" stroke="#FDA4AF" strokeWidth="1.6" strokeLinecap="round" />
                  </>
                )}
              </g>
            )}
          </svg>

          {/* Clean Center Countdown / Multiplier / Crash Overlay */}
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
            {phase === 'countdown' ? (
              <div className="flex flex-col items-center gap-2.5">
                <p className="text-sm sm:text-base font-bold text-slate-200 tracking-wide">
                  পরবর্তী রাউন্ড{' '}
                  <span className="font-mono-tabular text-[#E51A3D] font-black">
                    {countdownStep} সেকেন্ড
                  </span>
                </p>
                <div className="w-44 sm:w-52 h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-[#E51A3D] transition-all duration-75"
                    style={{ width: `${Math.max(4, 100 - countdownPct)}%` }}
                  />
                </div>
              </div>
            ) : phase === 'flying' ? (
              <p className="text-5xl sm:text-6xl font-mono-tabular font-black text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
                {multiplier.toFixed(2)}x
              </p>
            ) : (
              <>
                <p className="text-sm sm:text-base font-bold text-white mb-0.5">ফ্লাই অ্যাওয়ে!</p>
                <p className="text-5xl sm:text-6xl font-mono-tabular font-black text-[#E51A3D] drop-shadow">
                  {multiplier.toFixed(2)}x
                </p>
              </>
            )}
          </div>

          <div className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 border border-white/10">
            <div className="flex -space-x-1.5">
              <span className="w-4 h-4 rounded-full bg-amber-400 text-[9px] flex items-center justify-center ring-1 ring-black">
                😎
              </span>
              <span className="w-4 h-4 rounded-full bg-rose-500 text-[9px] flex items-center justify-center ring-1 ring-black">
                🏎️
              </span>
              <span className="w-4 h-4 rounded-full bg-emerald-500 text-[9px] flex items-center justify-center ring-1 ring-black">
                🌴
              </span>
            </div>
            <span className="text-[11px] font-mono-tabular font-semibold text-white">
              {(phase === 'countdown' ? joiningCount : totalRoundBetsCount).toLocaleString()}
            </span>
          </div>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-red-950/70 border border-red-700/50 text-xs text-red-200 text-center">
            {error}
          </div>
        )}

        {/* Dual Bet Panels */}
        <div className="space-y-2.5">
          {renderBetCard(0)}
          {showSecondPanel ? (
            renderBetCard(1)
          ) : (
            <button
              type="button"
              onClick={() => setShowSecondPanel(true)}
              className="w-full py-2 rounded-xl bg-[#1B1C20] border border-white/10 text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              + দ্বিতীয় বেট প্যানেল খুলুন
            </button>
          )}
        </div>

        {/* Bottom Live Bets Feed ("সব বাজি / পূর্ববর্তী / শীর্ষ") */}
        <div className="rounded-2xl bg-[#151619] border border-white/10 overflow-hidden">
          <div className="p-2.5 space-y-2.5">
            <div className="grid grid-cols-3 bg-[#0B0C0E] rounded-full p-0.5 border border-white/10">
              {(
                [
                  { id: 'all', label: 'সব বাজি' },
                  { id: 'previous', label: 'পূর্ববর্তী' },
                  { id: 'top', label: 'শীর্ষ' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFeedTab(t.id)}
                  className={`py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    feedTab === t.id ? 'bg-[#2C2D33] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between px-1">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-1.5">
                    <span className="w-5 h-5 rounded-full bg-amber-400 text-[10px] flex items-center justify-center ring-1 ring-black">
                      😎
                    </span>
                    <span className="w-5 h-5 rounded-full bg-rose-500 text-[10px] flex items-center justify-center ring-1 ring-black">
                      🏎️
                    </span>
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-[10px] flex items-center justify-center ring-1 ring-black">
                      🌴
                    </span>
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-200">
                    {phase === 'countdown'
                      ? `${joiningCount.toLocaleString()}/${joiningCount.toLocaleString()}`
                      : `${cashedOutBetsCount.toLocaleString()}/${totalRoundBetsCount.toLocaleString()}`}{' '}
                    <span className="text-slate-400">বাজি</span>
                  </span>
                </div>
                <div className="w-36 h-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#28A745] transition-all duration-150"
                    style={{ width: `${progressRatioPct}%` }}
                  />
                </div>
              </div>

              <div className="text-right">
                <p className="text-base font-mono-tabular font-black text-white">
                  {totalFeedWin.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                <p className="text-[11px] text-slate-400">মোট জয় BDT</p>
              </div>
            </div>

            <div className="grid grid-cols-12 px-2 py-1 text-[11px] font-medium text-slate-400">
              <span className="col-span-4">প্লেয়ার</span>
              <span className="col-span-3 text-right">বাজি BDT</span>
              <span className="col-span-2 text-center">X</span>
              <span className="col-span-3 text-right">জয় BDT</span>
            </div>

            <div className="space-y-1 max-h-[280px] overflow-y-auto pr-0.5">
              {livePlayers.map((p) => {
                const cashed = p.cashoutAt !== null;
                const winAmt = cashed ? p.bet * (p.cashoutAt || 0) : 0;
                return (
                  <div
                    key={p.id}
                    className={`grid grid-cols-12 items-center px-2 py-1.5 rounded-lg text-xs border transition-colors ${
                      cashed
                        ? 'bg-[#133A1A]/90 border-[#28A745]/55 text-white'
                        : p.isUser
                          ? 'bg-[#1D2430] border-sky-500/40 text-white'
                          : 'bg-[#0C0D10] border-white/5 text-slate-300'
                    }`}
                  >
                    <div className="col-span-4 flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full ${p.avatarBg} text-[11px] flex items-center justify-center shrink-0`}
                      >
                        {p.avatarText}
                      </span>
                      <span className="truncate font-medium">{p.name}</span>
                    </div>
                    <span className="col-span-3 text-right font-mono-tabular">
                      {p.bet.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                    <span
                      className={`col-span-2 text-center font-mono-tabular font-bold ${
                        cashed ? getMultColor(p.cashoutAt || 1) : 'text-slate-600'
                      }`}
                    >
                      {cashed ? `${p.cashoutAt!.toFixed(2)}x` : ''}
                    </span>
                    <span
                      className={`col-span-3 text-right font-mono-tabular font-bold ${
                        cashed ? 'text-[#4ADE80]' : 'text-slate-600'
                      }`}
                    >
                      {cashed
                        ? winAmt.toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
