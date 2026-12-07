import React, { useState, useEffect } from 'react';
import { SidebarPage } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { ApiService } from '../../services/api';
import {
  Scan,
  LayoutDashboard,
  Copy,
  FileSearch,
  FolderTree,
  FileArchive,
  FolderOpen,
  FileText,
  ShieldAlert,
  RotateCcw,
  Users,
  Settings,
  HardDrive
} from 'lucide-react';

interface SidebarProps {
  currentPage: SidebarPage;
  onSelectPage: (page: SidebarPage) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentPage, onSelectPage }) => {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === 'administrator' || user?.role === 'manager';
  const [usedBytes, setUsedBytes] = useState<number>(0);
  const [usedFormatted, setUsedFormatted] = useState<string>('0 B');

  const fetchQuotaUsage = async () => {
    try {
      const summary = await ApiService.getDashboardSummary();
      setUsedBytes(summary?.overview?.total_storage_bytes || 0);
      setUsedFormatted(summary?.overview?.total_storage_formatted || '0 B');
    } catch {
      // ignore if unauthenticated or offline
    }
  };

  useEffect(() => {
    fetchQuotaUsage();
    const handler = () => fetchQuotaUsage();
    window.addEventListener('sfc-storage-updated', handler);
    return () => window.removeEventListener('sfc-storage-updated', handler);
  }, [user?.id]);

  const limitBytes = user?.storage_limit_bytes || 100 * 1024 * 1024 * 1024;
  const limitGB = Math.round(limitBytes / (1024 * 1024 * 1024));
  const usedPct = Math.min(100, Math.max(0, (usedBytes / limitBytes) * 100));

  const navItems: Array<{ id: SidebarPage; label: string; icon: any; adminOnly?: boolean }> = [
    { id: 'scan-setup', label: '1. Scan Setup', icon: Scan },
    { id: 'dashboard', label: '2. Analysis Dashboard', icon: LayoutDashboard },
    { id: 'duplicates', label: '3. Duplicate Files', icon: Copy },
    { id: 'similar', label: '4. Similar Files', icon: FileSearch },
    { id: 'categories', label: '5. File Categories', icon: FolderTree },
    { id: 'largest-files', label: '6. Largest Files', icon: FileArchive },
    { id: 'largest-folders', label: '7. Largest Folders', icon: FolderOpen },
    { id: 'reports', label: '8. Storage Reports', icon: FileText },
    { id: 'quarantine', label: '9. Quarantine Center', icon: ShieldAlert },
    { id: 'recovery', label: '10. Recovery Center', icon: RotateCcw },
    { id: 'users', label: '11. User Management', icon: Users, adminOnly: true },
    { id: 'settings', label: '12. Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-slate-900/95 border-r border-slate-800 flex flex-col justify-between shrink-0 h-[calc(100vh-4rem)] sticky top-16 select-none overflow-y-auto">
      <div className="py-4 px-3 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Core Workflows
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          const isRestricted = item.adminOnly && !isAdminOrManager;

          if (isRestricted) return null;

          return (
            <button
              key={item.id}
              onClick={() => onSelectPage(item.id)}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-sky-500/20 to-indigo-500/20 text-sky-400 border border-sky-500/30 shadow-md shadow-sky-500/10'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-400' : 'text-slate-500'}`} />
              <span className="truncate">{item.label}</span>
              {isActive && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-sky-400 shadow-sm shadow-sky-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Storage Limit & Local Agent Banner */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/50">
        <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 mb-2">
          <HardDrive className="w-4 h-4 text-sky-400" />
          <span>Storage Quota</span>
        </div>
        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mb-1.5">
          <div
            className="bg-gradient-to-r from-sky-400 to-indigo-500 h-full rounded-full transition-all duration-300"
            style={{ width: `${usedPct}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-slate-400 font-mono">
          <span>Used: {usedFormatted}</span>
          <span>Max: {limitGB} GB</span>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
          <span className="text-slate-500">Agent V1.0.0</span>
          <span className="text-emerald-400 font-mono flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
            <span>Connected</span>
          </span>
        </div>
      </div>
    </aside>
  );
};
