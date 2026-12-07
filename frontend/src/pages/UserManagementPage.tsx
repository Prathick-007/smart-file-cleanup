import React, { useState, useEffect } from 'react';
import { ApiService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Users, Shield, UserCheck, Key, CheckCircle, AlertCircle, Plus } from 'lucide-react';
import { Badge } from '../components/common/Badge';
import { Role } from '../types';

export const UserManagementPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New user modal
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>('');
  const [newEmail, setNewEmail] = useState<string>('');
  const [newPass, setNewPass] = useState<string>('');
  const [newRole, setNewRole] = useState<Role>('user');

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const data = await ApiService.getUsers();
      setUsers(data);
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleChangeRole = async (userId: number, role: string) => {
    try {
      await ApiService.updateUserRole(userId, role);
      setSuccessMsg('Role updated successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchUsers();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ApiService.register({
        name: newName,
        email: newEmail,
        password: newPass,
        role: newRole
      });
      setShowAddModal(false);
      setNewName('');
      setNewEmail('');
      setNewPass('');
      setSuccessMsg('User account provisioned successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchUsers();
    } catch (err: any) {
      alert(err.message || 'Failed to create user');
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
            <Users className="w-6 h-6 text-sky-400" />
            <span>Role-Based Multi-User Access Control (RBAC)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Manage authorized tenant accounts across 3 role tiers: User, Manager, and Administrator.
          </p>
        </div>

        {currentUser?.role === 'administrator' && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg shadow-sm flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Provision New User</span>
          </button>
        )}
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Role explanation bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl">
          <div className="text-xs font-bold text-white flex items-center space-x-1.5">
            <Badge label="User" variant="default" size="sm" />
            <span>Regular User</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Can monitor personal workstation folders, view duplicate groups, and isolate files.
          </div>
        </div>

        <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl">
          <div className="text-xs font-bold text-white flex items-center space-x-1.5">
            <Badge label="Manager" variant="purple" size="sm" />
            <span>Storage Operations Manager</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Can inspect team-wide consumption reports, review duplicate trends, and view quotas.
          </div>
        </div>

        <div className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-xl">
          <div className="text-xs font-bold text-white flex items-center space-x-1.5">
            <Badge label="Administrator" variant="success" size="sm" />
            <span>Enterprise Admin</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Full control: organization audits, user role assignment, permanent purge permissions.
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-400 uppercase tracking-wider">Authorized Directory Users</span>
          <span className="text-slate-500 font-mono">{users.length} Active Accounts</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Assigned Role</th>
                <th className="py-3 px-4">Storage Allocation</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Modify Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-bold text-white">
                    <div className="flex items-center space-x-2">
                      <div className="w-6 h-6 rounded-full bg-slate-800 text-sky-400 flex items-center justify-center font-bold text-xs uppercase">
                        {u.name.charAt(0)}
                      </div>
                      <span>{u.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400">{u.email}</td>
                  <td className="py-3 px-4">
                    <Badge
                      label={u.role}
                      variant={u.role === 'administrator' ? 'success' : u.role === 'manager' ? 'purple' : 'default'}
                      size="sm"
                    />
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400">
                    {(u.storage_limit_bytes / (1024 * 1024 * 1024)).toFixed(0)} GB
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center space-x-1 text-emerald-400 text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                      <span>Active</span>
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {currentUser?.role === 'administrator' ? (
                      <select
                        value={u.role}
                        onChange={(e) => handleChangeRole(u.id, e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-white focus:outline-none focus:border-sky-500"
                      >
                        <option value="user">User</option>
                        <option value="manager">Manager</option>
                        <option value="administrator">Administrator</option>
                      </select>
                    ) : (
                      <span className="text-slate-500 font-mono text-[10px]">Read-only</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Provision User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateUser}
            className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2 text-sm font-bold text-white">
                <Users className="w-4 h-4 text-sky-400" />
                <span>Provision Organization User</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-slate-400 font-semibold">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Rachel Adams"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-semibold">Email Address</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="rachel@smartcleanup.pro"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-semibold">Temporary Password</label>
                <input
                  type="password"
                  required
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 font-semibold">Role Tier</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as Role)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="user">User</option>
                  <option value="manager">Manager</option>
                  <option value="administrator">Administrator</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-lg text-xs shadow-md"
              >
                Provision Account
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
