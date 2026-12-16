import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Upload,
  Search,
  PhoneCall,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  Link2,
  Download,
  History,
  X,
  MessageSquarePlus,
  AlertTriangle,
  TrendingUp,
  UserCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface LeadsTabProps {
  token: string | null;
  getApiUrl: (path: string) => string;
  currentUser: {
    userId: string;
    name: string;
    role: 'super_admin' | 'staff';
    permissions: Array<{
      menuKey: string;
      canView: boolean;
      canCreate: boolean;
      canEdit: boolean;
      canDelete: boolean;
    }>;
  };
}

export const LeadsTab: React.FC<LeadsTabProps> = ({ token, getApiUrl, currentUser }) => {
  const isSuperAdmin = currentUser.role === 'super_admin';
  const canEditLeads =
    isSuperAdmin || Boolean(currentUser.permissions.find(p => p.menuKey === 'leads')?.canEdit);

  const [searchParams, setSearchParams] = useSearchParams();
  const [subTab, setSubTabState] = useState<'new' | 'contacted' | 'converted'>(() => {
    const lt = searchParams.get('leadTab');
    return lt === 'contacted' || lt === 'converted' || lt === 'new' ? lt : 'new';
  });
  const setSubTab = (nextTab: 'new' | 'contacted' | 'converted') => {
    setSubTabState(nextTab);
    setSearchParams(
      prev => {
        const next = new URLSearchParams(prev);
        next.set('leadTab', nextTab);
        return next;
      },
      { replace: true }
    );
  };
  const [leads, setLeads] = useState<any[]>([]);
  const [counts, setCounts] = useState({ new: 0, contacted: 0, converted: 0 });
  const [summary, setSummary] = useState({ totalContacted: 0, totalConverted: 0, conversionRate: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalCount: 0, totalPages: 1 });
  const [requireLeadAssignment, setRequireLeadAssignment] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [staffFilter, setStaffFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Staff list for Super Admin filter
  const [staffList, setStaffList] = useState<Array<{ id: string; name: string }>>([]);

  // Contacted modal (Tab 1 -> Tab 2)
  const [contactTarget, setContactTarget] = useState<any | null>(null);
  const [contactNote, setContactNote] = useState('');
  const [contactFollowUp, setContactFollowUp] = useState('');
  const [contactOutcome, setContactOutcome] = useState<'interested' | 'not_answering' | 'call_later' | ''>('');
  const [submittingContact, setSubmittingContact] = useState(false);

  // Notes timeline modal (Tab 2)
  const [notesTarget, setNotesTarget] = useState<any | null>(null);
  const [newNoteText, setNewNoteText] = useState('');
  const [newFollowUp, setNewFollowUp] = useState('');
  const [newOutcome, setNewOutcome] = useState<'interested' | 'not_answering' | 'call_later' | ''>('');
  const [submittingNote, setSubmittingNote] = useState(false);

  // Upload modal (Super Admin only)
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadMode, setUploadMode] = useState<'excel' | 'pdf' | 'google_form'>('excel');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [googleSheetUrl, setGoogleSheetUrl] = useState('');
  const [parsingPreview, setParsingPreview] = useState(false);
  const [previewData, setPreviewData] = useState<{
    fileName: string;
    source: 'excel' | 'pdf' | 'google_form';
    headers: string[];
    rows: Record<string, string>[];
  } | null>(null);
  const [colMapping, setColMapping] = useState({
    name: '',
    mobile: '',
    email: '',
    courseInterest: '',
    city: ''
  });
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    summary: { total: number; imported: number; duplicates: number; invalid: number };
    errors: Array<{ rowNumber: number; name: string; mobile: string; reason: string }>;
  } | null>(null);

  // Upload History Modal
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [uploadHistory, setUploadHistory] = useState<any[]>([]);

  const getAuthHeaders = (extra: Record<string, string> = {}): Record<string, string> => ({
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  });

  const fetchLeads = async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        tab: subTab,
        page: String(page),
        limit: '20'
      });
      if (search.trim()) qs.set('search', search.trim());
      if (sourceFilter !== 'all') qs.set('source', sourceFilter);
      if (isSuperAdmin && staffFilter !== 'all') qs.set('staffId', staffFilter);
      if (dateFrom) qs.set('dateFrom', dateFrom);
      if (dateTo) qs.set('dateTo', dateTo);

      const res = await fetch(getApiUrl(`/api/admin/leads?${qs.toString()}`), {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (res.status === 401) {
        window.dispatchEvent(new Event('vgm_admin_unauthorized'));
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load leads');
      setLeads(data.leads || []);
      if (data.counts) setCounts(data.counts);
      if (data.summary) setSummary(data.summary);
      if (data.pagination) setPagination(data.pagination);
      if (data.settings) setRequireLeadAssignment(Boolean(data.settings.requireLeadAssignment));
    } catch (err: any) {
      setError(err?.message || 'Error loading leads');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [subTab, page, sourceFilter, staffFilter, dateFrom, dateTo]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    fetch(getApiUrl('/api/admin/staff'), {
      headers: getAuthHeaders(),
      credentials: 'include'
    })
      .then(r => r.json())
      .then(d => {
        if (d?.users) {
          setStaffList(d.users.map((u: any) => ({ id: u.id, name: u.name })));
        }
      })
      .catch(() => {});
  }, [isSuperAdmin, token]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLeads();
  };

  const handleToggleAssignmentSetting = async () => {
    try {
      const res = await fetch(getApiUrl('/api/admin/leads/settings'), {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({ requireLeadAssignment: !requireLeadAssignment })
      });
      if (res.ok) {
        const d = await res.json();
        setRequireLeadAssignment(Boolean(d.settings?.requireLeadAssignment));
      }
    } catch {
      alert('Failed to update assignment setting');
    }
  };

  const handleMarkContacted = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactTarget || !contactNote.trim()) return;
    setSubmittingContact(true);
    try {
      const res = await fetch(getApiUrl(`/api/admin/leads/${contactTarget.id}/contact`), {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({
          note: contactNote.trim(),
          followUpDate: contactFollowUp || null,
          outcome: contactOutcome
        })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.error || 'Could not claim this lead.');
        fetchLeads();
        setContactTarget(null);
        return;
      }
      setContactTarget(null);
      setContactNote('');
      setContactFollowUp('');
      setContactOutcome('');
      fetchLeads();
    } catch {
      alert('Network error marking lead contacted');
    } finally {
      setSubmittingContact(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notesTarget || !newNoteText.trim()) return;
    setSubmittingNote(true);
    try {
      const res = await fetch(getApiUrl(`/api/admin/leads/${notesTarget.id}/notes`), {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({
          note: newNoteText.trim(),
          followUpDate: newFollowUp || null,
          outcome: newOutcome
        })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.error || 'Failed to add note');
        return;
      }
      setNotesTarget((prev: any) =>
        prev ? { ...prev, notes: [data.note, ...(prev.notes || [])] } : null
      );
      setNewNoteText('');
      setNewFollowUp('');
      setNewOutcome('');
      fetchLeads();
    } catch {
      alert('Network error adding note');
    } finally {
      setSubmittingNote(false);
    }
  };

  const handlePreviewUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setParsingPreview(true);
    setImportResult(null);
    try {
      const form = new FormData();
      form.append('source', uploadMode);
      if (uploadMode === 'google_form') {
        form.append('googleSheetUrl', googleSheetUrl.trim());
      } else if (selectedFile) {
        if (selectedFile.size > 10 * 1024 * 1024) {
          alert('File size must be under 10 MB.');
          setParsingPreview(false);
          return;
        }
        form.append('file', selectedFile);
      } else {
        alert('Please choose a file first.');
        setParsingPreview(false);
        return;
      }

      const res = await fetch(getApiUrl('/api/admin/leads/preview'), {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'X-Requested-With': 'XMLHttpRequest' }),
        body: form
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.error || 'Failed to parse file');
        return;
      }

      setPreviewData({
        fileName: data.fileName,
        source: data.source,
        headers: data.headers || [],
        rows: data.rows || []
      });
      setColMapping(
        data.suggestedMapping || { name: '', mobile: '', email: '', courseInterest: '', city: '' }
      );
    } catch {
      alert('Network error parsing lead source');
    } finally {
      setParsingPreview(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!previewData) return;
    if (!colMapping.name || !colMapping.mobile) {
      alert('Please map both Name and Mobile columns before importing.');
      return;
    }

    setImporting(true);
    try {
      const mappedRows = previewData.rows.map(r => ({
        name: r[colMapping.name] || '',
        mobile: r[colMapping.mobile] || '',
        email: colMapping.email ? r[colMapping.email] || '' : '',
        courseInterest: colMapping.courseInterest ? r[colMapping.courseInterest] || '' : '',
        city: colMapping.city ? r[colMapping.city] || '' : ''
      }));

      const res = await fetch(getApiUrl('/api/admin/leads/import'), {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({
          fileName: previewData.fileName,
          source: previewData.source,
          rows: mappedRows
        })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.error || 'Import failed');
        return;
      }
      setImportResult({
        summary: data.summary,
        errors: data.errors || []
      });
      fetchLeads();
    } catch {
      alert('Network error importing leads');
    } finally {
      setImporting(false);
    }
  };

  const downloadErrorCsv = () => {
    if (!importResult?.errors?.length) return;
    const esc = (v: unknown) => {
      const s = String(v ?? '').replace(/"/g, '""');
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${safe}"`;
    };
    const header = ['Row', 'Name', 'Mobile', 'Reason'].join(',');
    const lines = importResult.errors.map(err =>
      [esc(err.rowNumber), esc(err.name), esc(err.mobile), esc(err.reason)].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lead_import_errors_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openHistoryModal = async () => {
    setShowHistoryModal(true);
    try {
      const res = await fetch(getApiUrl('/api/admin/leads/uploads'), {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (res.ok) setUploadHistory(data.uploads || []);
    } catch {}
  };

  return (
    <div className="space-y-6">
      {/* Leads KPI Summary Cards (Always visible for Staff & Super Admin) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setSubTab('new');
            setPage(1);
          }}
          className={`text-left bg-white border rounded-2xl p-4 shadow-xs flex items-center justify-between transition-all cursor-pointer ${
            subTab === 'new' ? 'border-slate-900 ring-1 ring-slate-900/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div>
            <span className="text-[11px] font-mono uppercase text-slate-500">Uncontacted Leads</span>
            <div className="text-2xl font-bold font-heading text-slate-900 mt-1">{counts.new}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Awaiting first call</div>
          </div>
          <Clock className="w-6 h-6 text-amber-500" />
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab('contacted');
            setPage(1);
          }}
          className={`text-left bg-white border rounded-2xl p-4 shadow-xs flex items-center justify-between transition-all cursor-pointer ${
            subTab === 'contacted' ? 'border-slate-900 ring-1 ring-slate-900/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div>
            <span className="text-[11px] font-mono uppercase text-slate-500">Leads Talked</span>
            <div className="text-2xl font-bold font-heading text-slate-900 mt-1">{summary.totalContacted}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">{counts.contacted} in follow-up</div>
          </div>
          <PhoneCall className="w-6 h-6 text-blue-600" />
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab('converted');
            setPage(1);
          }}
          className={`text-left bg-white border rounded-2xl p-4 shadow-xs flex items-center justify-between transition-all cursor-pointer ${
            subTab === 'converted' ? 'border-[#1E9E54] ring-1 ring-[#1E9E54]/20' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div>
            <span className="text-[11px] font-mono uppercase text-slate-500">Converted Leads</span>
            <div className="text-2xl font-bold font-heading text-[#1E7A46] mt-1">{summary.totalConverted}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Registered students</div>
          </div>
          <UserCheck className="w-6 h-6 text-[#1E9E54]" />
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono uppercase text-slate-500">Conversion Rate</span>
            <div className="text-2xl font-bold font-heading text-slate-900 mt-1">{summary.conversionRate}%</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Talked → Converted</div>
          </div>
          <TrendingUp className="w-6 h-6 text-[#1E9E54]" />
        </div>
      </div>

      {/* Top Action Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSubTab('new');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              subTab === 'new'
                ? 'bg-[#111111] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>New Leads Details</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/20 font-mono">
              {counts.new}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubTab('contacted');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              subTab === 'contacted'
                ? 'bg-[#111111] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>Contacted Leads Details</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/20 font-mono">
              {counts.contacted}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubTab('converted');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              subTab === 'converted'
                ? 'bg-[#1E9E54] text-white shadow-xs'
                : 'bg-emerald-50 text-[#1E7A46] hover:bg-emerald-100'
            }`}
          >
            <span>Leads Converted By You</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/25 font-mono">
              {counts.converted}
            </span>
          </button>
        </div>

        {isSuperAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={requireLeadAssignment}
                onChange={handleToggleAssignmentSetting}
                className="w-3.5 h-3.5 rounded text-[#1E9E54]"
              />
              <span>Assigned-Only Mode</span>
            </label>
            <button
              type="button"
              onClick={openHistoryModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              <History className="w-3.5 h-3.5" />
              <span>Upload History</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewData(null);
                setImportResult(null);
                setSelectedFile(null);
                setGoogleSheetUrl('');
                setShowUploadModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#1E9E54] hover:bg-[#14723B] text-white shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Leads</span>
            </button>
          </div>
        )}
      </div>

      {/* Search & Filters Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center gap-3 shadow-xs text-xs"
      >
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, mobile, email, or course..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#1E9E54]"
          />
        </div>

        <select
          value={sourceFilter}
          onChange={e => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
        >
          <option value="all">All Sources</option>
          <option value="excel">Excel / CSV</option>
          <option value="pdf">PDF</option>
          <option value="google_form">Google Form</option>
        </select>

        {isSuperAdmin && (subTab === 'contacted' || subTab === 'converted') && (
          <select
            value={staffFilter}
            onChange={e => {
              setStaffFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
          >
            <option value="all">All Staff</option>
            <option value="super_admin">Super Admin</option>
            {staffList.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}

        <input
          type="date"
          value={dateFrom}
          onChange={e => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
          title="From date"
        />
        <input
          type="date"
          value={dateTo}
          onChange={e => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
          title="To date"
        />

        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-[#1E9E54] text-white font-semibold transition-colors"
        >
          Search
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {/* Leads Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                <th className="py-3.5 px-4">Lead Name</th>
                <th className="py-3.5 px-4">Mobile</th>
                {subTab === 'new' && (
                  <>
                    <th className="py-3.5 px-4">Email</th>
                    <th className="py-3.5 px-4">Course Interest</th>
                    <th className="py-3.5 px-4">Source</th>
                    <th className="py-3.5 px-4">Uploaded Date</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </>
                )}
                {subTab === 'contacted' && (
                  <>
                    <th className="py-3.5 px-4">Contacted By</th>
                    <th className="py-3.5 px-4">Contacted Date</th>
                    <th className="py-3.5 px-4">Latest Note</th>
                    <th className="py-3.5 px-4">Follow-Up Date</th>
                    <th className="py-3.5 px-4 text-right">Notes</th>
                  </>
                )}
                {subTab === 'converted' && (
                  <>
                    <th className="py-3.5 px-4">Registered Course</th>
                    <th className="py-3.5 px-4">Registration Date</th>
                    <th className="py-3.5 px-4">Start / Batch</th>
                    <th className="py-3.5 px-4">Contacted By</th>
                    <th className="py-3.5 px-4">Notes</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading leads...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No leads found in this tab.
                  </td>
                </tr>
              ) : (
                leads.map(lead => (
                  <tr
                    key={lead.id}
                    className={`hover:bg-slate-50/80 ${
                      lead.isOverdue ? 'bg-red-50/40' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{lead.name}</div>
                      {lead.city && <div className="text-[11px] text-slate-400">{lead.city}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-800">{lead.normalizedMobile}</td>

                    {subTab === 'new' && (
                      <>
                        <td className="py-3.5 px-4 text-slate-600">{lead.email || '—'}</td>
                        <td className="py-3.5 px-4 text-slate-700 font-medium">
                          {lead.courseInterest || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-slate-100 text-slate-700">
                            {lead.source.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 font-mono">
                          {new Date(lead.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {canEditLeads && (
                            <button
                              type="button"
                              onClick={() => {
                                setContactTarget(lead);
                                setContactNote('');
                                setContactFollowUp('');
                                setContactOutcome('');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E9E54] hover:bg-[#14723B] text-white font-semibold transition-colors"
                            >
                              <PhoneCall className="w-3.5 h-3.5" />
                              <span>Contacted</span>
                            </button>
                          )}
                        </td>
                      </>
                    )}

                    {subTab === 'contacted' && (
                      <>
                        <td className="py-3.5 px-4 font-semibold text-slate-800">
                          {lead.contactedByName || 'Staff'}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-500">
                          {lead.contactedAt ? new Date(lead.contactedAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="text-slate-700 line-clamp-2">{lead.latestNote || '—'}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono">
                          {lead.followUpDate ? (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                lead.isOverdue
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {lead.isOverdue && <AlertTriangle className="w-3 h-3" />}
                              <Clock className="w-3 h-3" />
                              <span>{lead.followUpDate}</span>
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setNotesTarget(lead);
                              setNewNoteText('');
                              setNewFollowUp('');
                              setNewOutcome('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" />
                            <span>Notes ({lead.notes?.length || 0})</span>
                          </button>
                        </td>
                      </>
                    )}

                    {subTab === 'converted' && (
                      <>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {lead.student?.courseTitle || lead.courseInterest || '—'}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          {lead.student?.registrationDate
                            ? new Date(lead.student.registrationDate).toLocaleDateString()
                            : lead.convertedAt
                              ? new Date(lead.convertedAt).toLocaleDateString()
                              : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {lead.student?.batchLabel || '—'}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#1E7A46]">
                          {lead.contactedByName || 'Staff'}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="text-slate-600 line-clamp-2">{lead.latestNote || '—'}</p>
                        </td>
                      </>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.totalCount} leads)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mark Contacted Modal */}
      {contactTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-base text-slate-900">
                Mark Lead Contacted: {contactTarget.name}
              </h3>
              <button type="button" onClick={() => setContactTarget(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 font-mono">Mobile: {contactTarget.normalizedMobile}</p>

            <form onSubmit={handleMarkContacted} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Call Notes *</label>
                <textarea
                  required
                  rows={3}
                  value={contactNote}
                  onChange={e => setContactNote(e.target.value)}
                  placeholder="e.g. Student will join after 1 month"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Follow-up Date (optional)</label>
                  <input
                    type="date"
                    value={contactFollowUp}
                    onChange={e => setContactFollowUp(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Call Outcome</label>
                  <select
                    value={contactOutcome}
                    onChange={e => setContactOutcome(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  >
                    <option value="">Select outcome</option>
                    <option value="interested">Interested</option>
                    <option value="not_answering">Not Answering</option>
                    <option value="call_later">Call Later</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setContactTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingContact}
                  className="px-4 py-2 rounded-xl bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold disabled:opacity-50"
                >
                  {submittingContact ? 'Saving...' : 'Save & Claim Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notes Timeline & Add Note Modal (Tab 2) */}
      {notesTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-heading font-bold text-base text-slate-900">{notesTarget.name}</h3>
                <p className="text-xs font-mono text-slate-500">{notesTarget.normalizedMobile}</p>
              </div>
              <button type="button" onClick={() => setNotesTarget(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {canEditLeads && (
              <form onSubmit={handleAddNote} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <textarea
                  required
                  rows={2}
                  value={newNoteText}
                  onChange={e => setNewNoteText(e.target.value)}
                  placeholder="Add follow-up note..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="date"
                    value={newFollowUp}
                    onChange={e => setNewFollowUp(e.target.value)}
                    className="px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  />
                  <select
                    value={newOutcome}
                    onChange={e => setNewOutcome(e.target.value as any)}
                    className="px-3 py-2 bg-white border border-slate-300 rounded-xl"
                  >
                    <option value="">Outcome (optional)</option>
                    <option value="interested">Interested</option>
                    <option value="not_answering">Not Answering</option>
                    <option value="call_later">Call Later</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={submittingNote}
                  className="w-full py-2 rounded-xl bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold disabled:opacity-50"
                >
                  {submittingNote ? 'Adding...' : 'Add Note & Update Follow-up'}
                </button>
              </form>
            )}

            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Notes Timeline</h4>
              {(notesTarget.notes || []).length === 0 ? (
                <p className="text-xs text-slate-400">No notes yet.</p>
              ) : (
                notesTarget.notes.map((n: any) => (
                  <div key={n.id} className="p-3 rounded-xl border border-slate-100 bg-white space-y-1 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-bold text-slate-800">{n.staffName}</span>
                      <span className="font-mono">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-700">{n.note}</p>
                    <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500">
                      {n.outcome && <span className="px-2 py-0.5 rounded bg-slate-100">{n.outcome}</span>}
                      {n.followUpDate && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                          Follow-up: {n.followUpDate}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Upload Leads Modal (Super Admin Only) */}
      {showUploadModal && isSuperAdmin && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-bold text-base text-slate-900">
                Upload Leads (Excel / PDF / Google Form)
              </h3>
              <button type="button" onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Source Selector */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setUploadMode('excel');
                  setPreviewData(null);
                  setImportResult(null);
                }}
                className={`p-3 rounded-xl border font-bold flex items-center justify-center gap-2 ${
                  uploadMode === 'excel'
                    ? 'border-[#1E9E54] bg-emerald-50 text-[#1E7A46]'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Excel / CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMode('pdf');
                  setPreviewData(null);
                  setImportResult(null);
                }}
                className={`p-3 rounded-xl border font-bold flex items-center justify-center gap-2 ${
                  uploadMode === 'pdf'
                    ? 'border-[#1E9E54] bg-emerald-50 text-[#1E7A46]'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>PDF</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMode('google_form');
                  setPreviewData(null);
                  setImportResult(null);
                }}
                className={`p-3 rounded-xl border font-bold flex items-center justify-center gap-2 ${
                  uploadMode === 'google_form'
                    ? 'border-[#1E9E54] bg-emerald-50 text-[#1E7A46]'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <Link2 className="w-4 h-4" />
                <span>Google Form Sheet</span>
              </button>
            </div>

            <form onSubmit={handlePreviewUpload} className="space-y-3 text-xs">
              {uploadMode === 'google_form' ? (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Google Sheets URL (linked to Google Form Responses)
                  </label>
                  <input
                    type="url"
                    required
                    value={googleSheetUrl}
                    onChange={e => setGoogleSheetUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Ensure the Google Sheet is shared as &ldquo;Anyone with the link can view&rdquo;.
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Select {uploadMode === 'pdf' ? 'PDF (.pdf)' : 'Excel / CSV (.xlsx, .xls, .csv)'} File (Max 10MB)
                  </label>
                  <input
                    type="file"
                    accept={uploadMode === 'pdf' ? '.pdf' : '.xlsx,.xls,.csv'}
                    onChange={e => {
                      const file = e.target.files?.[0] || null;
                      if (file && file.size > 10 * 1024 * 1024) {
                        alert('File size must be under 10 MB.');
                        e.target.value = '';
                        setSelectedFile(null);
                        return;
                      }
                      setSelectedFile(file);
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-slate-50"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={parsingPreview}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-[#1E9E54] text-white font-bold disabled:opacity-50"
              >
                {parsingPreview ? 'Parsing...' : 'Preview & Map Columns'}
              </button>
            </form>

            {/* Column Mapping & Preview */}
            {previewData && !importResult && (
              <div className="space-y-4 border-t border-slate-200 pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900">
                    Column Mapping ({previewData.rows.length} rows detected)
                  </h4>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {([
                    { key: 'name', label: 'Name *' },
                    { key: 'mobile', label: 'Mobile *' },
                    { key: 'email', label: 'Email' },
                    { key: 'courseInterest', label: 'Course Interest' },
                    { key: 'city', label: 'City' }
                  ] as const).map(field => (
                    <div key={field.key}>
                      <label className="block font-semibold text-slate-600 mb-1">{field.label}</label>
                      <select
                        value={colMapping[field.key]}
                        onChange={e => setColMapping({ ...colMapping, [field.key]: e.target.value })}
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-slate-50"
                      >
                        <option value="">-- Ignore --</option>
                        {previewData.headers.map(h => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>

                {/* Preview first 5 rows */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 border-b border-slate-200 font-mono text-slate-500">
                      <tr>
                        <th className="py-2 px-3">Name</th>
                        <th className="py-2 px-3">Mobile</th>
                        <th className="py-2 px-3">Email</th>
                        <th className="py-2 px-3">Course</th>
                        <th className="py-2 px-3">City</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewData.rows.slice(0, 5).map((r, i) => (
                        <tr key={i}>
                          <td className="py-2 px-3">{colMapping.name ? r[colMapping.name] : '—'}</td>
                          <td className="py-2 px-3 font-mono">{colMapping.mobile ? r[colMapping.mobile] : '—'}</td>
                          <td className="py-2 px-3">{colMapping.email ? r[colMapping.email] : '—'}</td>
                          <td className="py-2 px-3">{colMapping.courseInterest ? r[colMapping.courseInterest] : '—'}</td>
                          <td className="py-2 px-3">{colMapping.city ? r[colMapping.city] : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleConfirmImport}
                    className="px-5 py-2.5 rounded-xl bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold disabled:opacity-50"
                  >
                    {importing ? 'Importing...' : `Import ${previewData.rows.length} Leads`}
                  </button>
                </div>
              </div>
            )}

            {/* Import Summary */}
            {importResult && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-center gap-2 font-bold text-[#1E7A46]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Import Completed</span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center font-mono">
                  <div className="bg-white p-2 rounded-lg border border-slate-200">
                    <div className="text-[10px] text-slate-500">TOTAL</div>
                    <div className="text-base font-bold">{importResult.summary.total}</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-emerald-200">
                    <div className="text-[10px] text-emerald-700">IMPORTED</div>
                    <div className="text-base font-bold text-[#1E7A46]">{importResult.summary.imported}</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-amber-200">
                    <div className="text-[10px] text-amber-700">DUPLICATES</div>
                    <div className="text-base font-bold text-amber-700">{importResult.summary.duplicates}</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-red-200">
                    <div className="text-[10px] text-red-700">INVALID</div>
                    <div className="text-base font-bold text-red-600">{importResult.summary.invalid}</div>
                  </div>
                </div>

                {importResult.errors.length > 0 && (
                  <button
                    type="button"
                    onClick={downloadErrorCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 font-semibold hover:bg-red-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Error / Skipped List ({importResult.errors.length} rows)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upload History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-bold text-base text-slate-900">Lead Upload History</h3>
              <button type="button" onClick={() => setShowHistoryModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-mono text-[11px] text-slate-500">
                <tr>
                  <th className="py-2 px-3">File / Source</th>
                  <th className="py-2 px-3">Total</th>
                  <th className="py-2 px-3">Imported</th>
                  <th className="py-2 px-3">Dup / Invalid</th>
                  <th className="py-2 px-3">Uploader</th>
                  <th className="py-2 px-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {uploadHistory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No uploads yet.
                    </td>
                  </tr>
                ) : (
                  uploadHistory.map(u => (
                    <tr key={u.id}>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{u.fileName}</div>
                        <div className="text-[10px] font-mono uppercase text-slate-400">{u.source}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono">{u.total}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#1E7A46]">{u.imported}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">
                        {u.duplicates} / {u.invalid}
                      </td>
                      <td className="py-2.5 px-3">{u.uploadedByName}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
