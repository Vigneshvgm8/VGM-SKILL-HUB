import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Enrolment, Coupon } from '../../../API/db.js';
import { UsersRolesTab } from '../components/UsersRolesTab.js';
import { LeadsTab } from '../components/LeadsTab.js';
import { 
  Lock, 
  Search, 
  Filter, 
  Download, 
  Eye, 
  EyeOff,
  Tag, 
  CheckCircle, 
  XCircle, 
  Clock, 
  DollarSign, 
  Users, 
  Layers, 
  Trash2, 
  Plus, 
  LogOut,
  RefreshCw,
  X,
  ExternalLink,
  Award,
  ShieldCheck,
  FileCode,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  CreditCard,
  Menu,
  PhoneCall,
  Shield,
  Share2,
  Check
} from 'lucide-react';
import { BATCH_OPTIONS } from '../config/programData.js';
import { ASSESSMENT_QUESTIONS } from '../config/assessmentQuestions.js';
import { COURSES_CATALOG } from '../config/coursesData.js';

const API_BASE = (typeof window !== 'undefined' && 
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? ''
    : 'https://vgm-skill-hub.onrender.com'
);

const FRONTEND_URL = (typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://localhost:3000'
    : 'https://skillhub.vgmsofttech.com'
);

function getSafeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function isValidThumbnailUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getAdminApiUrl(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${clean}`;
}

const safeJson = async (res: Response) => {
  try {
    const text = await res.text();
    return JSON.parse(text);
  } catch {
    return null;
  }
};

interface AdminStats {
  totalEnrolments: number;
  paidCount: number;
  pendingCount: number;
  failedCount: number;
  totalRevenue: number;
  planBreakdown: Record<string, number>;
  paidPlanBreakdown: Record<string, number>;
  totalCertificates?: number;
  totalProjects?: number;
  reviewedProjectsCount?: number;
}

export const AdminDashboard: React.FC = () => {
  const [token, setToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [checkingSession, setCheckingSession] = useState<boolean>(true);
  const [loginMode, setLoginMode] = useState<'super_admin' | 'staff'>('super_admin');
  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [syncingRbac, setSyncingRbac] = useState<boolean>(false);
  const [dbStatus, setDbStatus] = useState<{
    dbMode: 'supabase' | 'local_fallback';
    rbacStorage: 'supabase' | 'local_fallback';
  }>({
    dbMode: 'local_fallback',
    rbacStorage: 'local_fallback'
  });
  const [currentUser, setCurrentUser] = useState<{
    userId: string;
    name: string;
    email: string;
    role: 'super_admin' | 'staff';
    permissions: Array<{
      menuKey: string;
      canView: boolean;
      canCreate: boolean;
      canEdit: boolean;
      canDelete: boolean;
    }>;
  } | null>(null);

  // Dashboard Data
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [enrolments, setEnrolments] = useState<Enrolment[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [coursesList, setCoursesList] = useState<any[]>([]);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [isBulkDeletingCourses, setIsBulkDeletingCourses] = useState<boolean>(false);
  const [copiedCourseId, setCopiedCourseId] = useState<string | null>(null);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);

  // Enrolment Limit Settings
  const [enrolmentLimit, setEnrolmentLimit] = useState<number>(20);
  const [enrolmentLimitInput, setEnrolmentLimitInput] = useState<string>('20');
  const [savingLimit, setSavingLimit] = useState<boolean>(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCourse, setFilterCourse] = useState<string>('all');
  const [filterPlan, setFilterPlan] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterBatch, setFilterBatch] = useState<string>('all');

  // Active Tab & Sidebar Navigation State
  const [searchParams, setSearchParams] = useSearchParams();
  type AdminTabKey = 'enrolments' | 'courses' | 'plans' | 'certificates' | 'projects' | 'coupons' | 'leads' | 'users_roles';
  const [activeTab, setActiveTabState] = useState<AdminTabKey>(() => {
    const t = searchParams.get('tab') as AdminTabKey | null;
    const valid: AdminTabKey[] = ['enrolments', 'courses', 'plans', 'certificates', 'projects', 'coupons', 'leads', 'users_roles'];
    return t && valid.includes(t) ? t : 'enrolments';
  });
  const setActiveTab = (tab: AdminTabKey) => {
    setActiveTabState(tab);
    setSearchParams(
      prev => {
        const next = new URLSearchParams(prev);
        next.set('tab', tab);
        if (tab !== 'leads') next.delete('leadTab');
        return next;
      },
      { replace: true }
    );
  };
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  const isSuperAdmin = currentUser?.role === 'super_admin';
  const canViewMenu = (menuKey: AdminTabKey): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === 'super_admin') return true;
    if (menuKey === 'users_roles') return false;
    return Boolean(currentUser.permissions?.find(p => p.menuKey === menuKey)?.canView);
  };
  const canPerform = (menuKey: AdminTabKey, action: 'view' | 'create' | 'edit' | 'delete'): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === 'super_admin') return true;
    const perm = currentUser.permissions?.find(p => p.menuKey === menuKey);
    if (!perm) return false;
    if (action === 'view') return perm.canView;
    if (action === 'create') return perm.canCreate;
    if (action === 'edit') return perm.canEdit;
    return perm.canDelete;
  };
  const isForbiddenTab = Boolean(currentUser && !canViewMenu(activeTab));

  // Plans Management State
  const [plansList, setPlansList] = useState<Record<string, any>>({});
  const [showPlanModal, setShowPlanModal] = useState<boolean>(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planFormData, setPlanFormData] = useState({
    name: '',
    duration: '',
    durationMonths: 1,
    weeksTotal: 4,
    fee: 5999,
    recommended: false,
    outcome: '',
    certificateType: '',
    liveProjectRole: '',
    featuresInput: ''
  });

  // Detail Modal
  const [selectedEnrolment, setSelectedEnrolment] = useState<Enrolment | null>(null);

  // Course Modal State
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseFormData, setCourseFormData] = useState({
    title: '',
    slug: '',
    category: 'Full-Stack Web',
    badge: 'Trending Track 2026',
    level: 'Beginner to Advanced',
    duration: '12 Weeks (3 Months)',
    durationWeeks: 12,
    startingFee: 5999,
    tierPricingEnabled: true,
    explorerFee: 5999,
    explorerLabel: '1 Month',
    explorerWeeks: 4,
    builderFee: 9999,
    builderLabel: '2 Months',
    builderWeeks: 8,
    professionalFee: 14999,
    professionalLabel: '3 Months',
    professionalWeeks: 12,
    mode: 'Hybrid (Coimbatore Campus + Online Live)',
    thumbnail: '',
    nextBatch: '15th December 2026',
    shortDescription: '',
    fullDescription: '',
    toolsInput: 'React, Node.js, TypeScript, PostgreSQL',
    highlightsInput: '400+ Hours Live Project Training, 1-on-1 Code Review, Official Experience Letter',
    status: 'enrolling' as 'enrolling' | 'upcoming' | 'waitlist'
  });

  // Certificate Modal State
  const [showCertModal, setShowCertModal] = useState<boolean>(false);
  const [editingCertId, setEditingCertId] = useState<string | null>(null);
  const [certFormData, setCertFormData] = useState({
    id: '',
    enrolmentId: '',
    studentName: '',
    studentEmail: '',
    courseTitle: 'AI-Powered Mobile App Development Internship',
    planLevel: 'Builder Plan (8 Weeks)',
    completionDate: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    grade: 'Distinction (Grade A+)',
    projectTitle: '',
    skillsInput: 'Flutter, Dart, Firebase, Git',
    authorizedSignatory: 'Director of Academic Engineering, VGM Soft Tech',
    verificationStatus: 'verified' as 'verified' | 'revoked'
  });

  // Project Review Modal State
  const [showReviewModal, setShowReviewModal] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [reviewFormData, setReviewFormData] = useState({
    status: 'approved' as 'approved' | 'rework_needed' | 'under_review',
    score: 90,
    feedback: 'Excellent implementation of requirements with clean architecture and solid documentation.',
    reviewerName: 'Senior Academic Reviewer'
  });

  // Coupon Creation Form
  const [showNewCouponModal, setShowNewCouponModal] = useState<boolean>(false);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'percentage' as 'percentage' | 'flat',
    discountValue: 10,
    expiresAt: '2026-12-31',
    usageLimit: 50,
    description: ''
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);

    const cleanPassword = passwordInput.trim();
    if (!cleanPassword) {
      setLoginError('Please enter the administrator password.');
      setIsLoggingIn(false);
      return;
    }

    try {
      const loginPayload =
        loginMode === 'staff'
          ? { email: emailInput.trim(), password: cleanPassword }
          : { password: cleanPassword };

      const res = await fetch(getAdminApiUrl('/api/admin/login'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify(loginPayload)
      });
      const data = await safeJson(res);

      if (res.ok && data?.success) {
        setToken(data.token || null);
        setIsAuthenticated(true);
        if (data.user) {
          setCurrentUser(data.user);
          if (data.user.role === 'staff') {
            const firstAllowed = data.user.permissions?.find((p: any) => p.canView)?.menuKey;
            if (firstAllowed && !searchParams.get('tab')) {
              setActiveTab(firstAllowed);
            }
          }
        }
      } else {
        setLoginError(data?.error || `Authentication failed (${res.status}). Verify credentials.`);
      }
    } catch (err: any) {
      setLoginError(err?.message || 'Server error while authenticating. Ensure the backend server is running.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const getAuthHeaders = (extra: Record<string, string> = {}): Record<string, string> => ({
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  });

  const handleLogout = async () => {
    try {
      await fetch(getAdminApiUrl('/api/admin/logout'), {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'X-Requested-With': 'XMLHttpRequest' })
      });
    } catch {
      // Proceed with local state cleanup even if network fails
    }
    setToken(null);
    setCurrentUser(null);
    setIsAuthenticated(false);
    sessionStorage.removeItem('vgm_admin_token');
    localStorage.removeItem('vgm_admin_token');
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(getAdminApiUrl('/api/admin/me'), {
          credentials: 'include'
        });
        if (!active) return;
        if (res.ok) {
          const data = await safeJson(res);
          if (data?.dbMode || data?.rbacStorage) {
            setDbStatus({
              dbMode: data.dbMode === 'local_fallback' ? 'local_fallback' : 'supabase',
              rbacStorage: data.rbacStorage === 'local_fallback' ? 'local_fallback' : 'supabase'
            });
          }
          if (data?.user) {
            setCurrentUser(data.user);
            setIsAuthenticated(true);
            if (data.user.role === 'staff') {
              const firstAllowed = data.user.permissions?.find((p: any) => p.canView)?.menuKey;
              if (firstAllowed && !searchParams.get('tab')) {
                setActiveTab(firstAllowed);
              }
            }
          }
        } else {
          sessionStorage.removeItem('vgm_admin_token');
          localStorage.removeItem('vgm_admin_token');
        }
      } catch {
        // Ignore network error on initial check; show login screen
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const fetchDashboardData = async () => {
    if (!isAuthenticated) return;
    setLoadingData(true);

    try {
      const headers = getAuthHeaders();

      // 1. Verify session & load current user permissions
      const meRes = await fetch(getAdminApiUrl('/api/admin/me'), { headers, credentials: 'include' });
      if (meRes.status === 401) {
        await handleLogout();
        return;
      }
      const meData = await safeJson(meRes);
      if (meData?.dbMode || meData?.rbacStorage) {
        setDbStatus({
          dbMode: meData.dbMode === 'local_fallback' ? 'local_fallback' : 'supabase',
          rbacStorage: meData.rbacStorage === 'local_fallback' ? 'local_fallback' : 'supabase'
        });
      }
      const userObj = meData?.user || currentUser;
      if (meData?.user) {
        setCurrentUser(meData.user);
      }

      const allowView = (menuKey: string) =>
        userObj?.role === 'super_admin' ||
        Boolean(userObj?.permissions?.find((p: any) => p.menuKey === menuKey)?.canView);

      // Fetch Stats (Super Admin only)
      if (userObj?.role === 'super_admin') {
        const statsRes = await fetch(getAdminApiUrl('/api/admin/stats'), { headers, credentials: 'include' });
        if (statsRes.status === 401) {
          await handleLogout();
          return;
        }
        const statsData = await safeJson(statsRes);
        if (statsData) setStats(statsData);
      } else {
        setStats(null);
      }

      // Fetch Enrolments (if permitted)
      if (allowView('enrolments')) {
        const apiOrigin = API_BASE || window.location.origin;
        const url = new URL('/api/admin/enrolments', apiOrigin);
        if (searchQuery) url.searchParams.set('search', searchQuery);
        if (filterType !== 'all') url.searchParams.set('type', filterType);
        if (filterCourse !== 'all') url.searchParams.set('course', filterCourse);
        if (filterPlan !== 'all') url.searchParams.set('plan', filterPlan);
        if (filterStatus !== 'all') url.searchParams.set('status', filterStatus);
        if (filterBatch !== 'all') url.searchParams.set('batch', filterBatch);

        const enrolRes = await fetch(url.toString(), { headers, credentials: 'include' });
        const enrolData = await safeJson(enrolRes);
        setEnrolments(enrolData?.enrolments || []);
      }

      // Fetch Coupons (if permitted)
      if (allowView('coupons')) {
        const couponRes = await fetch(getAdminApiUrl('/api/admin/coupons'), { headers, credentials: 'include' });
        const couponData = await safeJson(couponRes);
        setCoupons(couponData?.coupons || []);
      }

      // Fetch Dynamic Courses
      const coursesRes = await fetch(getAdminApiUrl('/api/courses'));
      const coursesData = await safeJson(coursesRes);
      setCoursesList(coursesData?.courses || []);

      // Fetch Plans & Tuition (if permitted)
      if (allowView('plans')) {
        const plansRes = await fetch(getAdminApiUrl('/api/admin/plans'), { headers, credentials: 'include' });
        if (plansRes.ok) {
          const plansData = await safeJson(plansRes);
          if (plansData?.plans) setPlansList(plansData.plans);
        }
      }

      // Fetch Certificates (if permitted)
      if (allowView('certificates')) {
        const certRes = await fetch(getAdminApiUrl('/api/admin/certificates'), { headers, credentials: 'include' });
        const certData = await safeJson(certRes);
        setCertificates(certData?.certificates || []);
      }

      // Fetch Projects (if permitted)
      if (allowView('projects')) {
        const projRes = await fetch(getAdminApiUrl('/api/admin/projects'), { headers, credentials: 'include' });
        const projData = await safeJson(projRes);
        setProjects(projData?.projects || []);
      }

      // Fetch Enrolment Limit Setting
      const settingsRes = await fetch(getAdminApiUrl('/api/admin/settings'), { headers, credentials: 'include' });
      if (settingsRes.ok) {
        const settingsData = await safeJson(settingsRes);
        const lim = settingsData?.enrolmentLimit ?? 20;
        setEnrolmentLimit(lim);
        setEnrolmentLimitInput(String(lim));
      }
    } catch (e) {
      console.error('Error fetching admin data:', e);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
      setCurrentUser(null);
      setIsAuthenticated(false);
      sessionStorage.removeItem('vgm_admin_token');
      localStorage.removeItem('vgm_admin_token');
    };
    window.addEventListener('vgm_admin_unauthorized', onUnauthorized);
    return () => window.removeEventListener('vgm_admin_unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchDashboardData();
    }
  }, [isAuthenticated, filterType, filterCourse, filterPlan, filterStatus, filterBatch, searchQuery]);

  // Course Handlers
  const openNewCourseModal = () => {
    setEditingCourseId(null);
    setCourseFormData({
      title: '',
      slug: '',
      category: 'Full-Stack Web',
      badge: 'Trending Track 2026',
      level: 'Beginner to Advanced',
      duration: '12 Weeks (3 Months)',
      durationWeeks: 12,
      startingFee: 5999,
      tierPricingEnabled: true,
      explorerFee: 5999,
      explorerLabel: '1 Month',
      explorerWeeks: 4,
      builderFee: 9999,
      builderLabel: '2 Months',
      builderWeeks: 8,
      professionalFee: 14999,
      professionalLabel: '3 Months',
      professionalWeeks: 12,
      mode: 'Hybrid (Coimbatore Campus + Online Live)',
      thumbnail: '',
      nextBatch: '15th December 2026',
      shortDescription: '',
      fullDescription: '',
      toolsInput: 'React, Node.js, TypeScript, PostgreSQL',
      highlightsInput: '400+ Hours Live Project Training, 1-on-1 Code Review, Official Experience Letter',
      status: 'enrolling'
    });
    setShowCourseModal(true);
  };

  const openEditCourseModal = (c: any) => {
    setEditingCourseId(c.id);
    const explorerFee = c.tierPricing?.explorer?.fee || c.plans?.explorer?.fee || c.startingFee || 5999;
    const builderFee = c.tierPricing?.builder?.fee || c.plans?.builder?.fee || 9999;
    const professionalFee = c.tierPricing?.professional?.fee || c.plans?.professional?.fee || 14999;
    const explorerLabel = c.tierPricing?.explorer?.label || c.plans?.explorer?.duration || '1 Month';
    const builderLabel = c.tierPricing?.builder?.label || c.plans?.builder?.duration || '2 Months';
    const professionalLabel = c.tierPricing?.professional?.label || c.plans?.professional?.duration || '3 Months';
    const explorerWeeks = c.tierPricing?.explorer?.weeks || c.plans?.explorer?.weeksTotal || 4;
    const builderWeeks = c.tierPricing?.builder?.weeks || c.plans?.builder?.weeksTotal || 8;
    const professionalWeeks = c.tierPricing?.professional?.weeks || c.plans?.professional?.weeksTotal || 12;

    const tierPricingEnabled =
      typeof c.tierPricingEnabled === 'boolean' ? c.tierPricingEnabled : Boolean(c.tierPricing);

    setCourseFormData({
      title: c.title || '',
      slug: c.slug || '',
      category: c.category || 'Full-Stack Web',
      badge: c.badge || 'New Track',
      level: c.level || 'Beginner to Advanced',
      duration: c.duration || '12 Weeks',
      durationWeeks: c.durationWeeks || 12,
      startingFee: tierPricingEnabled
        ? Math.min(explorerFee, builderFee, professionalFee)
        : (Number(c.startingFee) || 5999),
      tierPricingEnabled,
      explorerFee,
      explorerLabel,
      explorerWeeks,
      builderFee,
      builderLabel,
      builderWeeks,
      professionalFee,
      professionalLabel,
      professionalWeeks,
      mode: c.mode || 'Hybrid (Coimbatore Campus + Online Live)',
      thumbnail: c.thumbnail || '',
      nextBatch: c.nextBatch || 'Coming Soon',
      shortDescription: c.shortDescription || '',
      fullDescription: c.fullDescription || '',
      toolsInput: (c.tools || []).join(', '),
      highlightsInput: (c.highlights || []).join(', '),
      status: c.status || 'enrolling'
    });
    setShowCourseModal(true);
  };

  const handleBannerImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      alert('Please select a valid raster image file (PNG, JPG, or WebP). SVG files are not permitted.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be under 5 MB.');
      e.target.value = '';
      return;
    }

    // Resize & compress raster banner to 16:9 (800x450) WebP/JPEG for fast DB storage & loading
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 800;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/webp', 0.85);
          setCourseFormData((prev) => ({ ...prev, thumbnail: dataUrl }));
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    if (!isValidThumbnailUrl(courseFormData.thumbnail)) {
      alert('Invalid banner thumbnail URL. Use https://, http://, /assets/..., or a PNG/JPG/WebP image upload.');
      return;
    }

    const isTierEnabled = Boolean(courseFormData.tierPricingEnabled);
    const expFee = Math.max(1, Number(courseFormData.explorerFee) || 5999);
    const bldFee = Math.max(1, Number(courseFormData.builderFee) || 9999);
    const proFee = Math.max(1, Number(courseFormData.professionalFee) || 14999);
    const finalFee = isTierEnabled
      ? Math.min(expFee, bldFee, proFee)
      : Math.max(1, Number(courseFormData.startingFee) || 5999);

    const expLabel = courseFormData.explorerLabel.trim() || '1 Month';
    const bldLabel = courseFormData.builderLabel.trim() || '2 Months';
    const proLabel = courseFormData.professionalLabel.trim() || '3 Months';
    const expWeeks = Math.max(1, Number(courseFormData.explorerWeeks) || 4);
    const bldWeeks = Math.max(1, Number(courseFormData.builderWeeks) || 8);
    const proWeeks = Math.max(1, Number(courseFormData.professionalWeeks) || 12);

    const tierPricing = isTierEnabled
      ? {
          explorer: { months: 1, weeks: expWeeks, fee: expFee, label: expLabel },
          builder: { months: 2, weeks: bldWeeks, fee: bldFee, label: bldLabel },
          professional: { months: 3, weeks: proWeeks, fee: proFee, label: proLabel }
        }
      : undefined;

    const payload = {
      ...courseFormData,
      tierPricingEnabled: isTierEnabled,
      startingFee: finalFee,
      startingFeeFormatted: `₹${finalFee.toLocaleString('en-IN')}`,
      ...(tierPricing ? { tierPricing } : { tierPricing: undefined }),
      tools: courseFormData.toolsInput.split(',').map(s => s.trim()).filter(Boolean),
      highlights: courseFormData.highlightsInput.split(',').map(s => s.trim()).filter(Boolean)
    };

    try {
      const url = editingCourseId
        ? getAdminApiUrl(`/api/admin/courses/${editingCourseId}`)
        : getAdminApiUrl('/api/admin/courses');
      const method = editingCourseId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify(payload)
      });
      const data = await safeJson(res);
      if (res.ok && data?.success) {
        setShowCourseModal(false);
        fetchDashboardData();
      } else {
        alert(data?.error || 'Failed to save course');
      }
    } catch (err) {
      alert('Network error saving course');
    }
  };

  const handleDeleteEnrolment = async (enrolmentId: string) => {
    if (!isAuthenticated || !window.confirm(`Are you sure you want to permanently delete enrolment ${enrolmentId}? This action cannot be undone.`)) return;

    try {
      const res = await fetch(getAdminApiUrl(`/api/admin/enrolments/${enrolmentId}`), {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders({ 'X-Requested-With': 'XMLHttpRequest' })
      });
      if (res.ok) {
        fetchDashboardData();
      } else {
        alert('Failed to delete enrolment record.');
      }
    } catch (err) {
      alert('Network error deleting enrolment record.');
    }
  };

  const handleSaveEnrolmentLimit = async () => {
    if (!isAuthenticated) return;
    const val = parseInt(enrolmentLimitInput, 10);
    if (isNaN(val) || val < 1) {
      alert('Please enter a valid limit (minimum 1).');
      return;
    }
    setSavingLimit(true);
    try {
      const res = await fetch(getAdminApiUrl('/api/admin/settings'), {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({ enrolmentLimit: val })
      });
      if (res.ok) {
        const data = await safeJson(res);
        if (data?.enrolmentLimit) {
          setEnrolmentLimit(data.enrolmentLimit);
          setEnrolmentLimitInput(String(data.enrolmentLimit));
          alert(`✅ Enrolment limit updated to ${data.enrolmentLimit} students per batch.`);
        }
      } else {
        alert('Failed to update enrolment limit.');
      }
    } catch (err) {
      alert('Network error updating enrolment limit.');
    } finally {
      setSavingLimit(false);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!isAuthenticated || !window.confirm('Are you sure you want to delete this course from the database?')) return;

    try {
      const res = await fetch(getAdminApiUrl(`/api/admin/courses/${courseId}`), {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders({ 'X-Requested-With': 'XMLHttpRequest' })
      });
      if (res.ok) {
        setSelectedCourseIds((prev) => prev.filter((id) => id !== courseId));
        fetchDashboardData();
      } else {
        alert('Failed to delete course');
      }
    } catch (err) {
      alert('Network error deleting course');
    }
  };

  const toggleCourseSelection = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const toggleSelectAllCourses = () => {
    if (selectedCourseIds.length === coursesList.length && coursesList.length > 0) {
      setSelectedCourseIds([]);
    } else {
      setSelectedCourseIds(coursesList.map((course) => course.id));
    }
  };

  const handleBulkDeleteCourses = async () => {
    if (!isAuthenticated || selectedCourseIds.length === 0) return;
    const count = selectedCourseIds.length;
    if (
      !window.confirm(
        `Are you sure you want to PERMANENTLY delete ${count} selected course${count > 1 ? 's' : ''} from the database? This action cannot be undone.`
      )
    ) {
      return;
    }

    setIsBulkDeletingCourses(true);
    try {
      const res = await fetch(getAdminApiUrl('/api/admin/courses/bulk-delete'), {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        }),
        body: JSON.stringify({ ids: selectedCourseIds }),
      });
      if (res.ok) {
        setSelectedCourseIds([]);
        fetchDashboardData();
      } else {
        const data = await safeJson(res);
        alert(data?.error || 'Failed to delete selected courses');
      }
    } catch (err) {
      alert('Network error deleting selected courses');
    } finally {
      setIsBulkDeletingCourses(false);
    }
  };

  const handleShareCourse = async (course: any) => {
    const isLocal =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const origin = isLocal ? 'http://localhost:3000' : 'https://skillhub.vgmsofttech.com';
    const courseUrl = `${origin}/courses/${course.slug}`;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(courseUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = courseUrl;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedCourseId(course.id);
      setTimeout(() => {
        setCopiedCourseId((prev) => (prev === course.id ? null : prev));
      }, 2000);
    } catch {
      if (navigator.share) {
        await navigator.share({ title: course.title, url: courseUrl }).catch(() => {});
      } else {
        window.prompt('Copy course link:', courseUrl);
      }
    }
  };

  const handleExportCSV = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await fetch(getAdminApiUrl('/api/admin/export-csv'), {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (!res.ok) {
        const err = await safeJson(res);
        alert(err?.error || 'Failed to export CSV.');
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vgm_skillhub_enrolments_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Network error exporting CSV.');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return;

    try {
      const res = await fetch(getAdminApiUrl('/api/admin/coupons'), {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({
          ...newCoupon,
          expiresAt: new Date(newCoupon.expiresAt).toISOString()
        })
      });

      if (res.ok) {
        setShowNewCouponModal(false);
        setNewCoupon({
          code: '',
          discountType: 'percentage',
          discountValue: 10,
          expiresAt: '2026-12-31',
          usageLimit: 50,
          description: ''
        });
        fetchDashboardData();
      } else {
        const err = await safeJson(res);
        alert(err?.error || 'Failed to create coupon');
      }
    } catch (e) {
      alert('Error creating coupon');
    }
  };

  const handleToggleCoupon = async (coupon: Coupon) => {
    if (!isAuthenticated) return;
    const action = coupon.isActive ? 'disable' : 'enable';
    if (!window.confirm(`Are you sure you want to ${action} coupon ${coupon.code}?`)) return;
    try {
      const res = await fetch(getAdminApiUrl(`/api/admin/coupons/${coupon.id}`), {
        method: 'PATCH',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({ isActive: !coupon.isActive })
      });
      if (res.ok) {
        fetchDashboardData();
      } else {
        const err = await safeJson(res);
        alert(err?.error || 'Failed to update coupon status.');
      }
    } catch {
      alert('Network error updating coupon status.');
    }
  };

  const handleDeleteCoupon = async (couponId: string) => {
    if (!isAuthenticated) return;
    if (!window.confirm('Are you sure you want to delete this coupon?')) return;
    try {
      const res = await fetch(getAdminApiUrl(`/api/admin/coupons/${couponId}`), {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders({ 'X-Requested-With': 'XMLHttpRequest' })
      });
      if (res.ok) {
        fetchDashboardData();
      } else {
        const err = await safeJson(res);
        alert(err?.error || 'Failed to delete coupon.');
      }
    } catch {
      alert('Network error deleting coupon.');
    }
  };

  // Certificate Handlers
  const openNewCertModal = () => {
    setEditingCertId(null);
    setCertFormData({
      id: '',
      enrolmentId: '',
      studentName: '',
      studentEmail: '',
      courseTitle: 'AI-Powered Mobile App Development Internship',
      planLevel: 'Builder Plan (8 Weeks)',
      completionDate: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      grade: 'Distinction (Grade A+)',
      projectTitle: '',
      skillsInput: 'Flutter, Dart, Firebase, Git',
      authorizedSignatory: 'Director of Academic Engineering, VGM Soft Tech',
      verificationStatus: 'verified'
    });
    setShowCertModal(true);
  };

  const openEditCertModal = (cert: any) => {
    setEditingCertId(cert.id);
    setCertFormData({
      id: cert.id,
      enrolmentId: cert.enrolmentId || '',
      studentName: cert.studentName || '',
      studentEmail: cert.studentEmail || '',
      courseTitle: cert.courseTitle || '',
      planLevel: cert.planLevel || '',
      completionDate: cert.completionDate || '',
      grade: cert.grade || 'Distinction (Grade A+)',
      projectTitle: cert.projectTitle || '',
      skillsInput: (cert.skills || []).join(', '),
      authorizedSignatory: cert.authorizedSignatory || 'Director of Academic Engineering, VGM Soft Tech',
      verificationStatus: cert.verificationStatus || 'verified'
    });
    setShowCertModal(true);
  };

  const handleSaveCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return;

    const payload = {
      ...certFormData,
      skills: certFormData.skillsInput.split(',').map(s => s.trim()).filter(Boolean)
    };

    try {
      const url = editingCertId
        ? getAdminApiUrl(`/api/admin/certificates/${editingCertId}`)
        : getAdminApiUrl('/api/admin/certificates');
      const method = editingCertId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify(payload)
      });
      const data = await safeJson(res);
      if (res.ok && data?.success) {
        setShowCertModal(false);
        fetchDashboardData();
      } else {
        alert(data?.error || 'Failed to save certificate');
      }
    } catch (err) {
      alert('Network error saving certificate');
    }
  };

  const handleToggleCertStatus = async (cert: any) => {
    if (!isAuthenticated) return;
    const nextStatus = cert.verificationStatus === 'verified' ? 'revoked' : 'verified';
    if (!window.confirm(`Change certificate ${cert.id} status to ${nextStatus.toUpperCase()}?`)) return;
    try {
      const res = await fetch(getAdminApiUrl(`/api/admin/certificates/${cert.id}`), {
        method: 'PATCH',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({ verificationStatus: nextStatus })
      });
      if (res.ok) {
        fetchDashboardData();
      } else {
        const err = await safeJson(res);
        alert(err?.error || 'Failed to update certificate status');
      }
    } catch (err) {
      alert('Error updating certificate status');
    }
  };

  const handleDeleteCert = async (certId: string) => {
    if (!isAuthenticated || !window.confirm(`Delete certificate ${certId} permanently?`)) return;
    try {
      const res = await fetch(getAdminApiUrl(`/api/admin/certificates/${certId}`), {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders({ 'X-Requested-With': 'XMLHttpRequest' })
      });
      if (res.ok) {
        fetchDashboardData();
      }
    } catch (err) {
      alert('Error deleting certificate');
    }
  };

  // Project Review Handlers
  const handleOpenReviewModal = (proj: any) => {
    setSelectedProject(proj);
    setReviewFormData({
      status: proj.submission.status === 'submitted' ? 'approved' : proj.submission.status,
      score: proj.submission.score !== undefined ? proj.submission.score : 90,
      feedback: proj.submission.reviewerFeedback || 'Great work on this capstone submission. Code quality and tests meet the production engineering bar.',
      reviewerName: proj.submission.reviewedBy || 'Senior Academic Reviewer'
    });
    setShowReviewModal(true);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !selectedProject) return;

    try {
      const res = await fetch(getAdminApiUrl(`/api/admin/projects/${selectedProject.enrolmentId}/review`), {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify(reviewFormData)
      });
      const data = await safeJson(res);
      if (res.ok && data?.success) {
        setShowReviewModal(false);
        fetchDashboardData();
      } else {
        alert(data?.error || 'Failed to submit review');
      }
    } catch (err) {
      alert('Network error saving review');
    }
  };

  const handleApproveAndIssueCert = (proj: any) => {
    setShowReviewModal(false);
    setEditingCertId(null);
    setCertFormData({
      id: '',
      enrolmentId: proj.enrolmentId,
      studentName: proj.student.fullName,
      studentEmail: proj.student.email,
      courseTitle: proj.courseTitle || 'AI-Powered Mobile App Development Internship',
      planLevel: proj.planName || 'Builder Plan (8 Weeks)',
      completionDate: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      grade: reviewFormData.score >= 85 ? 'Distinction (Grade A+)' : 'First Class with Honors',
      projectTitle: proj.submission.notes ? `Capstone: ${proj.submission.notes.slice(0, 60)}` : 'Production Capstone Project',
      skillsInput: (proj.student.languages || ['Full-Stack', 'Git', 'Clean Architecture']).join(', '),
      authorizedSignatory: 'Director of Academic Engineering, VGM Soft Tech',
      verificationStatus: 'verified'
    });
    setActiveTab('certificates');
    setShowCertModal(true);
  };

  const handleUpdateEnrolmentStatus = async (enrolmentId: string, newStatus: 'paid' | 'pending' | 'failed') => {
    if (!isAuthenticated) return;
    if (!window.confirm(`Update payment status for ${enrolmentId} to ${newStatus.toUpperCase()}?`)) return;
    try {
      const res = await fetch(getAdminApiUrl(`/api/admin/enrolments/${enrolmentId}/status`), {
        method: 'PATCH',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchDashboardData();
      } else {
        alert('Failed to update status');
      }
    } catch (err) {
      alert('Network error updating status');
    }
  };

  // Plan Handlers
  const openEditPlanModal = (planId: string) => {
    const p = plansList[planId];
    if (!p) return;
    setEditingPlanId(planId);
    setPlanFormData({
      name: p.name || '',
      duration: p.duration || '',
      durationMonths: p.durationMonths || 1,
      weeksTotal: p.weeksTotal || 4,
      fee: p.fee || 5999,
      recommended: Boolean(p.recommended),
      outcome: p.outcome || '',
      certificateType: p.certificateType || '',
      liveProjectRole: p.liveProjectRole || '',
      featuresInput: (p.features || []).join('\n')
    });
    setShowPlanModal(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlanId || !isAuthenticated) return;

    try {
      const features = planFormData.featuresInput
        .split('\n')
        .map(f => f.trim())
        .filter(Boolean);

      const feeNum = Number(planFormData.fee) || 0;
      const payload = {
        name: planFormData.name,
        duration: planFormData.duration,
        durationMonths: Number(planFormData.durationMonths) || 1,
        weeksTotal: Number(planFormData.weeksTotal) || 4,
        fee: feeNum,
        feeFormatted: `₹${feeNum.toLocaleString('en-IN')}`,
        recommended: planFormData.recommended,
        outcome: planFormData.outcome,
        certificateType: planFormData.certificateType,
        liveProjectRole: planFormData.liveProjectRole,
        features
      };

      const res = await fetch(getAdminApiUrl(`/api/admin/plans/${editingPlanId}`), {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify(payload)
      });
      const data = await safeJson(res);
      if (res.ok && data?.success) {
        setShowPlanModal(false);
        fetchDashboardData();
      } else {
        alert(data?.error || 'Failed to save plan');
      }
    } catch (err) {
      alert('Network error saving plan');
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] text-slate-600 text-xs font-mono">
        Verifying admin session...
      </div>
    );
  }

  const handleSyncLocalRbacToSupabase = async () => {
    if (!isAuthenticated || !isSuperAdmin || syncingRbac) return;
    setSyncingRbac(true);
    try {
      const res = await fetch(getAdminApiUrl('/api/admin/rbac/sync-to-supabase'), {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'X-Requested-With': 'XMLHttpRequest' })
      });
      const data = await safeJson(res);
      if (!res.ok) {
        alert(data?.error || 'Failed to sync local Staff & Leads to Supabase.');
        return;
      }
      const c = data?.synced || data?.counts || data;
      alert(
        `Sync complete!\n` +
        `Users: ${c?.users ?? 0}, Permissions: ${c?.permissions ?? 0}, ` +
        `Uploads: ${c?.uploads ?? 0}, Leads: ${c?.leads ?? 0}, Notes: ${c?.notes ?? 0}`
      );
      fetchDashboardData();
    } catch {
      alert('Network error syncing local Staff & Leads to Supabase.');
    } finally {
      setSyncingRbac(false);
    }
  };

  // LOGIN SCREEN
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-[#111111]">
        <div className="bg-white border border-black/10 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <img src={`${import.meta.env.BASE_URL}assets/logo.png`} alt="VGM Skill Hub" className="h-10 w-auto mx-auto object-contain mb-2" />
            <div className="w-12 h-12 rounded-2xl bg-[#1E9E54]/15 text-[#1E9E54] flex items-center justify-center mx-auto border border-[#1E9E54]/30 shadow-[0_0_20px_rgba(30,158,84,0.3)]">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-heading font-black text-[#111111] tracking-tight">
              VGM Staff Admin Portal
            </h1>
            <p className="text-xs text-[#555555] leading-relaxed font-light">
              Access the admission roster, curriculum management, and Razorpay payment records.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setLoginMode('super_admin');
                setLoginError(null);
              }}
              className={`py-2 rounded-lg transition-all ${
                loginMode === 'super_admin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Super Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode('staff');
                setLoginError(null);
              }}
              className={`py-2 rounded-lg transition-all ${
                loginMode === 'staff' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Staff Login
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {loginMode === 'staff' && (
              <div>
                <label className="block text-xs font-mono font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                  Staff Email
                </label>
                <input
                  type="email"
                  placeholder="staff@vgmsofttech.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  required
                  autoFocus
                  className="w-full px-3.5 py-2.5 bg-[#F0F2F4] border border-black/10 rounded-xl text-sm text-[#111111] focus:outline-none focus:border-[#1E9E54]"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-mono font-bold uppercase tracking-wider text-[#555555]">
                  {loginMode === 'staff' ? 'Staff Password' : 'Admin Password'}
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer font-medium"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={loginMode === 'staff' ? 'Enter staff password' : 'Enter ADMIN_PASSWORD'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  required
                  autoFocus={loginMode === 'super_admin'}
                  className="w-full px-3.5 py-2.5 bg-[#F0F2F4] border border-black/10 rounded-xl text-sm text-[#111111] focus:outline-none focus:border-[#1E9E54] pr-10"
                />
              </div>
              <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#888888]">
                <span>Authorized personnel only</span>
                <span className="text-[#1E7A46] font-medium">SSL Encrypted</span>
              </div>
            </div>

            {loginError && (
              <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-xl border border-red-200">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 bg-[#111111] hover:bg-[#1E9E54] text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-sm hover:shadow-md cursor-pointer disabled:opacity-50"
            >
              {isLoggingIn ? 'Authenticating...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // AUTHENTICATED DASHBOARD - ENTERPRISE SIDEBAR LAYOUT
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col md:flex-row text-[#111111]">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1E9E54]/15 text-[#1E9E54] flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-heading font-bold text-sm text-slate-900 leading-tight">VGM Staff Console</h1>
            <p className="text-[10px] text-slate-500 font-mono">Academic Admissions</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Desktop & Mobile Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-72 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-in-out md:static md:translate-x-0 md:h-screen md:sticky md:top-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1E9E54]/15 border border-[#1E9E54]/30 text-[#1E9E54] flex items-center justify-center font-bold shadow-xs">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-black text-sm text-slate-900 tracking-tight">VGM SKILL HUB</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-[#1E9E54]/10 text-[#1E7A46] font-bold">STAFF</span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">Academic Admissions Console</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sidebar Navigation Items */}
        <div className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-heading font-bold text-slate-400 uppercase tracking-wider">
            Management & Registry
          </div>

          {/* Enrolments Item */}
          {canViewMenu('enrolments') && (
          <button
            type="button"
            onClick={() => { setActiveTab('enrolments'); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold transition-all cursor-pointer ${
              activeTab === 'enrolments'
                ? 'bg-[#1E9E54] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4" />
              <span>Enrolments</span>
            </div>
            <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'enrolments' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {enrolments.length}
            </span>
          </button>
          )}

          {/* Courses Item */}
          {canViewMenu('courses') && (
          <button
            type="button"
            onClick={() => { setActiveTab('courses'); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold transition-all cursor-pointer ${
              activeTab === 'courses'
                ? 'bg-[#1E9E54] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4" />
              <span>Courses & Tracks</span>
            </div>
            <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'courses' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {coursesList.length}
            </span>
          </button>
          )}

          {/* Tuition & Plans Item */}
          {canViewMenu('plans') && (
          <button
            type="button"
            onClick={() => { setActiveTab('plans'); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold transition-all cursor-pointer ${
              activeTab === 'plans'
                ? 'bg-[#1E9E54] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <CreditCard className="w-4 h-4" />
              <span>Tuition & Plans</span>
            </div>
            <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'plans' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {Object.keys(plansList).length || 3}
            </span>
          </button>
          )}

          {/* Certificates Item */}
          {canViewMenu('certificates') && (
          <button
            type="button"
            onClick={() => { setActiveTab('certificates'); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold transition-all cursor-pointer ${
              activeTab === 'certificates'
                ? 'bg-[#1E9E54] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Award className="w-4 h-4" />
              <span>Certificates</span>
            </div>
            <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'certificates' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {certificates.length}
            </span>
          </button>
          )}

          {/* Project Analysis Item */}
          {canViewMenu('projects') && (
          <button
            type="button"
            onClick={() => { setActiveTab('projects'); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold transition-all cursor-pointer ${
              activeTab === 'projects'
                ? 'bg-[#1E9E54] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <FileCode className="w-4 h-4" />
              <span>Project Analysis</span>
            </div>
            <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'projects' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {projects.length}
            </span>
          </button>
          )}

          {/* Coupons Item */}
          {canViewMenu('coupons') && (
          <button
            type="button"
            onClick={() => { setActiveTab('coupons'); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold transition-all cursor-pointer ${
              activeTab === 'coupons'
                ? 'bg-[#1E9E54] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Tag className="w-4 h-4" />
              <span>Discount Coupons</span>
            </div>
            <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'coupons' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {coupons.length}
            </span>
          </button>
          )}

          {/* Leads Item */}
          {canViewMenu('leads') && (
          <button
            type="button"
            onClick={() => { setActiveTab('leads'); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold transition-all cursor-pointer ${
              activeTab === 'leads'
                ? 'bg-[#1E9E54] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <PhoneCall className="w-4 h-4" />
              <span>Leads</span>
            </div>
          </button>
          )}

          {/* Users & Roles (Super Admin Only) */}
          {isSuperAdmin && (
          <button
            type="button"
            onClick={() => { setActiveTab('users_roles'); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold transition-all cursor-pointer ${
              activeTab === 'users_roles'
                ? 'bg-[#111111] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Shield className="w-4 h-4" />
              <span>Users &amp; Roles</span>
            </div>
          </button>
          )}

          {/* Quick Actions in Sidebar */}
          {(canPerform('courses', 'create') || canPerform('certificates', 'create') || canPerform('coupons', 'create')) && (
          <div className="pt-5 px-1 space-y-2">
            <div className="px-2 text-[10px] font-heading font-bold text-slate-400 uppercase tracking-wider">
              Quick Actions
            </div>
            {canPerform('courses', 'create') && (
            <button
              type="button"
              onClick={openNewCourseModal}
              className="w-full py-2 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#1E9E54]" />
              <span>Add New Course</span>
            </button>
            )}
            {canPerform('certificates', 'create') && (
            <button
              type="button"
              onClick={openNewCertModal}
              className="w-full py-2 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#1E9E54]" />
              <span>Issue Certificate</span>
            </button>
            )}
            {canPerform('coupons', 'create') && (
            <button
              type="button"
              onClick={() => setShowNewCouponModal(true)}
              className="w-full py-2 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#1E9E54]" />
              <span>Create Coupon</span>
            </button>
            )}
          </div>
          )}
        </div>

        {/* Sidebar Footer with Live Status & Logout */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/50 space-y-3">
          <div className="space-y-1.5 text-[11px] font-mono">
            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    dbStatus.dbMode === 'local_fallback' || dbStatus.rbacStorage === 'local_fallback'
                      ? 'bg-amber-500 animate-pulse'
                      : 'bg-emerald-500 animate-pulse'
                  }`}
                ></span>
                <span>Database</span>
              </span>
              <span
                className={`font-semibold ${
                  dbStatus.dbMode === 'local_fallback' || dbStatus.rbacStorage === 'local_fallback'
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                {dbStatus.dbMode === 'local_fallback' || dbStatus.rbacStorage === 'local_fallback'
                  ? 'Local JSON (Migration Needed)'
                  : 'Supabase Live'}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Razorpay</span>
              </span>
              <span className="font-semibold text-emerald-700">Live Mode</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold font-mono">
                {(currentUser?.name || 'A').charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight">
                  {currentUser?.name || 'Admin Staff'}
                </p>
                <p className="text-[10px] text-slate-400">
                  {isSuperAdmin ? 'Super Admin' : 'Staff'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 z-30 md:hidden backdrop-blur-xs"
        />
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-heading font-bold uppercase tracking-wider text-[#1E7A46]">
                MANAGEMENT CONSOLE
              </span>
              <span className="text-slate-300">/</span>
              <span className="text-xs font-heading font-bold uppercase tracking-wider text-slate-500">
                {activeTab}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900 mt-1 capitalize">
              {activeTab === 'enrolments' && 'Student Enrolments & Admissions'}
              {activeTab === 'courses' && 'Curriculum Tracks & Course Catalogue'}
              {activeTab === 'plans' && 'Tuition & Internship Plans Management'}
              {activeTab === 'certificates' && 'Academic Credential Verification'}
              {activeTab === 'projects' && 'Capstone Engineering Project Submissions'}
              {activeTab === 'coupons' && 'Promotional Discount Coupons'}
              {activeTab === 'leads' && 'Leads Management & Conversion Tracking'}
              {activeTab === 'users_roles' && 'Users & Roles Access Control'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={fetchDashboardData}
              className="px-3 py-2 border border-slate-300 text-slate-700 hover:bg-white bg-slate-50 rounded-lg text-xs font-medium flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              title="Refresh data from live database"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            {!isForbiddenTab && canViewMenu('enrolments') && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            )}

            {!isForbiddenTab && isSuperAdmin && dbStatus.rbacStorage === 'supabase' && (activeTab === 'leads' || activeTab === 'users_roles') && (
              <button
                type="button"
                onClick={handleSyncLocalRbacToSupabase}
                disabled={syncingRbac}
                className="px-3.5 py-2 bg-[#1E9E54] hover:bg-[#14723B] disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                title="Migrate any existing local data/rbac_leads.json staff users and leads into Supabase"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingRbac ? 'animate-spin' : ''}`} />
                <span>{syncingRbac ? 'Syncing...' : 'Sync Local Staff & Leads to DB'}</span>
              </button>
            )}

            {!isForbiddenTab && activeTab === 'courses' && canPerform('courses', 'create') && (
              <button
                type="button"
                onClick={openNewCourseModal}
                className="px-3.5 py-2 bg-[#1E9E54] hover:bg-[#14723B] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Course</span>
              </button>
            )}

            {!isForbiddenTab && activeTab === 'certificates' && canPerform('certificates', 'create') && (
              <button
                type="button"
                onClick={openNewCertModal}
                className="px-3.5 py-2 bg-[#1E9E54] hover:bg-[#14723B] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Issue Certificate</span>
              </button>
            )}

            {!isForbiddenTab && activeTab === 'coupons' && canPerform('coupons', 'create') && (
              <button
                type="button"
                onClick={() => setShowNewCouponModal(true)}
                className="px-3.5 py-2 bg-[#1E9E54] hover:bg-[#14723B] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Coupon</span>
              </button>
            )}
          </div>
        </div>

        {/* KPI Summary Cards (Super Admin only) */}
        {isSuperAdmin && stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span className="font-heading font-bold uppercase tracking-wider">Total Enrolments</span>
                <Users className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-3xl font-heading font-bold text-slate-900 tabular-nums">
                {stats.totalEnrolments}
              </p>
              <span className="text-[11px] text-slate-400">
                {stats.paidCount} Paid · {stats.pendingCount} Pending
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span className="font-heading font-bold uppercase tracking-wider">Total Revenue</span>
                <DollarSign className="w-4 h-4 text-[#1E7A46]" />
              </div>
              <p className="text-3xl font-heading font-bold text-[#1E7A46] tabular-nums">
                ₹{stats.totalRevenue.toLocaleString('en-IN')}
              </p>
              <span className="text-[11px] text-slate-400">
                Verified Razorpay Collections
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span className="font-heading font-bold uppercase tracking-wider">Plan Distribution</span>
                <Layers className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-xs space-y-0.5 mt-2">
                <p className="flex justify-between">
                  <span>Explorer (1 Mo):</span>
                  <strong className="font-mono">{stats.planBreakdown.explorer || 0}</strong>
                </p>
                <p className="flex justify-between">
                  <span>Builder (2 Mo):</span>
                  <strong className="font-mono">{stats.planBreakdown.builder || 0}</strong>
                </p>
                <p className="flex justify-between">
                  <span>Professional (3 Mo):</span>
                  <strong className="font-mono">{stats.planBreakdown.professional || 0}</strong>
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span className="font-heading font-bold uppercase tracking-wider">Payment Health</span>
                <CheckCircle className="w-4 h-4 text-[#43C170]" />
              </div>
              <p className="text-2xl font-heading font-bold text-slate-900 tabular-nums mt-1">
                {stats.totalEnrolments > 0
                  ? `${Math.round((stats.paidCount / stats.totalEnrolments) * 100)}%`
                  : '100%'}
              </p>
              <span className="text-[11px] text-slate-400">
                Conversion rate to Paid status
              </span>
            </div>
          </div>
        )}

      {/* 403 ACCESS DENIED FOR UNASSIGNED MENU URL */}
      {isForbiddenTab && (
        <div className="bg-white border border-red-200 rounded-2xl p-10 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-200">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="font-heading font-bold text-xl text-slate-900">403 — Access Denied</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            You do not have permission to access the <strong>{activeTab}</strong> menu. Contact your Super Admin to request access.
          </p>
          {(() => {
            const firstPerm = currentUser?.permissions?.find(p => p.canView)?.menuKey as AdminTabKey | undefined;
            return firstPerm ? (
              <button
                type="button"
                onClick={() => setActiveTab(firstPerm)}
                className="px-4 py-2 rounded-xl bg-[#111111] hover:bg-[#1E9E54] text-white text-xs font-bold"
              >
                Go to Permitted Menu
              </button>
            ) : null;
          })()}
        </div>
      )}

      {/* LOCAL JSON FALLBACK WARNING FOR LEADS / USERS & ROLES */}
      {!isForbiddenTab && (activeTab === 'leads' || activeTab === 'users_roles') && dbStatus.rbacStorage === 'local_fallback' && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900 shadow-xs">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Leads &amp; Staff data is currently using Local JSON fallback (not Supabase).</p>
            <p className="text-amber-800 leading-relaxed">
              The Supabase tables for leads and staff RBAC were not found, so changes are saved only to the local server&apos;s <code className="font-mono bg-amber-100 px-1 rounded">data/rbac_leads.json</code> and will not sync across environments. Apply <code className="font-mono bg-amber-100 px-1 rounded">supabase/migrations/002_staff_rbac_and_leads.sql</code> in your Supabase SQL Editor to enable live Supabase persistence.
            </p>
          </div>
        </div>
      )}

      {/* TAB: LEADS MANAGEMENT */}
      {!isForbiddenTab && activeTab === 'leads' && isAuthenticated && currentUser && (
        <LeadsTab token={token} getApiUrl={getAdminApiUrl} currentUser={currentUser} />
      )}

      {/* TAB: USERS & ROLES (SUPER ADMIN ONLY) */}
      {!isForbiddenTab && activeTab === 'users_roles' && isAuthenticated && isSuperAdmin && (
        <UsersRolesTab token={token} getApiUrl={getAdminApiUrl} />
      )}

      {/* TAB 1: ENROLMENTS TABLE */}
      {!isForbiddenTab && activeTab === 'enrolments' && (
        <div className="space-y-4">
          
          {/* ── Enrolment Limit Control Card ── */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-9 h-9 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
                <span className="text-amber-600 text-base font-bold">⚙</span>
              </div>
              <div>
                <p className="text-xs font-bold text-amber-900 uppercase tracking-wide">Batch Enrolment Limit</p>
                <p className="text-[11px] text-amber-700 mt-0.5">
                  Max students per course batch. Currently&nbsp;
                  <span className="font-mono font-bold">{enrolments.filter(e => e.payment.status !== 'failed').length}</span>
                  &nbsp;/&nbsp;
                  <span className="font-mono font-bold">{enrolmentLimit}</span>
                  &nbsp;admitted.
                </p>
              </div>
            </div>
            {canPerform('enrolments', 'edit') && (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={10000}
                value={enrolmentLimitInput}
                onChange={(e) => setEnrolmentLimitInput(e.target.value)}
                className="w-20 px-3 py-2 bg-white border border-amber-300 rounded-lg text-sm font-mono font-bold text-center focus:ring-2 focus:ring-amber-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveEnrolmentLimit}
                disabled={savingLimit}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
              >
                {savingLimit ? 'Saving…' : 'Save Limit'}
              </button>
            </div>
            )}
          </div>

          {/* Search & Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            {/* Search query */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search name, email, ID, college..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-[#1E9E54] focus:outline-hidden"
              />
            </div>

            {/* Type filter */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-hidden"
            >
              <option value="all">All Enrolment Types</option>
              <option value="internship">Internship Enrolments</option>
              <option value="course">Course Purchases</option>
            </select>

            {/* Course filter */}
            <select
              value={filterCourse}
              onChange={(e) => setFilterCourse(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-hidden"
            >
              <option value="all">All Courses ({coursesList.length || COURSES_CATALOG.length})</option>
              {(coursesList.length > 0 ? coursesList : COURSES_CATALOG).map(c => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>

            {/* Plan filter */}
            <select
              value={filterPlan}
              onChange={(e) => setFilterPlan(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-hidden"
            >
              <option value="all">All Plans</option>
              <option value="explorer">Explorer / Standard</option>
              <option value="builder">Builder / Pro</option>
              <option value="professional">Professional / Career</option>
            </select>

            {/* Status filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-hidden"
            >
              <option value="all">All Payment Statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>

            {/* Batch filter */}
            <select
              value={filterBatch}
              onChange={(e) => setFilterBatch(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 focus:outline-hidden"
            >
              <option value="all">All Batches</option>
              {BATCH_OPTIONS.map(b => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>
          </div>

          {/* Table Container */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 font-heading text-slate-600 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Enrolment ID</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Institution</th>
                    <th className="py-3 px-4">Plan &amp; Batch</th>
                    <th className="py-3 px-4 text-center">Score</th>
                    <th className="py-3 px-4">Fee Paid</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {enrolments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        No enrolment records match your search or filter criteria.
                      </td>
                    </tr>
                  ) : (
                    enrolments.map((e) => (
                      <tr key={e.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {e.id}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {e.enrolmentType === 'course' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              Course
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Internship
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <strong className="text-slate-900 block">{e.student.fullName}</strong>
                          <span className="text-[11px] text-slate-500 block">{e.student.email}</span>
                          <span className="text-[10px] text-slate-400 font-mono">+91 {e.student.mobile}</span>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs truncate">
                          <span className="block truncate">{e.student.college}</span>
                          <span className="text-[11px] text-slate-500 block truncate">{e.student.degreeStream}</span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="font-semibold text-emerald-900 block text-xs truncate max-w-[200px]">{e.courseTitle || 'AI Mobile App'}</span>
                          <span className="font-medium text-slate-800 text-[11px] block">{e.planName}</span>
                          <span className="text-[10px] text-slate-400 block">{e.batchLabel.split('—')[0]}</span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block font-mono font-semibold bg-slate-100 px-2 py-0.5 rounded text-slate-800">
                            {e.assessment.score} / {e.assessment.total}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-mono">
                          <span className="font-semibold text-slate-900 block">
                            ₹{e.pricing.finalAmount.toLocaleString('en-IN')}
                          </span>
                          {e.pricing.couponCode && (
                            <span className="text-[10px] text-emerald-700 block">
                              Coupon: {e.pricing.couponCode}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {canPerform('enrolments', 'edit') ? (
                            <select
                              value={e.payment.status}
                              onChange={(evt) => handleUpdateEnrolmentStatus(e.id, evt.target.value as any)}
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border text-center cursor-pointer transition-colors ${
                                e.payment.status === 'paid'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : e.payment.status === 'pending'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-red-50 text-red-800 border-red-200'
                              }`}
                            >
                              <option value="paid">Paid</option>
                              <option value="pending">Pending</option>
                              <option value="failed">Failed</option>
                            </select>
                          ) : (
                            <span className={`inline-block text-[11px] font-semibold px-2.5 py-1 rounded-md border uppercase ${
                              e.payment.status === 'paid'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : e.payment.status === 'pending'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-red-50 text-red-800 border-red-200'
                            }`}>
                              {e.payment.status}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => setSelectedEnrolment(e)}
                            className="p-1.5 hover:bg-slate-100 rounded text-slate-600 hover:text-slate-900 transition-colors"
                            title="View student dossier"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canPerform('enrolments', 'delete') && (
                          <button
                            type="button"
                            onClick={() => handleDeleteEnrolment(e.id)}
                            className="p-1.5 hover:bg-red-50 rounded text-slate-400 hover:text-red-600 transition-colors"
                            title="Permanently delete enrolment"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: DYNAMIC COURSES & INTERNSHIPS MANAGEMENT */}
      {!isForbiddenTab && activeTab === 'courses' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs text-slate-500 block uppercase font-heading">Total Internship Tracks</span>
              <span className="text-2xl font-bold font-heading text-slate-900">{coursesList.length}</span>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs text-slate-500 block uppercase font-heading">Database State</span>
              <span className="text-2xl font-bold font-heading text-[#1E7A46]">Live Supabase DB</span>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs text-slate-500 block uppercase font-heading">Coimbatore Campus Hub</span>
              <span className="text-2xl font-bold font-heading text-slate-900">Saibaba Colony</span>
            </div>
          </div>

          {canPerform('courses', 'delete') && (
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={coursesList.length > 0 && selectedCourseIds.length === coursesList.length}
                onChange={toggleSelectAllCourses}
                disabled={coursesList.length === 0 || isBulkDeletingCourses}
                className="w-4 h-4 rounded border-slate-300 text-[#1E7A46] focus:ring-[#1E9E54] cursor-pointer"
              />
              <span>
                {selectedCourseIds.length === coursesList.length && coursesList.length > 0
                  ? `Deselect All (${coursesList.length})`
                  : `Select All (${coursesList.length})`}
              </span>
            </label>

            <div className="flex items-center gap-2.5">
              {selectedCourseIds.length > 0 && (
                <>
                  <span className="text-xs font-mono font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                    {selectedCourseIds.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCourseIds([])}
                    disabled={isBulkDeletingCourses}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                  >
                    Clear
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleBulkDeleteCourses}
                disabled={selectedCourseIds.length === 0 || isBulkDeletingCourses}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {isBulkDeletingCourses
                    ? 'Deleting...'
                    : `Delete Selected Permanently (${selectedCourseIds.length})`}
                </span>
              </button>
            </div>
          </div>
          )}

          <div className="space-y-8">
            {Object.entries(
              coursesList.reduce<Record<string, any[]>>((acc, course) => {
                const cat = course.category || 'Uncategorized';
                if (!acc[cat]) acc[cat] = [];
                acc[cat].push(course);
                return acc;
              }, {})
            ).map(([categoryName, categoryCourses]) => (
              <div key={categoryName} className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="w-4 h-4 text-[#1E9E54]" />
                    <h3 className="font-heading font-bold text-lg text-slate-900">
                      {categoryName}
                    </h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-50 text-[#1E7A46] border border-emerald-200">
                    {categoryCourses.length} {categoryCourses.length === 1 ? 'Course' : 'Courses'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {categoryCourses.map((course) => {
              const isSelected = selectedCourseIds.includes(course.id);
              return (
              <div
                key={course.id}
                className={`bg-white rounded-2xl border p-6 flex flex-col justify-between shadow-xs transition-all space-y-4 ${
                  isSelected
                    ? 'border-red-400 ring-2 ring-red-100'
                    : 'border-slate-200 hover:border-[#1E9E54]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleCourseSelection(course.id)}
                        aria-label={`Select ${course.title}`}
                        className="w-4 h-4 rounded border-slate-300 text-red-600 focus:ring-red-500 cursor-pointer"
                      />
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-[#1E7A46] border border-emerald-200">
                        {course.badge}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-900">{course.startingFeeFormatted}</span>
                  </div>

                  <h4 className="font-heading font-bold text-base text-slate-900">
                    {course.title}
                  </h4>
                  {course.thumbnail && (
                    <div className="w-full aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                      <img
                        src={course.thumbnail}
                        alt={course.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {course.shortDescription || course.headline}
                  </p>

                  {course.tierPricingEnabled !== false && course.tierPricing && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 font-mono text-slate-700 font-semibold" title="Explorer Tier">
                      {course.tierPricing?.explorer?.label || '1M'}{course.tierPricing?.explorer?.weeks ? ` (${course.tierPricing.explorer.weeks}W)` : ''}: ₹{(course.tierPricing?.explorer?.fee || course.plans?.explorer?.fee || course.startingFee || 5999).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-mono font-bold" title="Builder Tier">
                      {course.tierPricing?.builder?.label || '2M'}{course.tierPricing?.builder?.weeks ? ` (${course.tierPricing.builder.weeks}W)` : ''}: ₹{(course.tierPricing?.builder?.fee || course.plans?.builder?.fee || 9999).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 font-mono text-slate-700 font-semibold" title="Professional Tier">
                      {course.tierPricing?.professional?.label || '3M'}{course.tierPricing?.professional?.weeks ? ` (${course.tierPricing.professional.weeks}W)` : ''}: ₹{(course.tierPricing?.professional?.fee || course.plans?.professional?.fee || 14999).toLocaleString('en-IN')}
                    </span>
                  </div>
                  )}

                  <div className="text-[11px] text-slate-400 space-y-1 pt-2 border-t border-slate-100">
                    <div><strong>Category:</strong> {course.category}</div>
                    <div><strong>Duration:</strong> {course.duration}</div>
                    <div><strong>Slug:</strong> /courses/{course.slug}</div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <a
                      href={`${typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:3000' : 'https://skillhub.vgmsofttech.com'}/courses/${course.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#1E7A46] hover:underline flex items-center gap-1 font-semibold"
                    >
                      <span>View Live</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    <button
                      type="button"
                      onClick={() => handleShareCourse(course)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        copiedCourseId === course.id
                          ? 'bg-emerald-100 text-[#1E7A46]'
                          : 'bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-[#1E7A46]'
                      }`}
                      title="Copy course link to share with students"
                    >
                      {copiedCourseId === course.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {canPerform('courses', 'edit') && (
                    <button
                      type="button"
                      onClick={() => openEditCourseModal(course)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                    >
                      Edit
                    </button>
                    )}
                    {canPerform('courses', 'delete') && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                      title="Delete course"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    )}
                  </div>
                </div>
              </div>
              );
            })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: TUITION & PLANS MANAGEMENT */}
      {!isForbiddenTab && activeTab === 'plans' && (
        <div className="space-y-6">
          <div className="bg-emerald-50/60 border border-[#1E9E54]/20 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#1E9E54] animate-pulse" />
                <h3 className="font-heading font-bold text-sm text-slate-900">
                  Live Tuition &amp; Plan Synchronization
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                Any changes made to tuition fees, duration, descriptions, or deliverables here immediately update across the entire frontend (<strong>/plans</strong>, <strong>/enrol</strong>, and live Razorpay checkout orders).
              </p>
            </div>
            <a
              href={`${FRONTEND_URL}/plans`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-2 shadow-2xs transition-colors shrink-0"
            >
              <span>View Live /plans</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#1E9E54]" />
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {['explorer', 'builder', 'professional'].map((planKey) => {
              const plan = plansList[planKey] || {
                id: planKey,
                name: planKey.charAt(0).toUpperCase() + planKey.slice(1),
                fee: planKey === 'explorer' ? 5999 : planKey === 'builder' ? 9999 : 14999,
                feeFormatted: planKey === 'explorer' ? '₹5,999' : planKey === 'builder' ? '₹9,999' : '₹14,999',
                duration: planKey === 'explorer' ? '1 Month' : planKey === 'builder' ? '2 Months' : '3 Months',
                weeksTotal: planKey === 'explorer' ? 4 : planKey === 'builder' ? 8 : 12,
                recommended: planKey === 'builder',
                outcome: '',
                features: []
              };

              return (
                <div
                  key={planKey}
                  className={`bg-white rounded-2xl border transition-all flex flex-col justify-between p-6 relative ${
                    plan.recommended
                      ? 'border-[#1E9E54] shadow-md ring-1 ring-[#1E9E54]/20'
                      : 'border-slate-200 shadow-xs'
                  }`}
                >
                  {plan.recommended && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#1E9E54] text-white text-[10px] font-mono font-bold uppercase tracking-widest px-3 py-0.5 rounded-full shadow-xs">
                      MOST POPULAR
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                        {plan.duration || `${plan.weeksTotal} Weeks`}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold uppercase">
                        {planKey}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-heading font-black text-slate-900">
                        {plan.name}
                      </h3>
                      <div className="mt-2 flex items-baseline gap-1.5">
                        <span className="text-3xl font-heading font-black text-slate-900 font-mono">
                          {plan.feeFormatted || `₹${Number(plan.fee).toLocaleString('en-IN')}`}
                        </span>
                        <span className="text-xs text-slate-400">all-inclusive</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-2 font-light leading-relaxed">
                        {plan.outcome || 'Comprehensive curriculum with hands-on live project training.'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-slate-500 text-[11px]">
                        <span>Certificate:</span>
                        <span className="font-semibold text-slate-800 truncate max-w-[170px]" title={plan.certificateType}>
                          {plan.certificateType || 'Certificate of Completion'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-500 text-[11px]">
                        <span>Curriculum Weeks:</span>
                        <span className="font-semibold text-slate-800">{plan.weeksTotal || 4} Weeks</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                        INCLUDED DELIVERABLES ({(plan.features || []).length})
                      </p>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {(plan.features || []).map((feat: string, i: number) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-slate-600">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#1E9E54] shrink-0 mt-0.5" />
                            <span className="leading-tight">{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {canPerform('plans', 'edit') && (
                  <div className="pt-5 mt-6 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openEditPlanModal(planKey)}
                      className="w-full py-2.5 px-4 bg-slate-900 hover:bg-[#1E9E54] text-white text-xs font-heading font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <span>Edit Plan &amp; Tuition</span>
                    </button>
                  </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: COUPONS MANAGEMENT */}
      {!isForbiddenTab && activeTab === 'coupons' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-heading text-slate-600 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Coupon Code</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4 text-center">Usage Count</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {coupons.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No promotional coupons created yet. Click &ldquo;Create Coupon&rdquo; to add one.
                    </td>
                  </tr>
                ) : (
                coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {c.code}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#1E7A46]">
                      {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                      {c.description || 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {new Date(c.expiresAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      {c.timesUsed} / {c.usageLimit}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {canPerform('coupons', 'edit') ? (
                        <button
                          type="button"
                          onClick={() => handleToggleCoupon(c)}
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full cursor-pointer ${
                            c.isActive
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {c.isActive ? 'Active' : 'Disabled'}
                        </button>
                      ) : (
                        <span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          c.isActive
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}>
                          {c.isActive ? 'Active' : 'Disabled'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {canPerform('coupons', 'delete') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCoupon(c.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                        title="Delete coupon"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      )}
                    </td>
                  </tr>
                ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: CERTIFICATES MANAGEMENT */}
      {!isForbiddenTab && activeTab === 'certificates' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="relative grow max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search certificate ID, student name, email, track..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-[#1E9E54] focus:outline-hidden"
              />
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 font-mono">
              <ShieldCheck className="w-4 h-4 text-[#1E9E54]" />
              <span>Public verification: </span>
              <a href={`${FRONTEND_URL}/verify-certificate`} target="_blank" rel="noopener noreferrer" className="text-[#1E9E54] underline font-semibold flex items-center gap-1">
                <span>/verify-certificate</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-heading text-slate-600 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Certificate ID</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Curriculum Track</th>
                  <th className="py-3 px-4">Grade</th>
                  <th className="py-3 px-4">Capstone Project</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {certificates.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No certificates issued yet. Click "Issue Certificate" to generate an official credential.
                    </td>
                  </tr>
                ) : (
                  certificates.map((cert) => (
                    <tr key={cert.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {cert.id}
                      </td>
                      <td className="py-3.5 px-4">
                        <strong className="text-slate-900 block">{cert.studentName}</strong>
                        <span className="text-[11px] text-slate-500">{cert.studentEmail}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-900 block">{cert.courseTitle}</span>
                        <span className="text-[11px] text-slate-500">{cert.planLevel}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                          {cert.grade}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs truncate text-[11px] text-slate-600">
                        {cert.projectTitle}
                      </td>
                      <td className="py-3.5 px-4 text-[11px] text-slate-500 whitespace-nowrap">
                        {cert.completionDate}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {canPerform('certificates', 'edit') ? (
                          <button
                            type="button"
                            onClick={() => handleToggleCertStatus(cert)}
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                              cert.verificationStatus === 'verified'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-red-50 text-red-800 border border-red-200 hover:bg-red-100'
                            }`}
                            title="Click to toggle Verified / Revoked status"
                          >
                            {cert.verificationStatus === 'verified' ? 'Verified' : 'Revoked'}
                          </button>
                        ) : (
                          <span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            cert.verificationStatus === 'verified'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-red-50 text-red-800 border border-red-200'
                          }`}>
                            {cert.verificationStatus === 'verified' ? 'Verified' : 'Revoked'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={`${FRONTEND_URL}/verify-certificate?id=${encodeURIComponent(cert.id)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-slate-400 hover:text-[#1E9E54] transition-colors"
                            title="Verify on live public registry"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          {canPerform('certificates', 'edit') && (
                          <button
                            type="button"
                            onClick={() => openEditCertModal(cert)}
                            className="p-1 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
                            title="Edit certificate details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          )}
                          {canPerform('certificates', 'delete') && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCert(cert.id)}
                            className="p-1 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                            title="Delete certificate"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: STUDENT PROJECTS & CODE ANALYSIS */}
      {!isForbiddenTab && activeTab === 'projects' && (
        <div className="space-y-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-heading font-bold text-slate-900 text-sm">
                Capstone Engineering Project Submissions
              </h3>
              <p className="text-xs text-slate-500">
                Analyze student repository code, test live deployments, score submissions (0-100), leave mentorship feedback, and issue credentials.
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-[#1E9E54] bg-[#1E9E54]/10 border border-[#1E9E54]/20 px-3 py-1 rounded-full shrink-0">
              {projects.length} Total Submissions
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-heading text-slate-600 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Enrolment ID</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Track &amp; Plan</th>
                  <th className="py-3 px-4">GitHub &amp; Live Demo</th>
                  <th className="py-3 px-4 text-center">Score</th>
                  <th className="py-3 px-4 text-center">Review Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {projects.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No student project submissions recorded yet. Submissions made via the Student Portal will appear here for staff review.
                    </td>
                  </tr>
                ) : (
                  projects.map((p) => {
                    const sub = p.submission;
                    return (
                      <tr key={p.enrolmentId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {p.enrolmentId}
                        </td>
                        <td className="py-3.5 px-4">
                          <strong className="text-slate-900 block">{p.student.fullName}</strong>
                          <span className="text-[11px] text-slate-500 block">{p.student.email}</span>
                          <span className="text-[10px] text-slate-400">{p.student.college}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-900 block">{p.courseTitle || 'AI-Powered Mobile App'}</span>
                          <span className="text-[11px] text-slate-500">{p.planName}</span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="space-y-1">
                            {getSafeExternalUrl(sub.githubUrl) ? (
                              <a
                                href={getSafeExternalUrl(sub.githubUrl)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-mono font-medium"
                              >
                                <span>GitHub Repo</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400 font-mono">Invalid GitHub URL</span>
                            )}
                            {sub.liveUrl && (
                              getSafeExternalUrl(sub.liveUrl) ? (
                                <a
                                  href={getSafeExternalUrl(sub.liveUrl)!}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-[#1E9E54] hover:underline flex items-center gap-1 font-mono font-medium"
                                >
                                  <span>Live App Demo</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                <span className="text-xs text-slate-400 font-mono">Invalid Demo URL</span>
                              )
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono">
                          {sub.score !== undefined ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                              {sub.score} / 100
                            </span>
                          ) : (
                            <span className="text-slate-400">Not Scored</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            sub.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : sub.status === 'rework_needed'
                              ? 'bg-red-50 text-red-800 border border-red-200'
                              : sub.status === 'under_review'
                              ? 'bg-blue-50 text-blue-800 border border-blue-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}>
                            {sub.status ? sub.status.toUpperCase().replace('_', ' ') : 'SUBMITTED'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {canPerform('projects', 'edit') && (
                          <button
                            type="button"
                            onClick={() => handleOpenReviewModal(p)}
                            className="px-3.5 py-1.5 bg-[#111111] hover:bg-[#1E9E54] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            Analyze &amp; Review
                          </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STUDENT DOSSIER MODAL */}
      {selectedEnrolment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-5 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-mono text-[#1E7A46] font-bold">
                  {selectedEnrolment.id}
                </span>
                <h3 className="text-xl font-heading font-bold text-slate-900">
                  {selectedEnrolment.student.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEnrolment(null)}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-heading font-bold uppercase text-slate-400 block text-[10px]">
                  ACADEMIC &amp; CONTACT
                </span>
                <p><strong>Email:</strong> {selectedEnrolment.student.email}</p>
                <p><strong>Mobile:</strong> +91 {selectedEnrolment.student.mobile}</p>
                <p><strong>City:</strong> {selectedEnrolment.student.city}</p>
                <p><strong>College:</strong> {selectedEnrolment.student.college}</p>
                <p><strong>Stream:</strong> {selectedEnrolment.student.degreeStream}</p>
                <p><strong>Year:</strong> {selectedEnrolment.student.yearOfStudy}</p>
                <p><strong>Languages:</strong> {selectedEnrolment.student.languages.join(', ') || 'None specified'}</p>
                <p><strong>Referral:</strong> {selectedEnrolment.student.referralSource}</p>
              </div>

              <div className="space-y-1.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-heading font-bold uppercase text-slate-400 block text-[10px]">
                  ENROLMENT &amp; PAYMENT
                </span>
                <p><strong>Type:</strong> <span className="font-bold text-slate-800">{selectedEnrolment.enrolmentType === 'course' ? 'Course Purchase' : 'Internship Enrolment'}</span></p>
                <p><strong>Master ID:</strong> <span className="font-mono font-bold text-emerald-800">{selectedEnrolment.enrollmentNumber || selectedEnrolment.id.split('-').slice(0, 3).join('-')}</span></p>
                <p><strong>Plan:</strong> {selectedEnrolment.planName}</p>
                <p><strong>Batch:</strong> {selectedEnrolment.batchLabel}</p>
                <p><strong>Status:</strong> <span className="uppercase font-bold text-[#1E7A46]">{selectedEnrolment.payment.status}</span></p>
                <p><strong>Base Amount:</strong> ₹{selectedEnrolment.pricing.baseAmount}</p>
                <p><strong>Discount:</strong> ₹{selectedEnrolment.pricing.discountAmount} ({selectedEnrolment.pricing.couponCode || 'No coupon'})</p>
                <p><strong>Final Amount:</strong> ₹{selectedEnrolment.pricing.finalAmount}</p>
                <p><strong>Order ID:</strong> {selectedEnrolment.payment.orderId || 'N/A'}</p>
                <p><strong>Payment ID:</strong> {selectedEnrolment.payment.paymentId || 'N/A'}</p>
              </div>
            </div>

            {/* Assessment Breakdown */}
            <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-heading font-bold text-slate-900 uppercase">
                  Pre-Assessment Results
                </span>
                <span className="font-mono font-bold text-sm text-[#1E7A46]">
                  {selectedEnrolment.assessment.score} / {selectedEnrolment.assessment.total} (Recorded)
                </span>
              </div>
              <p className="text-slate-500 text-[11px]">
                Completed at {new Date(selectedEnrolment.assessment.completedAt).toLocaleString('en-IN')}. Questions answered:
              </p>
              <div className="space-y-1.5 pt-1 text-[11px]">
                {ASSESSMENT_QUESTIONS.map(q => {
                  const studentAnsIdx = selectedEnrolment.assessment.answers[q.id];
                  const isCorrect = studentAnsIdx === q.correctIndex;
                  return (
                    <div key={q.id} className="flex items-start justify-between border-b border-emerald-100 pb-1">
                      <span className="text-slate-700 max-w-sm truncate">{q.question}</span>
                      <span className={isCorrect ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                        {studentAnsIdx !== undefined ? q.options[studentAnsIdx] : 'Unanswered'} {isCorrect ? '✓' : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedEnrolment(null)}
                className="px-5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW COUPON MODAL */}
      {showNewCouponModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-heading font-bold text-slate-900">
                Create New Promo Coupon
              </h3>
              <button
                type="button"
                onClick={() => setShowNewCouponModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-3 text-xs">
              <div>
                <label className="block font-heading font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DIWALI2026, CAMPUSOFFER"
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-heading font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Discount Type
                  </label>
                  <select
                    value={newCoupon.discountType}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-heading font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Value *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newCoupon.discountValue}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-heading font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newCoupon.expiresAt}
                    onChange={(e) => setNewCoupon({ ...newCoupon, expiresAt: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-heading font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Usage Limit
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newCoupon.usageLimit}
                    onChange={(e) => setNewCoupon({ ...newCoupon, usageLimit: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-heading font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Description / Label
                </label>
                <input
                  type="text"
                  placeholder="e.g. Special 10% College Discount"
                  value={newCoupon.description}
                  onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewCouponModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1E9E54] hover:bg-[#14723B] text-white font-semibold rounded-lg"
                >
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT COURSE MODAL */}
      {showCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-heading font-bold text-slate-900">
                  {editingCourseId ? 'Edit Internship Course' : 'Create New Internship Track'}
                </h3>
                <p className="text-xs text-slate-500">
                  Changes will be saved to the live database and updated immediately across the site.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCourseModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Course / Internship Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Applied AI &amp; Generative Large Language Models"
                    value={courseFormData.title}
                    onChange={(e) => setCourseFormData({ ...courseFormData, title: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. applied-ai-llm"
                    value={courseFormData.slug}
                    onChange={(e) => setCourseFormData({ ...courseFormData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Category Domain *
                  </label>
                  <select
                    value={courseFormData.category}
                    onChange={(e) => setCourseFormData({ ...courseFormData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="Mobile Development">Mobile Development</option>
                    <option value="Mobile Application Development">Mobile Application Development</option>
                    <option value="Full-Stack Web">Full-Stack Web</option>
                    <option value="Web Development">Web Development</option>
                    <option value="AI & Data Science">AI &amp; Data Science</option>
                    <option value="AI & Emerging Technologies">AI &amp; Emerging Technologies</option>
                    <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
                    <option value="Cybersecurity">Cybersecurity</option>
                    <option value="UI/UX Design">UI/UX Design</option>
                    <option value="UI/UX & Digital Skills">UI/UX &amp; Digital Skills</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Badge Label
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 100% Placement Track"
                    value={courseFormData.badge}
                    onChange={(e) => setCourseFormData({ ...courseFormData, badge: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Duration
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 12 Weeks (3 Months)"
                    value={courseFormData.duration}
                    onChange={(e) => setCourseFormData({ ...courseFormData, duration: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <label className="block font-bold uppercase tracking-wider text-slate-800 text-xs">
                        Course Individual Tier Pricing, Month &amp; Week *
                      </label>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {courseFormData.tierPricingEnabled ? 'Duration · Weeks · INR' : 'Disabled — using single course price below'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCourseFormData({
                          ...courseFormData,
                          tierPricingEnabled: !courseFormData.tierPricingEnabled
                        })
                      }
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                        courseFormData.tierPricingEnabled
                          ? 'bg-[#1E9E54] text-white border-[#1E9E54]'
                          : 'bg-slate-200 text-slate-700 border-slate-300'
                      }`}
                      aria-pressed={courseFormData.tierPricingEnabled}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          courseFormData.tierPricingEnabled ? 'bg-white' : 'bg-slate-500'
                        }`}
                      />
                      <span>{courseFormData.tierPricingEnabled ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>

                  {!courseFormData.tierPricingEnabled ? (
                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Single Course Price (INR ₹) *
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={courseFormData.startingFee}
                        onChange={(e) => setCourseFormData({ ...courseFormData, startingFee: Number(e.target.value) })}
                        className="w-full sm:w-64 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold"
                        placeholder="e.g. 40000"
                      />
                    </div>
                  ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2">
                      <span className="block text-[11px] font-bold text-slate-700">Explorer</span>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Month / Label</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 1 Month"
                          value={courseFormData.explorerLabel}
                          onChange={(e) => setCourseFormData({ ...courseFormData, explorerLabel: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-xs font-medium"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Weeks</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={courseFormData.explorerWeeks}
                            onChange={(e) => setCourseFormData({ ...courseFormData, explorerWeeks: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-xs font-mono font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Price (₹)</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={courseFormData.explorerFee}
                            onChange={(e) => setCourseFormData({ ...courseFormData, explorerFee: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-xs font-mono font-bold"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-emerald-300 rounded-lg p-2.5 space-y-2">
                      <span className="block text-[11px] font-bold text-emerald-800">Builder (Rec.)</span>
                      <div>
                        <label className="block text-[10px] font-semibold text-emerald-700 mb-0.5">Month / Label</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 2 Months"
                          value={courseFormData.builderLabel}
                          onChange={(e) => setCourseFormData({ ...courseFormData, builderLabel: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-emerald-50/40 border border-emerald-300 rounded-md text-xs font-medium text-emerald-950"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-emerald-700 mb-0.5">Weeks</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={courseFormData.builderWeeks}
                            onChange={(e) => setCourseFormData({ ...courseFormData, builderWeeks: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 bg-emerald-50/40 border border-emerald-300 rounded-md text-xs font-mono font-bold text-emerald-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-emerald-700 mb-0.5">Price (₹)</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={courseFormData.builderFee}
                            onChange={(e) => setCourseFormData({ ...courseFormData, builderFee: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 bg-emerald-50/40 border border-emerald-300 rounded-md text-xs font-mono font-bold text-emerald-900"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2">
                      <span className="block text-[11px] font-bold text-slate-700">Professional</span>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Month / Label</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 3 Months"
                          value={courseFormData.professionalLabel}
                          onChange={(e) => setCourseFormData({ ...courseFormData, professionalLabel: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-xs font-medium"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Weeks</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={courseFormData.professionalWeeks}
                            onChange={(e) => setCourseFormData({ ...courseFormData, professionalWeeks: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-xs font-mono font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Price (₹)</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={courseFormData.professionalFee}
                            onChange={(e) => setCourseFormData({ ...courseFormData, professionalFee: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-xs font-mono font-bold"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  )}
                </div>

                <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold uppercase tracking-wider text-slate-700 text-xs">
                      Course Banner Image
                    </label>
                    {courseFormData.thumbnail && (
                      <button
                        type="button"
                        onClick={() => setCourseFormData({ ...courseFormData, thumbnail: '' })}
                        className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        Remove Image
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div className="space-y-2">
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleBannerImageUpload}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:bg-emerald-50 file:text-[#1E7A46] file:font-semibold"
                      />
                      <input
                        type="text"
                        placeholder="Or paste image URL (e.g. /assets/courses/...)"
                        value={courseFormData.thumbnail}
                        onChange={(e) => setCourseFormData({ ...courseFormData, thumbnail: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                      />
                    </div>
                    {courseFormData.thumbnail ? (
                      <div className="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-white">
                        <img
                          src={courseFormData.thumbnail}
                          alt="Course banner preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-video rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-[11px] text-slate-400">
                        16:9 Banner Preview
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Next Batch Date
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 15th December 2026"
                    value={courseFormData.nextBatch}
                    onChange={(e) => setCourseFormData({ ...courseFormData, nextBatch: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Short Description *
                  </label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Brief overview displayed on course cards..."
                    value={courseFormData.shortDescription}
                    onChange={(e) => setCourseFormData({ ...courseFormData, shortDescription: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Tools &amp; Tech Stack (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Python, PyTorch, LangChain, FastAPI, Docker"
                    value={courseFormData.toolsInput}
                    onChange={(e) => setCourseFormData({ ...courseFormData, toolsInput: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Key Highlights (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Live client project work, 1-on-1 code reviews, Experience Letter"
                    value={courseFormData.highlightsInput}
                    onChange={(e) => setCourseFormData({ ...courseFormData, highlightsInput: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCourseModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold rounded-lg text-xs transition-colors shadow-xs"
                >
                  {editingCourseId ? 'Update Course' : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ISSUE / EDIT CERTIFICATE MODAL */}
      {showCertModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-heading font-bold text-slate-900">
                  {editingCertId ? 'Edit Issued Certificate' : 'Issue Official Certificate'}
                </h3>
                <p className="text-xs text-slate-500">
                  This credential will be written to the registry and immediately verifiable on /verify-certificate.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCertModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCertificate} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Certificate ID (optional or custom)
                  </label>
                  <input
                    type="text"
                    disabled={!!editingCertId}
                    placeholder="Auto-generated e.g. VGM-2026-CERT-0105"
                    value={certFormData.id}
                    onChange={(e) => setCertFormData({ ...certFormData, id: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono uppercase disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Enrolment Reference ID
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. VGM-2026-ENR-0101"
                    value={certFormData.enrolmentId}
                    onChange={(e) => setCertFormData({ ...certFormData, enrolmentId: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={certFormData.studentName}
                    onChange={(e) => setCertFormData({ ...certFormData, studentName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Student Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. rahul@example.com"
                    value={certFormData.studentEmail}
                    onChange={(e) => setCertFormData({ ...certFormData, studentEmail: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Curriculum Track *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. AI-Powered Mobile App Dev"
                    value={certFormData.courseTitle}
                    onChange={(e) => setCertFormData({ ...certFormData, courseTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Plan Level *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Builder Plan (8 Weeks)"
                    value={certFormData.planLevel}
                    onChange={(e) => setCertFormData({ ...certFormData, planLevel: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Completion Date *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 18 November 2026"
                    value={certFormData.completionDate}
                    onChange={(e) => setCertFormData({ ...certFormData, completionDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Grade Awarded *
                  </label>
                  <select
                    value={certFormData.grade}
                    onChange={(e) => setCertFormData({ ...certFormData, grade: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="Distinction (Grade A+)">Distinction (Grade A+)</option>
                    <option value="First Class with Honors (Grade A)">First Class with Honors (Grade A)</option>
                    <option value="First Class (Grade B+)">First Class (Grade B+)</option>
                    <option value="Passing Certificate">Passing Certificate</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Capstone Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Multi-Modal Local AI Assistant for Offline Diagnostics"
                    value={certFormData.projectTitle}
                    onChange={(e) => setCertFormData({ ...certFormData, projectTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Skills & Competencies (comma-separated) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Flutter, Dart, Firebase, Gemini API, Riverpod, Offline Caching"
                    value={certFormData.skillsInput}
                    onChange={(e) => setCertFormData({ ...certFormData, skillsInput: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Authorized Signatory
                  </label>
                  <input
                    type="text"
                    value={certFormData.authorizedSignatory}
                    onChange={(e) => setCertFormData({ ...certFormData, authorizedSignatory: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Verification Status
                  </label>
                  <select
                    value={certFormData.verificationStatus}
                    onChange={(e) => setCertFormData({ ...certFormData, verificationStatus: e.target.value as 'verified' | 'revoked' })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="verified">Verified (Active & Valid)</option>
                    <option value="revoked">Revoked (Invalidated)</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCertModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold rounded-lg text-xs transition-colors shadow-xs"
                >
                  {editingCertId ? 'Update Certificate' : 'Issue & Publish Certificate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STUDENT PROJECT CODE & ARTIFACT REVIEW MODAL */}
      {showReviewModal && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-mono font-bold text-[#1E7A46]">
                  {selectedProject.enrolmentId}
                </span>
                <h3 className="text-xl font-heading font-bold text-slate-900">
                  Review Capstone: {selectedProject.student.fullName}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedProject.courseTitle || 'AI-Powered Mobile App Dev'} · {selectedProject.planName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Submission Links Preview */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <span className="font-heading font-bold uppercase tracking-wider text-slate-500 block text-[10px]">
                Student Artifacts & Notes
              </span>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                {getSafeExternalUrl(selectedProject.submission.githubUrl) ? (
                  <a
                    href={getSafeExternalUrl(selectedProject.submission.githubUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white rounded-lg font-mono text-xs hover:bg-[#1E9E54] transition-colors"
                  >
                    <span>Open GitHub Repo</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-400 font-mono">Invalid GitHub URL</span>
                )}

                {selectedProject.submission.liveUrl && (
                  getSafeExternalUrl(selectedProject.submission.liveUrl) ? (
                    <a
                      href={getSafeExternalUrl(selectedProject.submission.liveUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1E9E54]/10 text-[#1E7A46] border border-[#1E9E54]/30 rounded-lg font-mono text-xs hover:bg-[#1E9E54] hover:text-white transition-colors"
                    >
                      <span>View Live Deployment</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400 font-mono">Invalid Demo URL</span>
                  )
                )}
              </div>

              {selectedProject.submission.notes && (
                <div className="mt-2 text-slate-600 bg-white p-3 rounded-xl border border-slate-200">
                  <span className="font-semibold text-slate-900 block mb-0.5">Submission Notes:</span>
                  <p>{selectedProject.submission.notes}</p>
                </div>
              )}
            </div>

            {/* Review Evaluation Form */}
            <form onSubmit={handleSubmitReview} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Review Decision *
                  </label>
                  <select
                    value={reviewFormData.status}
                    onChange={(e) => setReviewFormData({ ...reviewFormData, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold"
                  >
                    <option value="approved">Approved (Meets Engineering Standard)</option>
                    <option value="under_review">Under Review (In Progress)</option>
                    <option value="rework_needed">Rework Needed (Corrections Required)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Quality Score (0 - 100) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={reviewFormData.score}
                    onChange={(e) => setReviewFormData({ ...reviewFormData, score: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Reviewer Name / Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={reviewFormData.reviewerName}
                    onChange={(e) => setReviewFormData({ ...reviewFormData, reviewerName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Mentorship Feedback &amp; Code Review Notes *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={reviewFormData.feedback}
                    onChange={(e) => setReviewFormData({ ...reviewFormData, feedback: e.target.value })}
                    placeholder="Provide constructive feedback on code structure, architecture, test coverage, and documentation..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                {canPerform('certificates', 'create') ? (
                  <button
                    type="button"
                    onClick={() => handleApproveAndIssueCert(selectedProject)}
                    className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold rounded-lg text-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1E9E54]" />
                    <span>Approve &amp; Issue Certificate</span>
                  </button>
                ) : <span />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReviewModal(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold rounded-lg text-xs transition-colors shadow-xs"
                  >
                    Save Review
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PLAN EDIT MODAL */}
      {showPlanModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-heading font-bold text-lg text-slate-900">
                  Edit Plan &amp; Tuition: {editingPlanId?.toUpperCase()}
                </h2>
                <p className="text-xs text-slate-500">
                  Updates reflect instantly across /plans, /enrol, and live Razorpay orders.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPlanModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Plan Display Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={planFormData.name}
                    onChange={(e) => setPlanFormData({ ...planFormData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Tuition Fee (₹ INR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={planFormData.fee}
                    onChange={(e) => setPlanFormData({ ...planFormData, fee: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Duration Label *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2 Months"
                    value={planFormData.duration}
                    onChange={(e) => setPlanFormData({ ...planFormData, duration: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Curriculum Weeks Total *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={52}
                    value={planFormData.weeksTotal}
                    onChange={(e) => setPlanFormData({ ...planFormData, weeksTotal: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer select-none py-1">
                  <input
                    type="checkbox"
                    checked={planFormData.recommended}
                    onChange={(e) => setPlanFormData({ ...planFormData, recommended: e.target.checked })}
                    className="w-4 h-4 text-[#1E9E54] rounded border-slate-300 focus:ring-[#1E9E54]"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Mark as "Most Popular / Recommended" (Shows badge and highlight on /plans)
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Expected Outcome / Short Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={planFormData.outcome}
                  onChange={(e) => setPlanFormData({ ...planFormData, outcome: e.target.value })}
                  placeholder="e.g. Build a complete app with a backend and smarter AI features."
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Certificate Title / Qualification Type *
                </label>
                <input
                  type="text"
                  required
                  value={planFormData.certificateType}
                  onChange={(e) => setPlanFormData({ ...planFormData, certificateType: e.target.value })}
                  placeholder="e.g. Certificate of Completion"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Live Project Deliverables / Team Role
                </label>
                <textarea
                  rows={2}
                  value={planFormData.liveProjectRole}
                  onChange={(e) => setPlanFormData({ ...planFormData, liveProjectRole: e.target.value })}
                  placeholder="e.g. Own assigned feature modules and work through Git branches with mentor code review."
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Included Features &amp; Deliverables (One per line) *
                </label>
                <textarea
                  rows={6}
                  required
                  value={planFormData.featuresInput}
                  onChange={(e) => setPlanFormData({ ...planFormData, featuresInput: e.target.value })}
                  placeholder="App development fundamentals&#10;Firebase backend and sign-in&#10;AI-assisted testing and debugging&#10;Working capstone project on GitHub"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Each line appears as a separate verified feature point with a checkmark on the pricing cards.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPlanModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold rounded-lg text-xs transition-colors shadow-xs cursor-pointer"
                >
                  Save Plan Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      </main>
    </div>
  );
};

export default AdminDashboard;
