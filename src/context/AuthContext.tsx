import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getAuthToken, setAuthToken } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  BoundWallet,
  DemoTransaction,
  GameConfig,
  GameHistoryEntry,
  NavPage,
  ReferralRecord,
  SportMatch,
  SportsPrediction,
  UserAccount,
  WalletAccount,
} from '../types';

interface AuthContextValue {
  user: UserAccount | null;
  wallet: WalletAccount | null;
  practiceBalance: number;
  setPracticeBalance: React.Dispatch<React.SetStateAction<number>>;
  soundEnabled: boolean;
  setSoundEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  games: GameConfig[];
  matches: SportMatch[];
  boundWallets: BoundWallet[];
  gameHistory: GameHistoryEntry[];
  transactions: DemoTransaction[];
  predictions: SportsPrediction[];
  referrals: ReferralRecord[];
  catalogLoading: boolean;
  sessionRestoring: boolean;
  authModalOpen: boolean;
  authModalMode: 'login' | 'register';
  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  refreshCatalog: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  applySession: (token: string, user: UserAccount, wallet: WalletAccount | null) => Promise<void>;
  updateWallet: (wallet: WalletAccount) => void;
  addBoundWalletLocal: (bw: BoundWallet) => void;
  removeBoundWalletLocal: (id: string) => void;
  prependGameHistory: (entry: GameHistoryEntry) => void;
  prependTransaction: (tx: DemoTransaction) => void;
  upsertPrediction: (pred: SportsPrediction) => void;
  logout: () => void;
  supabaseActive: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [wallet, setWallet] = useState<WalletAccount | null>(null);
  const [practiceBalance, setPracticeBalance] = useState<number>(5000);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [games, setGames] = useState<GameConfig[]>([]);
  const [matches, setMatches] = useState<SportMatch[]>([]);
  const [boundWallets, setBoundWallets] = useState<BoundWallet[]>([]);
  const [gameHistory, setGameHistory] = useState<GameHistoryEntry[]>([]);
  const [transactions, setTransactions] = useState<DemoTransaction[]>([]);
  const [predictions, setPredictions] = useState<SportsPrediction[]>([]);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [sessionRestoring, setSessionRestoring] = useState<boolean>(() => Boolean(getAuthToken()));
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [activePage, setActivePage] = useState<NavPage>('home');

  const refreshCatalog = useCallback(async () => {
    try {
      setCatalogLoading(true);
      const res = await api.getPublicCatalog();
      setGames(res.games);
      setMatches(res.matches);
    } catch {
      // Handled gracefully in views
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshAccount = useCallback(async () => {
    try {
      const data = await api.getAccountDashboard();
      setUser(data.user);
      setWallet(data.wallet);
      setBoundWallets(data.boundWallets || []);
      setGameHistory(data.gameHistory);
      setTransactions(data.transactions);
      setPredictions(data.predictions);
      setReferrals(data.referrals);
    } catch {
      setAuthToken(null);
      setUser(null);
      setWallet(null);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setSessionRestoring(false);
      return;
    }
    let cancelled = false;
    void refreshAccount().finally(() => {
      if (!cancelled) setSessionRestoring(false);
    });
    return () => {
      cancelled = true;
    };
  }, [refreshAccount]);

  const applySession = useCallback(
    async (token: string, nextUser: UserAccount, nextWallet: WalletAccount | null) => {
      setAuthToken(token);
      setUser(nextUser);
      setWallet(nextWallet);
      setAuthModalOpen(false);
      await refreshAccount();
    },
    [refreshAccount]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    if (supabase) {
      void supabase.auth.signOut();
    }
    setUser(null);
    setWallet(null);
    setBoundWallets([]);
    setGameHistory([]);
    setTransactions([]);
    setPredictions([]);
    setReferrals([]);
    if (activePage === 'admin') {
      setActivePage('home');
    }
  }, [activePage]);

  const openAuthModal = useCallback((mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const updateWallet = useCallback((nextWallet: WalletAccount) => {
    setWallet(nextWallet);
  }, []);

  const addBoundWalletLocal = useCallback((bw: BoundWallet) => {
    setBoundWallets((prev) => [bw, ...prev]);
  }, []);

  const removeBoundWalletLocal = useCallback((id: string) => {
    setBoundWallets((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const prependGameHistory = useCallback((entry: GameHistoryEntry) => {
    setGameHistory((prev) => [entry, ...prev].slice(0, 50));
  }, []);

  const prependTransaction = useCallback((tx: DemoTransaction) => {
    setTransactions((prev) => [tx, ...prev].slice(0, 50));
  }, []);

  const upsertPrediction = useCallback((pred: SportsPrediction) => {
    setPredictions((prev) => {
      const idx = prev.findIndex((p) => p.id === pred.id);
      if (idx === -1) return [pred, ...prev].slice(0, 50);
      const copy = [...prev];
      copy[idx] = pred;
      return copy;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        wallet,
        practiceBalance,
        setPracticeBalance,
        soundEnabled,
        setSoundEnabled,
        games,
        matches,
        boundWallets,
        gameHistory,
        transactions,
        predictions,
        referrals,
        catalogLoading,
        sessionRestoring,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        activePage,
        setActivePage,
        refreshCatalog,
        refreshAccount,
        applySession,
        updateWallet,
        addBoundWalletLocal,
        removeBoundWalletLocal,
        prependGameHistory,
        prependTransaction,
        upsertPrediction,
        logout,
        supabaseActive: isSupabaseConfigured,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
