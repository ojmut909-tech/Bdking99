import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { auth, googleProvider } from '../firebase';
import { api } from '../lib/api';
import {
  ensureUserProfileAndWallet,
  getAccountDashboardFs,
  loginMemberFs,
  registerMemberFs,
} from '../lib/firestoreStore';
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
  authReady: boolean;
  authModalOpen: boolean;
  authModalMode: 'login' | 'register';
  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  refreshCatalog: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  registerWithPhone: (payload: {
    username: string;
    phone: string;
    password: string;
    referralCode?: string;
  }) => Promise<UserAccount>;
  loginWithPhone: (payload: { identifier: string; password: string }) => Promise<UserAccount>;
  signInWithGoogle: () => Promise<UserAccount>;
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
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [sessionRestoring, setSessionRestoring] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [activePage, setActivePage] = useState<NavPage>('home');

  const clearAccountState = useCallback(() => {
    setUser(null);
    setWallet(null);
    setBoundWallets([]);
    setGameHistory([]);
    setTransactions([]);
    setPredictions([]);
    setReferrals([]);
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      setCatalogLoading(true);
      const res = await api.getPublicCatalog();
      setGames(res.games);
      setMatches(res.matches);
    } catch {
      // Handled gracefully with defaults inside firestoreStore
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshAccount = useCallback(
    async (prefetched?: { user: UserAccount; wallet: WalletAccount }) => {
      if (!auth.currentUser) {
        clearAccountState();
        return;
      }
      try {
        const data = await getAccountDashboardFs(prefetched);
        setUser(data.user);
        setWallet(data.wallet);
        setBoundWallets(data.boundWallets || []);
        setGameHistory(data.gameHistory);
        setTransactions(data.transactions);
        setPredictions(data.predictions);
        setReferrals(data.referrals);
      } catch (error) {
        console.error('Failed to load Firestore account dashboard:', error);
      }
    },
    [clearAccountState]
  );

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const registeringRef = React.useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      try {
        if (fbUser) {
          if (registeringRef.current) return;
          const profile = await ensureUserProfileAndWallet(fbUser);
          setUser(profile.user);
          setWallet(profile.wallet);
          await refreshAccount(profile);
        } else {
          clearAccountState();
        }
      } catch (error) {
        console.error('Auth state sync error:', error);
        if (!fbUser) clearAccountState();
      } finally {
        setAuthReady(true);
        setSessionRestoring(false);
      }
    });
    return () => unsubscribe();
  }, [clearAccountState, refreshAccount]);

  const registerWithPhone = useCallback(
    async (payload: {
      username: string;
      phone: string;
      password: string;
      referralCode?: string;
    }): Promise<UserAccount> => {
      registeringRef.current = true;
      try {
        const profile = await registerMemberFs(payload);
        setUser(profile.user);
        setWallet(profile.wallet);
        setAuthModalOpen(false);
        await refreshAccount(profile);
        return profile.user;
      } finally {
        registeringRef.current = false;
      }
    },
    [refreshAccount]
  );

  const loginWithPhone = useCallback(
    async (payload: { identifier: string; password: string }): Promise<UserAccount> => {
      const profile = await loginMemberFs(payload);
      setUser(profile.user);
      setWallet(profile.wallet);
      setAuthModalOpen(false);
      await refreshAccount(profile);
      return profile.user;
    },
    [refreshAccount]
  );

  const signInWithGoogle = useCallback(async (): Promise<UserAccount> => {
    const result = await signInWithPopup(auth, googleProvider);
    const profile = await ensureUserProfileAndWallet(result.user);
    setUser(profile.user);
    setWallet(profile.wallet);
    setAuthModalOpen(false);
    await refreshAccount(profile);
    return profile.user;
  }, [refreshAccount]);

  const applySession = useCallback(
    async (_token: string, nextUser: UserAccount, nextWallet: WalletAccount | null) => {
      setUser(nextUser);
      setWallet(nextWallet);
      setAuthModalOpen(false);
      await refreshAccount();
    },
    [refreshAccount]
  );

  const logout = useCallback(() => {
    void signOut(auth);
    clearAccountState();
    if (activePage === 'admin') {
      setActivePage('home');
    }
  }, [activePage, clearAccountState]);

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
        authReady,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        activePage,
        setActivePage,
        refreshCatalog,
        refreshAccount,
        registerWithPhone,
        loginWithPhone,
        signInWithGoogle,
        applySession,
        updateWallet,
        addBoundWalletLocal,
        removeBoundWalletLocal,
        prependGameHistory,
        prependTransaction,
        upsertPrediction,
        logout,
        supabaseActive: false,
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
