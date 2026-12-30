import React, { useState, useEffect } from 'react';
import { ApiService } from '../services/api';
import { FileText, Download, FileSpreadsheet, FileCode, CheckCircle, BarChart3, Users, HardDrive } from 'lucide-react';
import { Badge } from '../components/common/Badge';

export const StorageReportsPage: React.FC = () => {
  const [summary, setSummary] = useState<any | null>(null);
  const [usersReport, setUsersReport] = useState<any[]>([]);
  const [activeReportTab, setActiveReportTab] = useState<'storage' | 'users' | 'duplicates'>('storage');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const s = await ApiService.getStorageReport();
        setSummary(s);
        const u = await ApiService.getUsersReport();
        setUsersReport(u);
      } catch {
        // Fallback
      }
    };
    fetchReport();
  }, []);

  const triggerExport = async (format: 'csv' | 'excel' | 'pdf', type: string = 'duplicates') => {
    try {
      setDownloadSuccess(`Exporting ${format.toUpperCase()} report...`);
      await ApiService.downloadReport(format, type);
      setDownloadSuccess(`${format.toUpperCase()} report downloaded.`);
    } catch (err: any) {
      setDownloadSuccess(err.message || `Failed to export ${format.toUpperCase()} report.`);
    } finally {
      setTimeout(() => setDownloadSuccess(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Export Action Bar */}
      <div className="pb-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
            <FileText className="w-6 h-6 text-sky-400" />
            <span>Centralized Storage & Duplicate Audit Reports</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Enterprise compliance audits, storage trend projections, multi-user utilization, and exportable executive reports.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => triggerExport('csv')}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all"
          >
            <FileCode className="w-4 h-4 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => triggerExport('excel')}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={() => triggerExport('pdf')}
            className="px-3.5 py-1.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs rounded-lg shadow-md flex items-center space-x-1.5 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      {downloadSuccess && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{downloadSuccess}</span>
        </div>
      )}

      {/* Report View Tabs */}
      <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs max-w-md">
        <button
          onClick={() => setActiveReportTab('storage')}
          className={`flex-1 py-1.5 rounded-lg font-bold transition-all ${
            activeReportTab === 'storage' ? 'bg-sky-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
          }`}
        >
          Storage Summary
        </button>
        <button
          onClick={() => setActiveReportTab('users')}
          className={`flex-1 py-1.5 rounded-lg font-bold transition-all ${
            activeReportTab === 'users' ? 'bg-sky-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
          }`}
        >
          User Consumption
        </button>
        <button
          onClick={() => setActiveReportTab('duplicates')}
          className={`flex-1 py-1.5 rounded-lg font-bold transition-all ${
            activeReportTab === 'duplicates' ? 'bg-sky-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
          }`}
        >
          Duplicate Trends
        </button>
      </div>

      {activeReportTab === 'storage' && (
        <div className="space-y-6">
          {/* Executive KPI Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
              <div className="text-[10px] uppercase font-bold text-slate-400">Total Analyzed Storage</div>
              <div className="text-xl font-black text-white font-mono mt-1">{summary?.total_size_formatted || '0 B'}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{summary?.total_files?.toLocaleString()} active files</div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
              <div className="text-[10px] uppercase font-bold text-slate-400">Recoverable Waste Space</div>
              <div className="text-xl font-black text-amber-400 font-mono mt-1">{summary?.recoverable_bytes_formatted || '0 B'}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{summary?.total_duplicate_files} duplicate files</div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
              <div className="text-[10px] uppercase font-bold text-slate-400">Quarantine Vault Pool</div>
              <div className="text-xl font-black text-sky-400 font-mono mt-1">{summary?.quarantined_bytes_formatted || '0 B'}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{summary?.quarantined_files_count} isolated files</div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
              <div className="text-[10px] uppercase font-bold text-slate-400">Enterprise Users</div>
              <div className="text-xl font-black text-indigo-400 font-mono mt-1">{summary?.user_count || 1} Seats</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Centralized cloud tenant</div>
            </div>
          </div>

          {/* Category Rollup Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-800 text-xs font-bold uppercase text-slate-400 tracking-wider">
              Category Distribution Audit
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">File Count</th>
                  <th className="py-3 px-4">Total Storage Consumption</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {summary?.top_categories?.map((c: any) => (
                  <tr key={c.category} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-bold text-white">{c.category}</td>
                    <td className="py-3 px-4 font-mono text-slate-400">{c.file_count.toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono font-bold text-sky-400">{c.total_size_formatted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReportTab === 'users' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
          <div className="p-4 border-b border-slate-800 text-xs font-bold uppercase text-slate-400 tracking-wider">
            User Workstation Quota Utilization
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Files Tracked</th>
                <th className="py-3 px-4">Storage Used</th>
                <th className="py-3 px-4">Allocated Quota</th>
                <th className="py-3 px-4">Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {usersReport.map((u) => (
                <tr key={u.user_id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-semibold text-white">
                    <div>{u.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{u.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <Badge label={u.role} variant="purple" size="sm" />
                  </td>
                  <td className="py-3 px-4 font-mono">{u.file_count}</td>
                  <td className="py-3 px-4 font-mono font-bold text-white">{u.used_formatted}</td>
                  <td className="py-3 px-4 font-mono text-slate-400">{u.quota_formatted}</td>
                  <td className="py-3 px-4 font-mono font-bold text-sky-400">
                    {u.quota_percentage}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeReportTab === 'duplicates' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
          <div className="text-sm font-bold text-white">Duplicate Redundancy Analysis</div>
          <p className="text-xs text-slate-400 leading-relaxed">
            By eliminating identical SHA-256 byte duplicates across drives, your organization can immediately reclaim
            <strong> {summary?.recoverable_bytes_formatted || '0 B'}</strong> of storage without touching master files.
          </p>
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="text-xs">
              <div className="font-bold text-white">Ready to automate scheduled storage cleanups?</div>
              <div className="text-slate-400 mt-0.5">Desktop agent will enforce policy across local PCs.</div>
            </div>
            <button
              onClick={() => triggerExport('pdf')}
              className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg shadow-sm"
            >
              Generate Full PDF Audit
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
