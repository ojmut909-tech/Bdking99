import type {
  DepositMethodId,
  EWalletProvider,
  GameConfig,
  GameId,
  PredictionPick,
} from '../types';
import {
  addBoundWalletFs,
  adminAdjustUserCoinsFs,
  adminRemoveBoundWalletFs,
  adminReviewTransactionFs,
  adminSettleMatchFs,
  adminSetUserBalanceFs,
  adminUpdateDepositAccountFs,
  adminUpdateGameFs,
  adminUpdateUserStatusFs,
  cashoutAviatorFs,
  cashoutMinesFs,
  claimDailyBonusFs,
  claimTelegramBonusFs,
  getAccountDashboardFs,
  getAdminOverviewFs,
  getAdminUserDetailFs,
  getDepositAccountsFs,
  getPublicCatalogFs,
  getTelegramBonusTxId,
  TELEGRAM_BONUS_AMOUNT,
  TELEGRAM_CHANNEL_URL,
  matchCardsPairFs,
  placePredictionFs,
  playInstantGameFs,
  removeBoundWalletFs,
  requestDepositFs,
  requestWithdrawFs,
  revealMinesTileFs,
  simulatePredictionResultFs,
  startAviatorFs,
  startCardsFs,
  startMinesFs,
  subscribeDepositAccountsFs,
  tickAviatorFs,
} from './firestoreStore';

export {
  getTelegramBonusTxId,
  subscribeDepositAccountsFs,
  TELEGRAM_BONUS_AMOUNT,
  TELEGRAM_CHANNEL_URL,
};

export function setAuthToken(_token: string | null): void {
  // Firebase Auth manages session persistence automatically.
}

export function getAuthToken(): string | null {
  return null;
}

export const api = {
  getPublicCatalog: () => getPublicCatalogFs(),

  getAdminStatus: async () => ({ envConfigured: false, claimed: true }),

  getAccountDashboard: () => getAccountDashboardFs(),

  playInstantGame: (
    gameId:
      | 'slots'
      | 'wheel'
      | 'dice'
      | 'lucky_number'
      | 'super_ace'
      | 'fortune_gems'
      | 'mega_fishing'
      | 'plinko'
      | 'money_coming'
      | 'dragon_tiger'
      | 'video_slot',
    betAmount: number,
    payload: Record<string, unknown> = {}
  ) => playInstantGameFs(gameId, betAmount, payload),

  startAviator: (betAmount: number, variantName?: string, _pairedSessionId?: string) =>
    startAviatorFs(betAmount, variantName),

  tickAviator: (sessionId: string) => tickAviatorFs(sessionId),

  cashoutAviator: (sessionId: string) => cashoutAviatorFs(sessionId),

  startMines: (betAmount: number, mineCount: number) => startMinesFs(betAmount, mineCount),

  revealMinesTile: (sessionId: string, tileIndex: number) =>
    revealMinesTileFs(sessionId, tileIndex),

  cashoutMines: (sessionId: string) => cashoutMinesFs(sessionId),

  startCards: (betAmount: number) => startCardsFs(betAmount),

  matchCardsPair: (sessionId: string, firstIndex: number, secondIndex: number) =>
    matchCardsPairFs(sessionId, firstIndex, secondIndex),

  placePrediction: (matchId: string, pick: PredictionPick, stake: number) =>
    placePredictionFs(matchId, pick, stake),

  simulatePredictionResult: (predictionId: string) => simulatePredictionResultFs(predictionId),

  requestDemoDeposit: (payload: {
    coinPackage: string;
    amount: number;
    channel: string;
    note: string;
  }) => requestDepositFs(payload),

  claimDailyBonus: () => claimDailyBonusFs(),

  claimTelegramBonus: (telegramUsername?: string) => claimTelegramBonusFs(telegramUsername),

  requestDemoWithdraw: (payload: { amount: number; channel: string; note: string }) =>
    requestWithdrawFs(payload),

  addBoundWallet: async (payload: { provider: EWalletProvider; accountNumber: string }) => {
    const boundWallet = await addBoundWalletFs(payload);
    return { boundWallet };
  },

  removeBoundWallet: async (walletId: string) => {
    await removeBoundWalletFs(walletId);
    return { ok: true };
  },

  getDepositAccounts: async () => {
    const accounts = await getDepositAccountsFs();
    return { accounts };
  },

  // Admin API (Protected by Cloud Firestore security rules)
  getAdminOverview: () => getAdminOverviewFs(),

  getAdminUserDetail: (userId: string) => getAdminUserDetailFs(userId),

  adminUpdateUserStatus: async (userId: string, status: 'active' | 'suspended') => {
    await adminUpdateUserStatusFs(userId, status);
    return { ok: true };
  },

  adminAdjustUserCoins: async (userId: string, delta: number, reason: string) => {
    const wallet = await adminAdjustUserCoinsFs(userId, delta, reason);
    return { wallet };
  },

  adminSetUserBalance: async (userId: string, balance: number, reason: string) => {
    const wallet = await adminSetUserBalanceFs(userId, balance, reason);
    return { wallet };
  },

  adminResetUserPassword: async (_userId: string, _newPassword: string) => {
    throw new Error('মেম্বাররা Google দিয়ে লগইন করেন — পাসওয়ার্ড Google অ্যাকাউন্ট থেকেই নিয়ন্ত্রিত হয়।');
  },

  adminRemoveBoundWallet: async (walletId: string) => {
    await adminRemoveBoundWalletFs(walletId);
    return { ok: true };
  },

  adminUpdateGame: async (
    gameId: GameId,
    updates: Partial<Pick<GameConfig, 'enabled' | 'minBet' | 'maxBet'>>
  ) => {
    await adminUpdateGameFs(gameId, updates);
    return { ok: true };
  },

  adminUpdateDepositAccount: async (payload: {
    id: DepositMethodId;
    accountNumber?: string;
    accountType?: string;
    enabled?: boolean;
  }) => {
    const accounts = await adminUpdateDepositAccountFs(payload);
    return { accounts };
  },

  adminReviewTransaction: async (
    txId: string,
    decision: 'approved' | 'rejected',
    adminNote: string
  ) => {
    await adminReviewTransactionFs(txId, decision, adminNote);
    return { ok: true };
  },

  adminSettleMatch: async (matchId: string, result: PredictionPick) => {
    const settledCount = await adminSettleMatchFs(matchId, result);
    return { settledCount };
  },
};
