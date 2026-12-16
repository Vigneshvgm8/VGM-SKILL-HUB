import 'dotenv/config';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
export const isProduction =
  process.env.NODE_ENV === 'production' ||
  __filename.endsWith('server.js') ||
  Boolean(process.argv[1]?.endsWith('server.js'));

const PLACEHOLDER_VALUES = new Set([
  '',
  'vgm_admin_2026',
  'change_me_strong_admin_password',
  'vgm_default_secure_session_secret_2026',
  'change_me_to_64_char_random_hex_secret',
  'placeholder_webhook_secret',
  'placeholder_secret_key',
  'rzp_test_placeholder_key',
]);

function isPlaceholder(val: string | undefined): boolean {
  if (!val) return true;
  return PLACEHOLDER_VALUES.has(val.trim());
}

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z.string().default('development'),
  ADMIN_PASSWORD: z.string().optional(),
  SESSION_SECRET: z.string().optional(),
  JWT_SECRET: z.string().optional(),
  ADMIN_TOKEN_EXPIRY_MS: z.coerce.number().int().positive().default(24 * 60 * 60 * 1000),
  STUDENT_TOKEN_EXPIRY_MS: z.coerce.number().int().positive().default(24 * 60 * 60 * 1000),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  CORS_ALLOWED_ORIGINS: z.string().default('https://skillhub.vgmsofttech.com,https://adminskillhub.vgmsofttech.com'),
  CSP_REPORT_ONLY: z.string().default('true'),
  MAX_UPLOAD_SIZE_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
  RATE_LIMIT_AUTH_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().int().positive().default(5),
  RATE_LIMIT_AUTH_MAX_ATTEMPTS: z.coerce.number().int().positive().optional(),
  AUTH_BACKOFF_BASE_MS: z.coerce.number().int().positive().default(2000),
  AUTH_BACKOFF_CAP_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_PUBLIC_WINDOW_MS: z.coerce.number().int().positive().default(60 * 1000),
  RATE_LIMIT_PUBLIC_MAX: z.coerce.number().int().positive().default(60),
  RATE_LIMIT_PUBLIC_MAX_REQUESTS: z.coerce.number().int().positive().optional(),
  RATE_LIMIT_ADMIN_WINDOW_MS: z.coerce.number().int().positive().default(60 * 1000),
  RATE_LIMIT_ADMIN_MAX: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_API_WINDOW_MS: z.coerce.number().int().positive().optional(),
  RATE_LIMIT_API_MAX_REQUESTS: z.coerce.number().int().positive().optional(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('[ENV FATAL] Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;
const resolvedSessionSecret = raw.SESSION_SECRET || raw.JWT_SECRET || '';
const resolvedAdminPassword = raw.ADMIN_PASSWORD || '';
const razorpayConfigured =
  Boolean(raw.RAZORPAY_KEY_ID) &&
  raw.RAZORPAY_KEY_ID!.startsWith('rzp_') &&
  !isPlaceholder(raw.RAZORPAY_KEY_ID) &&
  !isPlaceholder(raw.RAZORPAY_KEY_SECRET) &&
  (raw.RAZORPAY_KEY_SECRET?.length || 0) >= 8;

if (isProduction) {
  const fatalErrors: string[] = [];
  if (isPlaceholder(resolvedAdminPassword) || resolvedAdminPassword.length < 8) {
    fatalErrors.push('ADMIN_PASSWORD must be set to a strong non-default value (>= 8 chars) in production.');
  }
  if (isPlaceholder(resolvedSessionSecret) || resolvedSessionSecret.length < 16) {
    fatalErrors.push('SESSION_SECRET (or JWT_SECRET) must be set to a strong non-default secret (>= 16 chars) in production.');
  }
  if (razorpayConfigured && isPlaceholder(raw.RAZORPAY_WEBHOOK_SECRET)) {
    console.warn('[ENV WARN] RAZORPAY_WEBHOOK_SECRET is not configured; /api/razorpay-webhook will reject all webhook requests (fail-closed).');
  }
  if (fatalErrors.length > 0) {
    console.error('[ENV FATAL] Production startup blocked due to insecure environment configuration:');
    for (const msg of fatalErrors) {
      console.error(`  - ${msg}`);
    }
    process.exit(1);
  }
}

const devEphemeralSessionSecret = crypto.randomBytes(32).toString('hex');
if (!isProduction && isPlaceholder(resolvedSessionSecret)) {
  console.warn('[ENV WARN] SESSION_SECRET not configured; using an ephemeral per-process secret for development.');
}
if (!isProduction && isPlaceholder(resolvedAdminPassword)) {
  console.warn('[ENV WARN] ADMIN_PASSWORD not configured or using placeholder in development.');
}

export const ENV = {
  PORT: raw.PORT,
  NODE_ENV: raw.NODE_ENV,
  isProduction,
  ADMIN_PASSWORD: resolvedAdminPassword,
  SESSION_SECRET: !isPlaceholder(resolvedSessionSecret) ? resolvedSessionSecret : devEphemeralSessionSecret,
  ADMIN_TOKEN_EXPIRY_MS: raw.ADMIN_TOKEN_EXPIRY_MS,
  STUDENT_TOKEN_EXPIRY_MS: raw.STUDENT_TOKEN_EXPIRY_MS,
  RAZORPAY_KEY_ID: raw.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: raw.RAZORPAY_KEY_SECRET || '',
  RAZORPAY_WEBHOOK_SECRET: raw.RAZORPAY_WEBHOOK_SECRET || '',
  RAZORPAY_CONFIGURED: razorpayConfigured,
  CORS_ALLOWED_ORIGINS: raw.CORS_ALLOWED_ORIGINS.split(',').map(s => s.trim()).filter(Boolean),
  CSP_REPORT_ONLY: raw.CSP_REPORT_ONLY.toLowerCase() !== 'false',
  MAX_UPLOAD_SIZE_BYTES: raw.MAX_UPLOAD_SIZE_BYTES,
  RATE_LIMIT_AUTH_WINDOW_MS: raw.RATE_LIMIT_AUTH_WINDOW_MS,
  RATE_LIMIT_AUTH_MAX: raw.RATE_LIMIT_AUTH_MAX_ATTEMPTS ?? raw.RATE_LIMIT_AUTH_MAX,
  AUTH_BACKOFF_BASE_MS: raw.AUTH_BACKOFF_BASE_MS,
  AUTH_BACKOFF_CAP_MS: raw.AUTH_BACKOFF_CAP_MS,
  RATE_LIMIT_PUBLIC_WINDOW_MS: raw.RATE_LIMIT_PUBLIC_WINDOW_MS,
  RATE_LIMIT_PUBLIC_MAX: raw.RATE_LIMIT_PUBLIC_MAX_REQUESTS ?? raw.RATE_LIMIT_PUBLIC_MAX,
  RATE_LIMIT_ADMIN_WINDOW_MS: raw.RATE_LIMIT_ADMIN_WINDOW_MS,
  RATE_LIMIT_ADMIN_MAX: raw.RATE_LIMIT_API_MAX_REQUESTS ?? raw.RATE_LIMIT_ADMIN_MAX,
};
