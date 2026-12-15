import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import {
  RbacLeadsDB,
  type AdminMenuKey,
  type PermissionAction,
  type StaffPermission,
  type UserRole
} from './rbacLeadsDb.js';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'vgm_admin_2026';
const SESSION_SECRET = process.env.SESSION_SECRET || process.env.JWT_SECRET || 'vgm_default_secure_session_secret_2026';
const TOKEN_EXPIRY_MS = Number(process.env.ADMIN_TOKEN_EXPIRY_MS) || 24 * 60 * 60 * 1000; // 24 hours

export interface TokenPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole | 'admin';
  tokenVersion: number;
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

declare global {
  namespace Express {
    interface Request {
      adminUser?: AuthenticatedAdmin;
    }
  }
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
  const expiresAt = issuedAt + TOKEN_EXPIRY_MS;
  const payload: TokenPayload = user
    ? {
        userId: user.userId,
        email: user.email,
        name: user.name,
        role: user.role,
        tokenVersion: user.tokenVersion,
        issuedAt,
        expiresAt
      }
    : {
        userId: 'super_admin',
        email: 'admin@vgmsofttech.com',
        name: 'Super Admin',
        role: 'super_admin',
        tokenVersion: 1,
        issuedAt,
        expiresAt
      };

  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

export function decodeAndVerifyToken(token: string): TokenPayload | null {
  if (!token || !token.includes('.')) return null;

  const [encodedPayload, signature] = token.split('.');
  if (!encodedPayload || !signature) return null;

  const expectedSignature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  if (signature !== expectedSignature) {
    return null;
  }

  try {
    const payloadJson = Buffer.from(encodedPayload, 'base64url').toString('utf-8');
    const payload: TokenPayload = JSON.parse(payloadJson);

    if (Date.now() > payload.expiresAt) {
      return null;
    }

    if (payload.role === 'admin' || payload.role === 'super_admin' || payload.role === 'staff') {
      return payload;
    }
    return null;
  } catch {
    return null;
  }
}

export function verifyAdminToken(token: string): boolean {
  return decodeAndVerifyToken(token) !== null;
}

async function resolveAdminFromRequest(req: Request): Promise<AuthenticatedAdmin | { error: string; status: number }> {
  const authHeader = req.headers.authorization;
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

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();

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

    // Backward compatibility for base64 encoded ADMIN_PASSWORD
    if (token === Buffer.from(ADMIN_PASSWORD).toString('base64')) {
      return {
        userId: 'super_admin',
        name: 'Super Admin',
        email: 'admin@vgmsofttech.com',
        role: 'super_admin',
        permissions: []
      };
    }
  }

  return { error: 'Unauthorized access. Valid administrator credentials required.', status: 401 };
}

// Base Admin/Staff Authentication Middleware
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const resolved = await resolveAdminFromRequest(req);
    if ('error' in resolved) {
      return res.status(resolved.status).json({ success: false, error: resolved.error });
    }
    req.adminUser = resolved;
    return next();
  } catch {
    return res.status(401).json({ success: false, error: 'Authentication verification failed.' });
  }
}

// Super Admin Only Middleware
export async function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  const resolved = await resolveAdminFromRequest(req);
  if ('error' in resolved) {
    return res.status(resolved.status).json({ success: false, error: resolved.error });
  }
  req.adminUser = resolved;
  if (resolved.role !== 'super_admin') {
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

// Verify Super Admin password
export function verifyAdminPassword(password: string): boolean {
  if (!password || typeof password !== 'string') return false;

  const bufA = Buffer.from(password);
  const bufB = Buffer.from(ADMIN_PASSWORD);

  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
