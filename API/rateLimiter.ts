import { Request, Response, NextFunction } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { ENV } from './env.js';
import { logSecurityEvent } from './securityLogger.js';

interface AuthAttemptRecord {
  failures: number;
  lastAttemptTime: number;
  backoffUntil: number;
}

const authIpAttempts = new Map<string, AuthAttemptRecord>();
const authAccountAttempts = new Map<string, AuthAttemptRecord>();

export function getClientIp(req: Request): string {
  const rawIp = req.ip || req.socket.remoteAddress || 'unknown';
  return ipKeyGenerator(rawIp);
}

// Periodic cleanup to avoid memory leak
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of authIpAttempts.entries()) {
    if (now - record.lastAttemptTime > ENV.RATE_LIMIT_AUTH_WINDOW_MS) {
      authIpAttempts.delete(key);
    }
  }
  for (const [key, record] of authAccountAttempts.entries()) {
    if (now - record.lastAttemptTime > ENV.RATE_LIMIT_AUTH_WINDOW_MS) {
      authAccountAttempts.delete(key);
    }
  }
}, 5 * 60 * 1000).unref();

// ── 1. Auth Rate Limiter with Per-IP + Per-Account Exponential Backoff ──
export const authRateLimiter = (req: Request, res: Response, next: NextFunction) => {
  const now = Date.now();
  const ip = getClientIp(req);
  const body = req.body || {};
  const accountIdentifier = String(
    body.enrolmentId || body.email || body.username || (req.path.includes('admin') ? 'super_admin' : '')
  )
    .toLowerCase()
    .trim();

  const ipRecord = authIpAttempts.get(ip);
  if (ipRecord && ipRecord.backoffUntil > now) {
    const waitSec = Math.ceil((ipRecord.backoffUntil - now) / 1000);
    res.setHeader('Retry-After', String(waitSec));
    logSecurityEvent({ event: 'rate_limit_429', req, details: { limiter: 'auth_ip', waitSec } });
    return res.status(429).json({
      success: false,
      error: 'Too many authentication attempts from this IP. Please wait before retrying.',
      retryAfterSeconds: waitSec
    });
  }

  if (accountIdentifier) {
    const accRecord = authAccountAttempts.get(accountIdentifier);
    if (accRecord && accRecord.backoffUntil > now) {
      const waitSec = Math.ceil((accRecord.backoffUntil - now) / 1000);
      res.setHeader('Retry-After', String(waitSec));
      logSecurityEvent({
        event: 'rate_limit_429',
        req,
        details: { limiter: 'auth_account', accountIdentifier, waitSec }
      });
      return res.status(429).json({
        success: false,
        error: 'Too many failed attempts for this account. Please wait before retrying.',
        retryAfterSeconds: waitSec
      });
    }
  }

  next();
};

export function recordAuthFailure(req: Request, accountIdentifier?: string) {
  const now = Date.now();
  const ip = getClientIp(req);

  const computeBackoffUntil = (failures: number): number => {
    if (failures < ENV.RATE_LIMIT_AUTH_MAX) return 0;
    const exponent = failures - ENV.RATE_LIMIT_AUTH_MAX;
    const delayMs = Math.min(ENV.AUTH_BACKOFF_BASE_MS * Math.pow(2, exponent), ENV.AUTH_BACKOFF_CAP_MS);
    return now + delayMs;
  };

  const ipRecord = authIpAttempts.get(ip) || { failures: 0, lastAttemptTime: now, backoffUntil: 0 };
  ipRecord.failures += 1;
  ipRecord.lastAttemptTime = now;
  ipRecord.backoffUntil = computeBackoffUntil(ipRecord.failures);
  authIpAttempts.set(ip, ipRecord);

  if (accountIdentifier) {
    const cleanAcc = accountIdentifier.toLowerCase().trim();
    const accRecord = authAccountAttempts.get(cleanAcc) || { failures: 0, lastAttemptTime: now, backoffUntil: 0 };
    accRecord.failures += 1;
    accRecord.lastAttemptTime = now;
    accRecord.backoffUntil = computeBackoffUntil(accRecord.failures);
    authAccountAttempts.set(cleanAcc, accRecord);
  }
}

export function recordAuthSuccess(req: Request, accountIdentifier?: string) {
  const ip = getClientIp(req);
  authIpAttempts.delete(ip);
  if (accountIdentifier) {
    authAccountAttempts.delete(accountIdentifier.toLowerCase().trim());
  }
}

function createStandardLimiter(options: {
  windowMs: number;
  max: number;
  message: string;
  name: string;
}) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.max,
    standardHeaders: 'draft-7',
    legacyHeaders: true,
    handler: (req, res) => {
      const retryAfterSec = Math.ceil(options.windowMs / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      logSecurityEvent({ event: 'rate_limit_429', req, details: { limiter: options.name } });
      res.status(429).json({
        success: false,
        error: options.message,
        retryAfterSeconds: retryAfterSec
      });
    }
  });
}

// ── 2. Public Endpoints Rate Limiter ──
export const publicRateLimiter = createStandardLimiter({
  windowMs: ENV.RATE_LIMIT_PUBLIC_WINDOW_MS,
  max: ENV.RATE_LIMIT_PUBLIC_MAX,
  message: 'Rate limit exceeded on public endpoint. Please slow down your requests.',
  name: 'public',
});

// ── 3. Authenticated / Action / Admin Endpoints Rate Limiter ──
export const apiRateLimiter = createStandardLimiter({
  windowMs: ENV.RATE_LIMIT_ADMIN_WINDOW_MS,
  max: ENV.RATE_LIMIT_ADMIN_MAX,
  message: 'API rate limit exceeded. Please try again in a moment.',
  name: 'api',
});

export const adminRateLimiter = createStandardLimiter({
  windowMs: ENV.RATE_LIMIT_ADMIN_WINDOW_MS,
  max: ENV.RATE_LIMIT_ADMIN_MAX,
  message: 'Admin API rate limit exceeded. Please try again in a moment.',
  name: 'admin',
});
