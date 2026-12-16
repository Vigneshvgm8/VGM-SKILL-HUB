import { Request } from 'express';
import { RbacLeadsDB } from './rbacLeadsDb.js';

export type SecurityEventType =
  | 'auth_login_failed'
  | 'auth_login_success'
  | 'auth_logout'
  | 'auth_401'
  | 'auth_403'
  | 'rate_limit_429'
  | 'webhook_invalid_signature'
  | 'password_changed'
  | 'admin_mutation';

export interface SecurityLogInput {
  event: SecurityEventType;
  req?: Request;
  actorId?: string;
  actorName?: string;
  actorRole?: string;
  targetType?: string;
  targetId?: string;
  details?: Record<string, unknown>;
}

const REDACTED_KEYS = new Set([
  'password',
  'newPassword',
  'passwordHash',
  'token',
  'secret',
  'signature',
  'razorpay_signature',
  'authorization',
  'cookie',
]);

function sanitizeDetails(details?: Record<string, unknown>): Record<string, unknown> {
  if (!details) return {};
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(details)) {
    if (REDACTED_KEYS.has(k) || REDACTED_KEYS.has(k.toLowerCase())) {
      clean[k] = '[REDACTED]';
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export function logSecurityEvent(input: SecurityLogInput): void {
  const reqId = (input.req as any)?.id || '';
  const ip = input.req?.ip || input.req?.socket?.remoteAddress || 'unknown';
  const method = input.req?.method || '';
  const path = input.req?.originalUrl || input.req?.url || '';
  const safeDetails = {
    requestId: reqId,
    ip,
    method,
    path,
    ...sanitizeDetails(input.details),
  };

  console.info(
    `[SECURITY] ${new Date().toISOString()} event=${input.event} actor=${input.actorId || 'anonymous'} ip=${ip} path=${path}`
  );

  RbacLeadsDB.logActivity({
    actorId: input.actorId || 'anonymous',
    actorName: input.actorName || 'System',
    actorRole: input.actorRole || 'anonymous',
    action: input.event,
    targetType: input.targetType || 'security',
    targetId: input.targetId || '',
    details: safeDetails,
  }).catch(() => {});
}
