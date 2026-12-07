import React, { useState, useEffect } from 'react';
import { ApiService } from '../services/api';
import { StatCard } from '../components/common/StatCard';
import { SunburstChart } from '../components/charts/SunburstChart';
import { SizeDistributionChart } from '../components/charts/SizeDistributionChart';
import { StorageUsagePieChart } from '../components/charts/StorageUsagePieChart';
import { DuplicateSpaceChart } from '../components/charts/DuplicateSpaceChart';
import { ActivityTimelineChart } from '../components/charts/ActivityTimelineChart';
import {
  Files,
  Copy,
  ArrowDownCircle,
  FolderOpen,
  FolderMinus,
  Users,
  Timer,
  CheckCircle2,
  Scan,
  RefreshCw,
  UploadCloud
} from 'lucide-react';

interface DashboardPageProps {
  onNavigatePage: (page: any) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigatePage }) => {
  const [data, setData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const summary = await ApiService.getDashboardSummary();
      setData(summary);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard summary');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const handler = () => fetchDashboardData();
    window.addEventListener('sfc-storage-updated', handler);
    return () => window.removeEventListener('sfc-storage-updated', handler);
  }, []);

  if (isLoading && !data) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <RefreshCw className="w-8 h-8 text-sky-400 animate-spin" />
        <div className="text-sm text-slate-400 font-mono">Loading storage analytics...</div>
      </div>
    );
  }

  const overview = data?.overview || {
    total_files_scanned: 0,
    total_storage_formatted: '0 B',
    duplicate_files_found: 0,
    recoverable_storage_formatted: '0 B',
    largest_folder_name: 'N/A',
    largest_folder_size_formatted: '0 B',
    empty_folders_count: 0,
    active_users_count: 0,
    scan_duration_formatted: '0s',
    detection_accuracy: 'N/A'
  };

  const isEmptyWorkspace = overview.total_files_scanned === 0;

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Trigger */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
            <span>Enterprise Storage & Duplicate Analytics</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time multi-user storage consumption, SHA-256 cryptographic duplicate analysis, and safe recovery metrics.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => onNavigatePage('scan-setup')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-sky-500/25 flex items-center space-x-2 transition-all"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Files / New Scan</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl">
          {error}
        </div>
      )}

      {/* Clean Empty State Hero when no user files are uploaded yet */}
      {isEmptyWorkspace && (
        <div className="bg-slate-900/90 border border-sky-500/30 rounded-2xl p-8 text-center space-y-4 shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center">
            <UploadCloud className="w-7 h-7 text-sky-400" />
          </div>
          <div className="space-y-1 max-w-lg mx-auto">
            <h3 className="text-lg font-extrabold text-white">Your Storage Workspace is Clean</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              No static or sample files are loaded. Upload your own files or folders, or scan a local directory to generate real-time SHA-256 duplicate insights and storage analytics.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              onClick={() => onNavigatePage('scan-setup')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-sky-500/25 flex items-center space-x-2 transition-all"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload Your Files Now</span>
            </button>
            <button
              onClick={() => onNavigatePage('scan-setup')}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center space-x-2 transition-all"
            >
              <Scan className="w-4 h-4 text-sky-400" />
              <span>Configure Folder Scan</span>
            </button>
          </div>
        </div>
      )}

      {/* 8 DASHBOARD OVERVIEW CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Files Scanned"
          value={overview.total_files_scanned.toLocaleString()}
          subtitle={overview.total_storage_formatted ? `Total size: ${overview.total_storage_formatted}` : 'No files uploaded yet'}
          icon={Files}
          color="sky"
        />

        <StatCard
          title="Duplicate Files Found"
          value={overview.duplicate_files_found.toLocaleString()}
          subtitle="Matching SHA-256 hashes"
          icon={Copy}
          trend={overview.duplicate_files_found > 0 ? 'Action required' : undefined}
          trendUp={false}
          color="amber"
        />

        <StatCard
          title="Recoverable Storage"
          value={overview.recoverable_storage_formatted}
          subtitle="Safe to quarantine"
          icon={ArrowDownCircle}
          trend={overview.duplicate_files_found > 0 ? 'Savings ready' : undefined}
          trendUp={true}
          color="emerald"
        />

        <StatCard
          title="Largest Folder"
          value={overview.largest_folder_size_formatted}
          subtitle={overview.largest_folder_name}
          icon={FolderOpen}
          color="purple"
        />

        <StatCard
          title="Empty Folders"
          value={overview.empty_folders_count}
          subtitle="Cleanable directory paths"
          icon={FolderMinus}
          color="rose"
        />

        <StatCard
          title="Active Users"
          value={overview.active_users_count}
          subtitle="Multi-tenant cloud seats"
          icon={Users}
          color="indigo"
        />

        <StatCard
          title="Scan Duration"
          value={overview.scan_duration_formatted}
          subtitle="Last engine benchmark"
          icon={Timer}
          color="sky"
        />

        <StatCard
          title="Detection Accuracy"
          value={overview.detection_accuracy}
          subtitle="Zero false-positive SHA-256"
          icon={CheckCircle2}
          trend={overview.total_files_scanned > 0 ? 'Certified' : undefined}
          trendUp={true}
          color="emerald"
        />
      </div>

      {/* 1. Sunburst Storage Breakdown Chart */}
      {data?.sunburst && (
        <SunburstChart data={data.sunburst} />
      )}

      {/* 2 & 3 Charts Row: File Size Distribution + Storage Usage Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6">
          {data?.size_distribution && (
            <SizeDistributionChart data={data.size_distribution} />
          )}
        </div>
        <div className="lg:col-span-6">
          {data?.categories && (
            <StorageUsagePieChart data={data.categories} />
          )}
        </div>
      </div>

      {/* 4 & 5 Charts Row: Duplicate Space Analysis + Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          {data?.duplicate_analysis && (
            <DuplicateSpaceChart data={data.duplicate_analysis} />
          )}
        </div>
        <div className="lg:col-span-7">
          {data?.timeline && (
            <ActivityTimelineChart data={data.timeline} />
          )}
        </div>
      </div>
    </div>
  );
};
