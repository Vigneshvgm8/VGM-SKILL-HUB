import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import { DB } from './db.js';
import {
  ADMIN_MENUS,
  RbacLeadsDB,
  sanitizeCsvCell,
  hasSupabaseRbac,
  getRbacStorageMode
} from './rbacLeadsDb.js';
import { SupabaseService } from './supabase.js';
import {
  requireAdmin,
  requireSuperAdmin,
  requireMenuPermission
} from './auth.js';
import { adminRateLimiter } from './rateLimiter.js';
import { logSecurityEvent } from './securityLogger.js';
import {
  validateBody,
  validateQuery,
  validateParams,
  idParamSchema,
  leadsQuerySchema,
  leadsSettingsUpdateSchema,
  leadsPreviewBodySchema,
  staffCreateSchema,
  staffUpdateSchema,
  leadImportConfirmSchema,
  leadContactSchema,
  leadNoteCreateSchema
} from './validators.js';
import {
  parseSpreadsheetBuffer,
  parsePdfBuffer,
  parseGoogleSheetUrl
} from './leadParser.js';

export const rbacLeadsRouter = Router();

// Apply admin rate limiter to all RBAC & Leads admin routes
rbacLeadsRouter.use('/admin', adminRateLimiter);

const leadUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 }, // 10 MB max, 1 file
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext === '.xls') {
      return cb(new Error('Legacy .xls format is not supported. Please convert and upload .xlsx or .csv.'));
    }
    const allowed = ['.xlsx', '.csv', '.pdf'];
    if (!allowed.includes(ext)) {
      return cb(new Error('Unsupported file type. Allowed: .xlsx, .csv, .pdf'));
    }
    cb(null, true);
  }
});

// ── 1. Current Authenticated Admin/Staff Profile & Permissions ────────────────
rbacLeadsRouter.get('/admin/me', requireAdmin, async (req: Request, res: Response) => {
  await hasSupabaseRbac();
  res.json({
    success: true,
    user: req.adminUser,
    menus: ADMIN_MENUS,
    rbacStorage: getRbacStorageMode(),
    dbMode: SupabaseService.isAvailable() ? 'supabase' : 'local_fallback'
  });
});

// ── 1b. Migrate Local RBAC & Leads Store -> Supabase (Super Admin Only) ──────
rbacLeadsRouter.post('/admin/rbac/sync-to-supabase', requireSuperAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await RbacLeadsDB.syncLocalStoreToSupabase();
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }

    logSecurityEvent({
      event: 'admin_mutation',
      req,
      actorId: req.adminUser?.userId,
      actorName: req.adminUser?.name,
      actorRole: req.adminUser?.role,
      targetType: 'rbac_sync',
      details: result.summary
    });

    res.json({ success: true, summary: result.summary });
  } catch (err) {
    next(err);
  }
});

// ── 2. Users & Roles (Super Admin Only) ───────────────────────────────────────
rbacLeadsRouter.get('/admin/staff', requireSuperAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await RbacLeadsDB.listUsers();
    res.json({ success: true, users, menus: ADMIN_MENUS });
  } catch (err) {
    next(err);
  }
});

rbacLeadsRouter.post('/admin/staff', requireSuperAdmin, validateBody(staffCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await RbacLeadsDB.getUserByEmail(req.body.email);
    if (existing) {
      return res.status(409).json({ success: false, error: 'A staff user with this email already exists.' });
    }

    const created = await RbacLeadsDB.createStaffUser({
      ...req.body,
      role: 'staff',
      createdBy: req.adminUser?.userId || 'super_admin'
    });

    await RbacLeadsDB.logActivity({
      actorId: req.adminUser?.userId || 'super_admin',
      actorName: req.adminUser?.name || 'Super Admin',
      actorRole: 'super_admin',
      action: 'staff_created',
      targetType: 'admin_user',
      targetId: created.id,
      details: { email: created.email, name: created.name }
    });

    logSecurityEvent({
      event: 'admin_mutation',
      req,
      actorId: req.adminUser?.userId,
      actorName: req.adminUser?.name,
      actorRole: req.adminUser?.role,
      targetType: 'admin_user',
      targetId: created.id,
      details: { action: 'staff_created', email: created.email }
    });

    res.status(201).json({ success: true, user: created });
  } catch (err) {
    next(err);
  }
});

rbacLeadsRouter.put('/admin/staff/:id', requireSuperAdmin, validateParams(idParamSchema), validateBody(staffUpdateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updated = await RbacLeadsDB.updateStaffUser(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Staff user not found.' });
    }

    await RbacLeadsDB.logActivity({
      actorId: req.adminUser?.userId || 'super_admin',
      actorName: req.adminUser?.name || 'Super Admin',
      actorRole: 'super_admin',
      action: req.body.permissions ? 'staff_permissions_updated' : 'staff_updated',
      targetType: 'admin_user',
      targetId: updated.id,
      details: {
        email: updated.email,
        isActive: updated.isActive,
        passwordReset: Boolean(req.body.newPassword)
      }
    });

    if (req.body.newPassword) {
      logSecurityEvent({
        event: 'password_changed',
        req,
        actorId: req.adminUser?.userId,
        actorName: req.adminUser?.name,
        actorRole: req.adminUser?.role,
        targetType: 'admin_user',
        targetId: updated.id,
        details: { targetEmail: updated.email }
      });
    }

    res.json({ success: true, user: updated });
  } catch (err) {
    next(err);
  }
});

rbacLeadsRouter.delete('/admin/staff/:id', requireSuperAdmin, validateParams(idParamSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const target = await RbacLeadsDB.getUserById(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, error: 'Staff user not found.' });
    }
    await RbacLeadsDB.deleteStaffUser(req.params.id);
    await RbacLeadsDB.logActivity({
      actorId: req.adminUser?.userId || 'super_admin',
      actorName: req.adminUser?.name || 'Super Admin',
      actorRole: 'super_admin',
      action: 'staff_deleted',
      targetType: 'admin_user',
      targetId: req.params.id,
      details: { email: target.email, name: target.name }
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

rbacLeadsRouter.get('/admin/activity-logs', requireSuperAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await RbacLeadsDB.getActivityLogs(100);
    res.json({ success: true, logs });
  } catch (err) {
    next(err);
  }
});

// ── 3. Leads Settings & Upload History ────────────────────────────────────────
rbacLeadsRouter.get('/admin/leads/settings', requireMenuPermission('leads', 'view'), (_req: Request, res: Response) => {
  res.json({ success: true, settings: RbacLeadsDB.getLeadSettings() });
});

rbacLeadsRouter.put('/admin/leads/settings', requireSuperAdmin, validateBody(leadsSettingsUpdateSchema), (req: Request, res: Response) => {
  const settings = RbacLeadsDB.updateLeadSettings({
    requireLeadAssignment: req.body.requireLeadAssignment
  });
  logSecurityEvent({
    event: 'admin_mutation',
    req,
    actorId: req.adminUser?.userId,
    actorName: req.adminUser?.name,
    actorRole: req.adminUser?.role,
    targetType: 'lead_settings',
    details: { requireLeadAssignment: settings.requireLeadAssignment }
  });
  res.json({ success: true, settings });
});

rbacLeadsRouter.get('/admin/leads/uploads', requireSuperAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const uploads = await RbacLeadsDB.getLeadUploads();
    res.json({ success: true, uploads });
  } catch (err) {
    next(err);
  }
});

// ── 4. Lead Upload Preview (Excel / PDF / Google Form) - Super Admin Only ─────
rbacLeadsRouter.post(
  '/admin/leads/preview',
  requireSuperAdmin,
  (req: Request, res: Response, next: NextFunction) => {
    leadUploadMiddleware.single('file')(req, res, (err: any) => {
      if (err) {
        return res.status(400).json({ success: false, error: err.message || 'File upload failed.' });
      }
      next();
    });
  },
  validateBody(leadsPreviewBodySchema),
  async (req: Request, res: Response) => {
    try {
      const source = String(req.body?.source || '').trim();
      const googleSheetUrl = String(req.body?.googleSheetUrl || '').trim();

      if (source === 'google_form' || googleSheetUrl) {
        if (!googleSheetUrl) {
          return res.status(400).json({ success: false, error: 'Google Sheets URL is required.' });
        }
        const parsed = await parseGoogleSheetUrl(googleSheetUrl);
        return res.json({
          success: true,
          fileName: 'Google Form Responses',
          source: 'google_form',
          ...parsed,
          totalRows: parsed.rows.length
        });
      }

      if (!req.file) {
        return res.status(400).json({ success: false, error: 'Please select a file (.xlsx, .csv, or .pdf).' });
      }

      const ext = path.extname(req.file.originalname).toLowerCase();
      if (ext === '.pdf') {
        const parsed = await parsePdfBuffer(req.file.buffer);
        return res.json({
          success: true,
          fileName: path.basename(req.file.originalname),
          source: 'pdf',
          ...parsed,
          totalRows: parsed.rows.length
        });
      }

      const parsed = await parseSpreadsheetBuffer(req.file.buffer, ext);
      return res.json({
        success: true,
        fileName: path.basename(req.file.originalname),
        source: 'excel',
        ...parsed,
        totalRows: parsed.rows.length
      });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err?.message || 'Failed to parse lead source.' });
    }
  }
);

// ── 5. Lead Import Confirm - Super Admin Only ─────────────────────────────────
rbacLeadsRouter.post(
  '/admin/leads/import',
  requireSuperAdmin,
  validateBody(leadImportConfirmSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sanitizedRows = req.body.rows.map((r: any) => ({
        name: sanitizeCsvCell(r.name),
        mobile: String(r.mobile || '').trim(),
        email: sanitizeCsvCell(r.email || ''),
        courseInterest: sanitizeCsvCell(r.courseInterest || ''),
        city: sanitizeCsvCell(r.city || ''),
        assignedTo: r.assignedTo || null
      }));

      const result = await RbacLeadsDB.importLeads({
        fileName: sanitizeCsvCell(req.body.fileName),
        source: req.body.source,
        uploadedBy: req.adminUser?.userId || 'super_admin',
        uploadedByName: req.adminUser?.name || 'Super Admin',
        rows: sanitizedRows
      });

      await RbacLeadsDB.logActivity({
        actorId: req.adminUser?.userId || 'super_admin',
        actorName: req.adminUser?.name || 'Super Admin',
        actorRole: 'super_admin',
        action: 'leads_uploaded',
        targetType: 'lead_upload',
        targetId: result.upload.id,
        details: result.summary
      });

      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

// ── 6. Get Leads (Tab 1 / Tab 2 / Tab 3) ─────────────────────────────────────
rbacLeadsRouter.get('/admin/leads', requireMenuPermission('leads', 'view'), validateQuery(leadsQuerySchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tab = String(req.query.tab || 'new').toLowerCase();
    const search = String(req.query.search || '').trim().toLowerCase();
    const sourceFilter = String(req.query.source || 'all').toLowerCase();
    const staffFilter = String(req.query.staffId || 'all');
    const dateFrom = String(req.query.dateFrom || '').trim();
    const dateTo = String(req.query.dateTo || '').trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 20));

    const user = req.adminUser!;
    const isSuperAdmin = user.role === 'super_admin';
    const enrolments = DB.getEnrolments();

    if (tab === 'contacted' || tab === 'converted') {
      await RbacLeadsDB.syncAllContactedLeadsWithEnrolments(enrolments);
    }

    const allLeads = await RbacLeadsDB.getAllLeads();
    const settings = RbacLeadsDB.getLeadSettings();

    const myOrFilteredLeads = allLeads.filter(l => {
      if (!isSuperAdmin) return l.contactedBy === user.userId;
      if (staffFilter !== 'all') return l.contactedBy === staffFilter;
      return true;
    });
    const totalContacted = myOrFilteredLeads.filter(l => l.status === 'contacted' || l.status === 'converted').length;
    const totalConverted = myOrFilteredLeads.filter(l => l.status === 'converted').length;
    const conversionRate = totalContacted > 0 ? Math.round((totalConverted / totalContacted) * 1000) / 10 : 0;

    let filtered = allLeads.filter(l => {
      if (tab === 'new') {
        if (l.status !== 'new') return false;
        if (!isSuperAdmin && settings.requireLeadAssignment) {
          return l.assignedTo === user.userId;
        }
        return true;
      }
      if (tab === 'contacted') {
        if (l.status !== 'contacted') return false;
        if (!isSuperAdmin) return l.contactedBy === user.userId;
        if (staffFilter !== 'all') return l.contactedBy === staffFilter;
        return true;
      }
      if (tab === 'converted') {
        if (l.status !== 'converted') return false;
        if (!isSuperAdmin) return l.contactedBy === user.userId;
        if (staffFilter !== 'all') return l.contactedBy === staffFilter;
        return true;
      }
      return true;
    });

    if (sourceFilter !== 'all') {
      filtered = filtered.filter(l => l.source === sourceFilter);
    }

    if (search) {
      filtered = filtered.filter(
        l =>
          l.name.toLowerCase().includes(search) ||
          l.mobile.toLowerCase().includes(search) ||
          l.normalizedMobile.includes(search) ||
          l.email.toLowerCase().includes(search) ||
          l.courseInterest.toLowerCase().includes(search)
      );
    }

    if (dateFrom) {
      const fromTs = new Date(dateFrom).getTime();
      if (!Number.isNaN(fromTs)) {
        filtered = filtered.filter(l => {
          const d = tab === 'converted' ? (l.convertedAt || l.createdAt) : tab === 'contacted' ? (l.contactedAt || l.createdAt) : l.createdAt;
          return new Date(d).getTime() >= fromTs;
        });
      }
    }

    if (dateTo) {
      const toTs = new Date(dateTo).getTime() + 86400000 - 1;
      if (!Number.isNaN(toTs)) {
        filtered = filtered.filter(l => {
          const d = tab === 'converted' ? (l.convertedAt || l.createdAt) : tab === 'contacted' ? (l.contactedAt || l.createdAt) : l.createdAt;
          return new Date(d).getTime() <= toTs;
        });
      }
    }

    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / limit));
    const safePage = Math.min(page, totalPages);
    const paginated = filtered.slice((safePage - 1) * limit, safePage * limit);

    const notes = await RbacLeadsDB.getNotesByLeadIds(paginated.map(l => l.id));
    const notesByLead = new Map<string, typeof notes>();
    for (const n of notes) {
      const arr = notesByLead.get(n.leadId) || [];
      arr.push(n);
      notesByLead.set(n.leadId, arr);
    }

    const enrolmentMap = new Map(enrolments.map(e => [e.id, e]));
    const todayStr = new Date().toISOString().slice(0, 10);

    const enriched = paginated.map(l => {
      const leadNotes = notesByLead.get(l.id) || [];
      const latestNote = leadNotes[0] || null;
      const followUpDate = latestNote?.followUpDate || null;
      const isOverdue = Boolean(followUpDate && l.status === 'contacted' && followUpDate < todayStr);
      const student = l.studentId ? enrolmentMap.get(l.studentId) || null : null;

      return {
        ...l,
        notes: leadNotes,
        latestNote: latestNote?.note || '',
        followUpDate,
        outcome: latestNote?.outcome || '',
        isOverdue,
        student: student
          ? {
              id: student.id,
              courseTitle: student.courseTitle,
              planName: student.planName,
              batchLabel: student.batchLabel,
              registrationDate: student.createdAt,
              paymentStatus: student.payment.status
            }
          : null
      };
    });

    const counts = {
      new: allLeads.filter(l => l.status === 'new' && (isSuperAdmin || !settings.requireLeadAssignment || l.assignedTo === user.userId)).length,
      contacted: allLeads.filter(l => l.status === 'contacted' && (isSuperAdmin || l.contactedBy === user.userId)).length,
      converted: allLeads.filter(l => l.status === 'converted' && (isSuperAdmin || l.contactedBy === user.userId)).length
    };

    res.json({
      success: true,
      leads: enriched,
      pagination: { page: safePage, limit, totalCount, totalPages },
      counts,
      summary: { totalContacted, totalConverted, conversionRate },
      settings
    });
  } catch (err) {
    next(err);
  }
});

// ── 7. Mark Lead as Contacted (Tab 1 -> Tab 2, double-claim protected) ────────
rbacLeadsRouter.post(
  '/admin/leads/:id/contact',
  requireMenuPermission('leads', 'edit'),
  validateParams(idParamSchema),
  validateBody(leadContactSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.adminUser!;
      const result = await RbacLeadsDB.contactLead({
        leadId: req.params.id,
        staffId: user.userId,
        staffName: user.name,
        note: req.body.note,
        followUpDate: req.body.followUpDate || null,
        outcome: req.body.outcome || ''
      });

      if (!result.ok) {
        const status = result.reason === 'ALREADY_CLAIMED' ? 409 : 404;
        return res.status(status).json({ success: false, error: result.message, code: result.reason });
      }

      await RbacLeadsDB.logActivity({
        actorId: user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: 'lead_contacted',
        targetType: 'lead',
        targetId: req.params.id,
        details: { outcome: req.body.outcome || '', followUpDate: req.body.followUpDate || null }
      });

      res.json({ success: true, lead: result.lead, note: result.note });
    } catch (err) {
      next(err);
    }
  }
);

// ── 8. Add Note / Follow-up to Contacted Lead (Tab 2) ─────────────────────────
rbacLeadsRouter.post(
  '/admin/leads/:id/notes',
  requireMenuPermission('leads', 'edit'),
  validateParams(idParamSchema),
  validateBody(leadNoteCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.adminUser!;
      const result = await RbacLeadsDB.addLeadNote({
        leadId: req.params.id,
        staffId: user.userId,
        staffName: user.name,
        staffRole: user.role,
        note: req.body.note,
        followUpDate: req.body.followUpDate || null,
        outcome: req.body.outcome || ''
      });

      if (!result.ok) {
        return res.status(result.status).json({ success: false, error: result.message });
      }

      await RbacLeadsDB.logActivity({
        actorId: user.userId,
        actorName: user.name,
        actorRole: user.role,
        action: 'lead_note_added',
        targetType: 'lead',
        targetId: req.params.id,
        details: { outcome: req.body.outcome || '', followUpDate: req.body.followUpDate || null }
      });

      res.json({ success: true, note: result.note });
    } catch (err) {
      next(err);
    }
  }
);
