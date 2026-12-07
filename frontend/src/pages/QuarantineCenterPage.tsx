import React, { useState, useEffect } from 'react';
import { ApiService } from '../services/api';
import { QuarantineItem } from '../types';
import { ShieldAlert, RotateCcw, Trash2, Clock, CheckCircle, AlertTriangle, ShieldCheck } from 'lucide-react';
import { Badge } from '../components/common/Badge';

export const QuarantineCenterPage: React.FC = () => {
  const [items, setItems] = useState<QuarantineItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('quarantined');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [message, setMessage] = useState<string | null>(null);

  const fetchQuarantineItems = async () => {
    setIsLoading(true);
    try {
      const data = await ApiService.listQuarantine(statusFilter);
      setItems(data);
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQuarantineItems();
  }, [statusFilter]);

  const handleRestore = async (quarantineId: number, name: string) => {
    try {
      await ApiService.restoreQuarantine(quarantineId);
      setMessage(`Safely restored "${name}" back to its original filesystem location.`);
      setTimeout(() => setMessage(null), 4000);
      fetchQuarantineItems();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleDeletePermanent = async (quarantineId: number, name: string) => {
    if (!window.confirm(`Permanently delete "${name}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await ApiService.deletePermanently(quarantineId);
      setMessage(`Permanently purged "${name}" from quarantine storage vault.`);
      setTimeout(() => setMessage(null), 4000);
      fetchQuarantineItems();
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Safety Notice */}
      <div className="pb-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
            <ShieldAlert className="w-6 h-6 text-amber-400" />
            <span>Isolated Quarantine Vault & Safety Center</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Zero Immediate Deletion Policy: Files are safely isolated into an encrypted vault with a 30-day restore guarantee.
          </p>
        </div>

        {/* Status Filter */}
        <div className="flex bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
          <button
            onClick={() => setStatusFilter('quarantined')}
            className={`px-3 py-1 rounded font-bold transition-all ${
              statusFilter === 'quarantined' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Quarantined ({items.length})
          </button>
          <button
            onClick={() => setStatusFilter('restored')}
            className={`px-3 py-1 rounded font-bold transition-all ${
              statusFilter === 'restored' ? 'bg-emerald-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Restored
          </button>
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1 rounded font-bold transition-all ${
              statusFilter === 'all' ? 'bg-sky-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            All Vault Records
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Workflow Banner */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <span className="font-bold text-white">Three-Stage Enterprise Safety Protocol:</span>
        </div>
        <div className="flex items-center space-x-2 text-slate-400">
          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">1. Original File</span>
          <span>➔</span>
          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">2. Move to Quarantine</span>
          <span>➔</span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">3. 30-Day Restore Available</span>
          <span>➔</span>
          <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">4. Permanent Delete</span>
        </div>
      </div>

      {/* Quarantine Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">File Name</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Original Location</th>
                <th className="py-3 px-4">Quarantined On</th>
                <th className="py-3 px-4">Retention Deadline</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Vault Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-mono text-xs">
                    No files found in quarantine matching filter '{statusFilter}'.
                  </td>
                </tr>
              ) : (
                items.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-white">
                      <span className="truncate max-w-xs block" title={it.file_name}>{it.file_name}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-sky-400">
                      {it.file_size_formatted}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400 truncate max-w-xs" title={it.original_path}>
                      {it.original_path}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                      {it.quarantined_at ? new Date(it.quarantined_at).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="py-3 px-4 font-mono text-amber-400">
                      <div className="flex items-center space-x-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{it.days_left} days left</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        label={it.status}
                        variant={it.status === 'quarantined' ? 'warning' : it.status === 'restored' ? 'success' : 'danger'}
                        size="sm"
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        {it.status === 'quarantined' && (
                          <>
                            <button
                              onClick={() => handleRestore(it.id, it.file_name)}
                              className="px-2.5 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-600/40 rounded text-[11px] font-bold flex items-center space-x-1"
                              title="Restore back to original directory"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Restore</span>
                            </button>

                            <button
                              onClick={() => handleDeletePermanent(it.id, it.file_name)}
                              className="px-2.5 py-1 bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 border border-rose-600/40 rounded text-[11px] font-bold flex items-center space-x-1"
                              title="Purge completely from disk"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                        {it.status === 'restored' && (
                          <span className="text-emerald-400 font-mono text-[11px]">Restored to disk</span>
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
    </div>
  );
};
