import { Request, Response, NextFunction, CookieOptions } from 'express';
import crypto from 'crypto';
import { ENV } from './env.js';
import { DB } from './db.js';
import { logSecurityEvent } from './securityLogger.js';
import {
  RbacLeadsDB,
  type AdminMenuKey,
  type PermissionAction,
  type StaffPermission,
  type UserRole
} from './rbacLeadsDb.js';

export const ADMIN_COOKIE_NAME = 'vgm_admin_token';
export const STUDENT_COOKIE_NAME = 'vgm_student_token';

export interface TokenPayload {
  jti: string;
  userId: string;
  email: string;
  name: string;
  role: UserRole | 'admin';
  tokenVersion: number;
  issuedAt: number;
  expiresAt: number;
}

export interface StudentTokenPayload {
  jti: string;
  type: 'student';
  enrollmentNumber: string;
  enrolmentIds: string[];
  email: string;
  issuedAt: number;
  expiresAt: number;
}

export interface AuthenticatedAdmin {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: StaffPermission[];
}

export interface AuthenticatedStudent {
  enrollmentNumber: string;
  enrolmentIds: string[];
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      adminUser?: AuthenticatedAdmin;
      studentSession?: AuthenticatedStudent;
    }
  }
}

// In-memory JTI revocation store (cleaned periodically)
const revokedTokenJtis = new Map<string, number>();

setInterval(() => {
  const now = Date.now();
  for (const [jti, expiresAt] of revokedTokenJtis.entries()) {
    if (now > expiresAt) {
      revokedTokenJtis.delete(jti);
    }
  }
}, 10 * 60 * 1000).unref();

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signPayload(payload: object): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', ENV.SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifySignedToken<T extends { jti?: string; expiresAt: number }>(token: string): T | null {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSignature = crypto
    .createHmac('sha256', ENV.SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  if (!timingSafeEqualStr(signature, expectedSignature)) {
    return null;
  }

  try {
    const payloadJson = Buffer.from(encodedPayload, 'base64url').toString('utf-8');
    const payload = JSON.parse(payloadJson) as T;
    if (!payload || typeof payload.expiresAt !== 'number' || Date.now() > payload.expiresAt) {
      return null;
    }
    if (payload.jti && revokedTokenJtis.has(payload.jti)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function getAuthCookieOptions(maxAgeMs: number): CookieOptions {
  return {
    httpOnly: true,
    secure: ENV.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
}

export function setAuthCookie(res: Response, name: string, token: string, maxAgeMs: number): void {
  res.cookie(name, token, getAuthCookieOptions(maxAgeMs));
}

export function clearAuthCookie(res: Response, name: string): void {
  res.clearCookie(name, {
    httpOnly: true,
    secure: ENV.isProduction,
    sameSite: 'lax',
    path: '/',
  });
}

// Generate signed HMAC token with expiration
export function generateAdminToken(user?: {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  tokenVersion: number;
}): string {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + ENV.ADMIN_TOKEN_EXPIRY_MS;
  const payload: TokenPayload = user
    ? {
        jti: crypto.randomUUID(),
        userId: user.userId,
        email: user.email,
        name: user.name,
        role: user.role,
        tokenVersion: user.tokenVersion,
        issuedAt,
        expiresAt,
      }
    : {
        jti: crypto.randomUUID(),
        userId: 'super_admin',
        email: 'admin@vgmsofttech.com',
        name: 'Super Admin',
        role: 'super_admin',
        tokenVersion: 1,
        issuedAt,
        expiresAt,
      };

  return signPayload(payload);
}

export function generateStudentToken(student: {
  enrollmentNumber: string;
  enrolmentIds: string[];
  email: string;
}): string {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + ENV.STUDENT_TOKEN_EXPIRY_MS;
  const payload: StudentTokenPayload = {
    jti: crypto.randomUUID(),
    type: 'student',
    enrollmentNumber: student.enrollmentNumber.toUpperCase(),
    enrolmentIds: student.enrolmentIds.map(id => id.toUpperCase()),
    email: student.email.toLowerCase(),
    issuedAt,
    expiresAt,
  };
  return signPayload(payload);
}

export function decodeAndVerifyToken(token: string): TokenPayload | null {
  const payload = verifySignedToken<TokenPayload>(token);
  if (!payload) return null;
  if (payload.role === 'admin' || payload.role === 'super_admin' || payload.role === 'staff') {
    return payload;
  }
  return null;
}

export function decodeAndVerifyStudentToken(token: string): StudentTokenPayload | null {
  const payload = verifySignedToken<StudentTokenPayload>(token);
  if (!payload || payload.type !== 'student') return null;
  if (!payload.enrollmentNumber || !Array.isArray(payload.enrolmentIds)) return null;
  return payload;
}

export function verifyAdminToken(token: string): boolean {
  return decodeAndVerifyToken(token) !== null;
}

export function revokeToken(token?: string | null): void {
  if (!token) return;
  const payload = verifySignedToken<{ jti?: string; expiresAt: number }>(token);
  if (payload?.jti) {
    revokedTokenJtis.set(payload.jti, payload.expiresAt);
  }
}

function isUsableToken(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length > 0 && trimmed !== 'null' && trimmed !== 'undefined';
}

export function extractTokenFromRequest(req: Request, cookieName: string): string | null {
  const cookieToken = req.cookies?.[cookieName];
  if (isUsableToken(cookieToken)) {
    return cookieToken.trim();
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.substring(7).trim();
    if (isUsableToken(bearer)) return bearer;
  }
  return null;
}

async function resolveAdminFromRequest(req: Request): Promise<AuthenticatedAdmin | { error: string; status: number }> {
  const adminSecret = req.headers['x-admin-password'];

  // Check direct password header (Super Admin)
  if (typeof adminSecret === 'string' && verifyAdminPassword(adminSecret)) {
    return {
      userId: 'super_admin',
      name: 'Super Admin',
      email: 'admin@vgmsofttech.com',
      role: 'super_admin',
      permissions: []
    };
  }

  const token = extractTokenFromRequest(req, ADMIN_COOKIE_NAME);
  if (token) {
    const payload = decodeAndVerifyToken(token);
    if (payload) {
      if (payload.role === 'admin' || payload.role === 'super_admin') {
        if (payload.userId && payload.userId !== 'super_admin') {
          const dbUser = await RbacLeadsDB.getUserById(payload.userId);
          if (!dbUser || !dbUser.isActive || dbUser.tokenVersion !== payload.tokenVersion) {
            return { error: 'Account deactivated or session expired. Please sign in again.', status: 401 };
          }
        }
        return {
          userId: payload.userId || 'super_admin',
          name: payload.name || 'Super Admin',
          email: payload.email || 'admin@vgmsofttech.com',
          role: 'super_admin',
          permissions: []
        };
      }

      if (payload.role === 'staff') {
        const staffUser = await RbacLeadsDB.getUserById(payload.userId);
        if (!staffUser || !staffUser.isActive || staffUser.tokenVersion !== payload.tokenVersion) {
          return { error: 'Account deactivated or session expired. Please sign in again.', status: 401 };
        }
        const permissions = await RbacLeadsDB.getPermissionsForUser(staffUser.id);
        return {
          userId: staffUser.id,
          name: staffUser.name,
          email: staffUser.email,
          role: staffUser.role,
          permissions
        };
      }
    }
  }

  return { error: 'Unauthorized access. Valid administrator credentials required.', status: 401 };
}

// Base Admin/Staff Authentication Middleware
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const resolved = await resolveAdminFromRequest(req);
    if ('error' in resolved) {
      logSecurityEvent({ event: 'auth_401', req, details: { reason: resolved.error } });
      return res.status(resolved.status).json({ success: false, error: resolved.error });
    }
    req.adminUser = resolved;
    return next();
  } catch {
    logSecurityEvent({ event: 'auth_401', req, details: { reason: 'Authentication verification failed' } });
    return res.status(401).json({ success: false, error: 'Authentication verification failed.' });
  }
}

// Super Admin Only Middleware
export async function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  const resolved = await resolveAdminFromRequest(req);
  if ('error' in resolved) {
    logSecurityEvent({ event: 'auth_401', req, details: { reason: resolved.error } });
    return res.status(resolved.status).json({ success: false, error: resolved.error });
  }
  req.adminUser = resolved;
  if (resolved.role !== 'super_admin') {
    logSecurityEvent({
      event: 'auth_403',
      req,
      actorId: resolved.userId,
      actorName: resolved.name,
      actorRole: resolved.role,
      details: { required: 'super_admin' }
    });
    return res.status(403).json({
      success: false,
      error: 'Forbidden. Super Admin privileges required.',
      code: 'FORBIDDEN_SUPER_ADMIN'
    });
  }
  return next();
}

// Menu-based RBAC Middleware
export function requireMenuPermission(menuKey: AdminMenuKey, action: PermissionAction = 'view') {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const resolved = await resolveAdminFromRequest(req);
      if ('error' in resolved) {
        logSecurityEvent({ event: 'auth_401', req, details: { reason: resolved.error } });
        return res.status(resolved.status).json({ success: false, error: resolved.error });
      }
      req.adminUser = resolved;

      if (resolved.role === 'super_admin') {
        return next();
      }

      const perm = resolved.permissions.find(p => p.menuKey === menuKey);
      const allowed = Boolean(
        perm &&
          ((action === 'view' && perm.canView) ||
            (action === 'create' && perm.canCreate) ||
            (action === 'edit' && perm.canEdit) ||
            (action === 'delete' && perm.canDelete))
      );

      if (!allowed) {
        logSecurityEvent({
          event: 'auth_403',
          req,
          actorId: resolved.userId,
          actorName: resolved.name,
          actorRole: resolved.role,
          details: { menuKey, action }
        });
        return res.status(403).json({
          success: false,
          error: `Access denied. Missing '${action}' permission for '${menuKey}'.`,
          code: 'FORBIDDEN_MENU'
        });
      }

      return next();
    } catch {
      return res.status(403).json({ success: false, error: 'Permission check failed.' });
    }
  };
}

// Student OR Admin Authentication Middleware
export async function requireStudentOrAdmin(req: Request, res: Response, next: NextFunction) {
  const adminToken = extractTokenFromRequest(req, ADMIN_COOKIE_NAME);
  if (adminToken || typeof req.headers['x-admin-password'] === 'string') {
    const resolved = await resolveAdminFromRequest(req);
    if (!('error' in resolved)) {
      req.adminUser = resolved;
      return next();
    }
  }

  const studentToken = extractTokenFromRequest(req, STUDENT_COOKIE_NAME);
  if (studentToken) {
    const payload = decodeAndVerifyStudentToken(studentToken);
    if (payload) {
      await DB.syncEnrolmentsFromSupabase();
      req.studentSession = {
        enrollmentNumber: payload.enrollmentNumber,
        enrolmentIds: payload.enrolmentIds,
        email: payload.email,
      };
      return next();
    }
  }

  logSecurityEvent({ event: 'auth_401', req, details: { reason: 'Student or admin session required' } });
  return res.status(401).json({
    success: false,
    error: 'Authentication required. Please sign in to continue.'
  });
}

// Verify that authenticated student owns the requested enrolment/portal resource
export function verifyStudentOwnership(req: Request, targetIdOrQuery: string): boolean {
  if (req.adminUser) return true;
  if (!req.studentSession) return false;

  const clean = targetIdOrQuery.trim().toUpperCase();
  if (!clean) return false;

  if (
    req.studentSession.enrollmentNumber.toUpperCase() === clean ||
    req.studentSession.enrolmentIds.some(id => id.toUpperCase() === clean) ||
    req.studentSession.email.toLowerCase() === targetIdOrQuery.trim().toLowerCase()
  ) {
    return true;
  }

  const enrolment = DB.getEnrolmentById(targetIdOrQuery);
  if (enrolment) {
    const enrNum = (enrolment.enrollmentNumber || '').toUpperCase();
    return (
      req.studentSession.enrolmentIds.includes(enrolment.id.toUpperCase()) ||
      (Boolean(enrNum) && req.studentSession.enrollmentNumber.toUpperCase() === enrNum) ||
      enrolment.student.email.toLowerCase() === req.studentSession.email.toLowerCase()
    );
  }

  return false;
}

// Verify Super Admin password
export function verifyAdminPassword(password: string): boolean {
  if (!password || typeof password !== 'string' || !ENV.ADMIN_PASSWORD) return false;
  return timingSafeEqualStr(password, ENV.ADMIN_PASSWORD);
}
