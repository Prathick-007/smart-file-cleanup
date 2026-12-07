import React, { useState, useEffect } from 'react';
import { ApiService } from '../services/api';
import { LargestFolder } from '../types';
import { FolderOpen, HardDrive, BarChart2, Layers } from 'lucide-react';
import { ProgressBar } from '../components/common/ProgressBar';

export const LargestFoldersPage: React.FC = () => {
  const [folders, setFolders] = useState<LargestFolder[]>([]);
  const [emptyFolders, setEmptyFolders] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'largest' | 'empty'>('largest');

  useEffect(() => {
    const fetchFolders = async () => {
      try {
        const data = await ApiService.getLargestFolders(30);
        setFolders(data);
        const empties = await ApiService.getEmptyFolders();
        setEmptyFolders(empties);
      } catch {
        // Fallback
      }
    };
    fetchFolders();
  }, []);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
            <FolderOpen className="w-6 h-6 text-sky-400" />
            <span>Folder Storage Hierarchy (TreeSize / WinDirStat Mode)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Directory rollups visualizing percentage weights across local folder trees. Identify storage bloat hot-spots.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
          <button
            onClick={() => setActiveTab('largest')}
            className={`px-3 py-1 rounded font-bold transition-all ${
              activeTab === 'largest' ? 'bg-sky-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Largest Folders ({folders.length})
          </button>
          <button
            onClick={() => setActiveTab('empty')}
            className={`px-3 py-1 rounded font-bold transition-all ${
              activeTab === 'empty' ? 'bg-sky-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Empty Folders ({emptyFolders.length})
          </button>
        </div>
      </div>

      {activeTab === 'largest' ? (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-400 uppercase tracking-wider">Top Directory Weights</span>
            <span className="text-slate-500 font-mono">Relative Proportion of Overall Storage</span>
          </div>

          <div className="divide-y divide-slate-800/60 p-4 space-y-4">
            {folders.map((f, idx) => (
              <div key={f.folder_path} className="space-y-2 pt-2 first:pt-0">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2.5">
                    <span className="font-mono font-bold text-sky-400 w-6">#{idx + 1}</span>
                    <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="font-bold text-white text-sm">{f.folder_name}</span>
                    <span className="text-slate-500 font-mono text-[11px] truncate max-w-md hidden sm:inline" title={f.folder_path}>
                      ({f.folder_path})
                    </span>
                  </div>
                  <div className="flex items-center space-x-3 font-mono">
                    <span className="text-slate-400 text-xs">{f.file_count} files</span>
                    <span className="text-white font-bold text-sm">{f.total_size_formatted}</span>
                    <span className="text-sky-400 font-bold w-12 text-right">{f.percentage_of_total}%</span>
                  </div>
                </div>

                {/* Visual Proportion Bar (TreeSize style) */}
                <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800/60">
                  <div
                    className="bg-gradient-to-r from-sky-400 to-indigo-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(2, f.percentage_of_total)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
          <div className="text-xs font-bold uppercase text-slate-400 tracking-wider">
            Zero-Byte Empty Directories Detected
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {emptyFolders.map((ef) => (
              <div
                key={ef.path}
                className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-lg flex items-center justify-between text-xs"
              >
                <div className="flex items-center space-x-2.5 truncate">
                  <FolderOpen className="w-4 h-4 text-slate-500 shrink-0" />
                  <div className="truncate">
                    <div className="font-bold text-white truncate">{ef.name}</div>
                    <div className="text-slate-500 font-mono text-[10px] truncate">{ef.path}</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono text-[10px] shrink-0">
                  0 Files
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
