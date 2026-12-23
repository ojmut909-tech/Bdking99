export type UserRole = 'user' | 'admin';

export type AccountStatus = 'active' | 'suspended';

export interface UserAccount {
  id: string;
  uid: string;
  username: string;
  phone: string;
  email?: string;
  role: UserRole;
  referralCode: string;
  referredBy: string | null;
  status: AccountStatus;
  createdAt: string;
}

export interface WalletAccount {
  userId: string;
  balance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  totalWagered: number;
  totalWon: number;
  updatedAt: string;
}

export type EWalletProvider = 'Bkash' | 'Nagad' | 'Rocket';

export interface BoundWallet {
  id: string;
  userId: string;
  provider: EWalletProvider;
  accountNumber: string;
  createdAt: string;
}

export type GameId =
  | 'slots'
  | 'wheel'
  | 'dice'
  | 'cards'
  | 'lucky_number'
  | 'mines'
  | 'aviator'
  | 'super_ace'
  | 'fortune_gems'
  | 'mega_fishing'
  | 'plinko'
  | 'money_coming'
  | 'dragon_tiger'
  | 'video_slot';

export type GameCategory = 'hot' | 'slots' | 'crash' | 'fishing' | 'table' | 'arcade';

export interface CatalogGame {
  id: string;
  title: string;
  provider: string;
  category: GameCategory;
  isHot?: boolean;
  badgeTop?: string;
  engine: GameId;
  themeKey?: string;
  bgGradient: string;
  artType: string;
}

export type SuperAceSymbol =
  | 'J'
  | 'Q'
  | 'K'
  | 'A'
  | 'CLUB'
  | 'DIAMOND'
  | 'HEART'
  | 'SPADE'
  | 'WILD'
  | 'SCATTER';

export interface SuperAceCell {
  symbol: SuperAceSymbol;
  isGold: boolean;
}

export interface SuperAceCascadeFrame {
  grid: SuperAceCell[][];
  winningKeys: string[];
  flippedWildKeys: string[];
  scatterKeys?: string[];
  stepMultiplier: number;
  stepPayoutRatio: number;
}

export interface GameConfig {
  id: GameId;
  name: string;
  category: string;
  description: string;
  minBet: number;
  maxBet: number;
  maxMultiplier: string;
  enabled: boolean;
}

export interface GameHistoryEntry {
  id: string;
  userId: string;
  username: string;
  gameId: GameId;
  gameName: string;
  betAmount: number;
  multiplier: number;
  payout: number;
  netResult: number;
  outcomeSummary: string;
  isSimulation: true;
  createdAt: string;
}

export type TransactionType = 'deposit_demo' | 'withdraw_demo' | 'referral_bonus' | 'admin_adjustment';

export type TransactionStatus = 'pending' | 'approved' | 'rejected';

export interface DemoTransaction {
  id: string;
  userId: string;
  username: string;
  userUid: string;
  type: TransactionType;
  coinPackage: string;
  amount: number;
  channel: string;
  note: string;
  status: TransactionStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export type SportKind = 'football' | 'cricket';

export type MatchStatus = 'live' | 'upcoming' | 'settled';

export type PredictionPick = 'home' | 'draw' | 'away';

export interface SportMatch {
  id: string;
  sport: SportKind;
  league: string;
  homeTeam: string;
  awayTeam: string;
  startTime: string;
  status: MatchStatus;
  scoreText: string;
  odds: {
    home: number;
    draw?: number;
    away: number;
  };
  result?: PredictionPick;
}

export interface SportsPrediction {
  id: string;
  userId: string;
  username: string;
  matchId: string;
  matchLabel: string;
  sport: SportKind;
  pick: PredictionPick;
  pickLabel: string;
  odds: number;
  stake: number;
  potentialPayout: number;
  status: 'pending' | 'won' | 'lost';
  actualPayout: number;
  isSimulation: true;
  createdAt: string;
}

export interface ReferralRecord {
  id: string;
  referrerId: string;
  referrerUsername: string;
  referredUserId: string;
  referredUsername: string;
  bonusCoins: number;
  status: 'credited';
  createdAt: string;
}

export interface AdminUserRow {
  user: UserAccount;
  wallet: WalletAccount;
}

export interface AdminUserDetail {
  user: UserAccount;
  wallet: WalletAccount;
  boundWallets: BoundWallet[];
  transactions: DemoTransaction[];
  gameHistory: GameHistoryEntry[];
  predictions: SportsPrediction[];
  referrals: ReferralRecord[];
}

export interface AdminDashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalCoinsInCirculation: number;
  totalGamesPlayed: number;
  totalPredictions: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  totalReferralBonuses: number;
}

export type DepositMethodId = 'send_money_nagad' | 'nagad' | 'send_money_bkash' | 'bkash';

export interface DepositAccountConfig {
  id: DepositMethodId;
  provider: 'Nagad' | 'Bkash';
  label: string;
  accountType: string;
  accountNumber: string;
  enabled: boolean;
}

export type NavPage =
  | 'home'
  | 'promotions'
  | 'casino'
  | 'sports'
  | 'deposit'
  | 'withdraw'
  | 'refer'
  | 'support'
  | 'profile'
  | 'admin';
