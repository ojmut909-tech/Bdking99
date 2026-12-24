import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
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

export const DEFAULT_DEPOSIT_ACCOUNTS: DepositAccountConfig[] = [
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

export const DEFAULT_GAME_CONFIGS: GameConfig[] = [
  {
    id: 'aviator',
    name: 'Aviator Crash',
    category: 'Multiplier Crash',
    description: 'Watch the multiplier climb and cash out before the flight flies away.',
    minBet: 10,
    maxBet: 10000,
    maxMultiplier: '50x',
    enabled: true,
  },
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
    category: 'Spin Simulation',
    description: 'Balanced 12-segment lucky spin wheel with instant virtual multipliers.',
    minBet: 10,
    maxBet: 5000,
    maxMultiplier: '5x',
    enabled: true,
  },
  {
    id: 'dice',
    name: 'Golden Over / Under Dice',
    category: 'Probability Game',
    description: 'Adjustable target threshold from 10 to 90 with dynamic simulated multiplier.',
    minBet: 10,
    maxBet: 5000,
    maxMultiplier: '9.5x',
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
    id: 'cards',
    name: 'Royal Card Match',
    category: 'Table Simulation',
    description: 'Find matching royal card pairs within 6 flips for tiered virtual rewards.',
    minBet: 20,
    maxBet: 5000,
    maxMultiplier: '8x',
    enabled: true,
  },
  {
    id: 'plinko',
    name: 'Royal Plinko Pyramid',
    category: 'Physics Arcade',
    description: 'Drop balls down a 10-row peg pyramid with selectable risk buckets up to 29x.',
    minBet: 10,
    maxBet: 5000,
    maxMultiplier: '29x',
    enabled: true,
  },
  {
    id: 'dragon_tiger',
    name: 'Dragon Tiger Royale',
    category: 'Card Table',
    description: 'Fast card showdown between Dragon, Tiger, and Tie (9x).',
    minBet: 10,
    maxBet: 5000,
    maxMultiplier: '9x',
    enabled: true,
  },
];

export const DEFAULT_MATCHES: SportMatch[] = [
  {
    id: 'match-fb-101',
    sport: 'football',
    league: 'Premier League',
    homeTeam: 'Manchester Royals',
    awayTeam: 'North London FC',
    startTime: 'Live · 62\'',
    status: 'live',
    scoreText: '1 - 1',
    odds: { home: 2.15, draw: 3.1, away: 2.95 },
  },
  {
    id: 'match-fb-102',
    sport: 'football',
    league: 'Champions Cup',
    homeTeam: 'Madrid Blanco',
    awayTeam: 'Munich Reds',
    startTime: 'Today · 21:00',
    status: 'upcoming',
    scoreText: 'vs',
    odds: { home: 1.95, draw: 3.4, away: 3.3 },
  },
  {
    id: 'match-cr-201',
    sport: 'cricket',
    league: 'BD Premier T20',
    homeTeam: 'Dhaka Tigers XI',
    awayTeam: 'Chattogram Kings',
    startTime: 'Live · 14.3 Ov',
    status: 'live',
    scoreText: '132/4',
    odds: { home: 1.72, away: 2.08 },
  },
  {
    id: 'match-cr-202',
    sport: 'cricket',
    league: 'International T20',
    homeTeam: 'Sylhet Strikers',
    awayTeam: 'Khulna Warriors',
    startTime: 'Tomorrow · 19:00',
    status: 'upcoming',
    scoreText: 'vs',
    odds: { home: 1.88, away: 1.92 },
  },
];

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rand}`;
}

function makeShortUid(rawUid: string): string {
  const clean = rawUid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
  return `BK${clean || '100001'}`;
}

function makeReferralCode(rawUid: string): string {
  const clean = rawUid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
  return `KING${clean || '9901'}`;
}

const MEMBER_EMAIL_DOMAIN = 'members.bdking99.app';

function normalizePhone(raw: string): string {
  const withAscii = raw.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
  let cleaned = withAscii.replace(/[\s\-().]/g, '').trim();
  if (cleaned.startsWith('+880')) cleaned = `0${cleaned.slice(4)}`;
  else if (cleaned.startsWith('880') && cleaned.length >= 13) cleaned = `0${cleaned.slice(3)}`;
  return cleaned;
}

function phoneToInternalEmail(cleanPhone: string): string {
  return `${cleanPhone}@${MEMBER_EMAIL_DOMAIN}`;
}

function extractPhoneFromInternalEmail(email: string | null | undefined): string {
  if (!email) return '';
  const suffix = `@${MEMBER_EMAIL_DOMAIN}`;
  if (email.toLowerCase().endsWith(suffix)) {
    const prefix = email.slice(0, email.length - suffix.length);
    return /^[0-9]{8,20}$/.test(prefix) ? prefix : '';
  }
  return '';
}

function toUsernameLookupKey(raw: string): string {
  const clean = raw.trim().toLowerCase();
  if (/^[a-z0-9_]{2,32}$/.test(clean)) {
    return `u_${clean}`;
  }
  const bytes = new TextEncoder().encode(clean);
  let hex = '';
  for (const b of bytes) hex += b.toString(16).padStart(2, '0');
  return `uh_${hex.slice(0, 118)}`;
}

function requireCurrentUser(): FirebaseUser {
  const u = auth.currentUser;
  if (!u) throw new Error('অনুগ্রহ করে প্রথমে লগইন করুন।');
  return u;
}

function isBootstrappedAdminUser(u: FirebaseUser | null): boolean {
  return Boolean(u && u.emailVerified && u.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL);
}

function mapMatchDoc(id: string, data: Record<string, unknown>): SportMatch {
  return {
    id,
    sport: data.sport === 'cricket' ? 'cricket' : 'football',
    league: String(data.league || ''),
    homeTeam: String(data.homeTeam || ''),
    awayTeam: String(data.awayTeam || ''),
    startTime: String(data.startTime || ''),
    status:
      data.status === 'settled' || data.status === 'upcoming' ? data.status : 'live',
    scoreText: String(data.scoreText || ''),
    odds: {
      home: Number(data.oddsHome || 1.9),
      ...(typeof data.oddsDraw === 'number' ? { draw: data.oddsDraw } : {}),
      away: Number(data.oddsAway || 1.9),
    },
    ...(data.result === 'home' || data.result === 'draw' || data.result === 'away'
      ? { result: data.result }
      : {}),
  };
}

function mapTxDoc(id: string, data: Record<string, unknown>): DemoTransaction {
  return {
    id,
    userId: String(data.userId || ''),
    username: String(data.username || ''),
    userUid: String(data.userUid || ''),
    type:
      data.type === 'withdraw_demo' ||
      data.type === 'referral_bonus' ||
      data.type === 'admin_adjustment'
        ? data.type
        : 'deposit_demo',
    coinPackage: String(data.coinPackage || ''),
    amount: Number(data.amount || 0),
    channel: String(data.channel || ''),
    note: String(data.note || ''),
    status:
      data.status === 'approved' || data.status === 'rejected' ? data.status : 'pending',
    adminNote: String(data.adminNote || ''),
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

function mapWalletDoc(userId: string, data: Record<string, unknown>): WalletAccount {
  return {
    userId,
    balance: Number(data.balance || 0),
    totalDeposited: Number(data.totalDeposited || 0),
    totalWithdrawn: Number(data.totalWithdrawn || 0),
    totalWagered: Number(data.totalWagered || 0),
    totalWon: Number(data.totalWon || 0),
    updatedAt: tsToIso(data.updatedAt),
  };
}

function mapUserDoc(
  id: string,
  data: Record<string, unknown>,
  privateData?: Record<string, unknown> | null
): UserAccount {
  return {
    id,
    uid: String(data.uid || makeShortUid(id)),
    username: String(data.username || 'Player'),
    phone: privateData ? String(privateData.phone || '') : '',
    email: privateData ? String(privateData.email || '') : undefined,
    role: data.role === 'admin' ? 'admin' : 'user',
    referralCode: String(data.referralCode || makeReferralCode(id)),
    referredBy: typeof data.referredBy === 'string' ? data.referredBy : null,
    status: data.status === 'suspended' ? 'suspended' : 'active',
    createdAt: tsToIso(data.createdAt),
  };
}

// ---- Bootstrapping & Public Reads ----
const inFlightEnsure = new Map<string, Promise<{ user: UserAccount; wallet: WalletAccount }>>();
const ensuredAdminUids = new Set<string>();

export async function ensureUserProfileAndWallet(
  fbUser: FirebaseUser
): Promise<{ user: UserAccount; wallet: WalletAccount }> {
  const existing = inFlightEnsure.get(fbUser.uid);
  if (existing) return existing;

  const promise = ensureUserProfileAndWalletImpl(fbUser).finally(() => {
    inFlightEnsure.delete(fbUser.uid);
  });
  inFlightEnsure.set(fbUser.uid, promise);
  return promise;
}

async function ensureUserProfileAndWalletImpl(
  fbUser: FirebaseUser
): Promise<{ user: UserAccount; wallet: WalletAccount }> {
  const userPath = `users/${fbUser.uid}`;
  const privatePath = `users/${fbUser.uid}/private/info`;
  const walletPath = `wallets/${fbUser.uid}`;
  const adminRole = isBootstrappedAdminUser(fbUser);

  // Register bootstrapped admin doc once (avoiding concurrent setDoc updates that fail immutable createdAt rule)
  if (adminRole && !ensuredAdminUids.has(fbUser.uid)) {
    const adminPath = `admins/${fbUser.uid}`;
    let adminExists = false;
    try {
      const aSnap = await getDoc(doc(db, 'admins', fbUser.uid));
      adminExists = aSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, adminPath);
    }

    if (!adminExists) {
      try {
        await setDoc(doc(db, 'admins', fbUser.uid), {
          uid: fbUser.uid,
          email: (fbUser.email || BOOTSTRAPPED_ADMIN_EMAIL).toLowerCase().slice(0, 120),
          createdAt: serverTimestamp(),
        });
        adminExists = true;
      } catch (error) {
        // Re-check in case another tab/request created the doc simultaneously
        try {
          const retrySnap = await getDoc(doc(db, 'admins', fbUser.uid));
          if (retrySnap.exists()) {
            adminExists = true;
          } else {
            // Bootstrapped admin access still works via verified email in firestore.rules
            console.warn('Could not write admins marker doc; continuing via verified admin email:', error);
          }
        } catch {
          console.warn('Could not verify admins marker doc; continuing via verified admin email:', error);
        }
      }
    }
    if (adminExists) ensuredAdminUids.add(fbUser.uid);
  }

  let userData: Record<string, unknown> | null = null;
  try {
    const uSnap = await getDoc(doc(db, 'users', fbUser.uid));
    if (uSnap.exists()) userData = uSnap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!userData) {
    const safeName = (fbUser.displayName || fbUser.email?.split('@')[0] || 'Player')
      .trim()
      .slice(0, 40);
    const payload = {
      id: fbUser.uid,
      uid: makeShortUid(fbUser.uid),
      username: safeName.length >= 2 ? safeName : 'Player',
      role: adminRole ? 'admin' : 'user',
      referralCode: makeReferralCode(fbUser.uid),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', fbUser.uid), payload);
      userData = {
        ...payload,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }

  let privateData: Record<string, unknown> | null = null;
  try {
    const pSnap = await getDoc(doc(db, 'users', fbUser.uid, 'private', 'info'));
    if (pSnap.exists()) privateData = pSnap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  if (!privateData) {
    const derivedPhone = extractPhoneFromInternalEmail(fbUser.email);
    const pPayload = {
      ownerId: fbUser.uid,
      email: derivedPhone ? '' : (fbUser.email || '').slice(0, 160),
      phone: derivedPhone,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', fbUser.uid, 'private', 'info'), pPayload);
      privateData = { ...pPayload, updatedAt: new Date().toISOString() };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, privatePath);
    }
  }

  let walletData: Record<string, unknown> | null = null;
  try {
    const wSnap = await getDoc(doc(db, 'wallets', fbUser.uid));
    if (wSnap.exists()) walletData = wSnap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, walletPath);
  }

  if (!walletData) {
    const wPayload = {
      userId: fbUser.uid,
      balance: 0,
      totalDeposited: 0,
      totalWithdrawn: 0,
      totalWagered: 0,
      totalWon: 0,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'wallets', fbUser.uid), wPayload);
      walletData = { ...wPayload, updatedAt: new Date().toISOString() };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, walletPath);
    }
  }

  const mappedUser = mapUserDoc(fbUser.uid, userData ?? {}, privateData);
  return {
    user: adminRole ? { ...mappedUser, role: 'admin' } : mappedUser,
    wallet: mapWalletDoc(fbUser.uid, walletData ?? {}),
  };
}

// ---- Username + Phone + Password Member Auth ----
export function mapMemberAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error && 'code' in error ? String((error as { code: unknown }).code) : '';
  const msg = error instanceof Error ? error.message : String(error);

  if (code === 'auth/email-already-in-use' || msg.includes('email-already-in-use')) {
    return 'এই ফোন নাম্বার দিয়ে আগেই অ্যাকাউন্ট খোলা আছে। অনুগ্রহ করে Login করুন।';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    msg.includes('invalid-credential') ||
    msg.includes('wrong-password')
  ) {
    return 'ফোন নাম্বার বা পাসওয়ার্ড ভুল হয়েছে। আবার চেষ্টা করুন।';
  }
  if (code === 'auth/user-not-found' || msg.includes('user-not-found')) {
    return 'এই ফোন নাম্বার বা ইউজারনেমে কোনো অ্যাকাউন্ট পাওয়া যায়নি। নতুন হলে Sign Up করুন।';
  }
  if (code === 'auth/weak-password' || msg.includes('weak-password')) {
    return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
  }
  if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
    return 'Firebase Console-এ Email/Password লগইন এখনো চালু করা হয়নি (Authentication → Sign-in method → Email/Password Enable করুন)।';
  }
  if (code === 'auth/too-many-requests' || msg.includes('too-many-requests')) {
    return 'অনেকবার ভুল চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।';
  }
  if (code === 'auth/network-request-failed' || msg.includes('network-request-failed')) {
    return 'ইন্টারনেট সংযোগে সমস্যা হচ্ছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
  return msg || 'লগইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
}

export async function registerMemberFs(payload: {
  username: string;
  phone: string;
  password: string;
  referralCode?: string;
}): Promise<{ user: UserAccount; wallet: WalletAccount }> {
  const cleanUsername = payload.username.trim();
  if (cleanUsername.length < 3 || cleanUsername.length > 24) {
    throw new Error('ইউজারনেম ৩ থেকে ২৪ অক্ষরের মধ্যে হতে হবে।');
  }

  const cleanPhone = normalizePhone(payload.phone);
  if (!/^01[3-9][0-9]{8}$/.test(cleanPhone) && !/^[0-9]{8,15}$/.test(cleanPhone)) {
    throw new Error('সঠিক ১১ সংখ্যার মোবাইল নাম্বার দিন (যেমন 017XXXXXXXX)।');
  }

  if (payload.password.length < 6) {
    throw new Error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
  }

  const lookupKey = toUsernameLookupKey(cleanUsername);
  try {
    const existingLookup = await getDoc(doc(db, 'userLookups', lookupKey));
    if (existingLookup.exists()) {
      throw new Error('এই ইউজারনেমটি আগেই ব্যবহার করা হয়েছে। অন্য একটি ইউজারনেম দিন।');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('আগেই ব্যবহার')) throw err;
    console.warn('Lookup check skipped:', err);
  }

  const internalEmail = phoneToInternalEmail(cleanPhone);
  let credUser: FirebaseUser;
  try {
    const cred = await createUserWithEmailAndPassword(auth, internalEmail, payload.password);
    credUser = cred.user;
  } catch (error) {
    throw new Error(mapMemberAuthError(error));
  }

  const refClean = (payload.referralCode || '').trim().toUpperCase().slice(0, 24);
  const userPayload: Record<string, unknown> = {
    id: credUser.uid,
    uid: makeShortUid(credUser.uid),
    username: cleanUsername.slice(0, 40),
    role: 'user',
    referralCode: makeReferralCode(credUser.uid),
    ...(refClean ? { referredBy: refClean } : {}),
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', credUser.uid), userPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${credUser.uid}`);
  }

  const privPayload = {
    ownerId: credUser.uid,
    email: '',
    phone: cleanPhone,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', credUser.uid, 'private', 'info'), privPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${credUser.uid}/private/info`);
  }

  const walletPayload = {
    userId: credUser.uid,
    balance: 0,
    totalDeposited: 0,
    totalWithdrawn: 0,
    totalWagered: 0,
    totalWon: 0,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'wallets', credUser.uid), walletPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `wallets/${credUser.uid}`);
  }

  try {
    await setDoc(doc(db, 'userLookups', lookupKey), {
      lookupKey,
      userId: credUser.uid,
      phone: cleanPhone,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Could not save username lookup entry:', error);
  }

  const nowIso = new Date().toISOString();
  return {
    user: mapUserDoc(credUser.uid, { ...userPayload, createdAt: nowIso, updatedAt: nowIso }, privPayload),
    wallet: mapWalletDoc(credUser.uid, { ...walletPayload, updatedAt: nowIso }),
  };
}

export async function loginMemberFs(payload: {
  identifier: string;
  password: string;
}): Promise<{ user: UserAccount; wallet: WalletAccount }> {
  const rawId = payload.identifier.trim();
  if (!rawId) {
    throw new Error('আপনার ফোন নাম্বার বা ইউজারনেম দিন।');
  }
  if (!payload.password || payload.password.length < 6) {
    throw new Error('সঠিক পাসওয়ার্ড দিন (কমপক্ষে ৬ অক্ষর)।');
  }

  const maybePhone = normalizePhone(rawId);
  let targetPhone = '';
  if (/^01[3-9][0-9]{8}$/.test(maybePhone) || /^[0-9]{8,15}$/.test(maybePhone)) {
    targetPhone = maybePhone;
  } else {
    const lookupKey = toUsernameLookupKey(rawId);
    let snap;
    try {
      snap = await getDoc(doc(db, 'userLookups', lookupKey));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `userLookups/${lookupKey}`);
    }
    if (!snap.exists()) {
      throw new Error('এই ফোন নাম্বার বা ইউজারনেমে কোনো অ্যাকাউন্ট পাওয়া যায়নি। নতুন হলে Sign Up করুন।');
    }
    const foundPhone = String(snap.data().phone || '');
    if (!/^[0-9]{8,20}$/.test(foundPhone)) {
      throw new Error('এই অ্যাকাউন্টের ফোন নাম্বার পাওয়া যায়নি। ফোন নাম্বার দিয়ে লগইন করুন।');
    }
    targetPhone = foundPhone;
  }

  const internalEmail = phoneToInternalEmail(targetPhone);
  let credUser: FirebaseUser;
  try {
    const cred = await signInWithEmailAndPassword(auth, internalEmail, payload.password);
    credUser = cred.user;
  } catch (error) {
    throw new Error(mapMemberAuthError(error));
  }

  return ensureUserProfileAndWallet(credUser);
}

export async function getPublicCatalogFs(): Promise<{
  games: GameConfig[];
  matches: SportMatch[];
}> {
  let games: GameConfig[] = [];
  let matches: SportMatch[] = [];
  try {
    const gSnap = await getDocs(query(collection(db, 'games'), limit(50)));
    if (!gSnap.empty) {
      games = gSnap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id as GameId,
          name: String(v.name || d.id),
          category: String(v.category || ''),
          description: String(v.description || ''),
          minBet: Number(v.minBet || 10),
          maxBet: Number(v.maxBet || 5000),
          maxMultiplier: String(v.maxMultiplier || '10x'),
          enabled: Boolean(v.enabled),
        };
      });
    } else {
      games = DEFAULT_GAME_CONFIGS;
    }
  } catch (error) {
    console.warn('Fallback to default games:', error);
    games = DEFAULT_GAME_CONFIGS;
  }

  try {
    const mSnap = await getDocs(query(collection(db, 'matches'), limit(50)));
    if (!mSnap.empty) {
      matches = mSnap.docs.map((d) => mapMatchDoc(d.id, d.data()));
    } else {
      matches = DEFAULT_MATCHES;
    }
  } catch (error) {
    console.warn('Fallback to default matches:', error);
    matches = DEFAULT_MATCHES;
  }

  return { games, matches };
}

export async function getDepositAccountsFs(): Promise<DepositAccountConfig[]> {
  try {
    const snap = await getDocs(query(collection(db, 'depositAccounts'), limit(20)));
    if (snap.empty) return DEFAULT_DEPOSIT_ACCOUNTS;
    const byId = new Map<string, DepositAccountConfig>();
    for (const def of DEFAULT_DEPOSIT_ACCOUNTS) byId.set(def.id, { ...def });
    for (const d of snap.docs) {
      const v = d.data();
      const id = d.id as DepositMethodId;
      byId.set(id, {
        id,
        provider: v.provider === 'Bkash' ? 'Bkash' : 'Nagad',
        label: String(v.label || id),
        accountType: String(v.accountType || 'Personal'),
        accountNumber: String(v.accountNumber || ''),
        enabled: Boolean(v.enabled),
      });
    }
    return DEFAULT_DEPOSIT_ACCOUNTS.map((d) => byId.get(d.id) || d);
  } catch (error) {
    console.warn('Fallback to default deposit accounts:', error);
    return DEFAULT_DEPOSIT_ACCOUNTS;
  }
}

export function subscribeDepositAccountsFs(
  onUpdate: (accounts: DepositAccountConfig[]) => void
): Unsubscribe {
  const q = query(collection(db, 'depositAccounts'), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onUpdate(DEFAULT_DEPOSIT_ACCOUNTS);
        return;
      }
      const byId = new Map<string, DepositAccountConfig>();
      for (const def of DEFAULT_DEPOSIT_ACCOUNTS) byId.set(def.id, { ...def });
      for (const d of snap.docs) {
        const v = d.data();
        const id = d.id as DepositMethodId;
        byId.set(id, {
          id,
          provider: v.provider === 'Bkash' ? 'Bkash' : 'Nagad',
          label: String(v.label || id),
          accountType: String(v.accountType || 'Personal'),
          accountNumber: String(v.accountNumber || ''),
          enabled: Boolean(v.enabled),
        });
      }
      onUpdate(DEFAULT_DEPOSIT_ACCOUNTS.map((d) => byId.get(d.id) || d));
    },
    (error) => {
      console.error('Deposit accounts live listener error:', error);
    }
  );
}

// ---- Authenticated Member Dashboard ----
export async function getAccountDashboardFs(prefetched?: {
  user: UserAccount;
  wallet: WalletAccount;
}) {
  const fbUser = requireCurrentUser();
  const { user, wallet } = prefetched ?? (await ensureUserProfileAndWallet(fbUser));

  const [bwSnap, ghSnap, txSnap, prSnap, refSnap] = await Promise.all([
    getDocs(query(collection(db, 'boundWallets'), where('userId', '==', fbUser.uid), limit(20))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'boundWallets')
    ),
    getDocs(query(collection(db, 'gameHistory'), where('userId', '==', fbUser.uid), limit(50))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'gameHistory')
    ),
    getDocs(query(collection(db, 'transactions'), where('userId', '==', fbUser.uid), limit(50))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'transactions')
    ),
    getDocs(query(collection(db, 'predictions'), where('userId', '==', fbUser.uid), limit(50))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'predictions')
    ),
    getDocs(query(collection(db, 'referrals'), where('referrerId', '==', fbUser.uid), limit(50))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'referrals')
    ),
  ]);

  const boundWallets: BoundWallet[] = bwSnap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      userId: String(v.userId),
      provider: v.provider === 'Nagad' || v.provider === 'Rocket' ? v.provider : 'Bkash',
      accountNumber: String(v.accountNumber),
      createdAt: tsToIso(v.createdAt),
    };
  });

  const gameHistory: GameHistoryEntry[] = ghSnap.docs
    .map((d) => {
      const v = d.data();
      return {
        id: d.id,
        userId: String(v.userId),
        username: String(v.username),
        gameId: String(v.gameId) as GameId,
        gameName: String(v.gameName),
        betAmount: Number(v.betAmount),
        multiplier: Number(v.multiplier),
        payout: Number(v.payout),
        netResult: Number(v.netResult),
        outcomeSummary: String(v.outcomeSummary),
        isSimulation: true as const,
        createdAt: tsToIso(v.createdAt),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const transactions = txSnap.docs
    .map((d) => mapTxDoc(d.id, d.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const predictions: SportsPrediction[] = prSnap.docs
    .map((d) => {
      const v = d.data();
      const sport: SportsPrediction['sport'] = v.sport === 'cricket' ? 'cricket' : 'football';
      const pick: SportsPrediction['pick'] =
        v.pick === 'draw' ? 'draw' : v.pick === 'away' ? 'away' : 'home';
      const status: SportsPrediction['status'] =
        v.status === 'won' ? 'won' : v.status === 'lost' ? 'lost' : 'pending';
      return {
        id: d.id,
        userId: String(v.userId),
        username: String(v.username),
        matchId: String(v.matchId),
        matchLabel: String(v.matchLabel),
        sport,
        pick,
        pickLabel: String(v.pickLabel),
        odds: Number(v.odds),
        stake: Number(v.stake),
        potentialPayout: Number(v.potentialPayout),
        status,
        actualPayout: Number(v.actualPayout || 0),
        isSimulation: true as const,
        createdAt: tsToIso(v.createdAt),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const referrals: ReferralRecord[] = refSnap.docs
    .map((d) => {
      const v = d.data();
      return {
        id: d.id,
        referrerId: String(v.referrerId),
        referrerUsername: String(v.referrerUsername),
        referredUserId: String(v.referredUserId),
        referredUsername: String(v.referredUsername),
        bonusCoins: Number(v.bonusCoins || 0),
        status: 'credited' as const,
        createdAt: tsToIso(v.createdAt),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return { user, wallet, boundWallets, gameHistory, transactions, predictions, referrals };
}

// ---- Bound Wallets ----
export async function addBoundWalletFs(payload: {
  provider: EWalletProvider;
  accountNumber: string;
}): Promise<BoundWallet> {
  const fbUser = requireCurrentUser();
  const clean = normalizePhone(payload.accountNumber);
  if (!/^01[3-9][0-9]{8}$/.test(clean) && !/^\+?[0-9]{8,15}$/.test(clean)) {
    throw new Error('সঠিক ১১ সংখ্যার মোবাইল নাম্বার দিন (যেমন 017XXXXXXXX)।');
  }
  const id = makeId('bw');
  const docPath = `boundWallets/${id}`;
  try {
    await setDoc(doc(db, 'boundWallets', id), {
      id,
      userId: fbUser.uid,
      provider: payload.provider,
      accountNumber: clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
  return {
    id,
    userId: fbUser.uid,
    provider: payload.provider,
    accountNumber: clean,
    createdAt: new Date().toISOString(),
  };
}

export async function removeBoundWalletFs(walletId: string): Promise<void> {
  requireCurrentUser();
  const docPath = `boundWallets/${walletId}`;
  try {
    await deleteDoc(doc(db, 'boundWallets', walletId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ---- Member Wallet Helper ----
async function readWalletOrThrow(userId: string): Promise<WalletAccount> {
  const path = `wallets/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'wallets', userId));
    if (!snap.exists()) throw new Error('Wallet not found.');
    return mapWalletDoc(userId, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function saveWallet(wallet: WalletAccount): Promise<WalletAccount> {
  const path = `wallets/${wallet.userId}`;
  const safeBalance = Math.max(0, Math.min(10000000, Math.round(wallet.balance)));
  const updated: WalletAccount = {
    ...wallet,
    balance: safeBalance,
    totalDeposited: Math.max(0, Math.round(wallet.totalDeposited)),
    totalWithdrawn: Math.max(0, Math.round(wallet.totalWithdrawn)),
    totalWagered: Math.max(0, Math.round(wallet.totalWagered)),
    totalWon: Math.max(0, Math.round(wallet.totalWon)),
    updatedAt: new Date().toISOString(),
  };
  try {
    await updateDoc(doc(db, 'wallets', wallet.userId), {
      balance: updated.balance,
      totalDeposited: updated.totalDeposited,
      totalWithdrawn: updated.totalWithdrawn,
      totalWagered: updated.totalWagered,
      totalWon: updated.totalWon,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  return updated;
}

// ---- Deposits / Withdrawals / Bonus ----
export async function requestDepositFs(payload: {
  coinPackage: string;
  amount: number;
  channel: string;
  note: string;
}): Promise<{ transaction: DemoTransaction; wallet: WalletAccount }> {
  const fbUser = requireCurrentUser();
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const amount = Math.floor(Number(payload.amount));
  if (!Number.isInteger(amount) || amount < 50 || amount > 100000) {
    throw new Error('সর্বনিম্ন ডিপোজিট ৫০ টাকা (৫০ থেকে ১,০০,০০০ টাকা)।');
  }
  const id = makeId('tx');
  const nowIso = new Date().toISOString();
  const tx: DemoTransaction = {
    id,
    userId: user.id,
    username: user.username.slice(0, 40),
    userUid: user.uid.slice(0, 32),
    type: 'deposit_demo',
    coinPackage: (payload.coinPackage || `${amount} Virtual Coins`).slice(0, 100),
    amount,
    channel: (payload.channel || 'Bkash').slice(0, 80),
    note: (payload.note || '').slice(0, 240),
    status: 'pending',
    adminNote: '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  try {
    await setDoc(doc(db, 'transactions', id), {
      ...tx,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `transactions/${id}`);
  }
  return { transaction: tx, wallet };
}

export async function claimDailyBonusFs(): Promise<{
  transaction: DemoTransaction;
  wallet: WalletAccount;
}> {
  const fbUser = requireCurrentUser();
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const amount = 1000;
  const id = makeId('tx');
  const nowIso = new Date().toISOString();
  const tx: DemoTransaction = {
    id,
    userId: user.id,
    username: user.username.slice(0, 40),
    userUid: user.uid.slice(0, 32),
    type: 'deposit_demo',
    coinPackage: 'Instant Refill (1,000 Virtual Coins)',
    amount,
    channel: 'Instant Coin Refill',
    note: 'Simulated virtual coin top-up',
    status: 'approved',
    adminNote: 'Auto-approved virtual coin credit',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  const updatedWallet = await saveWallet({
    ...wallet,
    balance: wallet.balance + amount,
    totalDeposited: wallet.totalDeposited + amount,
  });
  try {
    await setDoc(doc(db, 'transactions', id), {
      ...tx,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `transactions/${id}`);
  }
  return { transaction: tx, wallet: updatedWallet };
}

export const TELEGRAM_CHANNEL_URL = 'https://t.me/bdking99channel';
export const TELEGRAM_BONUS_AMOUNT = 50;

export function getTelegramBonusTxId(userId: string): string {
  return `tg_bonus_${userId}`;
}

export async function claimTelegramBonusFs(
  telegramUsername = ''
): Promise<{ transaction: DemoTransaction; wallet: WalletAccount }> {
  const fbUser = requireCurrentUser();
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const txId = getTelegramBonusTxId(fbUser.uid);
  const txPath = `transactions/${txId}`;

  // Fast check to provide a friendly Bengali message if already claimed
  try {
    const existing = await getDoc(doc(db, 'transactions', txId));
    if (existing.exists()) {
      throw new Error('আপনি আগেই টেলিগ্রাম চ্যানেল জয়েন বোনাস (৳ ৫০) সংগ্রহ করেছেন!');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('আগেই')) throw err;
    const raw = err instanceof Error ? err.message : String(err);
    if (!raw.toLowerCase().includes('permission')) {
      handleFirestoreError(err, OperationType.GET, txPath);
    }
  }

  const cleanTg = telegramUsername.trim().replace(/^@+/, '').slice(0, 40);
  const nowIso = new Date().toISOString();
  const tx: DemoTransaction = {
    id: txId,
    userId: user.id,
    username: user.username.slice(0, 40),
    userUid: user.uid.slice(0, 32),
    type: 'deposit_demo',
    coinPackage: 'Telegram Channel Join Bonus (৳ 50)',
    amount: TELEGRAM_BONUS_AMOUNT,
    channel: 'Telegram Channel Bonus',
    note: cleanTg
      ? `Telegram: @${cleanTg} · ${TELEGRAM_CHANNEL_URL}`
      : `Joined channel: ${TELEGRAM_CHANNEL_URL}`,
    status: 'approved',
    adminNote: 'One-time Telegram channel join bonus',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  // Create the deterministic transaction doc FIRST so concurrent double-clicks cannot credit twice
  try {
    await setDoc(doc(db, 'transactions', txId), {
      ...tx,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    if (raw.toLowerCase().includes('permission') || raw.toLowerCase().includes('already exists')) {
      throw new Error('আপনি আগেই টেলিগ্রাম চ্যানেল জয়েন বোনাস (৳ ৫০) সংগ্রহ করেছেন!');
    }
    handleFirestoreError(error, OperationType.CREATE, txPath);
  }

  const updatedWallet = await saveWallet({
    ...wallet,
    balance: wallet.balance + TELEGRAM_BONUS_AMOUNT,
    totalDeposited: wallet.totalDeposited + TELEGRAM_BONUS_AMOUNT,
  });

  return { transaction: tx, wallet: updatedWallet };
}

export async function requestWithdrawFs(payload: {
  amount: number;
  channel: string;
  note: string;
}): Promise<{ transaction: DemoTransaction; wallet: WalletAccount }> {
  const fbUser = requireCurrentUser();
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const amount = Math.floor(Number(payload.amount));
  if (!Number.isInteger(amount) || amount < 200 || amount > 100000) {
    throw new Error('মিনিমাম উত্তোলন ২০০ টাকা (২০০ থেকে ১,০০,০০০ টাকা)।');
  }
  if (wallet.balance < amount) {
    throw new Error('পর্যাপ্ত ভার্চুয়াল ব্যালেন্স নেই।');
  }
  const id = makeId('tx');
  const nowIso = new Date().toISOString();
  const tx: DemoTransaction = {
    id,
    userId: user.id,
    username: user.username.slice(0, 40),
    userUid: user.uid.slice(0, 32),
    type: 'withdraw_demo',
    coinPackage: `${amount.toLocaleString()} Virtual Coins`,
    amount,
    channel: (payload.channel || 'E-wallet Virtual Transfer').slice(0, 80),
    note: (payload.note || '').slice(0, 240),
    status: 'pending',
    adminNote: '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  const updatedWallet = await saveWallet({
    ...wallet,
    balance: wallet.balance - amount,
  });
  try {
    await setDoc(doc(db, 'transactions', id), {
      ...tx,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `transactions/${id}`);
  }
  return { transaction: tx, wallet: updatedWallet };
}

// ---- Virtual Game Engine (Persisted to Firestore) ----
async function recordGameRound(
  user: UserAccount,
  wallet: WalletAccount,
  gameId: GameId,
  gameName: string,
  betAmount: number,
  multiplier: number,
  payout: number,
  outcomeSummary: string
): Promise<{ entry: GameHistoryEntry; wallet: WalletAccount }> {
  const safeBet = Math.max(1, Math.round(betAmount));
  const safePayout = Math.max(0, Math.round(payout));
  const entryId = makeId('gh');
  const entry: GameHistoryEntry = {
    id: entryId,
    userId: user.id,
    username: user.username.slice(0, 40),
    gameId,
    gameName: gameName.slice(0, 80),
    betAmount: safeBet,
    multiplier: Math.max(0, Math.min(10000, Number(multiplier.toFixed(2)))),
    payout: safePayout,
    netResult: safePayout - safeBet,
    outcomeSummary: outcomeSummary.slice(0, 200),
    isSimulation: true,
    createdAt: new Date().toISOString(),
  };

  const nextWallet = await saveWallet({
    ...wallet,
    balance: wallet.balance + safePayout,
    totalWon: wallet.totalWon + safePayout,
  });

  try {
    await setDoc(doc(db, 'gameHistory', entryId), {
      ...entry,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gameHistory/${entryId}`);
  }
  return { entry, wallet: nextWallet };
}

interface AviatorSession {
  id: string;
  userId: string;
  username: string;
  betAmount: number;
  variantName: string;
  startedAt: number;
  crashMultiplier: number;
  status: 'flying' | 'crashed' | 'cashed_out';
}

const aviatorSessions = new Map<string, AviatorSession>();

export async function startAviatorFs(betAmount: number, variantName = 'Aviator Crash') {
  const fbUser = requireCurrentUser();
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const bet = Math.floor(betAmount);
  if (!Number.isInteger(bet) || bet < 10 || bet > 100000) {
    throw new Error('বেটের পরিমাণ ১০ থেকে ১,০০,০০০ কয়েনের মধ্যে হতে হবে।');
  }
  if (wallet.balance < bet) {
    throw new Error('পর্যাপ্ত ভার্চুয়াল ব্যালেন্স নেই।');
  }
  const updatedWallet = await saveWallet({
    ...wallet,
    balance: wallet.balance - bet,
    totalWagered: wallet.totalWagered + bet,
  });
  // ~80% high-flight winning rounds (>= 1.85x up to 22.5x), ~20% early crashes (1.03x - 1.45x)
  const r = Math.random();
  let crash: number;
  if (r < 0.2) {
    crash = Number((1.03 + Math.random() * 0.42).toFixed(2));
  } else {
    const winRoll = Math.random();
    if (winRoll < 0.45) {
      crash = Number((1.85 + Math.random() * 2.15).toFixed(2));
    } else if (winRoll < 0.8) {
      crash = Number((4.0 + Math.random() * 4.5).toFixed(2));
    } else {
      crash = Number((8.5 + Math.random() * 14.0).toFixed(2));
    }
  }
  const sessionId = makeId('av');
  const startedAt = Date.now();
  aviatorSessions.set(sessionId, {
    id: sessionId,
    userId: user.id,
    username: user.username,
    betAmount: bet,
    variantName,
    startedAt,
    crashMultiplier: Math.max(1.03, crash),
    status: 'flying',
  });
  return { sessionId, startedAt, wallet: updatedWallet };
}

export async function tickAviatorFs(sessionId: string) {
  const fbUser = requireCurrentUser();
  const s = aviatorSessions.get(sessionId);
  if (!s || s.userId !== fbUser.uid) throw new Error('Aviator round not found.');
  const elapsedSec = (Date.now() - s.startedAt) / 1000;
  const currentMultiplier = Number(Math.pow(Math.E, 0.14 * elapsedSec).toFixed(2));
  if (s.status === 'flying' && currentMultiplier >= s.crashMultiplier) {
    s.status = 'crashed';
    const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
    const { entry, wallet: nextWallet } = await recordGameRound(
      user,
      wallet,
      'aviator',
      s.variantName,
      s.betAmount,
      0,
      0,
      `Crashed at ${s.crashMultiplier.toFixed(2)}x`
    );
    return {
      status: 'crashed' as const,
      currentMultiplier: s.crashMultiplier,
      crashMultiplier: s.crashMultiplier,
      payout: 0,
      wallet: nextWallet,
      entry,
    };
  }
  const wallet = await readWalletOrThrow(fbUser.uid);
  return {
    status: s.status === 'crashed' ? ('crashed' as const) : ('flying' as const),
    currentMultiplier: Math.min(currentMultiplier, s.crashMultiplier),
    ...(s.status === 'crashed' ? { crashMultiplier: s.crashMultiplier } : {}),
    payout: 0,
    wallet,
  };
}

export async function cashoutAviatorFs(sessionId: string) {
  const fbUser = requireCurrentUser();
  const s = aviatorSessions.get(sessionId);
  if (!s || s.userId !== fbUser.uid) throw new Error('Aviator round not found.');
  const elapsedSec = (Date.now() - s.startedAt) / 1000;
  const mult = Number(Math.pow(Math.E, 0.14 * elapsedSec).toFixed(2));
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  if (s.status !== 'flying' || mult >= s.crashMultiplier) {
    s.status = 'crashed';
    const { entry, wallet: nextWallet } = await recordGameRound(
      user,
      wallet,
      'aviator',
      s.variantName,
      s.betAmount,
      0,
      0,
      `Crashed at ${s.crashMultiplier.toFixed(2)}x`
    );
    return {
      status: 'crashed' as const,
      currentMultiplier: s.crashMultiplier,
      crashMultiplier: s.crashMultiplier,
      payout: 0,
      wallet: nextWallet,
      entry,
    };
  }
  s.status = 'cashed_out';
  const payout = Math.round(s.betAmount * mult);
  const { entry, wallet: nextWallet } = await recordGameRound(
    user,
    wallet,
    'aviator',
    s.variantName,
    s.betAmount,
    mult,
    payout,
    `Cashed out at ${mult.toFixed(2)}x`
  );
  return {
    status: 'cashed_out' as const,
    currentMultiplier: mult,
    crashMultiplier: s.crashMultiplier,
    payout,
    wallet: nextWallet,
    entry,
  };
}

// Instant games fallback (client simulation persisted to Firestore)
export async function playInstantGameFs(
  gameId: GameId,
  betAmount: number,
  _payload: Record<string, unknown> = {}
): Promise<{ entry: GameHistoryEntry; wallet: WalletAccount; details: Record<string, unknown> }> {
  const fbUser = requireCurrentUser();
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const bet = Math.floor(betAmount);
  if (!Number.isInteger(bet) || bet < 1 || bet > 100000) {
    throw new Error('Invalid virtual stake amount.');
  }
  if (wallet.balance < bet) throw new Error('Insufficient virtual coin balance.');
  const afterBet = await saveWallet({
    ...wallet,
    balance: wallet.balance - bet,
    totalWagered: wallet.totalWagered + bet,
  });
  const mults = [0, 0, 0.5, 1, 1.5, 2, 3];
  const multiplier = mults[Math.floor(Math.random() * mults.length)];
  const payout = Math.round(bet * multiplier);
  const { entry, wallet: nextWallet } = await recordGameRound(
    user,
    afterBet,
    gameId,
    gameId.replace(/_/g, ' ').toUpperCase(),
    bet,
    multiplier,
    payout,
    multiplier > 0 ? `Won ${multiplier}x` : 'No return this round'
  );
  return { entry, wallet: nextWallet, details: { multiplier, payout } };
}

interface MinesSession {
  id: string;
  userId: string;
  username: string;
  betAmount: number;
  mineCount: number;
  mines: number[];
  revealed: number[];
  status: 'active' | 'busted' | 'cashed_out';
}

const minesSessions = new Map<string, MinesSession>();

function calcMinesMultiplier(revealedCount: number, mineCount: number): number {
  if (revealedCount <= 0) return 1;
  let prob = 1;
  for (let i = 0; i < revealedCount; i += 1) {
    prob *= (25 - mineCount - i) / (25 - i);
  }
  return Math.max(1.05, Number((0.96 / prob).toFixed(2)));
}

export async function startMinesFs(betAmount: number, mineCountInput: number) {
  const fbUser = requireCurrentUser();
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const bet = Math.floor(betAmount);
  const mineCount = Math.max(1, Math.min(20, Math.floor(mineCountInput)));
  if (!Number.isInteger(bet) || bet < 10 || bet > 100000) {
    throw new Error('বেটের পরিমাণ ১০ থেকে ১,০০,০০০ কয়েনের মধ্যে হতে হবে।');
  }
  if (wallet.balance < bet) throw new Error('পর্যাপ্ত ভার্চুয়াল ব্যালেন্স নেই।');

  const updatedWallet = await saveWallet({
    ...wallet,
    balance: wallet.balance - bet,
    totalWagered: wallet.totalWagered + bet,
  });

  const pool = Array.from({ length: 25 }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const sessionId = makeId('mn');
  minesSessions.set(sessionId, {
    id: sessionId,
    userId: user.id,
    username: user.username,
    betAmount: bet,
    mineCount,
    mines: pool.slice(0, mineCount),
    revealed: [],
    status: 'active',
  });
  return { sessionId, mineCount, wallet: updatedWallet };
}

export async function revealMinesTileFs(sessionId: string, tileIndex: number) {
  const fbUser = requireCurrentUser();
  const s = minesSessions.get(sessionId);
  if (!s || s.userId !== fbUser.uid) throw new Error('Mines round not found.');
  if (s.status !== 'active') throw new Error('Mines round already ended.');
  if (!s.revealed.includes(tileIndex)) s.revealed.push(tileIndex);

  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  if (s.mines.includes(tileIndex)) {
    s.status = 'busted';
    const { entry, wallet: nextWallet } = await recordGameRound(
      user,
      wallet,
      'mines',
      'Emerald Vault Mines',
      s.betAmount,
      0,
      0,
      `Hit mine on tile #${tileIndex + 1}`
    );
    return {
      hitMine: true,
      revealed: [...s.revealed],
      mines: [...s.mines],
      multiplier: 0,
      status: 'busted' as const,
      payout: 0,
      wallet: nextWallet,
      entry,
    };
  }

  const multiplier = calcMinesMultiplier(s.revealed.length, s.mineCount);
  if (s.revealed.length >= 25 - s.mineCount) {
    s.status = 'cashed_out';
    const payout = Math.round(s.betAmount * multiplier);
    const { entry, wallet: nextWallet } = await recordGameRound(
      user,
      wallet,
      'mines',
      'Emerald Vault Mines',
      s.betAmount,
      multiplier,
      payout,
      `Cleared all safe tiles at ${multiplier.toFixed(2)}x`
    );
    return {
      hitMine: false,
      revealed: [...s.revealed],
      mines: [...s.mines],
      multiplier,
      status: 'cashed_out' as const,
      payout,
      wallet: nextWallet,
      entry,
    };
  }

  return {
    hitMine: false,
    revealed: [...s.revealed],
    multiplier,
    status: 'active' as const,
    payout: 0,
    wallet,
  };
}

export async function cashoutMinesFs(sessionId: string) {
  const fbUser = requireCurrentUser();
  const s = minesSessions.get(sessionId);
  if (!s || s.userId !== fbUser.uid) throw new Error('Mines round not found.');
  if (s.status !== 'active' || s.revealed.length === 0) {
    throw new Error('ক্যাশ আউট করার আগে অন্তত একটি টাইল খুলুন।');
  }
  s.status = 'cashed_out';
  const multiplier = calcMinesMultiplier(s.revealed.length, s.mineCount);
  const payout = Math.round(s.betAmount * multiplier);
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const { entry, wallet: nextWallet } = await recordGameRound(
    user,
    wallet,
    'mines',
    'Emerald Vault Mines',
    s.betAmount,
    multiplier,
    payout,
    `Cashed out ${s.revealed.length} gems at ${multiplier.toFixed(2)}x`
  );
  return {
    hitMine: false,
    revealed: [...s.revealed],
    mines: [...s.mines],
    multiplier,
    status: 'cashed_out' as const,
    payout,
    wallet: nextWallet,
    entry,
  };
}

interface CardsSession {
  id: string;
  userId: string;
  username: string;
  betAmount: number;
  deck: string[];
  matchedIndices: number[];
  attemptsUsed: number;
  maxAttempts: number;
  status: 'active' | 'won' | 'lost';
}

const cardsSessions = new Map<string, CardsSession>();

export async function startCardsFs(betAmount: number) {
  const fbUser = requireCurrentUser();
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const bet = Math.floor(betAmount);
  if (!Number.isInteger(bet) || bet < 10 || bet > 100000) {
    throw new Error('বেটের পরিমাণ ১০ থেকে ১,০০,০০০ কয়েনের মধ্যে হতে হবে।');
  }
  if (wallet.balance < bet) throw new Error('পর্যাপ্ত ভার্চুয়াল ব্যালেন্স নেই।');
  const updatedWallet = await saveWallet({
    ...wallet,
    balance: wallet.balance - bet,
    totalWagered: wallet.totalWagered + bet,
  });
  const base = ['A', 'K', 'Q', 'J', 'A', 'K', 'Q', 'J'];
  for (let i = base.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  const sessionId = makeId('cd');
  cardsSessions.set(sessionId, {
    id: sessionId,
    userId: user.id,
    username: user.username,
    betAmount: bet,
    deck: base,
    matchedIndices: [],
    attemptsUsed: 0,
    maxAttempts: 6,
    status: 'active',
  });
  return { sessionId, maxAttempts: 6, wallet: updatedWallet };
}

export async function matchCardsPairFs(
  sessionId: string,
  firstIndex: number,
  secondIndex: number
) {
  const fbUser = requireCurrentUser();
  const s = cardsSessions.get(sessionId);
  if (!s || s.userId !== fbUser.uid) throw new Error('Card round not found.');
  if (s.status !== 'active') throw new Error('Card round already ended.');
  const firstSymbol = s.deck[firstIndex] || 'A';
  const secondSymbol = s.deck[secondIndex] || 'K';
  s.attemptsUsed += 1;
  const matched = firstIndex !== secondIndex && firstSymbol === secondSymbol;
  if (matched) {
    if (!s.matchedIndices.includes(firstIndex)) s.matchedIndices.push(firstIndex);
    if (!s.matchedIndices.includes(secondIndex)) s.matchedIndices.push(secondIndex);
  }
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const allMatched = s.matchedIndices.length >= s.deck.length;
  if (allMatched) {
    s.status = 'won';
    const multiplier = s.attemptsUsed <= 4 ? 4 : 2.5;
    const payout = Math.round(s.betAmount * multiplier);
    const { entry, wallet: nextWallet } = await recordGameRound(
      user,
      wallet,
      'cards',
      'Royal Card Match',
      s.betAmount,
      multiplier,
      payout,
      `Matched all pairs in ${s.attemptsUsed} flips (${multiplier}x)`
    );
    return {
      firstSymbol,
      secondSymbol,
      matched,
      matchedIndices: [...s.matchedIndices],
      attemptsUsed: s.attemptsUsed,
      maxAttempts: s.maxAttempts,
      status: 'won' as const,
      multiplier,
      payout,
      wallet: nextWallet,
      entry,
    };
  }
  if (s.attemptsUsed >= s.maxAttempts) {
    s.status = 'lost';
    const { entry, wallet: nextWallet } = await recordGameRound(
      user,
      wallet,
      'cards',
      'Royal Card Match',
      s.betAmount,
      0,
      0,
      `Out of flips (${s.matchedIndices.length / 2}/4 pairs)`
    );
    return {
      firstSymbol,
      secondSymbol,
      matched,
      matchedIndices: [...s.matchedIndices],
      attemptsUsed: s.attemptsUsed,
      maxAttempts: s.maxAttempts,
      status: 'lost' as const,
      multiplier: 0,
      payout: 0,
      wallet: nextWallet,
      entry,
    };
  }
  return {
    firstSymbol,
    secondSymbol,
    matched,
    matchedIndices: [...s.matchedIndices],
    attemptsUsed: s.attemptsUsed,
    maxAttempts: s.maxAttempts,
    status: 'active' as const,
    multiplier: 0,
    payout: 0,
    wallet,
  };
}

// ---- Sports Predictions ----
export async function placePredictionFs(
  matchId: string,
  pick: PredictionPick,
  stakeInput: number
): Promise<{ prediction: SportsPrediction; wallet: WalletAccount }> {
  const fbUser = requireCurrentUser();
  const { user, wallet } = await ensureUserProfileAndWallet(fbUser);
  const { matches } = await getPublicCatalogFs();
  const match = matches.find((m) => m.id === matchId);
  if (!match) throw new Error('Match not found.');
  if (match.status === 'settled') throw new Error('This match is already settled.');
  const stake = Math.floor(stakeInput);
  if (!Number.isInteger(stake) || stake < 10 || stake > 10000) {
    throw new Error('Stake must be between 10 and 10,000 Virtual Coins.');
  }
  if (wallet.balance < stake) throw new Error('Insufficient Virtual Coin balance.');
  const odds =
    pick === 'home' ? match.odds.home : pick === 'draw' ? match.odds.draw || 3.0 : match.odds.away;
  const pickLabel =
    pick === 'home' ? match.homeTeam : pick === 'draw' ? 'Draw' : match.awayTeam;
  const id = makeId('pr');
  const nowIso = new Date().toISOString();
  const prediction: SportsPrediction = {
    id,
    userId: user.id,
    username: user.username.slice(0, 40),
    matchId: match.id,
    matchLabel: `${match.homeTeam} vs ${match.awayTeam}`.slice(0, 120),
    sport: match.sport,
    pick,
    pickLabel: pickLabel.slice(0, 80),
    odds,
    stake,
    potentialPayout: Math.round(stake * odds),
    status: 'pending',
    actualPayout: 0,
    isSimulation: true,
    createdAt: nowIso,
  };
  const nextWallet = await saveWallet({
    ...wallet,
    balance: wallet.balance - stake,
    totalWagered: wallet.totalWagered + stake,
  });
  try {
    await setDoc(doc(db, 'predictions', id), {
      ...prediction,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `predictions/${id}`);
  }
  return { prediction, wallet: nextWallet };
}

export async function simulatePredictionResultFs(
  predictionId: string
): Promise<{ prediction: SportsPrediction; wallet: WalletAccount }> {
  const fbUser = requireCurrentUser();
  const snap = await getDoc(doc(db, 'predictions', predictionId));
  if (!snap.exists()) throw new Error('Prediction not found.');
  const v = snap.data();
  if (v.userId !== fbUser.uid) throw new Error('Unauthorized.');
  if (v.status !== 'pending') throw new Error('Prediction already settled.');
  const won = Math.random() < 0.45;
  const actualPayout = won ? Number(v.potentialPayout || 0) : 0;
  const status = won ? 'won' : 'lost';
  try {
    await updateDoc(doc(db, 'predictions', predictionId), {
      status,
      actualPayout,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `predictions/${predictionId}`);
  }
  const wallet = await readWalletOrThrow(fbUser.uid);
  const nextWallet = won
    ? await saveWallet({
        ...wallet,
        balance: wallet.balance + actualPayout,
        totalWon: wallet.totalWon + actualPayout,
      })
    : wallet;
  return {
    prediction: {
      id: predictionId,
      userId: String(v.userId),
      username: String(v.username),
      matchId: String(v.matchId),
      matchLabel: String(v.matchLabel),
      sport: v.sport === 'cricket' ? 'cricket' : 'football',
      pick: v.pick === 'draw' || v.pick === 'away' ? v.pick : 'home',
      pickLabel: String(v.pickLabel),
      odds: Number(v.odds),
      stake: Number(v.stake),
      potentialPayout: Number(v.potentialPayout),
      status,
      actualPayout,
      isSimulation: true,
      createdAt: tsToIso(v.createdAt),
    },
    wallet: nextWallet,
  };
}

// ---- Admin Functions (Protected by firestore.rules isAdmin()) ----
async function seedDefaultsIfEmptyAsAdmin(): Promise<void> {
  const [dSnap, gSnap, mSnap] = await Promise.all([
    getDocs(query(collection(db, 'depositAccounts'), limit(5))),
    getDocs(query(collection(db, 'games'), limit(5))),
    getDocs(query(collection(db, 'matches'), limit(5))),
  ]);
  const tasks: Promise<unknown>[] = [];
  if (dSnap.empty) {
    for (const acc of DEFAULT_DEPOSIT_ACCOUNTS) {
      tasks.push(
        setDoc(doc(db, 'depositAccounts', acc.id), {
          ...acc,
          updatedAt: serverTimestamp(),
        })
      );
    }
  }
  if (gSnap.empty) {
    for (const g of DEFAULT_GAME_CONFIGS) {
      tasks.push(
        setDoc(doc(db, 'games', g.id), {
          ...g,
          updatedAt: serverTimestamp(),
        })
      );
    }
  }
  if (mSnap.empty) {
    for (const m of DEFAULT_MATCHES) {
      tasks.push(
        setDoc(doc(db, 'matches', m.id), {
          id: m.id,
          sport: m.sport,
          league: m.league,
          homeTeam: m.homeTeam,
          awayTeam: m.awayTeam,
          startTime: m.startTime,
          status: m.status,
          scoreText: m.scoreText,
          oddsHome: m.odds.home,
          ...(m.odds.draw !== undefined ? { oddsDraw: m.odds.draw } : {}),
          oddsAway: m.odds.away,
          updatedAt: serverTimestamp(),
        })
      );
    }
  }
  if (tasks.length > 0) await Promise.all(tasks);
}

export async function getAdminOverviewFs(): Promise<{
  stats: AdminDashboardStats;
  users: AdminUserRow[];
  games: GameConfig[];
  transactions: DemoTransaction[];
  referrals: ReferralRecord[];
  matches: SportMatch[];
  depositAccounts: DepositAccountConfig[];
}> {
  requireCurrentUser();
  try {
    await seedDefaultsIfEmptyAsAdmin();
  } catch (e) {
    console.warn('Admin default seeding skipped:', e);
  }

  const [uSnap, wSnap, gSnap, txSnap, refSnap, mSnap, dSnap] = await Promise.all([
    getDocs(query(collection(db, 'users'), limit(100))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'users')
    ),
    getDocs(query(collection(db, 'wallets'), limit(100))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'wallets')
    ),
    getDocs(query(collection(db, 'games'), limit(50))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'games')
    ),
    getDocs(query(collection(db, 'transactions'), limit(100))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'transactions')
    ),
    getDocs(query(collection(db, 'referrals'), limit(100))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'referrals')
    ),
    getDocs(query(collection(db, 'matches'), limit(50))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'matches')
    ),
    getDocs(query(collection(db, 'depositAccounts'), limit(20))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'depositAccounts')
    ),
  ]);

  const walletMap = new Map<string, WalletAccount>();
  for (const d of wSnap.docs) walletMap.set(d.id, mapWalletDoc(d.id, d.data()));

  const users: AdminUserRow[] = await Promise.all(
    uSnap.docs.map(async (d) => {
      let priv: Record<string, unknown> | null = null;
      try {
        const pSnap = await getDoc(doc(db, 'users', d.id, 'private', 'info'));
        if (pSnap.exists()) priv = pSnap.data() as Record<string, unknown>;
      } catch {
        priv = null;
      }
      const user = mapUserDoc(d.id, d.data(), priv);
      const wallet =
        walletMap.get(d.id) || {
          userId: d.id,
          balance: 0,
          totalDeposited: 0,
          totalWithdrawn: 0,
          totalWagered: 0,
          totalWon: 0,
          updatedAt: new Date().toISOString(),
        };
      return { user, wallet };
    })
  );

  const transactions = txSnap.docs
    .map((d) => mapTxDoc(d.id, d.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const games: GameConfig[] = gSnap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id as GameId,
      name: String(v.name || d.id),
      category: String(v.category || ''),
      description: String(v.description || ''),
      minBet: Number(v.minBet || 10),
      maxBet: Number(v.maxBet || 5000),
      maxMultiplier: String(v.maxMultiplier || '10x'),
      enabled: Boolean(v.enabled),
    };
  });

  const matches = mSnap.docs.map((d) => mapMatchDoc(d.id, d.data()));
  const referrals: ReferralRecord[] = refSnap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      referrerId: String(v.referrerId),
      referrerUsername: String(v.referrerUsername),
      referredUserId: String(v.referredUserId),
      referredUsername: String(v.referredUsername),
      bonusCoins: Number(v.bonusCoins || 0),
      status: 'credited',
      createdAt: tsToIso(v.createdAt),
    };
  });

  const byId = new Map<string, DepositAccountConfig>();
  for (const def of DEFAULT_DEPOSIT_ACCOUNTS) byId.set(def.id, { ...def });
  for (const d of dSnap.docs) {
    const v = d.data();
    const id = d.id as DepositMethodId;
    byId.set(id, {
      id,
      provider: v.provider === 'Bkash' ? 'Bkash' : 'Nagad',
      label: String(v.label || id),
      accountType: String(v.accountType || 'Personal'),
      accountNumber: String(v.accountNumber || ''),
      enabled: Boolean(v.enabled),
    });
  }
  const depositAccounts = DEFAULT_DEPOSIT_ACCOUNTS.map((d) => byId.get(d.id) || d);

  const stats: AdminDashboardStats = {
    totalUsers: users.length,
    activeUsers: users.filter((u) => u.user.status === 'active').length,
    totalCoinsInCirculation: users.reduce((s, u) => s + u.wallet.balance, 0),
    totalGamesPlayed: 0,
    totalPredictions: 0,
    pendingDeposits: transactions.filter((t) => t.type === 'deposit_demo' && t.status === 'pending')
      .length,
    pendingWithdrawals: transactions.filter(
      (t) => t.type === 'withdraw_demo' && t.status === 'pending'
    ).length,
    totalReferralBonuses: referrals.reduce((s, r) => s + r.bonusCoins, 0),
  };

  return { stats, users, games, transactions, referrals, matches, depositAccounts };
}

export async function getAdminUserDetailFs(userId: string): Promise<AdminUserDetail> {
  requireCurrentUser();
  const [uSnap, pSnap, wSnap, bwSnap, txSnap, ghSnap, prSnap, refSnap] = await Promise.all([
    getDoc(doc(db, 'users', userId)),
    getDoc(doc(db, 'users', userId, 'private', 'info')),
    getDoc(doc(db, 'wallets', userId)),
    getDocs(query(collection(db, 'boundWallets'), where('userId', '==', userId), limit(20))),
    getDocs(query(collection(db, 'transactions'), where('userId', '==', userId), limit(50))),
    getDocs(query(collection(db, 'gameHistory'), where('userId', '==', userId), limit(50))),
    getDocs(query(collection(db, 'predictions'), where('userId', '==', userId), limit(50))),
    getDocs(query(collection(db, 'referrals'), where('referrerId', '==', userId), limit(50))),
  ]);
  if (!uSnap.exists()) throw new Error('User not found.');
  const user = mapUserDoc(userId, uSnap.data(), pSnap.exists() ? pSnap.data() : null);
  const wallet = wSnap.exists()
    ? mapWalletDoc(userId, wSnap.data())
    : {
        userId,
        balance: 0,
        totalDeposited: 0,
        totalWithdrawn: 0,
        totalWagered: 0,
        totalWon: 0,
        updatedAt: new Date().toISOString(),
      };
  return {
    user,
    wallet,
    boundWallets: bwSnap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        userId: String(v.userId),
        provider: v.provider === 'Nagad' || v.provider === 'Rocket' ? v.provider : 'Bkash',
        accountNumber: String(v.accountNumber),
        createdAt: tsToIso(v.createdAt),
      };
    }),
    transactions: txSnap.docs
      .map((d) => mapTxDoc(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    gameHistory: ghSnap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        userId: String(v.userId),
        username: String(v.username),
        gameId: String(v.gameId) as GameId,
        gameName: String(v.gameName),
        betAmount: Number(v.betAmount),
        multiplier: Number(v.multiplier),
        payout: Number(v.payout),
        netResult: Number(v.netResult),
        outcomeSummary: String(v.outcomeSummary),
        isSimulation: true as const,
        createdAt: tsToIso(v.createdAt),
      };
    }),
    predictions: prSnap.docs.map((d) => {
      const v = d.data();
      const sport: SportsPrediction['sport'] = v.sport === 'cricket' ? 'cricket' : 'football';
      const pick: SportsPrediction['pick'] =
        v.pick === 'draw' ? 'draw' : v.pick === 'away' ? 'away' : 'home';
      const status: SportsPrediction['status'] =
        v.status === 'won' ? 'won' : v.status === 'lost' ? 'lost' : 'pending';
      return {
        id: d.id,
        userId: String(v.userId),
        username: String(v.username),
        matchId: String(v.matchId),
        matchLabel: String(v.matchLabel),
        sport,
        pick,
        pickLabel: String(v.pickLabel),
        odds: Number(v.odds),
        stake: Number(v.stake),
        potentialPayout: Number(v.potentialPayout),
        status,
        actualPayout: Number(v.actualPayout || 0),
        isSimulation: true as const,
        createdAt: tsToIso(v.createdAt),
      };
    }),
    referrals: refSnap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        referrerId: String(v.referrerId),
        referrerUsername: String(v.referrerUsername),
        referredUserId: String(v.referredUserId),
        referredUsername: String(v.referredUsername),
        bonusCoins: Number(v.bonusCoins || 0),
        status: 'credited' as const,
        createdAt: tsToIso(v.createdAt),
      };
    }),
  };
}

export async function adminUpdateDepositAccountFs(payload: {
  id: DepositMethodId;
  accountNumber?: string;
  accountType?: string;
  enabled?: boolean;
}): Promise<DepositAccountConfig[]> {
  requireCurrentUser();
  const base = DEFAULT_DEPOSIT_ACCOUNTS.find((a) => a.id === payload.id);
  if (!base) throw new Error('পেমেন্ট মাধ্যম পাওয়া যায়নি।');
  const cleanNum = normalizePhone(payload.accountNumber ?? base.accountNumber);
  if (!/^01[3-9][0-9]{8}$/.test(cleanNum) && !/^[0-9]{8,20}$/.test(cleanNum)) {
    throw new Error('সঠিক ১১ সংখ্যার বিকাশ/নগদ নাম্বার দিন (যেমন 017XXXXXXXX)।');
  }
  const path = `depositAccounts/${payload.id}`;
  try {
    await setDoc(doc(db, 'depositAccounts', payload.id), {
      id: payload.id,
      provider: base.provider,
      label: base.label,
      accountType: (payload.accountType || base.accountType).trim().slice(0, 60),
      accountNumber: cleanNum,
      enabled: typeof payload.enabled === 'boolean' ? payload.enabled : base.enabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return getDepositAccountsFs();
}

export async function adminUpdateUserStatusFs(
  userId: string,
  status: 'active' | 'suspended'
): Promise<void> {
  requireCurrentUser();
  try {
    await updateDoc(doc(db, 'users', userId), { status, updatedAt: serverTimestamp() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function adminAdjustUserCoinsFs(
  userId: string,
  delta: number,
  reason: string
): Promise<WalletAccount> {
  requireCurrentUser();
  const wallet = await readWalletOrThrow(userId);
  const uSnap = await getDoc(doc(db, 'users', userId));
  const uData = uSnap.data() || {};
  const nextWallet = await saveWallet({ ...wallet, balance: wallet.balance + delta });
  const txId = makeId('tx');
  await setDoc(doc(db, 'transactions', txId), {
    id: txId,
    userId,
    username: String(uData.username || 'Member').slice(0, 40),
    userUid: String(uData.uid || makeShortUid(userId)).slice(0, 32),
    type: 'admin_adjustment',
    coinPackage: `${delta >= 0 ? '+' : ''}${delta} Coins`,
    amount: Math.max(1, Math.abs(Math.round(delta))),
    channel: 'Admin Console',
    note: (reason || 'Admin balance update').slice(0, 240),
    status: 'approved',
    adminNote: (reason || 'Admin adjustment').slice(0, 240),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return nextWallet;
}

export async function adminSetUserBalanceFs(
  userId: string,
  targetBalance: number,
  reason: string
): Promise<WalletAccount> {
  const wallet = await readWalletOrThrow(userId);
  const delta = Math.round(targetBalance) - wallet.balance;
  if (delta === 0) return wallet;
  return adminAdjustUserCoinsFs(userId, delta, reason);
}

export async function adminUpdateGameFs(
  gameId: GameId,
  updates: Partial<Pick<GameConfig, 'enabled' | 'minBet' | 'maxBet'>>
): Promise<void> {
  requireCurrentUser();
  const snap = await getDoc(doc(db, 'games', gameId));
  const base = DEFAULT_GAME_CONFIGS.find((g) => g.id === gameId);
  const curr = snap.exists() ? snap.data() : base;
  if (!curr) throw new Error('Game not found.');
  await setDoc(doc(db, 'games', gameId), {
    id: gameId,
    name: String(curr.name || gameId),
    category: String(curr.category || 'Game'),
    description: String(curr.description || ''),
    minBet: updates.minBet ?? Number(curr.minBet || 10),
    maxBet: updates.maxBet ?? Number(curr.maxBet || 5000),
    maxMultiplier: String(curr.maxMultiplier || '10x'),
    enabled: typeof updates.enabled === 'boolean' ? updates.enabled : Boolean(curr.enabled),
    updatedAt: serverTimestamp(),
  });
}

export async function adminReviewTransactionFs(
  txId: string,
  decision: 'approved' | 'rejected',
  adminNote: string
): Promise<void> {
  requireCurrentUser();
  const snap = await getDoc(doc(db, 'transactions', txId));
  if (!snap.exists()) throw new Error('Transaction not found.');
  const tx = mapTxDoc(txId, snap.data());
  if (tx.status !== 'pending') throw new Error('Already processed.');

  await updateDoc(doc(db, 'transactions', txId), {
    status: decision,
    adminNote: (adminNote || '').slice(0, 240),
    updatedAt: serverTimestamp(),
  });

  const wallet = await readWalletOrThrow(tx.userId);
  if (tx.type === 'deposit_demo' && decision === 'approved') {
    await saveWallet({
      ...wallet,
      balance: wallet.balance + tx.amount,
      totalDeposited: wallet.totalDeposited + tx.amount,
    });
  } else if (tx.type === 'withdraw_demo' && decision === 'approved') {
    await saveWallet({
      ...wallet,
      totalWithdrawn: wallet.totalWithdrawn + tx.amount,
    });
  } else if (tx.type === 'withdraw_demo' && decision === 'rejected') {
    await saveWallet({
      ...wallet,
      balance: wallet.balance + tx.amount,
    });
  }
}

export async function adminSettleMatchFs(
  matchId: string,
  result: PredictionPick
): Promise<number> {
  requireCurrentUser();
  await updateDoc(doc(db, 'matches', matchId), {
    status: 'settled',
    result,
    updatedAt: serverTimestamp(),
  });
  const prSnap = await getDocs(
    query(collection(db, 'predictions'), where('matchId', '==', matchId), limit(100))
  );
  let settledCount = 0;
  for (const d of prSnap.docs) {
    const v = d.data();
    if (v.status !== 'pending') continue;
    const won = v.pick === result;
    const actualPayout = won ? Number(v.potentialPayout || 0) : 0;
    await updateDoc(doc(db, 'predictions', d.id), {
      status: won ? 'won' : 'lost',
      actualPayout,
      updatedAt: serverTimestamp(),
    });
    if (won) {
      const w = await readWalletOrThrow(String(v.userId));
      await saveWallet({
        ...w,
        balance: w.balance + actualPayout,
        totalWon: w.totalWon + actualPayout,
      });
    }
    settledCount += 1;
  }
  return settledCount;
}

export async function adminRemoveBoundWalletFs(walletId: string): Promise<void> {
  requireCurrentUser();
  try {
    await deleteDoc(doc(db, 'boundWallets', walletId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `boundWallets/${walletId}`);
  }
}
