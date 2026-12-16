import { z, ZodSchema } from 'zod';
import { Request, Response, NextFunction } from 'express';

// ── 1. Create Order Schema ──
export const createOrderSchema = z.object({
  courseId: z.string().min(1).max(64),
  courseTitle: z.string().min(1).max(120),
  enrolmentType: z.enum(['internship', 'course']).optional().default('internship'),
  planId: z.string().min(1).max(64),
  planName: z.string().max(80).optional(),
  batchId: z.string().min(1).max(64),
  batchLabel: z.string().min(1).max(100),
  fee: z.number().positive().max(500000).optional(),
  couponCode: z.string().trim().max(30).regex(/^[A-Za-z0-9_-]*$/, 'Coupon must be alphanumeric').optional().nullable(),
  student: z.object({
    fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name cannot exceed 80 characters'),
    email: z.string().trim().email('Invalid email address format').max(120),
    mobile: z.string().trim().min(7, 'Mobile must be at least 7 digits').max(20, 'Mobile cannot exceed 20 digits').regex(/^[0-9+\s()-]{7,20}$/, 'Invalid mobile phone number'),
    dob: z.string().max(30).optional().nullable().default(''),
    city: z.string().trim().max(60).optional().nullable().default('Coimbatore'),
    college: z.string().trim().max(120).optional().nullable().default('Institution'),
    degreeStream: z.string().trim().max(100).optional().nullable().default('Engineering'),
    yearOfStudy: z.string().trim().max(50).optional().nullable().default('Undergraduate'),
    languages: z.array(z.string().max(40)).max(15).optional().default([]),
    referralSource: z.string().trim().max(50).optional().nullable().default('Direct')
  }).strict(),
  assessment: z.object({
    score: z.number().min(0).max(100).optional().default(0),
    total: z.number().min(0).max(100).optional().default(0),
    answers: z.record(z.string(), z.number()).optional().default({}),
    completedAt: z.string().max(60).optional().nullable().default('')
  }).strict().optional().nullable()
}).strict();

// ── 2. Verify Payment Schema ──
export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(5).max(100),
  razorpay_payment_id: z.string().min(5).max(100),
  razorpay_signature: z.string().max(128).optional(),
  enrolmentId: z.string().min(3).max(100).optional()
}).strict();

// ── 3. Validate Coupon Schema ──
export const validateCouponSchema = z.object({
  code: z.string().trim().min(2, 'Coupon code must be at least 2 characters').max(30).regex(/^[A-Za-z0-9_-]+$/, 'Coupon must be alphanumeric'),
  planId: z.string().max(50).optional(),
  fee: z.number().positive().max(500000).optional()
}).strict();

// ── 4. Admin Login Schema ──
export const adminLoginSchema = z.object({
  password: z.string().min(4, 'Password required').max(128)
}).strict();

// ── 5. Student Login Schema ──
export const studentLoginSchema = z.object({
  enrolmentId: z.string().trim().min(3).max(60),
  credential: z.string().trim().max(120).optional().nullable()
}).strict();

// ── 6. Student Progress Schema ──
export const studentProgressSchema = z.object({
  enrolmentId: z.string().trim().min(3).max(60),
  completedWeeks: z.array(z.number().int().min(1).max(52)).max(52)
}).strict();

// ── 7. Project Submission Schema ──
export const projectSubmitSchema = z.object({
  enrolmentId: z.string().trim().min(3).max(60),
  githubUrl: z.string().trim().url('Invalid GitHub URL').refine(url => url.startsWith('https://github.com/'), 'Must be a valid https://github.com/ repository URL'),
  liveUrl: z.string().trim().url('Invalid live deployment URL').refine(url => /^https?:\/\//i.test(url), 'Must be an http/https URL').optional().or(z.literal('')),
  notes: z.string().trim().max(1000, 'Notes cannot exceed 1000 characters').optional()
}).strict();

// ── 8. Coupon Create/Update Schemas ──
export const couponCreateSchema = z.object({
  code: z.string().trim().min(2).max(30).regex(/^[A-Za-z0-9_-]+$/, 'Coupon code must be alphanumeric'),
  discountType: z.enum(['percentage', 'flat']),
  discountValue: z.number().positive(),
  expiresAt: z.string().datetime({ message: 'expiresAt must be a valid ISO 8601 date string' }).or(z.string().min(10).max(40)),
  usageLimit: z.number().int().positive().max(100000).default(100),
  description: z.string().max(255).optional().default('')
}).strict().refine(data => {
  if (data.discountType === 'percentage' && data.discountValue > 100) {
    return false;
  }
  return true;
}, { message: 'Percentage discount cannot exceed 100%', path: ['discountValue'] });

export const couponUpdateSchema = z.object({
  code: z.string().trim().min(2).max(30).optional(),
  discountType: z.enum(['percentage', 'flat']).optional(),
  discountValue: z.number().positive().optional(),
  expiresAt: z.string().optional(),
  usageLimit: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
  description: z.string().max(255).optional()
}).strict();

// ── 9. Course Create/Update/Bulk-Delete Schemas ──
const tierPricingSchema = z.object({
  explorer: z.object({ months: z.number().optional().default(1), weeks: z.number().int().positive().optional(), fee: z.number().positive(), label: z.string().trim().min(1).max(60).optional().default('1 Month') }).strict(),
  builder: z.object({ months: z.number().optional().default(2), weeks: z.number().int().positive().optional(), fee: z.number().positive(), label: z.string().trim().min(1).max(60).optional().default('2 Months') }).strict(),
  professional: z.object({ months: z.number().optional().default(3), weeks: z.number().int().positive().optional(), fee: z.number().positive(), label: z.string().trim().min(1).max(60).optional().default('3 Months') }).strict()
}).strict();

export const courseCreateSchema = z.object({
  id: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/i).optional(),
  slug: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/i),
  title: z.string().min(2).max(120),
  headline: z.string().min(2).max(255).optional(),
  shortDescription: z.string().min(5).max(500),
  fullDescription: z.string().optional().default(''),
  category: z.string().min(2).max(64),
  badge: z.string().min(2).max(64).optional().default('Trending Track 2026'),
  level: z.string().min(2).max(64).optional().default('Beginner to Advanced'),
  duration: z.string().min(2).max(64).optional().default('12 Weeks (3 Months)'),
  durationWeeks: z.number().int().positive().optional().default(12),
  startingFee: z.number().int().positive().max(500000),
  startingFeeFormatted: z.string().optional(),
  tierPricing: tierPricingSchema.optional(),
  tierPricingEnabled: z.boolean().optional(),
  nextBatch: z.string().min(2).max(100).optional().default('15th December 2026'),
  mode: z.string().optional().default('Hybrid (Coimbatore Campus + Online Live)'),
  thumbnail: z.string().max(1500000).optional().nullable(),
  status: z.enum(['enrolling', 'upcoming', 'waitlist']).optional().default('enrolling'),
  featured: z.boolean().optional(),
  tools: z.array(z.string().max(60)).optional().default([]),
  highlights: z.array(z.string().max(255)).optional().default([]),
  careerRoles: z.array(z.string().max(120)).optional(),
  averagePackage: z.string().max(64).optional(),
  highestPackage: z.string().max(64).optional(),
  prerequisites: z.string().max(500).optional(),
  targetAudience: z.array(z.string().max(255)).optional(),
  curriculum: z.array(z.any()).optional(),
  plans: z.record(z.string(), z.any()).optional(),
  faqs: z.array(z.any()).optional()
}).strict();

export const courseUpdateSchema = courseCreateSchema.partial().strict();

export const courseBulkDeleteSchema = z.object({
  ids: z.array(z.string().trim().min(1).max(64)).min(1, 'No course IDs provided').max(100)
}).strict();

// ── 9b. Plan & Admin Settings Schemas ──
export const planUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  duration: z.string().trim().min(1).max(60).optional(),
  durationMonths: z.number().int().positive().max(36).optional(),
  weeksTotal: z.number().int().positive().max(156).optional(),
  fee: z.number().nonnegative().max(500000).optional(),
  feeFormatted: z.string().trim().max(40).optional(),
  recommended: z.boolean().optional(),
  outcome: z.string().trim().max(500).optional(),
  certificateType: z.string().trim().max(150).optional(),
  liveProjectRole: z.string().trim().max(500).optional(),
  features: z.array(z.string().trim().max(255)).max(30).optional()
}).strict();

export const adminSettingsUpdateSchema = z.object({
  enrolmentLimit: z.number().int().min(1).max(10000)
}).strict();

export const leadsSettingsUpdateSchema = z.object({
  requireLeadAssignment: z.boolean()
}).strict();

export const leadsPreviewBodySchema = z.object({
  source: z.enum(['excel', 'pdf', 'google_form', '']).optional(),
  googleSheetUrl: z.string().trim().max(500).optional()
}).strict();

// ── 10. Certificate Create/Update Schemas ──
export const certificateCreateSchema = z.object({
  id: z.string().trim().max(60).optional(),
  certId: z.string().trim().max(60).optional(),
  enrolmentId: z.string().trim().max(60).optional(),
  studentName: z.string().trim().min(2, 'Student name required').max(100),
  studentEmail: z.string().trim().email('Valid email required').max(120),
  courseTitle: z.string().trim().min(2, 'Course title required').max(150),
  planLevel: z.string().trim().min(2).max(100).default('Builder Plan (8 Weeks)'),
  completionDate: z.string().trim().min(4).max(60),
  grade: z.string().trim().min(2).max(80).default('Distinction (Grade A+)'),
  projectTitle: z.string().trim().min(2).max(255).default('Capstone Project'),
  skills: z.array(z.string().max(50)).default([]),
  authorizedSignatory: z.string().trim().max(150).default('Director of Academic Engineering, VGM Soft Tech'),
  verificationStatus: z.enum(['verified', 'revoked']).default('verified')
}).strict();

export const certificateUpdateSchema = z.object({
  studentName: z.string().trim().min(2).max(100).optional(),
  studentEmail: z.string().trim().email().max(120).optional(),
  courseTitle: z.string().trim().min(2).max(150).optional(),
  planLevel: z.string().trim().min(2).max(100).optional(),
  completionDate: z.string().trim().min(4).max(60).optional(),
  grade: z.string().trim().min(2).max(80).optional(),
  verificationStatus: z.enum(['verified', 'revoked']).optional(),
  authorizedSignatory: z.string().trim().max(150).optional(),
  projectTitle: z.string().trim().max(255).optional(),
  skills: z.array(z.string().max(50)).optional()
}).strict();

// ── 11. Project Review Schema ──
export const projectReviewSchema = z.object({
  status: z.enum(['approved', 'rework_needed', 'under_review']),
  feedback: z.string().trim().min(2, 'Feedback required').max(2000),
  score: z.number().min(0).max(100).optional(),
  reviewerName: z.string().trim().max(100).optional().default('Senior Staff Engineer')
}).strict();

// ── 12. Enrolment Status Update Schema ──
export const enrolmentStatusSchema = z.object({
  status: z.enum(['paid', 'pending', 'failed'])
}).strict();

// ── 13. Staff & RBAC Schemas ──
export const staffLoginSchema = z.object({
  email: z.string().trim().email('Valid email required').optional(),
  password: z.string().min(1, 'Password is required').max(128)
}).strict();

export const staffPermissionItemSchema = z.object({
  menuKey: z.enum(['enrolments', 'courses', 'plans', 'certificates', 'projects', 'coupons', 'leads']),
  canView: z.boolean().default(false),
  canCreate: z.boolean().default(false),
  canEdit: z.boolean().default(false),
  canDelete: z.boolean().default(false)
}).strict();

export const staffCreateSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(120),
  mobile: z.string().trim().min(8, 'Mobile number is required').max(20),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  isActive: z.boolean().optional().default(true),
  permissions: z.array(staffPermissionItemSchema).default([])
}).strict();

export const staffUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().max(120).optional(),
  mobile: z.string().trim().min(8).max(20).optional(),
  isActive: z.boolean().optional(),
  newPassword: z.string().min(6, 'Password must be at least 6 characters').max(128).optional(),
  permissions: z.array(staffPermissionItemSchema).optional()
}).strict();

// ── 14. Leads Management Schemas ──
export const leadImportRowSchema = z.object({
  name: z.string().max(120).default(''),
  mobile: z.string().max(40).default(''),
  email: z.string().max(120).optional().default(''),
  courseInterest: z.string().max(150).optional().default(''),
  city: z.string().max(100).optional().default(''),
  assignedTo: z.string().max(80).nullable().optional()
}).strict();

export const leadImportConfirmSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  source: z.enum(['excel', 'pdf', 'google_form']),
  rows: z.array(leadImportRowSchema).min(1, 'At least one row is required').max(5000)
}).strict();

export const leadContactSchema = z.object({
  note: z.string().trim().min(2, 'Notes are required when marking a lead contacted').max(2000),
  followUpDate: z.string().trim().max(30).nullable().optional(),
  outcome: z.enum(['interested', 'not_answering', 'call_later', '']).optional().default('')
}).strict();

export const leadNoteCreateSchema = z.object({
  note: z.string().trim().min(2, 'Note is required').max(2000),
  followUpDate: z.string().trim().max(30).nullable().optional(),
  outcome: z.enum(['interested', 'not_answering', 'call_later', '']).optional().default('')
}).strict();

// ── 15. Params & Query Schemas ──
const safeIdRegex = /^[a-zA-Z0-9_-]{1,100}$/;
export const idParamSchema = z.object({ id: z.string().trim().regex(safeIdRegex, 'Invalid ID format') }).strict();
export const courseIdParamSchema = z.object({ courseId: z.string().trim().regex(safeIdRegex, 'Invalid courseId format') }).strict();
export const slugParamSchema = z.object({ slug: z.string().trim().regex(safeIdRegex, 'Invalid slug format') }).strict();
export const enrolmentIdParamSchema = z.object({ enrolmentId: z.string().trim().regex(safeIdRegex, 'Invalid enrolmentId format') }).strict();
export const queryParamSchema = z.object({ query: z.string().trim().min(1).max(120) }).strict();
export const filenameParamSchema = z.object({ filename: z.string().trim().regex(/^[a-f0-9-]+\.(pdf|png|jpg|webp)$/i, 'Invalid filename format') }).strict();

export const enrolmentsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  plan: z.string().trim().max(50).optional(),
  status: z.string().trim().max(30).optional(),
  batch: z.string().trim().max(64).optional(),
  course: z.string().trim().max(64).optional(),
  type: z.string().trim().max(30).optional(),
}).strict();

export const certificatesQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
}).strict();

export const leadsQuerySchema = z.object({
  tab: z.enum(['new', 'contacted', 'converted']).optional(),
  search: z.string().trim().max(120).optional(),
  source: z.string().trim().max(30).optional(),
  staffId: z.string().trim().max(64).optional(),
  dateFrom: z.string().trim().max(30).optional(),
  dateTo: z.string().trim().max(30).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
  limit: z.coerce.number().int().min(5).max(100).optional(),
}).strict();

// ── Validation Middleware Factories ──
export const validateBody = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errorDetails = result.error.issues.map((err: z.ZodIssue) => ({
        field: err.path.join('.'),
        message: err.message
      }));
      return res.status(400).json({
        success: false,
        error: 'Validation failed. Please verify submitted form fields.',
        details: errorDetails
      });
    }
    req.body = result.data;
    next();
  };
};

export const validateQuery = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid query parameters.'
      });
    }
    req.query = result.data as any;
    next();
  };
};

export const validateParams = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid URL parameter format.'
      });
    }
    req.params = result.data as any;
    next();
  };
};
