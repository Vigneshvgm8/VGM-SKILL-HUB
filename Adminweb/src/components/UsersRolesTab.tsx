import React, { useEffect, useState } from 'react';
import {
  Users,
  Plus,
  Shield,
  KeyRound,
  Trash2,
  CheckCircle2,
  XCircle,
  Edit3,
  X,
  Activity
} from 'lucide-react';

export interface StaffPermissionItem {
  menuKey: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: 'super_admin' | 'staff';
  isActive: boolean;
  createdAt: string;
  permissions: StaffPermissionItem[];
}

interface UsersRolesTabProps {
  token: string | null;
  getApiUrl: (path: string) => string;
}

const MENU_LIST = [
  { key: 'enrolments', label: 'Enrolments' },
  { key: 'courses', label: 'Courses & Tracks' },
  { key: 'plans', label: 'Tuition & Plans' },
  { key: 'certificates', label: 'Certificates' },
  { key: 'projects', label: 'Project Analysis' },
  { key: 'coupons', label: 'Discount Coupons' },
  { key: 'leads', label: 'Leads' }
];

const emptyPermissions = (): StaffPermissionItem[] =>
  MENU_LIST.map(m => ({
    menuKey: m.key,
    canView: false,
    canCreate: false,
    canEdit: false,
    canDelete: false
  }));

export const UsersRolesTab: React.FC<UsersRolesTabProps> = ({ token, getApiUrl }) => {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLogs, setShowLogs] = useState(false);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    isActive: true,
    permissions: emptyPermissions()
  });

  // Password reset modal
  const [resetTarget, setResetTarget] = useState<StaffUser | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const getAuthHeaders = (extra: Record<string, string> = {}): Record<string, string> => ({
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  });

  const fetchStaff = async () => {
    setLoading(true);
    setError(null);
    try {
      const [uRes, lRes] = await Promise.all([
        fetch(getApiUrl('/api/admin/staff'), { headers: getAuthHeaders(), credentials: 'include' }),
        fetch(getApiUrl('/api/admin/activity-logs'), { headers: getAuthHeaders(), credentials: 'include' })
      ]);
      if (uRes.status === 401) {
        window.dispatchEvent(new Event('vgm_admin_unauthorized'));
        return;
      }
      const uData = await uRes.json();
      if (!uRes.ok) throw new Error(uData?.error || 'Failed to load staff users');
      setUsers(uData.users || []);

      if (lRes.ok) {
        const lData = await lRes.json();
        setLogs(lData.logs || []);
      }
    } catch (err: any) {
      setError(err?.message || 'Error loading Users & Roles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, [token]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFormData({
      name: '',
      email: '',
      mobile: '',
      password: '',
      isActive: true,
      permissions: emptyPermissions()
    });
    setShowModal(true);
  };

  const openEditModal = (u: StaffUser) => {
    setEditingUser(u);
    const mergedPerms = MENU_LIST.map(m => {
      const found = u.permissions.find(p => p.menuKey === m.key);
      return found
        ? { ...found }
        : { menuKey: m.key, canView: false, canCreate: false, canEdit: false, canDelete: false };
    });
    setFormData({
      name: u.name,
      email: u.email,
      mobile: u.mobile,
      password: '',
      isActive: u.isActive,
      permissions: mergedPerms
    });
    setShowModal(true);
  };

  const togglePerm = (menuKey: string, field: 'canView' | 'canCreate' | 'canEdit' | 'canDelete') => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.map(p => {
        if (p.menuKey !== menuKey) return p;
        const nextVal = !p[field];
        // Enabling create/edit/delete automatically enables canView
        if (field !== 'canView' && nextVal) {
          return { ...p, [field]: true, canView: true };
        }
        // Disabling canView clears create/edit/delete
        if (field === 'canView' && !nextVal) {
          return { ...p, canView: false, canCreate: false, canEdit: false, canDelete: false };
        }
        return { ...p, [field]: nextVal };
      })
    }));
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingUser
        ? getApiUrl(`/api/admin/staff/${editingUser.id}`)
        : getApiUrl('/api/admin/staff');
      const method = editingUser ? 'PUT' : 'POST';

      const payload: any = {
        name: formData.name,
        email: formData.email,
        mobile: formData.mobile,
        isActive: formData.isActive,
        permissions: formData.permissions
      };
      if (!editingUser) {
        payload.password = formData.password;
      } else if (formData.password.trim()) {
        payload.newPassword = formData.password.trim();
      }

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.error || 'Failed to save staff member');
        return;
      }
      setShowModal(false);
      fetchStaff();
    } catch {
      alert('Network error saving staff user');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: StaffUser) => {
    const action = u.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} ${u.name}?`)) return;
    try {
      const res = await fetch(getApiUrl(`/api/admin/staff/${u.id}`), {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({ isActive: !u.isActive })
      });
      if (res.ok) fetchStaff();
      else alert('Failed to update status');
    } catch {
      alert('Network error');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || newPassword.trim().length < 6) return;
    try {
      const res = await fetch(getApiUrl(`/api/admin/staff/${resetTarget.id}`), {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders({
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        }),
        body: JSON.stringify({ newPassword: newPassword.trim() })
      });
      if (res.ok) {
        setResetTarget(null);
        setNewPassword('');
        alert('Password reset successfully. Existing staff sessions have been invalidated.');
        fetchStaff();
      } else {
        const d = await res.json();
        alert(d?.error || 'Failed to reset password');
      }
    } catch {
      alert('Network error');
    }
  };

  const handleDeleteStaff = async (u: StaffUser) => {
    if (!window.confirm(`Permanently delete staff user ${u.name} (${u.email})?`)) return;
    try {
      const res = await fetch(getApiUrl(`/api/admin/staff/${u.id}`), {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders({ 'X-Requested-With': 'XMLHttpRequest' })
      });
      if (res.ok) fetchStaff();
      else alert('Failed to delete staff user');
    } catch {
      alert('Network error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#1E9E54]" />
            <h3 className="font-heading font-bold text-base text-slate-900">
              Staff Accounts &amp; Menu-Based Access Control
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Create staff accounts, assign menu permissions (View / Create / Edit / Delete), reset passwords, or deactivate access immediately.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowLogs(!showLogs)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{showLogs ? 'Hide Activity Log' : `Activity Log (${logs.length})`}</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#1E9E54] hover:bg-[#14723B] text-white transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff User</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {/* Staff Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                <th className="py-3.5 px-4">Staff Member</th>
                <th className="py-3.5 px-4">Mobile</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Assigned Menus</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Loading staff accounts...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No staff users created yet. Click <strong>Add Staff User</strong> to create your first staff account.
                  </td>
                </tr>
              ) : (
                users.map(u => {
                  const viewMenus = u.permissions.filter(p => p.canView).map(p => p.menuKey);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{u.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{u.email}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">{u.mobile || '—'}</td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                            u.isActive
                              ? 'bg-emerald-50 text-[#1E7A46] border-emerald-200 hover:bg-emerald-100'
                              : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                          }`}
                          title="Click to toggle active status"
                        >
                          {u.isActive ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          <span>{u.isActive ? 'Active' : 'Inactive'}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        {viewMenus.length === 0 ? (
                          <span className="text-slate-400 italic">No menus assigned</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {viewMenus.map(mk => (
                              <span
                                key={mk}
                                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-mono font-semibold uppercase"
                              >
                                {mk}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                            title="Edit staff & permissions"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(u);
                              setNewPassword('');
                            }}
                            className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700"
                            title="Reset password"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStaff(u)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                            title="Delete staff user"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Activity Logs Panel */}
      {showLogs && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
          <h4 className="font-heading font-bold text-sm text-slate-900">Recent Security &amp; Leads Activity Log</h4>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
            {logs.length === 0 ? (
              <p className="text-slate-400 py-4">No activity recorded yet.</p>
            ) : (
              logs.map(log => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-semibold text-slate-900">{log.actorName}</span>{' '}
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[10px] text-slate-700">
                      {log.action}
                    </span>{' '}
                    <span className="text-slate-500">
                      ({log.targetType} {log.targetId})
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Staff Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#1E9E54]" />
                <h3 className="font-heading font-bold text-base text-slate-900">
                  {editingUser ? `Edit Staff: ${editingUser.name}` : 'Create Staff Account'}
                </h3>
              </div>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    placeholder="e.g. Priya Sharma"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    placeholder="priya@vgmsofttech.com"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.mobile}
                    onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    placeholder="9876543210"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {editingUser ? 'New Password (optional)' : 'Password * (min 6 chars)'}
                  </label>
                  <input
                    type="password"
                    required={!editingUser}
                    minLength={6}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    placeholder={editingUser ? 'Leave blank to keep unchanged' : 'Enter staff password'}
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-[#1E9E54]"
                />
                <span>Active Account (can sign in)</span>
              </label>

              {/* Menu-Based Permission Matrix */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Menu Permissions Checklist
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Unchecked menus are hidden &amp; blocked (403)
                  </span>
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100 text-[11px] text-slate-500 font-mono">
                      <th className="py-2 px-4 text-left">Menu</th>
                      <th className="py-2 px-3 text-center">View</th>
                      <th className="py-2 px-3 text-center">Create</th>
                      <th className="py-2 px-3 text-center">Edit</th>
                      <th className="py-2 px-3 text-center">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {MENU_LIST.map(menu => {
                      const perm = formData.permissions.find(p => p.menuKey === menu.key)!;
                      return (
                        <tr key={menu.key} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-semibold text-slate-800">{menu.label}</td>
                          {(['canView', 'canCreate', 'canEdit', 'canDelete'] as const).map(field => (
                            <td key={field} className="py-2.5 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={perm[field]}
                                onChange={() => togglePerm(menu.key, field)}
                                className="w-4 h-4 rounded border-slate-300 text-[#1E9E54] cursor-pointer"
                              />
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#1E9E54] hover:bg-[#14723B] text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-sm text-slate-900">
                Reset Password: {resetTarget.name}
              </h3>
              <button type="button" onClick={() => setResetTarget(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">New Password (min 6 characters)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  placeholder="Enter new password"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold">
                  Reset &amp; Invalidate Sessions
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
