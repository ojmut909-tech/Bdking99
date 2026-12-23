import type {
  AdminDashboardStats,
  AdminUserDetail,
  AdminUserRow,
  BoundWallet,
  DemoTransaction,
  DepositAccountConfig,
  DepositMethodId,
  EWalletProvider,
  GameConfig,
  GameHistoryEntry,
  GameId,
  PredictionPick,
  ReferralRecord,
  SportMatch,
  SportsPrediction,
  UserAccount,
  WalletAccount,
} from '../types';

const TOKEN_STORAGE_KEY = 'bdking99_auth_token';

function readStoredToken(): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

let memoryToken: string | null = readStoredToken();

export function setAuthToken(token: string | null): void {
  memoryToken = token;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (token) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    }
  } catch {
    // ignore storage errors
  }
}

export function getAuthToken(): string | null {
  if (!memoryToken) {
    memoryToken = readStoredToken();
  }
  return memoryToken;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getPublicCatalog: () =>
    request<{ games: GameConfig[]; matches: SportMatch[] }>('/api/public/catalog'),

  register: (payload: { username: string; phone: string; password: string; referralCode?: string }) =>
    request<{ token: string; user: UserAccount; wallet: WalletAccount }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier: string; password: string }) =>
    request<{ token: string; user: UserAccount; wallet: WalletAccount }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminStatus: () =>
    request<{ envConfigured: boolean; claimed: boolean }>('/api/auth/admin-status'),

  claimAdmin: (payload: { username: string; email: string; password: string }) =>
    request<{ token: string; user: UserAccount; wallet: WalletAccount }>('/api/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (payload: { identifier: string; password: string }) =>
    request<{ token: string; user: UserAccount; wallet: WalletAccount }>('/api/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAccountDashboard: () =>
    request<{
      user: UserAccount;
      wallet: WalletAccount;
      boundWallets: BoundWallet[];
      gameHistory: GameHistoryEntry[];
      transactions: DemoTransaction[];
      predictions: SportsPrediction[];
      referrals: ReferralRecord[];
    }>('/api/account/me'),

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
  ) =>
    request<{ entry: GameHistoryEntry; wallet: WalletAccount; details: Record<string, unknown> }>(
      '/api/games/play',
      {
        method: 'POST',
        body: JSON.stringify({ gameId, betAmount, payload }),
      }
    ),

  startAviator: (betAmount: number, variantName?: string, pairedSessionId?: string) =>
    request<{ sessionId: string; startedAt: number; wallet: WalletAccount }>(
      '/api/games/aviator/start',
      {
        method: 'POST',
        body: JSON.stringify({ betAmount, variantName, pairedSessionId }),
      }
    ),

  tickAviator: (sessionId: string) =>
    request<{
      status: 'flying' | 'crashed';
      currentMultiplier: number;
      crashMultiplier?: number;
      payout: number;
      wallet: WalletAccount;
      entry?: GameHistoryEntry;
    }>('/api/games/aviator/tick', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),

  cashoutAviator: (sessionId: string) =>
    request<{
      status: 'cashed_out' | 'crashed';
      currentMultiplier: number;
      crashMultiplier: number;
      payout: number;
      wallet: WalletAccount;
      entry: GameHistoryEntry;
    }>('/api/games/aviator/cashout', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),

  startMines: (betAmount: number, mineCount: number) =>
    request<{ sessionId: string; mineCount: number; wallet: WalletAccount }>('/api/games/mines/start', {
      method: 'POST',
      body: JSON.stringify({ betAmount, mineCount }),
    }),

  revealMinesTile: (sessionId: string, tileIndex: number) =>
    request<{
      hitMine: boolean;
      revealed: number[];
      mines?: number[];
      multiplier: number;
      status: 'active' | 'busted' | 'cashed_out';
      payout: number;
      wallet: WalletAccount;
      entry?: GameHistoryEntry;
    }>('/api/games/mines/reveal', {
      method: 'POST',
      body: JSON.stringify({ sessionId, tileIndex }),
    }),

  cashoutMines: (sessionId: string) =>
    request<{
      hitMine: boolean;
      revealed: number[];
      mines: number[];
      multiplier: number;
      status: 'cashed_out';
      payout: number;
      wallet: WalletAccount;
      entry: GameHistoryEntry;
    }>('/api/games/mines/cashout', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),

  startCards: (betAmount: number) =>
    request<{ sessionId: string; maxAttempts: number; wallet: WalletAccount }>('/api/games/cards/start', {
      method: 'POST',
      body: JSON.stringify({ betAmount }),
    }),

  matchCardsPair: (sessionId: string, firstIndex: number, secondIndex: number) =>
    request<{
      firstSymbol: string;
      secondSymbol: string;
      matched: boolean;
      matchedIndices: number[];
      attemptsUsed: number;
      maxAttempts: number;
      status: 'active' | 'won' | 'lost';
      multiplier: number;
      payout: number;
      wallet: WalletAccount;
      entry?: GameHistoryEntry;
    }>('/api/games/cards/match', {
      method: 'POST',
      body: JSON.stringify({ sessionId, firstIndex, secondIndex }),
    }),

  placePrediction: (matchId: string, pick: PredictionPick, stake: number) =>
    request<{ prediction: SportsPrediction; wallet: WalletAccount }>('/api/sports/predict', {
      method: 'POST',
      body: JSON.stringify({ matchId, pick, stake }),
    }),

  simulatePredictionResult: (predictionId: string) =>
    request<{ prediction: SportsPrediction; wallet: WalletAccount }>('/api/sports/simulate-result', {
      method: 'POST',
      body: JSON.stringify({ predictionId }),
    }),

  requestDemoDeposit: (payload: {
    coinPackage: string;
    amount: number;
    channel: string;
    note: string;
  }) =>
    request<{ transaction: DemoTransaction; wallet: WalletAccount }>('/api/transactions/deposit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  claimDailyBonus: () =>
    request<{ transaction: DemoTransaction; wallet: WalletAccount }>('/api/transactions/daily-bonus', {
      method: 'POST',
    }),

  requestDemoWithdraw: (payload: { amount: number; channel: string; note: string }) =>
    request<{ transaction: DemoTransaction; wallet: WalletAccount }>('/api/transactions/withdraw', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  addBoundWallet: (payload: { provider: EWalletProvider; accountNumber: string }) =>
    request<{ boundWallet: BoundWallet }>('/api/wallets/bound', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  removeBoundWallet: (walletId: string) =>
    request<{ ok: boolean }>(`/api/wallets/bound/${encodeURIComponent(walletId)}`, {
      method: 'DELETE',
    }),

  getDepositAccounts: () =>
    request<{ accounts: DepositAccountConfig[] }>('/api/deposit/accounts'),

  // Admin API
  getAdminOverview: () =>
    request<{
      stats: AdminDashboardStats;
      users: AdminUserRow[];
      games: GameConfig[];
      transactions: DemoTransaction[];
      referrals: ReferralRecord[];
      matches: SportMatch[];
      depositAccounts: DepositAccountConfig[];
    }>('/api/admin/overview'),

  getAdminUserDetail: (userId: string) =>
    request<AdminUserDetail>(
      `/api/admin/users/${encodeURIComponent(userId)}/detail`
    ),

  adminUpdateUserStatus: (userId: string, status: 'active' | 'suspended') =>
    request<{ user: UserAccount }>(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  adminAdjustUserCoins: (userId: string, delta: number, reason: string) =>
    request<{ wallet: WalletAccount }>(`/api/admin/users/${encodeURIComponent(userId)}/coins`, {
      method: 'POST',
      body: JSON.stringify({ delta, reason }),
    }),

  adminSetUserBalance: (userId: string, balance: number, reason: string) =>
    request<{ wallet: WalletAccount }>(
      `/api/admin/users/${encodeURIComponent(userId)}/set-balance`,
      {
        method: 'POST',
        body: JSON.stringify({ balance, reason }),
      }
    ),

  adminResetUserPassword: (userId: string, newPassword: string) =>
    request<{ ok: boolean }>(`/api/admin/users/${encodeURIComponent(userId)}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ newPassword }),
    }),

  adminRemoveBoundWallet: (walletId: string) =>
    request<{ ok: boolean }>(`/api/admin/wallets/bound/${encodeURIComponent(walletId)}`, {
      method: 'DELETE',
    }),

  adminUpdateGame: (gameId: GameId, updates: Partial<Pick<GameConfig, 'enabled' | 'minBet' | 'maxBet'>>) =>
    request<{ game: GameConfig }>(`/api/admin/games/${encodeURIComponent(gameId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  adminUpdateDepositAccount: (payload: {
    id: DepositMethodId;
    accountNumber?: string;
    accountType?: string;
    enabled?: boolean;
  }) =>
    request<{ accounts: DepositAccountConfig[] }>('/api/admin/deposit-accounts', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  adminReviewTransaction: (txId: string, decision: 'approved' | 'rejected', adminNote: string) =>
    request<{ transaction: DemoTransaction }>(`/api/admin/transactions/${encodeURIComponent(txId)}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, adminNote }),
    }),

  adminSettleMatch: (matchId: string, result: PredictionPick) =>
    request<{ match: SportMatch; settledCount: number }>(
      `/api/admin/sports/${encodeURIComponent(matchId)}/settle`,
      {
        method: 'POST',
        body: JSON.stringify({ result }),
      }
    ),
};
