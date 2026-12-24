import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { store } from './server/store.ts';
import type { DepositMethodId, EWalletProvider, GameId, PredictionPick } from './src/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

function resolveSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  const secretDir = path.resolve(process.cwd(), '.data');
  const secretFile = path.join(secretDir, '.session-secret');
  try {
    if (fs.existsSync(secretFile)) {
      const existing = fs.readFileSync(secretFile, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    fs.mkdirSync(secretDir, { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = resolveSessionSecret();

interface TokenPayload {
  userId: string;
  role: 'user' | 'admin';
  exp: number;
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function signToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.userId || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const user = store.getUserById(payload.userId);
  if (!user || user.status === 'suspended') {
    res.status(401).json({ error: 'Account is unavailable or suspended.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    const user = store.getUserById(req.auth!.userId);
    if (!user || user.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
}

function safeError(err: unknown): string {
  return err instanceof Error ? err.message : 'Unexpected server error.';
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Public health & initial config
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: 'simulation' });
  });

  app.get('/api/public/catalog', (_req, res) => {
    res.json({
      games: store.getGameConfigs(),
      matches: store.getMatches(),
    });
  });

  app.get('/api/deposit/accounts', (_req, res) => {
    res.json({ accounts: store.getDepositAccounts() });
  });

  // Auth routes
  app.post('/api/auth/register', (req, res) => {
    try {
      const { username, phone, password, referralCode } = req.body || {};
      const { user, wallet } = store.registerUser({
        username: String(username || ''),
        phone: String(phone || ''),
        password: String(password || ''),
        referralCodeUsed: typeof referralCode === 'string' ? referralCode : undefined,
      });
      const token = signToken({
        userId: user.id,
        role: user.role,
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      });
      res.status(201).json({ token, user, wallet });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const { identifier, password } = req.body || {};
      const { user, wallet } = store.authenticateUser(String(identifier || ''), String(password || ''));
      const token = signToken({
        userId: user.id,
        role: user.role,
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      });
      res.json({ token, user, wallet });
    } catch (err) {
      res.status(401).json({ error: safeError(err) });
    }
  });

  // Admin status & first-run claim or env passcode verification
  app.get('/api/auth/admin-status', (_req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    res.json({
      envConfigured: envPasscode.length > 0,
      claimed: store.hasClaimedAdmin(),
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    try {
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      if (envPasscode.length > 0) {
        res.status(403).json({ error: 'Admin access is managed by environment secret.' });
        return;
      }
      if (store.hasClaimedAdmin()) {
        res.status(409).json({ error: 'Admin access has already been claimed.' });
        return;
      }
      const { username, email, password } = req.body || {};
      const { user, wallet } = store.registerUser({
        username: String(username || 'BDKING_Admin'),
        email: String(email || 'admin@bdking99.demo'),
        password: String(password || ''),
        role: 'admin',
      });
      const token = signToken({
        userId: user.id,
        role: 'admin',
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      });
      res.status(201).json({ token, user, wallet });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/auth/admin-login', (req, res) => {
    try {
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      const { identifier, password } = req.body || {};
      const supplied = String(password || '');

      if (envPasscode.length > 0) {
        const a = Buffer.from(supplied);
        const b = Buffer.from(envPasscode);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          res.status(401).json({ error: 'Invalid admin passcode.' });
          return;
        }
        const adminUser = store.getOrCreateEnvAdminAccount(envPasscode);
        const wallet = store.getWalletByUserId(adminUser.id);
        const token = signToken({
          userId: adminUser.id,
          role: 'admin',
          exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
        });
        res.json({ token, user: adminUser, wallet });
        return;
      }

      const { user, wallet } = store.authenticateUser(String(identifier || ''), supplied);
      if (user.role !== 'admin') {
        res.status(403).json({ error: 'This account does not have administrator privileges.' });
        return;
      }
      const token = signToken({
        userId: user.id,
        role: 'admin',
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      });
      res.json({ token, user, wallet });
    } catch (err) {
      res.status(401).json({ error: safeError(err) });
    }
  });

  // User dashboard & profile data
  app.get('/api/account/me', requireAuth, (req: AuthedRequest, res) => {
    try {
      const data = store.getUserDashboardData(req.auth!.userId);
      res.json(data);
    } catch (err) {
      res.status(404).json({ error: safeError(err) });
    }
  });

  // Casino game endpoints
  app.post('/api/games/play', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { gameId, betAmount, payload } = req.body || {};
      if (
        ![
          'slots',
          'wheel',
          'dice',
          'lucky_number',
          'super_ace',
          'fortune_gems',
          'mega_fishing',
          'plinko',
          'money_coming',
          'dragon_tiger',
          'video_slot',
        ].includes(String(gameId))
      ) {
        res.status(400).json({ error: 'Unsupported instant game ID.' });
        return;
      }
      const result = store.playInstantGame(
        req.auth!.userId,
        gameId as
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
        Number(betAmount),
        typeof payload === 'object' && payload !== null ? payload : {}
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/games/aviator/start', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { betAmount, variantName, pairedSessionId } = req.body || {};
      const result = store.startAviatorGame(
        req.auth!.userId,
        Number(betAmount),
        typeof variantName === 'string' ? variantName : undefined,
        typeof pairedSessionId === 'string' ? pairedSessionId : undefined
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/games/aviator/tick', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { sessionId } = req.body || {};
      const result = store.tickAviatorGame(req.auth!.userId, String(sessionId || ''));
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/games/aviator/cashout', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { sessionId } = req.body || {};
      const result = store.cashoutAviatorGame(req.auth!.userId, String(sessionId || ''));
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/games/mines/start', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { betAmount, mineCount } = req.body || {};
      const result = store.startMinesGame(req.auth!.userId, Number(betAmount), Number(mineCount));
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/games/mines/reveal', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { sessionId, tileIndex } = req.body || {};
      const result = store.revealMinesTile(req.auth!.userId, String(sessionId || ''), Number(tileIndex));
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/games/mines/cashout', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { sessionId } = req.body || {};
      const result = store.cashoutMinesGame(req.auth!.userId, String(sessionId || ''));
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/games/cards/start', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { betAmount } = req.body || {};
      const result = store.startCardsGame(req.auth!.userId, Number(betAmount));
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/games/cards/match', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { sessionId, firstIndex, secondIndex } = req.body || {};
      const result = store.matchCardsPair(
        req.auth!.userId,
        String(sessionId || ''),
        Number(firstIndex),
        Number(secondIndex)
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  // Sports demo endpoints
  app.post('/api/sports/predict', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { matchId, pick, stake } = req.body || {};
      if (!['home', 'draw', 'away'].includes(String(pick))) {
        res.status(400).json({ error: 'Invalid pick selection.' });
        return;
      }
      const result = store.placePrediction(
        req.auth!.userId,
        String(matchId || ''),
        pick as PredictionPick,
        Number(stake)
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/sports/simulate-result', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { predictionId } = req.body || {};
      const result = store.simulatePredictionSettlement(req.auth!.userId, String(predictionId || ''));
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  // Demo Deposit & Withdrawal endpoints
  app.post('/api/transactions/deposit', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { coinPackage, amount, channel, note } = req.body || {};
      const result = store.createDepositRequest(
        req.auth!.userId,
        String(coinPackage || ''),
        Number(amount),
        String(channel || ''),
        String(note || '')
      );
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/transactions/daily-bonus', requireAuth, (req: AuthedRequest, res) => {
    try {
      const result = store.claimDailyDemoBonus(req.auth!.userId);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/transactions/withdraw', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { amount, channel, note } = req.body || {};
      const result = store.createWithdrawRequest(
        req.auth!.userId,
        Number(amount),
        String(channel || ''),
        String(note || '')
      );
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/wallets/bound', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { provider, accountNumber } = req.body || {};
      const wallet = store.addBoundWallet(
        req.auth!.userId,
        String(provider || '') as EWalletProvider,
        String(accountNumber || '')
      );
      res.status(201).json({ boundWallet: wallet });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.delete('/api/wallets/bound/:walletId', requireAuth, (req: AuthedRequest, res) => {
    try {
      store.removeBoundWallet(req.auth!.userId, String(req.params.walletId));
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  // Admin Console endpoints
  app.get('/api/admin/overview', requireAdmin, (_req: AuthedRequest, res) => {
    try {
      res.json(store.getAdminOverview());
    } catch (err) {
      res.status(500).json({ error: safeError(err) });
    }
  });

  app.get('/api/admin/users/:userId/detail', requireAdmin, (req: AuthedRequest, res) => {
    try {
      res.json(store.adminGetUserDetail(String(req.params.userId)));
    } catch (err) {
      res.status(404).json({ error: safeError(err) });
    }
  });

  app.patch('/api/admin/users/:userId/status', requireAdmin, (req: AuthedRequest, res) => {
    try {
      const status = req.body?.status === 'suspended' ? 'suspended' : 'active';
      const user = store.adminUpdateUserStatus(String(req.params.userId), status);
      res.json({ user });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/admin/users/:userId/coins', requireAdmin, (req: AuthedRequest, res) => {
    try {
      const wallet = store.adminAdjustUserCoins(
        String(req.params.userId),
        Number(req.body?.delta),
        String(req.body?.reason || '')
      );
      res.json({ wallet });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/admin/users/:userId/set-balance', requireAdmin, (req: AuthedRequest, res) => {
    try {
      const wallet = store.adminSetUserBalance(
        String(req.params.userId),
        Number(req.body?.balance),
        String(req.body?.reason || '')
      );
      res.json({ wallet });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.patch('/api/admin/users/:userId/password', requireAdmin, (req: AuthedRequest, res) => {
    try {
      store.adminResetUserPassword(
        String(req.params.userId),
        String(req.body?.newPassword || '')
      );
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.delete('/api/admin/wallets/bound/:walletId', requireAdmin, (req: AuthedRequest, res) => {
    try {
      store.adminRemoveBoundWallet(String(req.params.walletId));
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.patch('/api/admin/games/:gameId', requireAdmin, (req: AuthedRequest, res) => {
    try {
      const game = store.updateGameConfig(String(req.params.gameId) as GameId, {
        enabled: typeof req.body?.enabled === 'boolean' ? req.body.enabled : undefined,
        minBet: typeof req.body?.minBet === 'number' ? req.body.minBet : undefined,
        maxBet: typeof req.body?.maxBet === 'number' ? req.body.maxBet : undefined,
      });
      res.json({ game });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.put('/api/admin/deposit-accounts', requireAdmin, (req: AuthedRequest, res) => {
    try {
      const { id, accountNumber, accountType, enabled } = req.body || {};
      const accounts = store.adminUpdateDepositAccount(String(id || '') as DepositMethodId, {
        accountNumber: typeof accountNumber === 'string' ? accountNumber : undefined,
        accountType: typeof accountType === 'string' ? accountType : undefined,
        enabled: typeof enabled === 'boolean' ? enabled : undefined,
      });
      res.json({ accounts });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/admin/transactions/:txId/review', requireAdmin, (req: AuthedRequest, res) => {
    try {
      const decision = req.body?.decision === 'rejected' ? 'rejected' : 'approved';
      const transaction = store.adminReviewTransaction(
        String(req.params.txId),
        decision,
        String(req.body?.adminNote || '')
      );
      res.json({ transaction });
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  app.post('/api/admin/sports/:matchId/settle', requireAdmin, (req: AuthedRequest, res) => {
    try {
      const result = String(req.body?.result || '') as PredictionPick;
      if (!['home', 'draw', 'away'].includes(result)) {
        res.status(400).json({ error: 'Invalid match outcome.' });
        return;
      }
      const settled = store.adminSettleMatch(String(req.params.matchId), result);
      res.json(settled);
    } catch (err) {
      res.status(400).json({ error: safeError(err) });
    }
  });

  // Vite dev middleware or static production serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BDKING99 server listening on port ${PORT}`);

    // Lightweight keep-alive ping on Render to help prevent free-tier idle sleep
    const externalUrl = (process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, '');
    if (process.env.NODE_ENV === 'production' && externalUrl.startsWith('https://')) {
      const healthUrl = `${externalUrl}/api/health`;
      const keepAliveTimer = setInterval(() => {
        fetch(healthUrl).catch(() => {
          // Ignore transient keep-alive network errors
        });
      }, 10 * 60 * 1000);
      keepAliveTimer.unref();
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start BDKING99 server:', err);
  process.exit(1);
});
