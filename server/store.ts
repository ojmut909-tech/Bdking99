import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminDashboardStats,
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
  SuperAceCascadeFrame,
  SuperAceCell,
  SuperAceSymbol,
  UserAccount,
  WalletAccount,
} from '../src/types.ts';

interface StoredUser extends UserAccount {
  passwordSalt: string;
  passwordHash: string;
}

interface ActiveMineSession {
  sessionId: string;
  userId: string;
  betAmount: number;
  mineCount: number;
  mines: number[];
  revealed: number[];
  status: 'active' | 'busted' | 'cashed_out';
  variantName?: string;
  createdAt: number;
}

interface ActiveCardSession {
  sessionId: string;
  userId: string;
  betAmount: number;
  deck: string[];
  matchedIndices: number[];
  attemptsUsed: number;
  maxAttempts: number;
  status: 'active' | 'won' | 'lost';
  variantName?: string;
  createdAt: number;
}

interface ActiveAviatorSession {
  sessionId: string;
  userId: string;
  betAmount: number;
  crashMultiplier: number;
  startedAt: number;
  variantName?: string;
  status: 'flying' | 'crashed' | 'cashed_out';
}

interface DatabaseState {
  users: StoredUser[];
  wallets: WalletAccount[];
  boundWallets: BoundWallet[];
  depositAccounts: DepositAccountConfig[];
  gameConfigs: GameConfig[];
  gameHistory: GameHistoryEntry[];
  transactions: DemoTransaction[];
  matches: SportMatch[];
  predictions: SportsPrediction[];
  referrals: ReferralRecord[];
}

const DEFAULT_DEPOSIT_ACCOUNTS: DepositAccountConfig[] = [
  {
    id: 'send_money_nagad',
    provider: 'Nagad',
    label: 'Send Money Nagad',
    accountType: 'Send Money (Personal)',
    accountNumber: '01700000001',
    enabled: true,
  },
  {
    id: 'nagad',
    provider: 'Nagad',
    label: 'NAGAD',
    accountType: 'Cash Out / Personal',
    accountNumber: '01700000002',
    enabled: true,
  },
  {
    id: 'send_money_bkash',
    provider: 'Bkash',
    label: 'Send Money Bkash',
    accountType: 'Send Money (Personal)',
    accountNumber: '01800000001',
    enabled: true,
  },
  {
    id: 'bkash',
    provider: 'Bkash',
    label: 'Bkash',
    accountType: 'Send Money / Personal',
    accountNumber: '01800000002',
    enabled: true,
  },
];

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'bdking99-db.json');

const DEFAULT_GAME_CONFIGS: GameConfig[] = [
  {
    id: 'slots',
    name: 'Royal Crown Slots',
    category: 'Reel Simulation',
    description: 'Three-reel mechanical royal slots with crown, seven, and emerald multipliers.',
    minBet: 10,
    maxBet: 5000,
    maxMultiplier: '12x',
    enabled: true,
  },
  {
    id: 'wheel',
    name: 'Emerald Lucky Wheel',
    category: 'Wheel Spin',
    description: 'Ten-segment precision gold and emerald prize wheel with up to 10x virtual coins.',
    minBet: 10,
    maxBet: 5000,
    maxMultiplier: '10x',
    enabled: true,
  },
  {
    id: 'dice',
    name: 'Brass High-Low Dice',
    category: 'Probability Roll',
    description: 'Adjustable target threshold from 10 to 90 with dynamic simulated multiplier.',
    minBet: 10,
    maxBet: 10000,
    maxMultiplier: '9.7x',
    enabled: true,
  },
  {
    id: 'cards',
    name: 'Royal Card Match',
    category: 'Memory Deck',
    description: 'Uncover all 6 matching emerald card pairs within 10 attempts for up to 3.5x coins.',
    minBet: 25,
    maxBet: 5000,
    maxMultiplier: '3.5x',
    enabled: true,
  },
  {
    id: 'lucky_number',
    name: 'Lucky Number Draw',
    category: 'Number Pick',
    description: 'Pick an exact number from 1 to 12 for 10x or predict range and parity for 1.9x.',
    minBet: 10,
    maxBet: 5000,
    maxMultiplier: '10x',
    enabled: true,
  },
  {
    id: 'mines',
    name: 'Emerald Vault Mines',
    category: 'Grid Strategy',
    description: 'Safe grid game. Uncover emerald gems and cash out before hitting a trap.',
    minBet: 20,
    maxBet: 5000,
    maxMultiplier: '15x',
    enabled: true,
  },
  {
    id: 'aviator',
    name: 'Aviator Crash',
    category: 'Crash Multiplier',
    description: 'Watch the red plane climb and cash out before it flies away for up to 100x.',
    minBet: 10,
    maxBet: 10000,
    maxMultiplier: '100x',
    enabled: true,
  },
  {
    id: 'super_ace',
    name: 'Super Ace',
    category: 'Golden Card Slot',
    description: '5x4 cascading card slot with Golden Cards turning Wild and 1x–5x combo multipliers.',
    minBet: 10,
    maxBet: 10000,
    maxMultiplier: '1500x',
    enabled: true,
  },
  {
    id: 'fortune_gems',
    name: 'Fortune Gems',
    category: 'Multiplier Reel',
    description: '3x3 gem reel with a dedicated 4th Multiplier Wheel up to 15x on every spin.',
    minBet: 10,
    maxBet: 10000,
    maxMultiplier: '500x',
    enabled: true,
  },
  {
    id: 'mega_fishing',
    name: 'Mega Fishing',
    category: 'Arcade Shooter',
    description: 'Interactive underwater cannon arcade with Golden Dragons and Boss Sharks up to 90x.',
    minBet: 10,
    maxBet: 10000,
    maxMultiplier: '90x',
    enabled: true,
  },
  {
    id: 'plinko',
    name: 'Plinko Pyramid',
    category: 'Arcade Drop',
    description: 'Drop balls down a 10-row peg pyramid with selectable Low, Medium, and High risk buckets up to 29x.',
    minBet: 10,
    maxBet: 10000,
    maxMultiplier: '29x',
    enabled: true,
  },
  {
    id: 'money_coming',
    name: 'Money Coming',
    category: 'Cash Reel',
    description: '3-digit Cash-Number Reel paired with a dedicated 1x–10x Bonus Multiplier Wheel.',
    minBet: 10,
    maxBet: 10000,
    maxMultiplier: '100x',
    enabled: true,
  },
  {
    id: 'dragon_tiger',
    name: 'Dragon Tiger Live',
    category: 'Live Card Table',
    description: 'Fast card showdown between Dragon, Tiger, and Tie (9x) plus Andar Bahar and Baccarat tables.',
    minBet: 10,
    maxBet: 10000,
    maxMultiplier: '9x',
    enabled: true,
  },
  {
    id: 'video_slot',
    name: '5x3 Action Video Slot',
    category: 'Themed Video Slot',
    description: '10-payline 5x3 themed video slot with Wild substitutions and Scatter bonus multipliers.',
    minBet: 10,
    maxBet: 10000,
    maxMultiplier: '120x',
    enabled: true,
  },
];

const DEFAULT_MATCHES: SportMatch[] = [
  {
    id: 'match-fb-101',
    sport: 'football',
    league: 'Premier Champions Cup',
    homeTeam: 'North London Royals',
    awayTeam: 'Manchester Emerald',
    startTime: 'Live · 64\'',
    status: 'live',
    scoreText: '2 - 1',
    odds: { home: 1.68, draw: 3.6, away: 4.45 },
  },
  {
    id: 'match-fb-102',
    sport: 'football',
    league: 'Continental Elite League',
    homeTeam: 'Madrid Blanco',
    awayTeam: 'Munich Crown FC',
    startTime: 'Today · 20:45 UTC',
    status: 'upcoming',
    scoreText: '0 - 0',
    odds: { home: 2.15, draw: 3.4, away: 3.1 },
  },
  {
    id: 'match-fb-103',
    sport: 'football',
    league: 'Mediterranean Derby',
    homeTeam: 'Milan Nero',
    awayTeam: 'Barcelona Crest',
    startTime: 'Tomorrow · 19:00 UTC',
    status: 'upcoming',
    scoreText: '0 - 0',
    odds: { home: 2.55, draw: 3.25, away: 2.65 },
  },
  {
    id: 'match-cr-201',
    sport: 'cricket',
    league: 'BD Premier T20',
    homeTeam: 'Dhaka Tigers XI',
    awayTeam: 'Chattogram Kings',
    startTime: 'Live · 14.3 Ov',
    status: 'live',
    scoreText: '138/3',
    odds: { home: 1.58, away: 2.32 },
  },
  {
    id: 'match-cr-202',
    sport: 'cricket',
    league: 'Royal T20 Trophy',
    homeTeam: 'Sylhet Royals',
    awayTeam: 'Rajshahi Knights',
    startTime: 'Today · 18:30 UTC',
    status: 'upcoming',
    scoreText: 'Pre-Match',
    odds: { home: 1.92, away: 1.88 },
  },
  {
    id: 'match-cr-203',
    sport: 'cricket',
    league: 'International ODI Series',
    homeTeam: 'Bengal Lions',
    awayTeam: 'Southern Strikers',
    startTime: 'Tomorrow · 13:00 UTC',
    status: 'upcoming',
    scoreText: 'Pre-Match',
    odds: { home: 1.75, away: 2.08 },
  },
];

function createEmptyDb(): DatabaseState {
  return {
    users: [],
    wallets: [],
    boundWallets: [],
    depositAccounts: [...DEFAULT_DEPOSIT_ACCOUNTS],
    gameConfigs: [...DEFAULT_GAME_CONFIGS],
    gameHistory: [],
    transactions: [],
    matches: [...DEFAULT_MATCHES],
    predictions: [],
    referrals: [],
  };
}

class DemoStore {
  private state: DatabaseState;
  private mineSessions = new Map<string, ActiveMineSession>();
  private cardSessions = new Map<string, ActiveCardSession>();
  private aviatorSessions = new Map<string, ActiveAviatorSession>();
  private superAceFreeSpins = new Map<string, { count: number; betAmount: number }>();

  constructor() {
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (!fs.existsSync(DB_FILE)) {
        const fresh = createEmptyDb();
        this.writeFile(fresh);
        return fresh;
      }
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseState>;
      const loadedConfigs =
        Array.isArray(parsed.gameConfigs) && parsed.gameConfigs.length > 0
          ? [...parsed.gameConfigs]
          : [...DEFAULT_GAME_CONFIGS];
      for (const def of DEFAULT_GAME_CONFIGS) {
        if (!loadedConfigs.some((cfg) => cfg.id === def.id)) {
          loadedConfigs.push({ ...def });
        }
      }
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        wallets: Array.isArray(parsed.wallets) ? parsed.wallets : [],
        boundWallets: Array.isArray(parsed.boundWallets) ? parsed.boundWallets : [],
        depositAccounts:
          Array.isArray(parsed.depositAccounts) && parsed.depositAccounts.length > 0
            ? parsed.depositAccounts
            : [...DEFAULT_DEPOSIT_ACCOUNTS],
        gameConfigs: loadedConfigs,
        gameHistory: Array.isArray(parsed.gameHistory) ? parsed.gameHistory : [],
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        matches:
          Array.isArray(parsed.matches) && parsed.matches.length > 0
            ? parsed.matches
            : [...DEFAULT_MATCHES],
        predictions: Array.isArray(parsed.predictions) ? parsed.predictions : [],
        referrals: Array.isArray(parsed.referrals) ? parsed.referrals : [],
      };
    } catch {
      return createEmptyDb();
    }
  }

  private writeFile(next: DatabaseState): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  }

  private persist(): void {
    this.writeFile(this.state);
  }

  public hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
    const salt = existingSalt || crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return { salt, hash: derived };
  }

  public verifyPassword(password: string, salt: string, expectedHash: string): boolean {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }

  public sanitizeUser(u: StoredUser): UserAccount {
    return {
      id: u.id,
      uid: u.uid,
      username: u.username,
      phone: u.phone || '',
      email: u.email,
      role: u.role,
      referralCode: u.referralCode,
      referredBy: u.referredBy,
      status: u.status,
      createdAt: u.createdAt,
    };
  }

  public hasClaimedAdmin(): boolean {
    return this.state.users.some((u) => u.role === 'admin');
  }

  public getUserById(id: string): UserAccount | null {
    const found = this.state.users.find((u) => u.id === id);
    return found ? this.sanitizeUser(found) : null;
  }

  public getWalletByUserId(userId: string): WalletAccount | null {
    return this.state.wallets.find((w) => w.userId === userId) || null;
  }

  private ensureUniqueUid(): string {
    let uid = '';
    do {
      uid = `BDK-${crypto.randomInt(100000, 999999)}`;
    } while (this.state.users.some((u) => u.uid === uid));
    return uid;
  }

  private ensureUniqueReferralCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    do {
      let suffix = '';
      for (let i = 0; i < 6; i++) {
        suffix += chars[crypto.randomInt(0, chars.length)];
      }
      code = `KING${suffix}`;
    } while (this.state.users.some((u) => u.referralCode === code));
    return code;
  }

  private normalizePhone(raw: string): string {
    const withAsciiDigits = raw.replace(/[০-৯]/g, (d) =>
      String('০১২৩৪৫৬৭৮৯'.indexOf(d))
    );
    let cleaned = withAsciiDigits.replace(/[\s\-().]/g, '').trim();
    if (cleaned.startsWith('+880')) {
      cleaned = `0${cleaned.slice(4)}`;
    } else if (cleaned.startsWith('880') && cleaned.length >= 13) {
      cleaned = `0${cleaned.slice(3)}`;
    }
    return cleaned;
  }

  public registerUser(params: {
    username: string;
    phone?: string;
    email?: string;
    password: string;
    referralCodeUsed?: string;
    role?: 'user' | 'admin';
  }): { user: UserAccount; wallet: WalletAccount } {
    const cleanUsername = params.username.trim();
    const cleanPhone = this.normalizePhone(params.phone || '');
    const cleanEmail = params.email ? params.email.trim().toLowerCase() : undefined;

    if (cleanUsername.length < 3 || cleanUsername.length > 24) {
      throw new Error('Username must be between 3 and 24 characters.');
    }
    if (params.role !== 'admin') {
      if (!/^\+?[0-9]{8,15}$/.test(cleanPhone)) {
        throw new Error('Please enter a valid phone number (8 to 15 digits).');
      }
      if (this.state.users.some((u) => u.phone && this.normalizePhone(u.phone) === cleanPhone)) {
        throw new Error('An account with this phone number already exists.');
      }
    } else if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid admin email address.');
    }

    if (params.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    if (cleanEmail && this.state.users.some((u) => u.email?.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    if (this.state.users.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
      throw new Error('This username is already taken.');
    }

    const refCodeInput = params.referralCodeUsed?.trim().toUpperCase() || '';
    const referrer = refCodeInput
      ? this.state.users.find((u) => u.referralCode === refCodeInput && u.status === 'active')
      : undefined;

    if (refCodeInput && !referrer) {
      throw new Error('Referral code was not found.');
    }

    const { salt, hash } = this.hashPassword(params.password);
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const uid = this.ensureUniqueUid();
    const referralCode = this.ensureUniqueReferralCode();

    const newUser: StoredUser = {
      id,
      uid,
      username: cleanUsername,
      phone: cleanPhone,
      email: cleanEmail,
      role: params.role || 'user',
      referralCode,
      referredBy: referrer ? referrer.referralCode : null,
      status: 'active',
      createdAt: now,
      passwordSalt: salt,
      passwordHash: hash,
    };

    const startingBalance = referrer ? 5500 : 5000;
    const newWallet: WalletAccount = {
      userId: id,
      balance: startingBalance,
      totalDeposited: 0,
      totalWithdrawn: 0,
      totalWagered: 0,
      totalWon: 0,
      updatedAt: now,
    };

    this.state.users.push(newUser);
    this.state.wallets.push(newWallet);

    if (referrer) {
      const refWallet = this.state.wallets.find((w) => w.userId === referrer.id);
      if (refWallet) {
        refWallet.balance += 1000;
        refWallet.updatedAt = now;
      }
      this.state.referrals.unshift({
        id: crypto.randomUUID(),
        referrerId: referrer.id,
        referrerUsername: referrer.username,
        referredUserId: newUser.id,
        referredUsername: newUser.username,
        bonusCoins: 1000,
        status: 'credited',
        createdAt: now,
      });
      this.state.transactions.unshift({
        id: crypto.randomUUID(),
        userId: referrer.id,
        username: referrer.username,
        userUid: referrer.uid,
        type: 'referral_bonus',
        coinPackage: 'Referral Reward (1,000 Virtual Coins)',
        amount: 1000,
        channel: 'Referral Program',
        note: `Referral bonus for inviting ${newUser.username}`,
        status: 'approved',
        adminNote: 'Auto-credited on registration',
        createdAt: now,
        updatedAt: now,
      });
    }

    this.persist();
    return { user: this.sanitizeUser(newUser), wallet: newWallet };
  }

  public authenticateUser(identifier: string, password: string): { user: UserAccount; wallet: WalletAccount } {
    const cleanLower = identifier.trim().toLowerCase();
    const cleanPhone = this.normalizePhone(identifier);
    const found = this.state.users.find(
      (u) =>
        (u.phone && this.normalizePhone(u.phone) === cleanPhone) ||
        u.username.toLowerCase() === cleanLower ||
        (u.email && u.email.toLowerCase() === cleanLower)
    );
    if (!found) {
      throw new Error(
        'এই ফোন নম্বর বা ইউজারনেমে কোনো অ্যাকাউন্ট পাওয়া যায়নি। নতুন হলে Sign Up করে অ্যাকাউন্ট তৈরি করুন।'
      );
    }
    if (!this.verifyPassword(password, found.passwordSalt, found.passwordHash)) {
      throw new Error('পাসওয়ার্ড ভুল হয়েছে। অনুগ্রহ করে সঠিক পাসওয়ার্ড দিন।');
    }
    if (found.status === 'suspended') {
      throw new Error('This account has been suspended by an administrator.');
    }
    const wallet = this.getWalletByUserId(found.id);
    if (!wallet) {
      throw new Error('Wallet record missing for this account.');
    }
    return { user: this.sanitizeUser(found), wallet };
  }

  public getOrCreateEnvAdminAccount(passcode: string): UserAccount {
    let admin = this.state.users.find((u) => u.role === 'admin');
    if (!admin) {
      const { user } = this.registerUser({
        username: 'BDKING_Admin',
        email: 'admin@bdking99.demo',
        password: passcode.length >= 6 ? passcode : `${passcode}__admin`,
        role: 'admin',
      });
      return user;
    }
    return this.sanitizeUser(admin);
  }

  public getGameConfigs(): GameConfig[] {
    return this.state.gameConfigs;
  }

  public updateGameConfig(
    gameId: GameId,
    updates: Partial<Pick<GameConfig, 'enabled' | 'minBet' | 'maxBet'>>
  ): GameConfig {
    const target = this.state.gameConfigs.find((g) => g.id === gameId);
    if (!target) throw new Error('Game configuration not found.');
    if (typeof updates.enabled === 'boolean') target.enabled = updates.enabled;
    if (typeof updates.minBet === 'number' && updates.minBet >= 1) target.minBet = updates.minBet;
    if (typeof updates.maxBet === 'number' && updates.maxBet >= target.minBet) {
      target.maxBet = updates.maxBet;
    }
    this.persist();
    return target;
  }

  private validateWager(userId: string, gameId: GameId, betAmount: number): {
    user: StoredUser;
    wallet: WalletAccount;
    game: GameConfig;
  } {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('Account not found.');
    if (user.status === 'suspended') throw new Error('Account is suspended.');
    const wallet = this.state.wallets.find((w) => w.userId === userId);
    if (!wallet) throw new Error('Wallet not found.');
    const game = this.state.gameConfigs.find((g) => g.id === gameId);
    if (!game) throw new Error('Game not found.');
    if (!game.enabled) throw new Error(`${game.name} is temporarily paused by admin.`);
    if (!Number.isInteger(betAmount) || betAmount < game.minBet || betAmount > game.maxBet) {
      throw new Error(`Stake must be between ${game.minBet} and ${game.maxBet} Virtual Coins.`);
    }
    if (wallet.balance < betAmount) {
      throw new Error('Insufficient Virtual Coin balance for this stake.');
    }
    return { user, wallet, game };
  }

  private generateSuperAceCell(col: number, allowScatter = true): SuperAceCell {
    if (allowScatter && crypto.randomInt(0, 1000) < 55) {
      return { symbol: 'SCATTER', isGold: false };
    }
    const syms: Exclude<SuperAceSymbol, 'WILD' | 'SCATTER'>[] = [
      'J',
      'Q',
      'K',
      'A',
      'CLUB',
      'DIAMOND',
      'HEART',
      'SPADE',
    ];
    const weights = [24, 21, 18, 15, 11, 8, 6, 4];
    const total = weights.reduce((a, b) => a + b, 0);
    let r = crypto.randomInt(0, total);
    let picked: Exclude<SuperAceSymbol, 'WILD' | 'SCATTER'> = 'J';
    for (let i = 0; i < syms.length; i++) {
      r -= weights[i];
      if (r < 0) {
        picked = syms[i];
        break;
      }
    }
    const isGold = col >= 1 && col <= 3 && crypto.randomInt(0, 100) < 22;
    return { symbol: picked, isGold };
  }

  private evaluateSuperAceGrid(
    grid: SuperAceCell[][],
    stepMultiplier: number
  ): {
    winningKeys: string[];
    flippedWildKeys: string[];
    scatterKeys: string[];
    stepPayoutRatio: number;
  } {
    const paytable: Record<Exclude<SuperAceSymbol, 'WILD' | 'SCATTER'>, [number, number, number]> = {
      SPADE: [0.6, 1.5, 3.5],
      HEART: [0.5, 1.25, 2.8],
      DIAMOND: [0.4, 1.0, 2.2],
      CLUB: [0.35, 0.85, 1.8],
      A: [0.25, 0.6, 1.25],
      K: [0.2, 0.5, 1.0],
      Q: [0.15, 0.4, 0.8],
      J: [0.12, 0.3, 0.65],
    };

    const scatterKeys: string[] = [];
    for (let c = 0; c < 5; c++) {
      for (let r = 0; r < 4; r++) {
        if (grid[c][r].symbol === 'SCATTER') {
          scatterKeys.push(`${c}-${r}`);
        }
      }
    }

    const col0Syms = new Set<Exclude<SuperAceSymbol, 'WILD' | 'SCATTER'>>();
    for (let r = 0; r < 4; r++) {
      const s = grid[0][r].symbol;
      if (s !== 'WILD' && s !== 'SCATTER') col0Syms.add(s);
    }

    const winKeySet = new Set<string>();
    const flipKeySet = new Set<string>();
    let baseRatio = 0;

    for (const sym of col0Syms) {
      const matchedCols: number[][] = [];
      for (let c = 0; c < 5; c++) {
        const rowsInCol: number[] = [];
        for (let r = 0; r < 4; r++) {
          const cellSym = grid[c][r].symbol;
          if (cellSym === sym || cellSym === 'WILD') {
            rowsInCol.push(r);
          }
        }
        if (rowsInCol.length === 0) break;
        matchedCols.push(rowsInCol);
      }

      if (matchedCols.length >= 3) {
        const ways = matchedCols.reduce((acc, rows) => acc * rows.length, 1);
        const pay = paytable[sym][matchedCols.length - 3];
        baseRatio += pay * ways;
        matchedCols.forEach((rows, c) => {
          rows.forEach((r) => {
            const key = `${c}-${r}`;
            winKeySet.add(key);
            if (grid[c][r].isGold) {
              flipKeySet.add(key);
            }
          });
        });
      }
    }

    return {
      winningKeys: Array.from(winKeySet),
      flippedWildKeys: Array.from(flipKeySet),
      scatterKeys,
      stepPayoutRatio: Math.round(baseRatio * stepMultiplier * 100) / 100,
    };
  }

  private playSuperAceRound(bonusMode = false): {
    frames: SuperAceCascadeFrame[];
    totalMultiplier: number;
    scatterKeys: string[];
    freeSpinsAwarded: number;
  } {
    let grid: SuperAceCell[][] = Array.from({ length: 5 }, (_, c) => {
      let colHasScatter = false;
      return Array.from({ length: 4 }, () => {
        const cell = this.generateSuperAceCell(c, !colHasScatter);
        if (cell.symbol === 'SCATTER') colHasScatter = true;
        return cell;
      });
    });
    const comboScale = bonusMode ? [2, 4, 6, 10] : [1, 2, 3, 5];
    const frames: SuperAceCascadeFrame[] = [];
    let totalRatio = 0;
    let finalScatterKeys: string[] = [];

    for (let step = 0; step < 8; step++) {
      const stepMultiplier = comboScale[Math.min(step, comboScale.length - 1)];
      const evalRes = this.evaluateSuperAceGrid(grid, stepMultiplier);
      finalScatterKeys = evalRes.scatterKeys;
      const snapshot = grid.map((col) => col.map((cell) => ({ ...cell })));
      frames.push({
        grid: snapshot,
        winningKeys: evalRes.winningKeys,
        flippedWildKeys: evalRes.flippedWildKeys,
        scatterKeys: evalRes.scatterKeys,
        stepMultiplier,
        stepPayoutRatio: evalRes.stepPayoutRatio,
      });

      if (evalRes.winningKeys.length === 0) {
        break;
      }
      totalRatio += evalRes.stepPayoutRatio;

      const winSet = new Set(evalRes.winningKeys);
      const flipSet = new Set(evalRes.flippedWildKeys);
      const nextGrid: SuperAceCell[][] = [];

      for (let c = 0; c < 5; c++) {
        const survivors: SuperAceCell[] = [];
        let colHasScatter = false;
        for (let r = 0; r < 4; r++) {
          const key = `${c}-${r}`;
          if (flipSet.has(key)) {
            survivors.push({ symbol: 'WILD', isGold: false });
          } else if (!winSet.has(key)) {
            const cCell = { ...grid[c][r] };
            if (cCell.symbol === 'SCATTER') colHasScatter = true;
            survivors.push(cCell);
          }
        }
        const needed = 4 - survivors.length;
        const fresh: SuperAceCell[] = Array.from({ length: needed }, () => {
          const cCell = this.generateSuperAceCell(c, !colHasScatter);
          if (cCell.symbol === 'SCATTER') colHasScatter = true;
          return cCell;
        });
        nextGrid.push([...fresh, ...survivors]);
      }
      grid = nextGrid;
    }

    const totalMultiplier = Math.min(1500, Math.round(totalRatio * 100) / 100);
    return {
      frames,
      totalMultiplier,
      scatterKeys: finalScatterKeys,
      freeSpinsAwarded: finalScatterKeys.length >= 3 ? 10 : 0,
    };
  }

  public playInstantGame(
    userId: string,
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
    payload: Record<string, unknown>
  ): { entry: GameHistoryEntry; wallet: WalletAccount; details: Record<string, unknown> } {
    const isSuperAceFreeSpin = gameId === 'super_ace' && payload.useFreeSpin === true;
    const isSuperAceBuyBonus = gameId === 'super_ace' && payload.action === 'buy_bonus';

    let user: StoredUser;
    let wallet: WalletAccount;
    let game: GameConfig;
    let effectiveStake = betAmount;
    let wagerDeducted = betAmount;

    if (isSuperAceFreeSpin) {
      const foundUser = this.state.users.find((u) => u.id === userId);
      if (!foundUser) throw new Error('Account not found.');
      if (foundUser.status === 'suspended') throw new Error('Account is suspended.');
      const foundWallet = this.state.wallets.find((w) => w.userId === userId);
      if (!foundWallet) throw new Error('Wallet not found.');
      const foundGame = this.state.gameConfigs.find((g) => g.id === 'super_ace');
      if (!foundGame) throw new Error('Game not found.');
      const fs = this.superAceFreeSpins.get(userId);
      if (!fs || fs.count <= 0) {
        throw new Error('কোনো ফ্রি স্পিন বাকি নেই।');
      }
      user = foundUser;
      wallet = foundWallet;
      game = foundGame;
      effectiveStake = fs.betAmount;
      wagerDeducted = 0;
      fs.count -= 1;
      if (fs.count <= 0) {
        this.superAceFreeSpins.delete(userId);
      } else {
        this.superAceFreeSpins.set(userId, fs);
      }
    } else if (isSuperAceBuyBonus) {
      const checked = this.validateWager(userId, 'super_ace', betAmount);
      user = checked.user;
      wallet = checked.wallet;
      game = checked.game;
      const bonusCost = betAmount * 30;
      if (wallet.balance < bonusCost) {
        throw new Error(`বোনাস কিনতে ৳${bonusCost.toLocaleString()} প্রয়োজন।`);
      }
      const existing = this.superAceFreeSpins.get(userId);
      const nextCount = (existing?.count || 0) + 10;
      this.superAceFreeSpins.set(userId, { count: nextCount, betAmount });
      const now = new Date().toISOString();
      wallet.balance -= bonusCost;
      wallet.totalWagered += bonusCost;
      wallet.updatedAt = now;
      const entry: GameHistoryEntry = {
        id: crypto.randomUUID(),
        userId: user.id,
        username: user.username,
        gameId: 'super_ace',
        gameName:
          typeof payload.variantName === 'string' && payload.variantName.trim()
            ? payload.variantName.trim().slice(0, 48)
            : game.name,
        betAmount: bonusCost,
        multiplier: 0,
        payout: 0,
        netResult: -bonusCost,
        outcomeSummary: 'বোনাস ক্রয় (১০টি ফ্রি স্পিন)',
        isSimulation: true,
        createdAt: now,
      };
      this.state.gameHistory.unshift(entry);
      if (this.state.gameHistory.length > 500) {
        this.state.gameHistory = this.state.gameHistory.slice(0, 500);
      }
      this.persist();
      return {
        entry,
        wallet,
        details: {
          action: 'buy_bonus',
          freeSpinsAwarded: 10,
          freeSpinsRemaining: nextCount,
        },
      };
    } else {
      const checked = this.validateWager(userId, gameId, betAmount);
      user = checked.user;
      wallet = checked.wallet;
      game = checked.game;
    }

    const customName =
      typeof payload.variantName === 'string' && payload.variantName.trim()
        ? payload.variantName.trim().slice(0, 48)
        : game.name;

    let multiplier = 0;
    let outcomeSummary = '';
    let details: Record<string, unknown> = {};

    if (gameId === 'slots') {
      const symbols = ['CROWN', 'SEVEN', 'EMERALD', 'CHALICE', 'SPADE', 'CHERRY'] as const;
      const weights = [1, 2, 3, 4, 5, 6];
      const pickSymbol = () => {
        const total = weights.reduce((a, b) => a + b, 0);
        let r = crypto.randomInt(0, total);
        for (let i = 0; i < symbols.length; i++) {
          r -= weights[i];
          if (r < 0) return symbols[i];
        }
        return symbols[symbols.length - 1];
      };
      const reels = [pickSymbol(), pickSymbol(), pickSymbol()];
      if (reels[0] === reels[1] && reels[1] === reels[2]) {
        const map: Record<string, number> = {
          CROWN: 12,
          SEVEN: 8,
          EMERALD: 5,
          CHALICE: 3.5,
          SPADE: 3,
          CHERRY: 2.5,
        };
        multiplier = map[reels[0]] || 3;
      } else if (
        (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]) &&
        reels.some((s) => s === 'CROWN' || s === 'SEVEN' || s === 'EMERALD')
      ) {
        multiplier = 1.5;
      } else {
        multiplier = 0;
      }
      outcomeSummary = `স্লট [${reels.join(' · ')}]`;
      details = { reels };
    } else if (gameId === 'super_ace') {
      const round = this.playSuperAceRound(isSuperAceFreeSpin);
      multiplier = round.totalMultiplier;
      if (round.freeSpinsAwarded > 0) {
        const cur = this.superAceFreeSpins.get(userId);
        this.superAceFreeSpins.set(userId, {
          count: (cur?.count || 0) + round.freeSpinsAwarded,
          betAmount: effectiveStake,
        });
      }
      const freeSpinsRemaining = this.superAceFreeSpins.get(userId)?.count || 0;
      const cascades = round.frames.filter((f) => f.winningKeys.length > 0).length;
      const maxCombo = round.frames.reduce((m, f) => Math.max(m, f.stepMultiplier), 1);
      outcomeSummary =
        round.freeSpinsAwarded > 0
          ? `${round.scatterKeys.length} স্ক্যাটার · ১০ ফ্রি স্পিন!`
          : cascades > 0
            ? `${cascades}x ক্যাসকেড (কম্বো ${maxCombo}x) · ${multiplier}x`
            : 'কোনো কম্বো মেলেনি';
      details = {
        frames: round.frames,
        totalMultiplier: multiplier,
        cascades,
        scatterKeys: round.scatterKeys,
        freeSpinsAwarded: round.freeSpinsAwarded,
        freeSpinsRemaining,
        isFreeSpin: isSuperAceFreeSpin,
      };
    } else if (gameId === 'fortune_gems') {
      const gemSyms = ['RUBY', 'SAPPHIRE', 'EMERALD', 'CROWN', 'SEVEN', 'A', 'K', 'Q'] as const;
      const gemWeights = [4, 6, 9, 12, 15, 18, 20, 22];
      const pickGem = () => {
        const total = gemWeights.reduce((a, b) => a + b, 0);
        let r = crypto.randomInt(0, total);
        for (let i = 0; i < gemSyms.length; i++) {
          r -= gemWeights[i];
          if (r < 0) return gemSyms[i];
        }
        return 'Q';
      };
      const grid: string[][] = Array.from({ length: 3 }, () =>
        Array.from({ length: 3 }, () => pickGem())
      );
      const wheelMults = [1, 2, 3, 5, 10, 15];
      const wheelWeights = [40, 28, 16, 9, 5, 2];
      const wTotal = wheelWeights.reduce((a, b) => a + b, 0);
      let wr = crypto.randomInt(0, wTotal);
      let wheelMultiplier = 1;
      for (let i = 0; i < wheelMults.length; i++) {
        wr -= wheelWeights[i];
        if (wr < 0) {
          wheelMultiplier = wheelMults[i];
          break;
        }
      }
      const linePay: Record<string, number> = {
        RUBY: 10,
        SAPPHIRE: 6,
        EMERALD: 4,
        CROWN: 2.5,
        SEVEN: 1.8,
        A: 1.2,
        K: 0.9,
        Q: 0.7,
      };
      const lines: number[][][] = [
        [[0, 0], [0, 1], [0, 2]],
        [[1, 0], [1, 1], [1, 2]],
        [[2, 0], [2, 1], [2, 2]],
        [[0, 0], [1, 1], [2, 2]],
        [[2, 0], [1, 1], [0, 2]],
      ];
      let baseMult = 0;
      const winningLines: number[] = [];
      lines.forEach((coords, idx) => {
        const [a, b, c] = coords;
        const sa = grid[a[0]][a[1]];
        const sb = grid[b[0]][b[1]];
        const sc = grid[c[0]][c[1]];
        if (sa === sb && sb === sc) {
          baseMult += linePay[sa] || 1;
          winningLines.push(idx);
        }
      });
      // Pair bonus on middle row if no full line hit
      if (winningLines.length === 0) {
        const mid = grid[1];
        if (
          (mid[0] === mid[1] || mid[1] === mid[2]) &&
          (mid[1] === 'RUBY' || mid[1] === 'SAPPHIRE' || mid[1] === 'EMERALD' || mid[1] === 'CROWN')
        ) {
          baseMult = 0.6;
        }
      }
      multiplier = Math.min(500, Math.round(baseMult * wheelMultiplier * 100) / 100);
      outcomeSummary =
        multiplier > 0
          ? `${winningLines.length || 1} লাইন জয় × ${wheelMultiplier}x হুইল = ${multiplier}x`
          : `লাইন মেলেনি (হুইল ${wheelMultiplier}x)`;
      details = { grid, winningLines, wheelMultiplier, baseMultiplier: baseMult };
    } else if (gameId === 'mega_fishing') {
      const tier = ['small', 'medium', 'boss', 'dragon'].includes(String(payload.targetTier))
        ? String(payload.targetTier)
        : 'medium';
      const tierCfg: Record<string, { hitPermille: number; mult: number; labelBn: string }> = {
        small: { hitPermille: 460, mult: 2, labelBn: 'গোল্ড ফিশ' },
        medium: { hitPermille: 240, mult: 4, labelBn: 'জায়ান্ট কচ্ছপ' },
        boss: { hitPermille: 85, mult: 12, labelBn: 'গোল্ডেন শার্ক' },
        dragon: { hitPermille: 24, mult: 45, labelBn: 'ড্রাগন বস' },
      };
      const cfg = tierCfg[tier];
      const hit = crypto.randomInt(0, 1000) < cfg.hitPermille;
      const crit = hit && crypto.randomInt(0, 100) < 12;
      multiplier = hit ? cfg.mult * (crit ? 2 : 1) : 0;
      outcomeSummary = hit
        ? `${cfg.labelBn} শিকার${crit ? ' (ক্রিটিক্যাল ২x!)' : ''} · ${multiplier}x`
        : `${cfg.labelBn} পালিয়ে গেছে`;
      details = { hit, targetTier: tier, crit, labelBn: cfg.labelBn };
    } else if (gameId === 'wheel') {
      const segments = [
        { label: '0x', mult: 0 },
        { label: '1.5x', mult: 1.5 },
        { label: '0.5x', mult: 0.5 },
        { label: '3.0x', mult: 3 },
        { label: '0x', mult: 0 },
        { label: '2.0x', mult: 2 },
        { label: '1.2x', mult: 1.2 },
        { label: '5.0x', mult: 5 },
        { label: '0.5x', mult: 0.5 },
        { label: '10x', mult: 10 },
      ];
      const idx = crypto.randomInt(0, segments.length);
      const seg = segments[idx];
      multiplier = seg.mult;
      outcomeSummary = `হুইল থেমেছে ${seg.label}-এ`;
      details = { segmentIndex: idx, segmentLabel: seg.label };
    } else if (gameId === 'dice') {
      const direction = payload.direction === 'under' ? 'under' : 'over';
      const rawTarget = Number(payload.target);
      const target = Number.isFinite(rawTarget) ? Math.min(90, Math.max(10, Math.round(rawTarget))) : 50;
      const roll = crypto.randomInt(1, 101);
      const win = direction === 'over' ? roll > target : roll < target;
      const prob = direction === 'over' ? (100 - target) / 100 : target / 100;
      const theoreticalMult = Math.max(1.05, Math.floor((0.97 / prob) * 100) / 100);
      multiplier = win ? theoreticalMult : 0;
      outcomeSummary = `ডাইস রোল ${roll} (${direction === 'over' ? '>' : '<'} ${target})`;
      details = { roll, direction, target, win };
    } else if (gameId === 'lucky_number') {
      const draw = crypto.randomInt(1, 13);
      const betType = String(payload.betType || 'exact');
      const chosenNumber = Math.min(12, Math.max(1, Math.round(Number(payload.chosenNumber) || 7)));
      let win = false;
      if (betType === 'exact') {
        win = draw === chosenNumber;
        multiplier = win ? 10 : 0;
        outcomeSummary = `ড্র #${draw} (বাছাই #${chosenNumber})`;
      } else if (betType === 'low') {
        win = draw <= 6;
        multiplier = win ? 1.9 : 0;
        outcomeSummary = `ড্র #${draw} (১–৬)`;
      } else if (betType === 'high') {
        win = draw >= 7;
        multiplier = win ? 1.9 : 0;
        outcomeSummary = `ড্র #${draw} (৭–১২)`;
      } else if (betType === 'even') {
        win = draw % 2 === 0;
        multiplier = win ? 1.9 : 0;
        outcomeSummary = `ড্র #${draw} (জোড়)`;
      } else {
        win = draw % 2 === 1;
        multiplier = win ? 1.9 : 0;
        outcomeSummary = `ড্র #${draw} (বিজোড়)`;
      }
      details = { draw, betType, chosenNumber, win };
    } else if (gameId === 'plinko') {
      const risk = ['low', 'medium', 'high'].includes(String(payload.risk))
        ? (String(payload.risk) as 'low' | 'medium' | 'high')
        : 'medium';
      const tables: Record<'low' | 'medium' | 'high', number[]> = {
        low: [5.6, 2.1, 1.4, 1.1, 1.0, 0.5, 1.0, 1.1, 1.4, 2.1, 5.6],
        medium: [13, 4.0, 2.0, 1.3, 0.7, 0.4, 0.7, 1.3, 2.0, 4.0, 13],
        high: [29, 7.0, 3.0, 1.4, 0.5, 0.2, 0.5, 1.4, 3.0, 7.0, 29],
      };
      const multipliers = tables[risk];
      const steps: ('L' | 'R')[] = [];
      let bucketIndex = 0;
      for (let i = 0; i < 10; i++) {
        const right = crypto.randomInt(0, 2) === 1;
        steps.push(right ? 'R' : 'L');
        if (right) bucketIndex += 1;
      }
      multiplier = multipliers[bucketIndex] ?? 0.4;
      const riskBn = risk === 'low' ? 'কম' : risk === 'high' ? 'বেশি' : 'মাঝারি';
      outcomeSummary = `প্লিঙ্কো (${riskBn}) · বাকেট #${bucketIndex + 1} (${multiplier}x)`;
      details = { steps, bucketIndex, risk, multipliers };
    } else if (gameId === 'money_coming') {
      const tiers = [
        { digits: ['-', '-', '-'], baseMult: 0, weight: 50 },
        { digits: ['-', '5', '0'], baseMult: 0.5, weight: 25 },
        { digits: ['1', '0', '0'], baseMult: 1.0, weight: 12 },
        { digits: ['1', '5', '0'], baseMult: 1.5, weight: 5 },
        { digits: ['2', '0', '0'], baseMult: 2.0, weight: 5 },
        { digits: ['5', '0', '0'], baseMult: 5.0, weight: 2 },
        { digits: ['10', '0', '0'], baseMult: 10.0, weight: 1 },
      ];
      const tTotal = tiers.reduce((a, b) => a + b.weight, 0);
      let tr = crypto.randomInt(0, tTotal);
      let pickedTier = tiers[0];
      for (const t of tiers) {
        tr -= t.weight;
        if (tr < 0) {
          pickedTier = t;
          break;
        }
      }
      const wheelOpts = [
        { mult: 1, weight: 64 },
        { mult: 2, weight: 22 },
        { mult: 3, weight: 8 },
        { mult: 5, weight: 4 },
        { mult: 10, weight: 2 },
      ];
      const wTotal = wheelOpts.reduce((a, b) => a + b.weight, 0);
      let wr = crypto.randomInt(0, wTotal);
      let wheelMult = 1;
      for (const w of wheelOpts) {
        wr -= w.weight;
        if (wr < 0) {
          wheelMult = w.mult;
          break;
        }
      }
      multiplier = Math.round(pickedTier.baseMult * wheelMult * 100) / 100;
      outcomeSummary =
        multiplier > 0
          ? `ক্যাশ রিল [${pickedTier.digits.join('')}] × ${wheelMult}x হুইল = ${multiplier}x`
          : `রিল খালি (হুইল ${wheelMult}x)`;
      details = {
        digits: pickedTier.digits,
        baseMult: pickedTier.baseMult,
        wheelMult,
      };
    } else if (gameId === 'dragon_tiger') {
      const mode = ['dragon_tiger', 'andar_bahar', 'baccarat', 'teen_patti'].includes(String(payload.mode))
        ? String(payload.mode)
        : 'dragon_tiger';
      const drawCard = (aceHigh: boolean) => {
        const rank = crypto.randomInt(1, 14);
        const suit = crypto.randomInt(0, 4);
        const value = aceHigh && rank === 1 ? 14 : rank;
        return { rank, suit, value };
      };

      if (mode === 'andar_bahar') {
        const pick = payload.pick === 'bahar' ? 'bahar' : 'andar';
        const joker = drawCard(true);
        const dealSequence: { side: 'andar' | 'bahar'; rank: number; suit: number }[] = [];
        let winner: 'andar' | 'bahar' = 'andar';
        for (let i = 0; i < 40; i++) {
          const side: 'andar' | 'bahar' = i % 2 === 0 ? 'andar' : 'bahar';
          const c = drawCard(true);
          dealSequence.push({ side, rank: c.rank, suit: c.suit });
          if (c.rank === joker.rank) {
            winner = side;
            break;
          }
        }
        if (dealSequence[dealSequence.length - 1].rank !== joker.rank) {
          const finalSide: 'andar' | 'bahar' = dealSequence.length % 2 === 0 ? 'andar' : 'bahar';
          dealSequence.push({ side: finalSide, rank: joker.rank, suit: crypto.randomInt(0, 4) });
          winner = finalSide;
        }
        multiplier = pick === winner ? 1.95 : 0;
        outcomeSummary = `আন্দর বাহার · জোকার #${joker.rank} → ${winner === 'andar' ? 'আন্দর' : 'বাহার'} জয়ী`;
        details = { mode, pick, joker, dealSequence: dealSequence.slice(0, 14), totalDeals: dealSequence.length, winner };
      } else {
        const pick = ['dragon', 'tiger', 'tie'].includes(String(payload.pick))
          ? String(payload.pick)
          : 'dragon';
        const aceHigh = mode !== 'dragon_tiger';
        const cardA = drawCard(aceHigh);
        const cardB = drawCard(aceHigh);
        let winner: 'dragon' | 'tiger' | 'tie' = 'tie';
        if (cardA.value > cardB.value) winner = 'dragon';
        else if (cardB.value > cardA.value) winner = 'tiger';

        if (winner === 'tie') {
          multiplier = pick === 'tie' ? 9 : 0.5;
        } else {
          multiplier = pick === winner ? 2 : 0;
        }
        const labelA = mode === 'baccarat' ? 'প্লেয়ার' : mode === 'teen_patti' ? 'প্লেয়ার' : 'ড্রাগন';
        const labelB = mode === 'baccarat' ? 'ব্যাংকার' : mode === 'teen_patti' ? 'ডিলার' : 'টাইগার';
        outcomeSummary =
          winner === 'tie'
            ? `${labelA} ও ${labelB} সমান (টাই)`
            : `${winner === 'dragon' ? labelA : labelB} জয়ী`;
        details = { mode, pick, cardA, cardB, winner };
      }
    } else if (gameId === 'video_slot') {
      // 5 cols x 3 rows. Symbols: 0..4 normal, 5 = WILD, 6 = SCATTER
      const symWeights = [24, 21, 18, 15, 11, 5, 6];
      const pickSym = () => {
        const tot = symWeights.reduce((a, b) => a + b, 0);
        let r = crypto.randomInt(0, tot);
        for (let i = 0; i < symWeights.length; i++) {
          r -= symWeights[i];
          if (r < 0) return i;
        }
        return 0;
      };
      const grid: number[][] = Array.from({ length: 5 }, () =>
        Array.from({ length: 3 }, () => pickSym())
      );
      const paylines: number[][] = [
        [1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0],
        [2, 2, 2, 2, 2],
        [0, 1, 2, 1, 0],
        [2, 1, 0, 1, 2],
        [0, 0, 1, 2, 2],
        [2, 2, 1, 0, 0],
        [1, 0, 1, 2, 1],
        [1, 2, 1, 0, 1],
        [0, 1, 1, 1, 0],
      ];
      // [3-kind, 4-kind, 5-kind]
      const paytable: Record<number, [number, number, number]> = {
        0: [0.2, 0.5, 1.5],
        1: [0.25, 0.7, 2.0],
        2: [0.4, 1.0, 3.0],
        3: [0.6, 1.6, 5.0],
        4: [1.0, 2.8, 9.0],
        5: [2.0, 6.0, 20.0],
      };

      let totalMult = 0;
      const winningLines: number[] = [];
      paylines.forEach((line, lineIdx) => {
        const lineSyms = line.map((r, c) => grid[c][r]);
        if (lineSyms[0] === 6) return;
        let target = lineSyms[0];
        if (target === 5) {
          const firstNonWild = lineSyms.find((s) => s !== 5 && s !== 6);
          target = firstNonWild !== undefined ? firstNonWild : 5;
        }
        let count = 0;
        for (const s of lineSyms) {
          if (s === target || s === 5) count += 1;
          else break;
        }
        if (count >= 3 && paytable[target]) {
          totalMult += paytable[target][count - 3];
          winningLines.push(lineIdx);
        }
      });

      const scatterPositions: string[] = [];
      for (let c = 0; c < 5; c++) {
        for (let r = 0; r < 3; r++) {
          if (grid[c][r] === 6) scatterPositions.push(`${c}-${r}`);
        }
      }
      if (scatterPositions.length >= 3) {
        totalMult += scatterPositions.length === 3 ? 3 : scatterPositions.length === 4 ? 10 : 35;
      }

      multiplier = Math.min(120, Math.round(totalMult * 100) / 100);
      outcomeSummary =
        multiplier > 0
          ? `${winningLines.length} পে-লাইন${scatterPositions.length >= 3 ? ` + ${scatterPositions.length} স্ক্যাটার` : ''} · ${multiplier}x`
          : 'কোনো পে-লাইন মেলেনি';
      details = {
        grid,
        winningLines,
        scatterCount: scatterPositions.length,
        scatterPositions,
      };
    }

    const payout = Math.round(effectiveStake * multiplier);
    const netResult = payout - wagerDeducted;
    const now = new Date().toISOString();

    wallet.balance = wallet.balance - wagerDeducted + payout;
    wallet.totalWagered += wagerDeducted;
    wallet.totalWon += payout;
    wallet.updatedAt = now;

    const entry: GameHistoryEntry = {
      id: crypto.randomUUID(),
      userId: user.id,
      username: user.username,
      gameId,
      gameName: customName,
      betAmount: wagerDeducted,
      multiplier,
      payout,
      netResult,
      outcomeSummary,
      isSimulation: true,
      createdAt: now,
    };

    this.state.gameHistory.unshift(entry);
    if (this.state.gameHistory.length > 500) {
      this.state.gameHistory = this.state.gameHistory.slice(0, 500);
    }
    this.persist();

    return { entry, wallet, details };
  }

  private calcAviatorCrashMultiplier(): number {
    const r = crypto.randomInt(1, 10001);
    if (r <= 320) return 1.0;
    const raw = 0.97 / (1 - r / 10001);
    return Math.min(100, Math.max(1.02, Math.floor(raw * 100) / 100));
  }

  private aviatorMultiplierAt(elapsedMs: number): number {
    const sec = Math.max(0, elapsedMs) / 1000;
    return Math.max(1.0, Math.floor(Math.exp(0.115 * sec) * 100) / 100);
  }

  public startAviatorGame(
    userId: string,
    betAmount: number,
    variantName?: string,
    pairedSessionId?: string
  ): {
    sessionId: string;
    startedAt: number;
    wallet: WalletAccount;
  } {
    const { wallet } = this.validateWager(userId, 'aviator', betAmount);
    wallet.balance -= betAmount;
    wallet.totalWagered += betAmount;
    wallet.updatedAt = new Date().toISOString();

    const sessionId = crypto.randomUUID();
    const paired = pairedSessionId ? this.aviatorSessions.get(pairedSessionId) : undefined;
    const usePaired =
      paired && paired.userId === userId && paired.status === 'flying';

    const startedAt = usePaired ? paired.startedAt : Date.now();
    const crashMultiplier = usePaired
      ? paired.crashMultiplier
      : this.calcAviatorCrashMultiplier();

    this.aviatorSessions.set(sessionId, {
      sessionId,
      userId,
      betAmount,
      crashMultiplier,
      startedAt,
      variantName: variantName?.trim().slice(0, 48) || undefined,
      status: 'flying',
    });
    this.persist();

    return { sessionId, startedAt, wallet };
  }

  public tickAviatorGame(userId: string, sessionId: string): {
    status: 'flying' | 'crashed';
    currentMultiplier: number;
    crashMultiplier?: number;
    payout: number;
    wallet: WalletAccount;
    entry?: GameHistoryEntry;
  } {
    const session = this.aviatorSessions.get(sessionId);
    if (!session || session.userId !== userId || session.status !== 'flying') {
      throw new Error('Active Aviator flight not found.');
    }

    const wallet = this.state.wallets.find((w) => w.userId === userId)!;
    const currentMultiplier = this.aviatorMultiplierAt(Date.now() - session.startedAt);

    if (currentMultiplier >= session.crashMultiplier) {
      session.status = 'crashed';
      this.aviatorSessions.delete(sessionId);

      const user = this.state.users.find((u) => u.id === userId)!;
      const game = this.state.gameConfigs.find((g) => g.id === 'aviator')!;
      const now = new Date().toISOString();
      const entry: GameHistoryEntry = {
        id: crypto.randomUUID(),
        userId,
        username: user.username,
        gameId: 'aviator',
        gameName: session.variantName || game.name,
        betAmount: session.betAmount,
        multiplier: 0,
        payout: 0,
        netResult: -session.betAmount,
        outcomeSummary: `প্লেন উড়ে গেছে @ ${session.crashMultiplier.toFixed(2)}x`,
        isSimulation: true,
        createdAt: now,
      };
      this.state.gameHistory.unshift(entry);
      if (this.state.gameHistory.length > 500) {
        this.state.gameHistory = this.state.gameHistory.slice(0, 500);
      }
      this.persist();

      return {
        status: 'crashed',
        currentMultiplier: session.crashMultiplier,
        crashMultiplier: session.crashMultiplier,
        payout: 0,
        wallet,
        entry,
      };
    }

    return {
      status: 'flying',
      currentMultiplier,
      payout: Math.round(session.betAmount * currentMultiplier),
      wallet,
    };
  }

  public cashoutAviatorGame(userId: string, sessionId: string): {
    status: 'cashed_out' | 'crashed';
    currentMultiplier: number;
    crashMultiplier: number;
    payout: number;
    wallet: WalletAccount;
    entry: GameHistoryEntry;
  } {
    const session = this.aviatorSessions.get(sessionId);
    if (!session || session.userId !== userId || session.status !== 'flying') {
      throw new Error('Active Aviator flight not found.');
    }

    const elapsedMult = this.aviatorMultiplierAt(Date.now() - session.startedAt);
    const user = this.state.users.find((u) => u.id === userId)!;
    const wallet = this.state.wallets.find((w) => w.userId === userId)!;
    const game = this.state.gameConfigs.find((g) => g.id === 'aviator')!;
    const now = new Date().toISOString();

    if (elapsedMult >= session.crashMultiplier) {
      session.status = 'crashed';
      this.aviatorSessions.delete(sessionId);
      const entry: GameHistoryEntry = {
        id: crypto.randomUUID(),
        userId,
        username: user.username,
        gameId: 'aviator',
        gameName: session.variantName || game.name,
        betAmount: session.betAmount,
        multiplier: 0,
        payout: 0,
        netResult: -session.betAmount,
        outcomeSummary: `প্লেন উড়ে গেছে @ ${session.crashMultiplier.toFixed(2)}x`,
        isSimulation: true,
        createdAt: now,
      };
      this.state.gameHistory.unshift(entry);
      this.persist();
      return {
        status: 'crashed',
        currentMultiplier: session.crashMultiplier,
        crashMultiplier: session.crashMultiplier,
        payout: 0,
        wallet,
        entry,
      };
    }

    const cashoutMult = Math.max(1.01, elapsedMult);
    const payout = Math.round(session.betAmount * cashoutMult);
    session.status = 'cashed_out';
    this.aviatorSessions.delete(sessionId);

    wallet.balance += payout;
    wallet.totalWon += payout;
    wallet.updatedAt = now;

    const entry: GameHistoryEntry = {
      id: crypto.randomUUID(),
      userId,
      username: user.username,
      gameId: 'aviator',
      gameName: session.variantName || game.name,
      betAmount: session.betAmount,
      multiplier: cashoutMult,
      payout,
      netResult: payout - session.betAmount,
      outcomeSummary: `ক্যাশ আউট @ ${cashoutMult.toFixed(2)}x (ক্র্যাশ ${session.crashMultiplier.toFixed(2)}x)`,
      isSimulation: true,
      createdAt: now,
    };
    this.state.gameHistory.unshift(entry);
    if (this.state.gameHistory.length > 500) {
      this.state.gameHistory = this.state.gameHistory.slice(0, 500);
    }
    this.persist();

    return {
      status: 'cashed_out',
      currentMultiplier: cashoutMult,
      crashMultiplier: session.crashMultiplier,
      payout,
      wallet,
      entry,
    };
  }

  public startMinesGame(userId: string, betAmount: number, mineCount: number): {
    sessionId: string;
    mineCount: number;
    wallet: WalletAccount;
  } {
    const cleanMines = [3, 5, 7].includes(mineCount) ? mineCount : 3;
    const { wallet } = this.validateWager(userId, 'mines', betAmount);

    wallet.balance -= betAmount;
    wallet.totalWagered += betAmount;
    wallet.updatedAt = new Date().toISOString();

    const indices = Array.from({ length: 25 }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const mines = indices.slice(0, cleanMines);
    const sessionId = crypto.randomUUID();
    this.mineSessions.set(sessionId, {
      sessionId,
      userId,
      betAmount,
      mineCount: cleanMines,
      mines,
      revealed: [],
      status: 'active',
      createdAt: Date.now(),
    });
    this.persist();

    return { sessionId, mineCount: cleanMines, wallet };
  }

  private calcMinesMultiplier(safeReveals: number, mineCount: number): number {
    if (safeReveals <= 0) return 1;
    let mult = 0.97;
    for (let k = 0; k < safeReveals; k++) {
      mult *= (25 - k) / (25 - mineCount - k);
    }
    return Math.round(mult * 100) / 100;
  }

  public revealMinesTile(userId: string, sessionId: string, tileIndex: number): {
    hitMine: boolean;
    revealed: number[];
    mines?: number[];
    multiplier: number;
    status: 'active' | 'busted' | 'cashed_out';
    payout: number;
    wallet: WalletAccount;
    entry?: GameHistoryEntry;
  } {
    const session = this.mineSessions.get(sessionId);
    if (!session || session.userId !== userId || session.status !== 'active') {
      throw new Error('Active Mines session not found.');
    }
    if (!Number.isInteger(tileIndex) || tileIndex < 0 || tileIndex > 24) {
      throw new Error('Invalid tile index.');
    }
    if (session.revealed.includes(tileIndex)) {
      throw new Error('Tile already revealed.');
    }

    const user = this.state.users.find((u) => u.id === userId)!;
    const wallet = this.state.wallets.find((w) => w.userId === userId)!;
    const game = this.state.gameConfigs.find((g) => g.id === 'mines')!;
    const now = new Date().toISOString();

    if (session.mines.includes(tileIndex)) {
      session.status = 'busted';
      this.mineSessions.delete(sessionId);
      const entry: GameHistoryEntry = {
        id: crypto.randomUUID(),
        userId,
        username: user.username,
        gameId: 'mines',
        gameName: game.name,
        betAmount: session.betAmount,
        multiplier: 0,
        payout: 0,
        netResult: -session.betAmount,
        outcomeSummary: `Hit trap after ${session.revealed.length} gems (${session.mineCount} mines)`,
        isSimulation: true,
        createdAt: now,
      };
      this.state.gameHistory.unshift(entry);
      this.persist();
      return {
        hitMine: true,
        revealed: session.revealed,
        mines: session.mines,
        multiplier: 0,
        status: 'busted',
        payout: 0,
        wallet,
        entry,
      };
    }

    session.revealed.push(tileIndex);
    const multiplier = this.calcMinesMultiplier(session.revealed.length, session.mineCount);

    if (session.revealed.length >= 25 - session.mineCount) {
      return this.cashoutMinesGame(userId, sessionId);
    }

    return {
      hitMine: false,
      revealed: [...session.revealed],
      multiplier,
      status: 'active',
      payout: Math.round(session.betAmount * multiplier),
      wallet,
    };
  }

  public cashoutMinesGame(userId: string, sessionId: string): {
    hitMine: boolean;
    revealed: number[];
    mines: number[];
    multiplier: number;
    status: 'cashed_out';
    payout: number;
    wallet: WalletAccount;
    entry: GameHistoryEntry;
  } {
    const session = this.mineSessions.get(sessionId);
    if (!session || session.userId !== userId || session.status !== 'active') {
      throw new Error('Active Mines session not found.');
    }
    if (session.revealed.length === 0) {
      throw new Error('Uncover at least 1 safe emerald tile before cashing out.');
    }
    const user = this.state.users.find((u) => u.id === userId)!;
    const wallet = this.state.wallets.find((w) => w.userId === userId)!;
    const game = this.state.gameConfigs.find((g) => g.id === 'mines')!;
    const multiplier = this.calcMinesMultiplier(session.revealed.length, session.mineCount);
    const payout = Math.round(session.betAmount * multiplier);
    const now = new Date().toISOString();

    session.status = 'cashed_out';
    this.mineSessions.delete(sessionId);

    wallet.balance += payout;
    wallet.totalWon += payout;
    wallet.updatedAt = now;

    const entry: GameHistoryEntry = {
      id: crypto.randomUUID(),
      userId,
      username: user.username,
      gameId: 'mines',
      gameName: game.name,
      betAmount: session.betAmount,
      multiplier,
      payout,
      netResult: payout - session.betAmount,
      outcomeSummary: `Cashed out ${session.revealed.length} gems @ ${multiplier}x`,
      isSimulation: true,
      createdAt: now,
    };
    this.state.gameHistory.unshift(entry);
    this.persist();

    return {
      hitMine: false,
      revealed: [...session.revealed],
      mines: session.mines,
      multiplier,
      status: 'cashed_out',
      payout,
      wallet,
      entry,
    };
  }

  public startCardsGame(userId: string, betAmount: number): {
    sessionId: string;
    maxAttempts: number;
    wallet: WalletAccount;
  } {
    const { wallet } = this.validateWager(userId, 'cards', betAmount);
    wallet.balance -= betAmount;
    wallet.totalWagered += betAmount;
    wallet.updatedAt = new Date().toISOString();

    const base = ['CROWN', 'EMERALD', 'SPADE', 'DIAMOND', 'CHALICE', 'SEVEN'];
    const deck = [...base, ...base];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    const sessionId = crypto.randomUUID();
    this.cardSessions.set(sessionId, {
      sessionId,
      userId,
      betAmount,
      deck,
      matchedIndices: [],
      attemptsUsed: 0,
      maxAttempts: 10,
      status: 'active',
      createdAt: Date.now(),
    });
    this.persist();

    return { sessionId, maxAttempts: 10, wallet };
  }

  public matchCardsPair(userId: string, sessionId: string, firstIndex: number, secondIndex: number): {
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
  } {
    const session = this.cardSessions.get(sessionId);
    if (!session || session.userId !== userId || session.status !== 'active') {
      throw new Error('Active Card Match session not found.');
    }
    if (
      !Number.isInteger(firstIndex) ||
      !Number.isInteger(secondIndex) ||
      firstIndex === secondIndex ||
      firstIndex < 0 ||
      firstIndex > 11 ||
      secondIndex < 0 ||
      secondIndex > 11
    ) {
      throw new Error('Select two distinct cards.');
    }
    if (session.matchedIndices.includes(firstIndex) || session.matchedIndices.includes(secondIndex)) {
      throw new Error('Card is already matched.');
    }

    const firstSymbol = session.deck[firstIndex];
    const secondSymbol = session.deck[secondIndex];
    const matched = firstSymbol === secondSymbol;
    session.attemptsUsed += 1;

    if (matched) {
      session.matchedIndices.push(firstIndex, secondIndex);
    }

    const user = this.state.users.find((u) => u.id === userId)!;
    const wallet = this.state.wallets.find((w) => w.userId === userId)!;
    const game = this.state.gameConfigs.find((g) => g.id === 'cards')!;
    const now = new Date().toISOString();

    if (session.matchedIndices.length === 12) {
      session.status = 'won';
      this.cardSessions.delete(sessionId);
      const multiplier =
        session.attemptsUsed <= 7
          ? 3.5
          : session.attemptsUsed <= 8
            ? 2.5
            : session.attemptsUsed <= 9
              ? 1.8
              : 1.4;
      const payout = Math.round(session.betAmount * multiplier);
      wallet.balance += payout;
      wallet.totalWon += payout;
      wallet.updatedAt = now;

      const entry: GameHistoryEntry = {
        id: crypto.randomUUID(),
        userId,
        username: user.username,
        gameId: 'cards',
        gameName: game.name,
        betAmount: session.betAmount,
        multiplier,
        payout,
        netResult: payout - session.betAmount,
        outcomeSummary: `Matched all 6 pairs in ${session.attemptsUsed} turns`,
        isSimulation: true,
        createdAt: now,
      };
      this.state.gameHistory.unshift(entry);
      this.persist();

      return {
        firstSymbol,
        secondSymbol,
        matched,
        matchedIndices: [...session.matchedIndices],
        attemptsUsed: session.attemptsUsed,
        maxAttempts: session.maxAttempts,
        status: 'won',
        multiplier,
        payout,
        wallet,
        entry,
      };
    }

    if (session.attemptsUsed >= session.maxAttempts) {
      session.status = 'lost';
      this.cardSessions.delete(sessionId);
      const entry: GameHistoryEntry = {
        id: crypto.randomUUID(),
        userId,
        username: user.username,
        gameId: 'cards',
        gameName: game.name,
        betAmount: session.betAmount,
        multiplier: 0,
        payout: 0,
        netResult: -session.betAmount,
        outcomeSummary: `Matched ${session.matchedIndices.length / 2}/6 pairs within ${session.maxAttempts} turns`,
        isSimulation: true,
        createdAt: now,
      };
      this.state.gameHistory.unshift(entry);
      this.persist();

      return {
        firstSymbol,
        secondSymbol,
        matched,
        matchedIndices: [...session.matchedIndices],
        attemptsUsed: session.attemptsUsed,
        maxAttempts: session.maxAttempts,
        status: 'lost',
        multiplier: 0,
        payout: 0,
        wallet,
        entry,
      };
    }

    return {
      firstSymbol,
      secondSymbol,
      matched,
      matchedIndices: [...session.matchedIndices],
      attemptsUsed: session.attemptsUsed,
      maxAttempts: session.maxAttempts,
      status: 'active',
      multiplier: 0,
      payout: 0,
      wallet,
    };
  }

  public getMatches(): SportMatch[] {
    return this.state.matches;
  }

  public placePrediction(
    userId: string,
    matchId: string,
    pick: PredictionPick,
    stake: number
  ): { prediction: SportsPrediction; wallet: WalletAccount } {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('Account not found.');
    if (user.status === 'suspended') throw new Error('Account is suspended.');
    const wallet = this.state.wallets.find((w) => w.userId === userId);
    if (!wallet) throw new Error('Wallet not found.');
    const match = this.state.matches.find((m) => m.id === matchId);
    if (!match) throw new Error('Match not found.');
    if (match.status === 'settled') throw new Error('This match is already settled.');
    if (!Number.isInteger(stake) || stake < 10 || stake > 10000) {
      throw new Error('Prediction stake must be between 10 and 10,000 Virtual Coins.');
    }
    if (wallet.balance < stake) {
      throw new Error('Insufficient Virtual Coin balance for this prediction.');
    }

    const odds =
      pick === 'home'
        ? match.odds.home
        : pick === 'away'
          ? match.odds.away
          : match.odds.draw;
    if (!odds) {
      throw new Error('Draw option is not available for this match.');
    }

    const pickLabel =
      pick === 'home' ? match.homeTeam : pick === 'away' ? match.awayTeam : 'Draw';
    const potentialPayout = Math.round(stake * odds);
    const now = new Date().toISOString();

    wallet.balance -= stake;
    wallet.totalWagered += stake;
    wallet.updatedAt = now;

    const prediction: SportsPrediction = {
      id: crypto.randomUUID(),
      userId,
      username: user.username,
      matchId: match.id,
      matchLabel: `${match.homeTeam} vs ${match.awayTeam}`,
      sport: match.sport,
      pick,
      pickLabel,
      odds,
      stake,
      potentialPayout,
      status: 'pending',
      actualPayout: 0,
      isSimulation: true,
      createdAt: now,
    };

    this.state.predictions.unshift(prediction);
    this.persist();
    return { prediction, wallet };
  }

  public simulatePredictionSettlement(
    userId: string,
    predictionId: string
  ): { prediction: SportsPrediction; wallet: WalletAccount } {
    const pred = this.state.predictions.find((p) => p.id === predictionId && p.userId === userId);
    if (!pred) throw new Error('Prediction slip not found.');
    if (pred.status !== 'pending') throw new Error('This prediction is already settled.');
    const wallet = this.state.wallets.find((w) => w.userId === userId)!;
    const match = this.state.matches.find((m) => m.id === pred.matchId);

    // Weighted simulation based on implied probability from odds
    const impliedWinProb = Math.min(0.85, Math.max(0.15, 0.92 / pred.odds));
    const won = crypto.randomInt(0, 1000) < Math.round(impliedWinProb * 1000);
    const now = new Date().toISOString();

    pred.status = won ? 'won' : 'lost';
    pred.actualPayout = won ? pred.potentialPayout : 0;

    if (won) {
      wallet.balance += pred.actualPayout;
      wallet.totalWon += pred.actualPayout;
      wallet.updatedAt = now;
    }

    if (match && match.status !== 'settled') {
      // Keep match available for other slips, only log slip result
    }

    this.persist();
    return { prediction: pred, wallet };
  }

  public getDepositAccounts(): DepositAccountConfig[] {
    return this.state.depositAccounts;
  }

  public adminUpdateDepositAccount(
    id: DepositMethodId,
    updates: { accountNumber?: string; accountType?: string; enabled?: boolean }
  ): DepositAccountConfig[] {
    const target = this.state.depositAccounts.find((d) => d.id === id);
    if (!target) throw new Error('পেমেন্ট মাধ্যম পাওয়া যায়নি।');
    if (typeof updates.accountNumber === 'string') {
      const clean = this.normalizePhone(updates.accountNumber);
      if (!/^01[3-9][0-9]{8}$/.test(clean) && !/^[0-9]{11,15}$/.test(clean)) {
        throw new Error('সঠিক ১১ সংখ্যার বিকাশ/নগদ নাম্বার দিন (যেমন 017XXXXXXXX)।');
      }
      target.accountNumber = clean;
    }
    if (typeof updates.accountType === 'string' && updates.accountType.trim()) {
      target.accountType = updates.accountType.trim().slice(0, 60);
    }
    if (typeof updates.enabled === 'boolean') {
      target.enabled = updates.enabled;
    }
    this.persist();
    return this.state.depositAccounts;
  }

  public createDepositRequest(
    userId: string,
    coinPackage: string,
    amount: number,
    channel: string,
    note: string
  ): { transaction: DemoTransaction; wallet: WalletAccount } {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('Account not found.');
    const wallet = this.state.wallets.find((w) => w.userId === userId)!;
    if (!Number.isInteger(amount) || amount < 300 || amount > 100000) {
      throw new Error('সর্বনিম্ন ডিপোজিট ৩০০ টাকা (৩০০ থেকে ১,০০,০০০ টাকা)।');
    }

    const now = new Date().toISOString();
    const tx: DemoTransaction = {
      id: crypto.randomUUID(),
      userId,
      username: user.username,
      userUid: user.uid,
      type: 'deposit_demo',
      coinPackage: coinPackage.trim() || `৳ ${amount.toLocaleString()} জমা`,
      amount,
      channel: channel.trim() || 'Bkash',
      note: note.trim().slice(0, 180),
      status: 'pending',
      adminNote: '',
      createdAt: now,
      updatedAt: now,
    };
    this.state.transactions.unshift(tx);
    this.persist();
    return { transaction: tx, wallet };
  }

  public claimDailyDemoBonus(userId: string): { transaction: DemoTransaction; wallet: WalletAccount } {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('Account not found.');
    const wallet = this.state.wallets.find((w) => w.userId === userId)!;
    const now = new Date().toISOString();
    const amount = 1000;

    wallet.balance += amount;
    wallet.totalDeposited += amount;
    wallet.updatedAt = now;

    const tx: DemoTransaction = {
      id: crypto.randomUUID(),
      userId,
      username: user.username,
      userUid: user.uid,
      type: 'deposit_demo',
      coinPackage: 'Instant Refill (1,000 Virtual Coins)',
      amount,
      channel: 'Instant Coin Refill',
      note: 'Simulated virtual coin top-up',
      status: 'approved',
      adminNote: 'Auto-approved virtual coin credit',
      createdAt: now,
      updatedAt: now,
    };
    this.state.transactions.unshift(tx);
    this.persist();
    return { transaction: tx, wallet };
  }

  public addBoundWallet(
    userId: string,
    provider: EWalletProvider,
    accountNumber: string
  ): BoundWallet {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('Account not found.');
    if (!['Bkash', 'Nagad', 'Rocket'].includes(provider)) {
      throw new Error('Provider must be Bkash, Nagad, or Rocket.');
    }
    const cleanNum = this.normalizePhone(accountNumber);
    if (!/^01[3-9][0-9]{8}$/.test(cleanNum) && !/^\+?[0-9]{10,15}$/.test(cleanNum)) {
      throw new Error('সঠিক ১১ সংখ্যার মোবাইল নাম্বার দিন (যেমন 017XXXXXXXX)।');
    }
    const existing = this.state.boundWallets.filter((bw) => bw.userId === userId);
    if (existing.length >= 4) {
      throw new Error('সর্বোচ্চ ৪টি E-wallet নাম্বার এড করা যাবে।');
    }
    if (existing.some((bw) => bw.provider === provider && bw.accountNumber === cleanNum)) {
      throw new Error('এই নাম্বারটি ইতিমধ্যেই এড করা হয়েছে।');
    }

    const bound: BoundWallet = {
      id: crypto.randomUUID(),
      userId,
      provider,
      accountNumber: cleanNum,
      createdAt: new Date().toISOString(),
    };
    this.state.boundWallets.unshift(bound);
    this.persist();
    return bound;
  }

  public removeBoundWallet(userId: string, walletId: string): void {
    const idx = this.state.boundWallets.findIndex(
      (bw) => bw.id === walletId && bw.userId === userId
    );
    if (idx === -1) throw new Error('Bound wallet not found.');
    this.state.boundWallets.splice(idx, 1);
    this.persist();
  }

  public createWithdrawRequest(
    userId: string,
    amount: number,
    channel: string,
    note: string
  ): { transaction: DemoTransaction; wallet: WalletAccount } {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('Account not found.');
    const wallet = this.state.wallets.find((w) => w.userId === userId)!;
    if (!Number.isInteger(amount) || amount < 300 || amount > 100000) {
      throw new Error('মিনিমাম উত্তোলন ৩০০ (৩০০ থেকে ১,০০,০০০ ভার্চুয়াল কয়েন)।');
    }
    if (wallet.balance < amount) {
      throw new Error('পর্যাপ্ত ভার্চুয়াল ব্যালেন্স নেই।');
    }

    const now = new Date().toISOString();
    wallet.balance -= amount;
    wallet.updatedAt = now;

    const tx: DemoTransaction = {
      id: crypto.randomUUID(),
      userId,
      username: user.username,
      userUid: user.uid,
      type: 'withdraw_demo',
      coinPackage: `${amount.toLocaleString()} Virtual Coins`,
      amount,
      channel: channel.trim() || 'E-wallet Virtual Transfer',
      note: note.trim().slice(0, 180),
      status: 'pending',
      adminNote: '',
      createdAt: now,
      updatedAt: now,
    };
    this.state.transactions.unshift(tx);
    this.persist();
    return { transaction: tx, wallet };
  }

  public getUserDashboardData(userId: string): {
    user: UserAccount;
    wallet: WalletAccount;
    boundWallets: BoundWallet[];
    gameHistory: GameHistoryEntry[];
    transactions: DemoTransaction[];
    predictions: SportsPrediction[];
    referrals: ReferralRecord[];
  } {
    const user = this.getUserById(userId);
    const wallet = this.getWalletByUserId(userId);
    if (!user || !wallet) throw new Error('Account not found.');
    return {
      user,
      wallet,
      boundWallets: this.state.boundWallets.filter((bw) => bw.userId === userId),
      gameHistory: this.state.gameHistory.filter((g) => g.userId === userId).slice(0, 50),
      transactions: this.state.transactions.filter((t) => t.userId === userId).slice(0, 50),
      predictions: this.state.predictions.filter((p) => p.userId === userId).slice(0, 50),
      referrals: this.state.referrals.filter((r) => r.referrerId === userId).slice(0, 50),
    };
  }

  // Admin methods
  public getAdminOverview(): {
    stats: AdminDashboardStats;
    users: AdminUserRow[];
    games: GameConfig[];
    transactions: DemoTransaction[];
    referrals: ReferralRecord[];
    matches: SportMatch[];
    depositAccounts: DepositAccountConfig[];
  } {
    const users: AdminUserRow[] = this.state.users.map((u) => {
      const wallet =
        this.state.wallets.find((w) => w.userId === u.id) || {
          userId: u.id,
          balance: 0,
          totalDeposited: 0,
          totalWithdrawn: 0,
          totalWagered: 0,
          totalWon: 0,
          updatedAt: u.createdAt,
        };
      return { user: this.sanitizeUser(u), wallet };
    });

    const stats: AdminDashboardStats = {
      totalUsers: this.state.users.length,
      activeUsers: this.state.users.filter((u) => u.status === 'active').length,
      totalCoinsInCirculation: this.state.wallets.reduce((sum, w) => sum + w.balance, 0),
      totalGamesPlayed: this.state.gameHistory.length,
      totalPredictions: this.state.predictions.length,
      pendingDeposits: this.state.transactions.filter(
        (t) => t.type === 'deposit_demo' && t.status === 'pending'
      ).length,
      pendingWithdrawals: this.state.transactions.filter(
        (t) => t.type === 'withdraw_demo' && t.status === 'pending'
      ).length,
      totalReferralBonuses: this.state.referrals.reduce((sum, r) => sum + r.bonusCoins, 0),
    };

    return {
      stats,
      users,
      games: this.state.gameConfigs,
      transactions: this.state.transactions.slice(0, 150),
      referrals: this.state.referrals.slice(0, 100),
      matches: this.state.matches,
      depositAccounts: this.state.depositAccounts,
    };
  }

  public adminGetUserDetail(userId: string): {
    user: UserAccount;
    wallet: WalletAccount;
    boundWallets: BoundWallet[];
    transactions: DemoTransaction[];
    gameHistory: GameHistoryEntry[];
    predictions: SportsPrediction[];
    referrals: ReferralRecord[];
  } {
    const user = this.getUserById(userId);
    const wallet = this.getWalletByUserId(userId);
    if (!user || !wallet) throw new Error('মেম্বার অ্যাকাউন্ট পাওয়া যায়নি।');
    return {
      user,
      wallet,
      boundWallets: this.state.boundWallets.filter((bw) => bw.userId === userId),
      transactions: this.state.transactions.filter((t) => t.userId === userId).slice(0, 60),
      gameHistory: this.state.gameHistory.filter((g) => g.userId === userId).slice(0, 60),
      predictions: this.state.predictions.filter((p) => p.userId === userId).slice(0, 60),
      referrals: this.state.referrals.filter((r) => r.referrerId === userId).slice(0, 60),
    };
  }

  public adminUpdateUserStatus(userId: string, status: 'active' | 'suspended'): UserAccount {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    if (user.role === 'admin' && status === 'suspended') {
      throw new Error('Cannot suspend an administrator account.');
    }
    user.status = status;
    this.persist();
    return this.sanitizeUser(user);
  }

  public adminAdjustUserCoins(userId: string, delta: number, reason: string): WalletAccount {
    const user = this.state.users.find((u) => u.id === userId);
    const wallet = this.state.wallets.find((w) => w.userId === userId);
    if (!user || !wallet) throw new Error('User wallet not found.');
    if (!Number.isInteger(delta) || delta === 0) {
      throw new Error('Adjustment must be a non-zero integer.');
    }
    const nextBalance = wallet.balance + delta;
    if (nextBalance < 0) {
      throw new Error('Resulting balance cannot be negative.');
    }
    const now = new Date().toISOString();
    wallet.balance = nextBalance;
    wallet.updatedAt = now;

    this.state.transactions.unshift({
      id: crypto.randomUUID(),
      userId: user.id,
      username: user.username,
      userUid: user.uid,
      type: 'admin_adjustment',
      coinPackage: `${delta > 0 ? '+' : ''}${delta.toLocaleString()} Virtual Coins`,
      amount: Math.abs(delta),
      channel: 'Admin Console',
      note: reason.trim() || 'Balance adjustment by administrator',
      status: 'approved',
      adminNote: reason.trim() || 'Admin coin adjustment',
      createdAt: now,
      updatedAt: now,
    });
    this.persist();
    return wallet;
  }

  public adminSetUserBalance(userId: string, targetBalance: number, reason: string): WalletAccount {
    const user = this.state.users.find((u) => u.id === userId);
    const wallet = this.state.wallets.find((w) => w.userId === userId);
    if (!user || !wallet) throw new Error('User wallet not found.');
    if (!Number.isInteger(targetBalance) || targetBalance < 0 || targetBalance > 10000000) {
      throw new Error('Balance must be a whole number between 0 and 10,000,000.');
    }
    const delta = targetBalance - wallet.balance;
    const now = new Date().toISOString();
    wallet.balance = targetBalance;
    wallet.updatedAt = now;

    if (delta !== 0) {
      this.state.transactions.unshift({
        id: crypto.randomUUID(),
        userId: user.id,
        username: user.username,
        userUid: user.uid,
        type: 'admin_adjustment',
        coinPackage: `Set Balance: ${targetBalance.toLocaleString()} Coins`,
        amount: Math.abs(delta),
        channel: 'Admin Console',
        note: reason.trim() || `Balance set to ${targetBalance.toLocaleString()} by admin`,
        status: 'approved',
        adminNote: reason.trim() || 'Admin exact balance update',
        createdAt: now,
        updatedAt: now,
      });
    }
    this.persist();
    return wallet;
  }

  public adminResetUserPassword(userId: string, newPassword: string): void {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    if (!newPassword || newPassword.length < 6) {
      throw new Error('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
    }
    const { salt, hash } = this.hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    this.persist();
  }

  public adminRemoveBoundWallet(walletId: string): void {
    const idx = this.state.boundWallets.findIndex((bw) => bw.id === walletId);
    if (idx === -1) throw new Error('Bound wallet not found.');
    this.state.boundWallets.splice(idx, 1);
    this.persist();
  }

  public adminReviewTransaction(
    txId: string,
    decision: 'approved' | 'rejected',
    adminNote: string
  ): DemoTransaction {
    const tx = this.state.transactions.find((t) => t.id === txId);
    if (!tx) throw new Error('Transaction not found.');
    if (tx.status !== 'pending') throw new Error('Only pending transactions can be reviewed.');
    const wallet = this.state.wallets.find((w) => w.userId === tx.userId);
    if (!wallet) throw new Error('User wallet not found.');
    const now = new Date().toISOString();

    if (tx.type === 'deposit_demo') {
      if (decision === 'approved') {
        wallet.balance += tx.amount;
        wallet.totalDeposited += tx.amount;
        wallet.updatedAt = now;
      }
    } else if (tx.type === 'withdraw_demo') {
      if (decision === 'approved') {
        wallet.totalWithdrawn += tx.amount;
        wallet.updatedAt = now;
      } else if (decision === 'rejected') {
        // Refund reserved coins back to user wallet
        wallet.balance += tx.amount;
        wallet.updatedAt = now;
      }
    }

    tx.status = decision;
    tx.adminNote = adminNote.trim() || (decision === 'approved' ? 'Approved by admin' : 'Rejected by admin');
    tx.updatedAt = now;
    this.persist();
    return tx;
  }

  public adminSettleMatch(matchId: string, result: PredictionPick): {
    match: SportMatch;
    settledCount: number;
  } {
    const match = this.state.matches.find((m) => m.id === matchId);
    if (!match) throw new Error('Match not found.');
    if (result === 'draw' && !match.odds.draw) {
      throw new Error('This match does not support a draw outcome.');
    }

    match.status = 'settled';
    match.result = result;
    const now = new Date().toISOString();
    let settledCount = 0;

    for (const pred of this.state.predictions) {
      if (pred.matchId === matchId && pred.status === 'pending') {
        settledCount += 1;
        const won = pred.pick === result;
        pred.status = won ? 'won' : 'lost';
        pred.actualPayout = won ? pred.potentialPayout : 0;
        if (won) {
          const wallet = this.state.wallets.find((w) => w.userId === pred.userId);
          if (wallet) {
            wallet.balance += pred.actualPayout;
            wallet.totalWon += pred.actualPayout;
            wallet.updatedAt = now;
          }
        }
      }
    }

    this.persist();
    return { match, settledCount };
  }
}

export const store = new DemoStore();
