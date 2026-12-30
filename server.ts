import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response, type NextFunction } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB

// Ephemeral HMAC key for signing short-lived admin Bearer session tokens in memory
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

// Optional server-side password check. Uses ADMIN_PASSWORD when configured in Secrets;
// falls back to scrypt check of the user-requested starter passcode when unset.
const DEFAULT_SALT = 'doodle-memories-v1';
const DEFAULT_PASS_DERIVED = crypto.scryptSync('20021', DEFAULT_SALT, 32);

function verifyAdminPassword(candidate: string): boolean {
  if (typeof candidate !== 'string' || candidate.length === 0 || candidate.length > 128) {
    return false;
  }
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass.length > 0) {
    const a = crypto.scryptSync(candidate, DEFAULT_SALT, 32);
    const b = crypto.scryptSync(envPass, DEFAULT_SALT, 32);
    return crypto.timingSafeEqual(a, b);
  }
  const derived = crypto.scryptSync(candidate, DEFAULT_SALT, 32);
  return crypto.timingSafeEqual(derived, DEFAULT_PASS_DERIVED);
}

function issueAdminToken(): string {
  const exp = Date.now() + TOKEN_TTL_MS;
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = `${exp}.${nonce}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function isValidAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  if (!/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(sig)) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${expStr}.${nonce}`)
    .digest('hex');
  const sigBuf = Buffer.from(sig, 'hex');
  const expectedBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1].trim() : undefined;
  if (!isValidAdminToken(token)) {
    res.status(401).json({ error: 'Unauthorized: please unlock Admin Studio first.' });
    return;
  }
  next();
}

function getImageKitConfig() {
  const publicKey = (process.env.IMAGEKIT_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.IMAGEKIT_PRIVATE_KEY || '').trim();
  const urlEndpoint = (process.env.IMAGEKIT_URL_ENDPOINT || '').trim();
  const configured = Boolean(publicKey && privateKey && urlEndpoint.startsWith('https://'));
  return { publicKey, privateKey, urlEndpoint, configured };
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Simple per-IP rate limit guard for admin unlock attempts
  const failedAttempts = new Map<string, { count: number; resetAt: number }>();

  app.post('/api/admin/verify', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const record = failedAttempts.get(ip);
    if (record && record.resetAt > now && record.count >= 12) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!verifyAdminPassword(password)) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      failedAttempts.set(ip, { count: nextCount, resetAt: now + 60_000 });
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    failedAttempts.delete(ip);
    const token = issueAdminToken();
    res.json({ token, expiresInMs: TOKEN_TTL_MS });
  });

  app.get('/api/imagekit/status', (_req: Request, res: Response) => {
    const { configured } = getImageKitConfig();
    res.json({ configured, maxFileSize: MAX_UPLOAD_BYTES });
  });

  app.get('/api/imagekit/auth', requireAdmin, (_req: Request, res: Response) => {
    const { publicKey, privateKey, urlEndpoint, configured } = getImageKitConfig();
    if (!configured) {
      res.status(503).json({
        error:
          'ImageKit is not configured yet. Add IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT in Secrets.',
      });
      return;
    }

    const token = crypto.randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 600; // 10 min validity
    const signature = crypto
      .createHmac('sha1', privateKey)
      .update(`${token}${expire}`)
      .digest('hex');

    res.json({
      token,
      expire,
      signature,
      publicKey,
      urlEndpoint,
      maxFileSize: MAX_UPLOAD_BYTES,
      folder: '/doodle-memories',
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (indexFile.startsWith(distDir + path.sep) && fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DoodleMemories server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
