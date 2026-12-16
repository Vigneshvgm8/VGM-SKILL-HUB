import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { supabaseClient, isSupabaseConfigured } from './supabase.js';
import type { Enrolment } from './db.js';

export const ADMIN_MENUS = [
  { key: 'enrolments', label: 'Enrolments' },
  { key: 'courses', label: 'Courses & Tracks' },
  { key: 'plans', label: 'Tuition & Plans' },
  { key: 'certificates', label: 'Certificates' },
  { key: 'projects', label: 'Project Analysis' },
  { key: 'coupons', label: 'Discount Coupons' },
  { key: 'leads', label: 'Leads' }
] as const;

export type AdminMenuKey = (typeof ADMIN_MENUS)[number]['key'] | 'users_roles';
export type PermissionAction = 'view' | 'create' | 'edit' | 'delete';
export type UserRole = 'super_admin' | 'staff';

export interface StaffPermission {
  userId: string;
  menuKey: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  mobile: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  tokenVersion: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type LeadSource = 'excel' | 'pdf' | 'google_form';
export type LeadStatus = 'new' | 'contacted' | 'converted';

export interface LeadUpload {
  id: string;
  fileName: string;
  source: LeadSource;
  total: number;
  imported: number;
  duplicates: number;
  invalid: number;
  uploadedBy: string;
  uploadedByName: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  mobile: string;
  normalizedMobile: string;
  email: string;
  courseInterest: string;
  city: string;
  source: LeadSource;
  status: LeadStatus;
  assignedTo: string | null;
  contactedBy: string | null;
  contactedByName: string;
  contactedAt: string | null;
  convertedAt: string | null;
  studentId: string | null;
  uploadId: string | null;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadNote {
  id: string;
  leadId: string;
  staffId: string;
  staffName: string;
  note: string;
  followUpDate: string | null;
  outcome: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, any>;
  createdAt: string;
}

interface LocalRbacLeadsStore {
  users: AdminUser[];
  permissions: StaffPermission[];
  leadUploads: LeadUpload[];
  leads: Lead[];
  leadNotes: LeadNote[];
  activityLogs: ActivityLog[];
  settings: {
    requireLeadAssignment: boolean;
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
const STORE_FILE = path.join(DATA_DIR, 'rbac_leads.json');

function loadStore(): LocalRbacLeadsStore {
  const defaultStore: LocalRbacLeadsStore = {
    users: [],
    permissions: [],
    leadUploads: [],
    leads: [],
    leadNotes: [],
    activityLogs: [],
    settings: {
      requireLeadAssignment: false
    }
  };
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8'));
      return {
        ...defaultStore,
        ...parsed,
        settings: { ...defaultStore.settings, ...(parsed?.settings || {}) }
      };
    }
  } catch (err) {
    console.error('[RBAC_LEADS] Failed to load local store:', err);
  }
  fs.writeFileSync(STORE_FILE, JSON.stringify(defaultStore, null, 2), 'utf-8');
  return defaultStore;
}

const store: LocalRbacLeadsStore = loadStore();

function saveStore() {
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('[RBAC_LEADS] Failed to save local store:', err);
  }
}

// ── Mobile Normalization & Sanitization ─────────────────────────────────────
export function normalizeMobile(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  let digits = String(raw).replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (!/^\d{10}$/.test(digits)) return null;
  return digits;
}

export function sanitizeCsvCell(val: unknown): string {
  const s = String(val ?? '').trim();
  if (/^[=+\-@\t\r]/.test(s)) {
    return `'${s}`;
  }
  return s;
}

// ── Password Hashing (scrypt + random salt) ─────────────────────────────────
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

export function verifyPasswordHash(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

// ── Supabase Row Mappers ────────────────────────────────────────────────────
function mapUserFromDb(r: any): AdminUser {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    mobile: r.mobile || '',
    passwordHash: r.password_hash,
    role: r.role,
    isActive: Boolean(r.is_active),
    tokenVersion: Number(r.token_version || 1),
    createdBy: r.created_by || 'super_admin',
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

function mapPermissionFromDb(r: any): StaffPermission {
  return {
    userId: r.user_id,
    menuKey: r.menu_key,
    canView: Boolean(r.can_view),
    canCreate: Boolean(r.can_create),
    canEdit: Boolean(r.can_edit),
    canDelete: Boolean(r.can_delete)
  };
}

function mapLeadFromDb(r: any): Lead {
  return {
    id: r.id,
    name: r.name,
    mobile: r.mobile,
    normalizedMobile: r.normalized_mobile,
    email: r.email || '',
    courseInterest: r.course_interest || '',
    city: r.city || '',
    source: r.source,
    status: r.status,
    assignedTo: r.assigned_to || null,
    contactedBy: r.contacted_by || null,
    contactedByName: r.contacted_by_name || '',
    contactedAt: r.contacted_at || null,
    convertedAt: r.converted_at || null,
    studentId: r.student_id || null,
    uploadId: r.upload_id || null,
    uploadedBy: r.uploaded_by || 'Super Admin',
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

function mapLeadNoteFromDb(r: any): LeadNote {
  return {
    id: r.id,
    leadId: r.lead_id,
    staffId: r.staff_id,
    staffName: r.staff_name || 'Staff',
    note: r.note,
    followUpDate: r.follow_up_date || null,
    outcome: r.outcome || '',
    createdAt: r.created_at
  };
}

function mapUploadFromDb(r: any): LeadUpload {
  return {
    id: r.id,
    fileName: r.file_name,
    source: r.source,
    total: Number(r.total || 0),
    imported: Number(r.imported || 0),
    duplicates: Number(r.duplicates || 0),
    invalid: Number(r.invalid || 0),
    uploadedBy: r.uploaded_by,
    uploadedByName: r.uploaded_by_name || 'Super Admin',
    createdAt: r.created_at
  };
}

function mapActivityFromDb(r: any): ActivityLog {
  return {
    id: r.id,
    actorId: r.actor_id,
    actorName: r.actor_name || 'System',
    actorRole: r.actor_role || 'staff',
    action: r.action,
    targetType: r.target_type,
    targetId: r.target_id || '',
    details: r.details || {},
    createdAt: r.created_at
  };
}

// Track whether Supabase tables from migration 002 exist
let supabaseRbacTablesReady: boolean | null = null;
let lastRbacCheckAt = 0;
const RBAC_RETRY_INTERVAL_MS = 30_000;

export async function hasSupabaseRbac(): Promise<boolean> {
  if (!isSupabaseConfigured || !supabaseClient) {
    supabaseRbacTablesReady = false;
    return false;
  }
  if (supabaseRbacTablesReady === true) return true;
  const now = Date.now();
  if (supabaseRbacTablesReady === false && now - lastRbacCheckAt < RBAC_RETRY_INTERVAL_MS) {
    return false;
  }
  lastRbacCheckAt = now;
  try {
    const { error } = await supabaseClient.from('admin_users').select('id').limit(1);
    supabaseRbacTablesReady = !error;
    if (error) {
      console.warn('[RBAC_LEADS] Supabase migration 002 tables not detected yet, using local store:', error.message);
    }
    return supabaseRbacTablesReady;
  } catch {
    supabaseRbacTablesReady = false;
    return false;
  }
}

export function getRbacStorageMode(): 'supabase' | 'local_fallback' {
  return supabaseRbacTablesReady === true ? 'supabase' : 'local_fallback';
}

export const RbacLeadsDB = {
  // ── Activity Logging ──────────────────────────────────────────────────────
  async logActivity(entry: Omit<ActivityLog, 'id' | 'createdAt'>): Promise<void> {
    const log: ActivityLog = {
      id: `act-${crypto.randomBytes(6).toString('hex')}`,
      ...entry,
      createdAt: new Date().toISOString()
    };
    store.activityLogs.unshift(log);
    if (store.activityLogs.length > 500) store.activityLogs = store.activityLogs.slice(0, 500);
    saveStore();

    if (await hasSupabaseRbac()) {
      await supabaseClient!.from('activity_logs').insert({
        actor_id: entry.actorId,
        actor_name: entry.actorName,
        actor_role: entry.actorRole,
        action: entry.action,
        target_type: entry.targetType,
        target_id: entry.targetId,
        details: entry.details
      }).then(({ error }) => {
        if (error) console.error('[SUPABASE] logActivity error:', error.message);
      });
    }
  },

  async getActivityLogs(limit = 100): Promise<ActivityLog[]> {
    if (await hasSupabaseRbac()) {
      const { data, error } = await supabaseClient!
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (!error && data) return data.map(mapActivityFromDb);
    }
    return store.activityLogs.slice(0, limit);
  },

  // ── Staff & Admin Users ───────────────────────────────────────────────────
  async getUserById(id: string): Promise<AdminUser | null> {
    if (await hasSupabaseRbac()) {
      const { data, error } = await supabaseClient!
        .from('admin_users')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (!error && data) return mapUserFromDb(data);
    }
    return store.users.find(u => u.id === id) || null;
  },

  async getUserByEmail(email: string): Promise<AdminUser | null> {
    const clean = email.trim().toLowerCase();
    if (await hasSupabaseRbac()) {
      const { data, error } = await supabaseClient!
        .from('admin_users')
        .select('*')
        .ilike('email', clean)
        .maybeSingle();
      if (!error && data) return mapUserFromDb(data);
    }
    return store.users.find(u => u.email.toLowerCase() === clean) || null;
  },

  async listUsers(): Promise<Array<Omit<AdminUser, 'passwordHash'> & { permissions: StaffPermission[] }>> {
    let users = store.users;
    let perms = store.permissions;

    if (await hasSupabaseRbac()) {
      const [uRes, pRes] = await Promise.all([
        supabaseClient!.from('admin_users').select('*').order('created_at', { ascending: false }),
        supabaseClient!.from('staff_permissions').select('*')
      ]);
      if (!uRes.error && uRes.data) users = uRes.data.map(mapUserFromDb);
      if (!pRes.error && pRes.data) perms = pRes.data.map(mapPermissionFromDb);
    }

    return users.map(({ passwordHash: _ph, ...rest }) => ({
      ...rest,
      permissions: perms.filter(p => p.userId === rest.id)
    }));
  },

  async getPermissionsForUser(userId: string): Promise<StaffPermission[]> {
    if (await hasSupabaseRbac()) {
      const { data, error } = await supabaseClient!
        .from('staff_permissions')
        .select('*')
        .eq('user_id', userId);
      if (!error && data) return data.map(mapPermissionFromDb);
    }
    return store.permissions.filter(p => p.userId === userId);
  },

  async createStaffUser(input: {
    name: string;
    email: string;
    mobile: string;
    password: string;
    role?: UserRole;
    isActive?: boolean;
    createdBy: string;
    permissions: Array<{
      menuKey: string;
      canView: boolean;
      canCreate: boolean;
      canEdit: boolean;
      canDelete: boolean;
    }>;
  }): Promise<Omit<AdminUser, 'passwordHash'> & { permissions: StaffPermission[] }> {
    const now = new Date().toISOString();
    const id = `usr-${crypto.randomBytes(5).toString('hex')}`;
    const email = input.email.trim().toLowerCase();
    const passwordHash = hashPassword(input.password);
    const role: UserRole = input.role === 'super_admin' ? 'super_admin' : 'staff';
    const isActive = input.isActive !== false;

    const newUser: AdminUser = {
      id,
      name: input.name.trim(),
      email,
      mobile: input.mobile.trim(),
      passwordHash,
      role,
      isActive,
      tokenVersion: 1,
      createdBy: input.createdBy,
      createdAt: now,
      updatedAt: now
    };

    const userPerms: StaffPermission[] = input.permissions.map(p => ({
      userId: id,
      menuKey: p.menuKey,
      canView: Boolean(p.canView),
      canCreate: Boolean(p.canCreate),
      canEdit: Boolean(p.canEdit),
      canDelete: Boolean(p.canDelete)
    }));

    if (await hasSupabaseRbac()) {
      const { error: uErr } = await supabaseClient!.from('admin_users').insert({
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        mobile: newUser.mobile,
        password_hash: newUser.passwordHash,
        role: newUser.role,
        is_active: newUser.isActive,
        token_version: newUser.tokenVersion,
        created_by: newUser.createdBy,
        created_at: now,
        updated_at: now
      });
      if (uErr) throw new Error(uErr.message);

      if (userPerms.length > 0) {
        const { error: pErr } = await supabaseClient!.from('staff_permissions').insert(
          userPerms.map(p => ({
            user_id: p.userId,
            menu_key: p.menuKey,
            can_view: p.canView,
            can_create: p.canCreate,
            can_edit: p.canEdit,
            can_delete: p.canDelete
          }))
        );
        if (pErr) throw new Error(pErr.message);
      }
    }

    store.users.unshift(newUser);
    store.permissions.push(...userPerms);
    saveStore();

    const { passwordHash: _ph, ...safeUser } = newUser;
    return { ...safeUser, permissions: userPerms };
  },

  async updateStaffUser(
    id: string,
    updates: {
      name?: string;
      email?: string;
      mobile?: string;
      isActive?: boolean;
      newPassword?: string;
      permissions?: Array<{
        menuKey: string;
        canView: boolean;
        canCreate: boolean;
        canEdit: boolean;
        canDelete: boolean;
      }>;
    }
  ): Promise<(Omit<AdminUser, 'passwordHash'> & { permissions: StaffPermission[] }) | null> {
    const existing = await this.getUserById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const shouldInvalidateTokens = updates.isActive === false || Boolean(updates.newPassword);
    const nextTokenVersion = shouldInvalidateTokens ? existing.tokenVersion + 1 : existing.tokenVersion;

    const updatedUser: AdminUser = {
      ...existing,
      name: updates.name !== undefined ? updates.name.trim() : existing.name,
      email: updates.email !== undefined ? updates.email.trim().toLowerCase() : existing.email,
      mobile: updates.mobile !== undefined ? updates.mobile.trim() : existing.mobile,
      isActive: updates.isActive !== undefined ? updates.isActive : existing.isActive,
      passwordHash: updates.newPassword ? hashPassword(updates.newPassword) : existing.passwordHash,
      tokenVersion: nextTokenVersion,
      updatedAt: now
    };

    if (await hasSupabaseRbac()) {
      const { error } = await supabaseClient!
        .from('admin_users')
        .update({
          name: updatedUser.name,
          email: updatedUser.email,
          mobile: updatedUser.mobile,
          is_active: updatedUser.isActive,
          password_hash: updatedUser.passwordHash,
          token_version: updatedUser.tokenVersion,
          updated_at: now
        })
        .eq('id', id);
      if (error) throw new Error(error.message);

      if (updates.permissions) {
        await supabaseClient!.from('staff_permissions').delete().eq('user_id', id);
        if (updates.permissions.length > 0) {
          const { error: pErr } = await supabaseClient!.from('staff_permissions').insert(
            updates.permissions.map(p => ({
              user_id: id,
              menu_key: p.menuKey,
              can_view: Boolean(p.canView),
              can_create: Boolean(p.canCreate),
              can_edit: Boolean(p.canEdit),
              can_delete: Boolean(p.canDelete)
            }))
          );
          if (pErr) throw new Error(pErr.message);
        }
      }
    }

    const idx = store.users.findIndex(u => u.id === id);
    if (idx !== -1) store.users[idx] = updatedUser;
    else store.users.push(updatedUser);

    if (updates.permissions) {
      store.permissions = store.permissions.filter(p => p.userId !== id);
      store.permissions.push(
        ...updates.permissions.map(p => ({
          userId: id,
          menuKey: p.menuKey,
          canView: Boolean(p.canView),
          canCreate: Boolean(p.canCreate),
          canEdit: Boolean(p.canEdit),
          canDelete: Boolean(p.canDelete)
        }))
      );
    }
    saveStore();

    const perms = await this.getPermissionsForUser(id);
    const { passwordHash: _ph, ...safe } = updatedUser;
    return { ...safe, permissions: perms };
  },

  async deleteStaffUser(id: string): Promise<boolean> {
    if (await hasSupabaseRbac()) {
      const { error } = await supabaseClient!.from('admin_users').delete().eq('id', id);
      if (error) throw new Error(error.message);
    }
    const initLen = store.users.length;
    store.users = store.users.filter(u => u.id !== id);
    store.permissions = store.permissions.filter(p => p.userId !== id);
    saveStore();
    return store.users.length !== initLen || true;
  },

  // ── Lead Settings ─────────────────────────────────────────────────────────
  getLeadSettings() {
    return store.settings;
  },

  updateLeadSettings(updates: { requireLeadAssignment?: boolean }) {
    if (typeof updates.requireLeadAssignment === 'boolean') {
      store.settings.requireLeadAssignment = updates.requireLeadAssignment;
    }
    saveStore();
    return store.settings;
  },

  // ── Lead Uploads & Import ─────────────────────────────────────────────────
  async getLeadUploads(): Promise<LeadUpload[]> {
    if (await hasSupabaseRbac()) {
      const { data, error } = await supabaseClient!
        .from('lead_uploads')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (!error && data) return data.map(mapUploadFromDb);
    }
    return store.leadUploads;
  },

  async importLeads(params: {
    fileName: string;
    source: LeadSource;
    uploadedBy: string;
    uploadedByName: string;
    rows: Array<{
      name: string;
      mobile: string;
      email?: string;
      courseInterest?: string;
      city?: string;
      assignedTo?: string | null;
    }>;
  }): Promise<{
    upload: LeadUpload;
    summary: { total: number; imported: number; duplicates: number; invalid: number };
    errors: Array<{ rowNumber: number; name: string; mobile: string; reason: string }>;
  }> {
    const now = new Date().toISOString();
    const uploadId = `upl-${crypto.randomBytes(5).toString('hex')}`;

    // Collect existing normalized mobiles from DB or local store
    const existingMobiles = new Set<string>();
    if (await hasSupabaseRbac()) {
      const { data } = await supabaseClient!.from('leads').select('normalized_mobile');
      if (data) data.forEach((r: any) => existingMobiles.add(r.normalized_mobile));
    } else {
      store.leads.forEach(l => existingMobiles.add(l.normalizedMobile));
    }

    const errors: Array<{ rowNumber: number; name: string; mobile: string; reason: string }> = [];
    const toInsert: Lead[] = [];
    let duplicates = 0;
    let invalid = 0;

    params.rows.forEach((raw, idx) => {
      const rowNumber = idx + 1;
      const name = String(raw.name || '').trim();
      const rawMobile = String(raw.mobile || '').trim();
      const normalized = normalizeMobile(rawMobile);

      if (!name) {
        invalid++;
        errors.push({ rowNumber, name, mobile: rawMobile, reason: 'Missing lead name' });
        return;
      }
      if (!normalized) {
        invalid++;
        errors.push({ rowNumber, name, mobile: rawMobile, reason: 'Invalid 10-digit mobile number' });
        return;
      }
      if (existingMobiles.has(normalized)) {
        duplicates++;
        errors.push({ rowNumber, name, mobile: rawMobile, reason: 'Duplicate mobile number already exists' });
        return;
      }

      existingMobiles.add(normalized);
      toInsert.push({
        id: `lead-${crypto.randomBytes(5).toString('hex')}`,
        name,
        mobile: rawMobile,
        normalizedMobile: normalized,
        email: String(raw.email || '').trim(),
        courseInterest: String(raw.courseInterest || '').trim(),
        city: String(raw.city || '').trim(),
        source: params.source,
        status: 'new',
        assignedTo: raw.assignedTo || null,
        contactedBy: null,
        contactedByName: '',
        contactedAt: null,
        convertedAt: null,
        studentId: null,
        uploadId,
        uploadedBy: params.uploadedByName,
        createdAt: now,
        updatedAt: now
      });
    });

    const upload: LeadUpload = {
      id: uploadId,
      fileName: params.fileName,
      source: params.source,
      total: params.rows.length,
      imported: toInsert.length,
      duplicates,
      invalid,
      uploadedBy: params.uploadedBy,
      uploadedByName: params.uploadedByName,
      createdAt: now
    };

    if (await hasSupabaseRbac()) {
      const { error: uplErr } = await supabaseClient!.from('lead_uploads').insert({
        id: upload.id,
        file_name: upload.fileName,
        source: upload.source,
        total: upload.total,
        imported: upload.imported,
        duplicates: upload.duplicates,
        invalid: upload.invalid,
        uploaded_by: upload.uploadedBy,
        uploaded_by_name: upload.uploadedByName,
        created_at: upload.createdAt
      });
      if (uplErr) throw new Error(uplErr.message);

      if (toInsert.length > 0) {
        // Chunk inserts in batches of 200
        for (let i = 0; i < toInsert.length; i += 200) {
          const chunk = toInsert.slice(i, i + 200).map(l => ({
            id: l.id,
            name: l.name,
            mobile: l.mobile,
            normalized_mobile: l.normalizedMobile,
            email: l.email,
            course_interest: l.courseInterest,
            city: l.city,
            source: l.source,
            status: l.status,
            assigned_to: l.assignedTo,
            upload_id: l.uploadId,
            uploaded_by: l.uploadedBy,
            created_at: l.createdAt,
            updated_at: l.updatedAt
          }));
          const { error: insErr } = await supabaseClient!.from('leads').insert(chunk);
          if (insErr) throw new Error(insErr.message);
        }
      }
    }

    store.leadUploads.unshift(upload);
    store.leads.unshift(...toInsert);
    saveStore();

    return {
      upload,
      summary: {
        total: upload.total,
        imported: upload.imported,
        duplicates: upload.duplicates,
        invalid: upload.invalid
      },
      errors
    };
  },

  // ── Leads Queries & Lifecycle ─────────────────────────────────────────────
  async getAllLeads(): Promise<Lead[]> {
    if (await hasSupabaseRbac()) {
      const { data, error } = await supabaseClient!
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) return data.map(mapLeadFromDb);
    }
    return store.leads;
  },

  async getNotesByLeadIds(leadIds: string[]): Promise<LeadNote[]> {
    if (leadIds.length === 0) return [];
    if (await hasSupabaseRbac()) {
      const { data, error } = await supabaseClient!
        .from('lead_notes')
        .select('*')
        .in('lead_id', leadIds)
        .order('created_at', { ascending: false });
      if (!error && data) return data.map(mapLeadNoteFromDb);
    }
    const idSet = new Set(leadIds);
    return store.leadNotes
      .filter(n => idSet.has(n.leadId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async contactLead(params: {
    leadId: string;
    staffId: string;
    staffName: string;
    note: string;
    followUpDate?: string | null;
    outcome?: string;
  }): Promise<{ ok: true; lead: Lead; note: LeadNote } | { ok: false; reason: 'NOT_FOUND' | 'ALREADY_CLAIMED'; message: string }> {
    const now = new Date().toISOString();

    if (await hasSupabaseRbac()) {
      // Atomic conditional update: only claim if status is currently 'new'
      const { data: updatedRows, error } = await supabaseClient!
        .from('leads')
        .update({
          status: 'contacted',
          contacted_by: params.staffId,
          contacted_by_name: params.staffName,
          contacted_at: now,
          updated_at: now
        })
        .eq('id', params.leadId)
        .eq('status', 'new')
        .select('*');

      if (error) throw new Error(error.message);

      if (!updatedRows || updatedRows.length === 0) {
        const { data: current } = await supabaseClient!
          .from('leads')
          .select('id, status, contacted_by_name')
          .eq('id', params.leadId)
          .maybeSingle();
        if (!current) {
          return { ok: false, reason: 'NOT_FOUND', message: 'Lead not found.' };
        }
        return {
          ok: false,
          reason: 'ALREADY_CLAIMED',
          message: `This lead was already claimed/contacted by ${current.contacted_by_name || 'another staff member'}.`
        };
      }

      const { data: noteData, error: noteErr } = await supabaseClient!
        .from('lead_notes')
        .insert({
          lead_id: params.leadId,
          staff_id: params.staffId,
          staff_name: params.staffName,
          note: params.note.trim(),
          follow_up_date: params.followUpDate || null,
          outcome: params.outcome || ''
        })
        .select('*')
        .single();

      if (noteErr) throw new Error(noteErr.message);

      const mappedLead = mapLeadFromDb(updatedRows[0]);
      const mappedNote = mapLeadNoteFromDb(noteData);

      // Sync local store cache
      const idx = store.leads.findIndex(l => l.id === params.leadId);
      if (idx !== -1) store.leads[idx] = mappedLead;
      store.leadNotes.unshift(mappedNote);
      saveStore();

      return { ok: true, lead: mappedLead, note: mappedNote };
    }

    // Local fallback store
    const idx = store.leads.findIndex(l => l.id === params.leadId);
    if (idx === -1) return { ok: false, reason: 'NOT_FOUND', message: 'Lead not found.' };
    if (store.leads[idx].status !== 'new') {
      return {
        ok: false,
        reason: 'ALREADY_CLAIMED',
        message: `This lead was already claimed/contacted by ${store.leads[idx].contactedByName || 'another staff member'}.`
      };
    }

    store.leads[idx] = {
      ...store.leads[idx],
      status: 'contacted',
      contactedBy: params.staffId,
      contactedByName: params.staffName,
      contactedAt: now,
      updatedAt: now
    };
    const newNote: LeadNote = {
      id: `note-${crypto.randomBytes(5).toString('hex')}`,
      leadId: params.leadId,
      staffId: params.staffId,
      staffName: params.staffName,
      note: params.note.trim(),
      followUpDate: params.followUpDate || null,
      outcome: params.outcome || '',
      createdAt: now
    };
    store.leadNotes.unshift(newNote);
    saveStore();
    return { ok: true, lead: store.leads[idx], note: newNote };
  },

  async addLeadNote(params: {
    leadId: string;
    staffId: string;
    staffName: string;
    staffRole: UserRole;
    note: string;
    followUpDate?: string | null;
    outcome?: string;
  }): Promise<{ ok: true; note: LeadNote } | { ok: false; status: number; message: string }> {
    const leads = await this.getAllLeads();
    const lead = leads.find(l => l.id === params.leadId);
    if (!lead) return { ok: false, status: 404, message: 'Lead not found.' };

    if (params.staffRole !== 'super_admin' && lead.contactedBy !== params.staffId) {
      return { ok: false, status: 403, message: 'You can only add notes to leads you contacted.' };
    }

    const now = new Date().toISOString();
    if (await hasSupabaseRbac()) {
      const { data, error } = await supabaseClient!
        .from('lead_notes')
        .insert({
          lead_id: params.leadId,
          staff_id: params.staffId,
          staff_name: params.staffName,
          note: params.note.trim(),
          follow_up_date: params.followUpDate || null,
          outcome: params.outcome || ''
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      const mapped = mapLeadNoteFromDb(data);
      store.leadNotes.unshift(mapped);
      saveStore();
      return { ok: true, note: mapped };
    }

    const newNote: LeadNote = {
      id: `note-${crypto.randomBytes(5).toString('hex')}`,
      leadId: params.leadId,
      staffId: params.staffId,
      staffName: params.staffName,
      note: params.note.trim(),
      followUpDate: params.followUpDate || null,
      outcome: params.outcome || '',
      createdAt: now
    };
    store.leadNotes.unshift(newNote);
    saveStore();
    return { ok: true, note: newNote };
  },

  // ── Auto-Conversion on Student Registration ───────────────────────────────
  async autoConvertLeadByMobile(rawMobile: string, studentEnrolmentId: string): Promise<Lead | null> {
    const norm = normalizeMobile(rawMobile);
    if (!norm) return null;
    const now = new Date().toISOString();

    if (await hasSupabaseRbac()) {
      const { data: updatedRows, error } = await supabaseClient!
        .from('leads')
        .update({
          status: 'converted',
          converted_at: now,
          student_id: studentEnrolmentId,
          updated_at: now
        })
        .eq('normalized_mobile', norm)
        .eq('status', 'contacted')
        .select('*');

      if (!error && updatedRows && updatedRows.length > 0) {
        const converted = mapLeadFromDb(updatedRows[0]);
        const idx = store.leads.findIndex(l => l.id === converted.id);
        if (idx !== -1) store.leads[idx] = converted;
        saveStore();
        await this.logActivity({
          actorId: converted.contactedBy || 'system',
          actorName: converted.contactedByName || 'Auto-Match',
          actorRole: 'system',
          action: 'lead_auto_converted',
          targetType: 'lead',
          targetId: converted.id,
          details: { studentId: studentEnrolmentId, normalizedMobile: norm }
        });
        return converted;
      }
      return null;
    }

    const idx = store.leads.findIndex(l => l.normalizedMobile === norm && l.status === 'contacted');
    if (idx === -1) return null;
    store.leads[idx] = {
      ...store.leads[idx],
      status: 'converted',
      convertedAt: now,
      studentId: studentEnrolmentId,
      updatedAt: now
    };
    saveStore();
    await this.logActivity({
      actorId: store.leads[idx].contactedBy || 'system',
      actorName: store.leads[idx].contactedByName || 'Auto-Match',
      actorRole: 'system',
      action: 'lead_auto_converted',
      targetType: 'lead',
      targetId: store.leads[idx].id,
      details: { studentId: studentEnrolmentId, normalizedMobile: norm }
    });
    return store.leads[idx];
  },

  async syncAllContactedLeadsWithEnrolments(enrolments: Enrolment[]): Promise<number> {
    if (!enrolments || enrolments.length === 0) return 0;
    const mobileToEnrolment = new Map<string, Enrolment>();
    // Prefer paid enrolments if multiple exist for same mobile
    for (const e of enrolments) {
      const norm = normalizeMobile(e.student?.mobile);
      if (!norm) continue;
      const prev = mobileToEnrolment.get(norm);
      if (!prev || (prev.payment.status !== 'paid' && e.payment.status === 'paid')) {
        mobileToEnrolment.set(norm, e);
      }
    }

    const leads = await this.getAllLeads();
    let convertedCount = 0;
    for (const lead of leads) {
      if (lead.status === 'contacted') {
        const match = mobileToEnrolment.get(lead.normalizedMobile);
        if (match) {
          const res = await this.autoConvertLeadByMobile(lead.normalizedMobile, match.id);
          if (res) convertedCount++;
        }
      }
    }
    return convertedCount;
  },

  // ── Migrate Local JSON Store -> Supabase ──────────────────────────────────
  async syncLocalStoreToSupabase(): Promise<{
    ok: boolean;
    error?: string;
    summary?: {
      usersMigrated: number;
      usersSkipped: number;
      permissionsMigrated: number;
      uploadsMigrated: number;
      leadsMigrated: number;
      leadsSkipped: number;
      notesMigrated: number;
    };
  }> {
    // Force a fresh check if previously false
    if (supabaseRbacTablesReady !== true) {
      lastRbacCheckAt = 0;
    }
    if (!(await hasSupabaseRbac()) || !supabaseClient) {
      return {
        ok: false,
        error: 'Supabase RBAC/Leads tables (migration 002) are not detected yet. Apply supabase/migrations/002_staff_rbac_and_leads.sql first.'
      };
    }

    let usersMigrated = 0;
    let usersSkipped = 0;
    let permissionsMigrated = 0;
    let uploadsMigrated = 0;
    let leadsMigrated = 0;
    let leadsSkipped = 0;
    let notesMigrated = 0;

    // 1. Migrate admin_users & staff_permissions
    const { data: existingUsers, error: uListErr } = await supabaseClient
      .from('admin_users')
      .select('id, email');
    if (uListErr) throw new Error(uListErr.message);

    const existingUserIds = new Set((existingUsers || []).map((u: any) => u.id));
    const existingEmails = new Set((existingUsers || []).map((u: any) => String(u.email).toLowerCase()));

    for (const u of store.users) {
      const cleanEmail = u.email.trim().toLowerCase();
      if (existingUserIds.has(u.id) || existingEmails.has(cleanEmail)) {
        usersSkipped++;
        continue;
      }
      const { error: insUErr } = await supabaseClient.from('admin_users').insert({
        id: u.id,
        name: u.name,
        email: cleanEmail,
        mobile: u.mobile || '',
        password_hash: u.passwordHash,
        role: u.role,
        is_active: u.isActive,
        token_version: u.tokenVersion,
        created_by: u.createdBy || 'super_admin',
        created_at: u.createdAt,
        updated_at: u.updatedAt
      });
      if (insUErr) throw new Error(insUErr.message);
      existingUserIds.add(u.id);
      existingEmails.add(cleanEmail);
      usersMigrated++;

      const userPerms = store.permissions.filter(p => p.userId === u.id);
      if (userPerms.length > 0) {
        const { error: insPErr } = await supabaseClient.from('staff_permissions').insert(
          userPerms.map(p => ({
            user_id: p.userId,
            menu_key: p.menuKey,
            can_view: p.canView,
            can_create: p.canCreate,
            can_edit: p.canEdit,
            can_delete: p.canDelete
          }))
        );
        if (insPErr) throw new Error(insPErr.message);
        permissionsMigrated += userPerms.length;
      }
    }

    // 2. Migrate lead_uploads
    const { data: existingUploads, error: uplListErr } = await supabaseClient
      .from('lead_uploads')
      .select('id');
    if (uplListErr) throw new Error(uplListErr.message);
    const existingUploadIds = new Set((existingUploads || []).map((u: any) => u.id));

    for (const upl of store.leadUploads) {
      if (existingUploadIds.has(upl.id)) continue;
      const { error: insUplErr } = await supabaseClient.from('lead_uploads').insert({
        id: upl.id,
        file_name: upl.fileName,
        source: upl.source,
        total: upl.total,
        imported: upl.imported,
        duplicates: upl.duplicates,
        invalid: upl.invalid,
        uploaded_by: upl.uploadedBy,
        uploaded_by_name: upl.uploadedByName,
        created_at: upl.createdAt
      });
      if (insUplErr) throw new Error(insUplErr.message);
      existingUploadIds.add(upl.id);
      uploadsMigrated++;
    }

    // 3. Migrate leads (skip duplicates by id or normalized_mobile)
    const { data: existingLeads, error: lListErr } = await supabaseClient
      .from('leads')
      .select('id, normalized_mobile');
    if (lListErr) throw new Error(lListErr.message);
    const existingLeadIds = new Set((existingLeads || []).map((l: any) => l.id));
    const existingMobiles = new Set((existingLeads || []).map((l: any) => l.normalized_mobile));

    const leadsToInsert: any[] = [];
    for (const l of store.leads) {
      if (existingLeadIds.has(l.id) || existingMobiles.has(l.normalizedMobile)) {
        leadsSkipped++;
        continue;
      }
      existingLeadIds.add(l.id);
      existingMobiles.add(l.normalizedMobile);
      leadsToInsert.push({
        id: l.id,
        name: l.name,
        mobile: l.mobile,
        normalized_mobile: l.normalizedMobile,
        email: l.email || '',
        course_interest: l.courseInterest || '',
        city: l.city || '',
        source: l.source,
        status: l.status,
        assigned_to: l.assignedTo && existingUserIds.has(l.assignedTo) ? l.assignedTo : null,
        contacted_by: l.contactedBy && existingUserIds.has(l.contactedBy) ? l.contactedBy : null,
        contacted_by_name: l.contactedByName || '',
        contacted_at: l.contactedAt || null,
        converted_at: l.convertedAt || null,
        student_id: null,
        upload_id: l.uploadId && existingUploadIds.has(l.uploadId) ? l.uploadId : null,
        uploaded_by: l.uploadedBy || 'Super Admin',
        created_at: l.createdAt,
        updated_at: l.updatedAt
      });
    }

    for (let i = 0; i < leadsToInsert.length; i += 200) {
      const chunk = leadsToInsert.slice(i, i + 200);
      const { error: insLErr } = await supabaseClient.from('leads').insert(chunk);
      if (insLErr) throw new Error(insLErr.message);
      leadsMigrated += chunk.length;
    }

    // 4. Migrate lead_notes for leads present in Supabase
    for (const n of store.leadNotes) {
      if (!existingLeadIds.has(n.leadId)) continue;
      const { data: existingNote } = await supabaseClient
        .from('lead_notes')
        .select('id')
        .eq('lead_id', n.leadId)
        .eq('created_at', n.createdAt)
        .limit(1)
        .maybeSingle();
      if (existingNote) continue;
      const { error: insNErr } = await supabaseClient.from('lead_notes').insert({
        lead_id: n.leadId,
        staff_id: n.staffId,
        staff_name: n.staffName,
        note: n.note,
        follow_up_date: n.followUpDate || null,
        outcome: n.outcome || '',
        created_at: n.createdAt
      });
      if (!insNErr) notesMigrated++;
    }

    return {
      ok: true,
      summary: {
        usersMigrated,
        usersSkipped,
        permissionsMigrated,
        uploadsMigrated,
        leadsMigrated,
        leadsSkipped,
        notesMigrated
      }
    };
  }
};
