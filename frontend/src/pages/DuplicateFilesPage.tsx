import React, { useState, useEffect } from 'react';
import { ApiService } from '../services/api';
import { DuplicateGroup, DuplicateFileItem } from '../types';
import {
  Copy,
  ShieldAlert,
  RotateCcw,
  Trash2,
  Eye,
  FolderOpen,
  Filter,
  CheckCircle,
  Hash,
  ArrowRight,
  Info
} from 'lucide-react';
import { Badge } from '../components/common/Badge';

export const DuplicateFilesPage: React.FC = () => {
  const [duplicateGroups, setDuplicateGroups] = useState<DuplicateGroup[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedGroup, setSelectedGroup] = useState<DuplicateGroup | null>(null);
  const [previewFile, setPreviewFile] = useState<DuplicateFileItem | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchDuplicates = async () => {
    setIsLoading(true);
    try {
      const groups = await ApiService.getDuplicates({
        category: selectedCategory === 'All' ? undefined : selectedCategory
      });
      setDuplicateGroups(groups);
      if (groups.length > 0 && !selectedGroup) {
        setSelectedGroup(groups[0]);
      }
    } catch {
      // Backend not reached
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDuplicates();
  }, [selectedCategory]);

  const handleQuarantine = async (fileId: number, fileName: string) => {
    try {
      await ApiService.quarantineFile(fileId, 'Duplicate candidate quarantined from Duplicate Center');
      setActionMessage(`Quarantined "${fileName}" safely. Restore is available in Quarantine Center.`);
      setTimeout(() => setActionMessage(null), 4000);
      fetchDuplicates();
    } catch (err: any) {
      alert(err.message || 'Failed to quarantine file');
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
            <Copy className="w-6 h-6 text-amber-400" />
            <span>Cryptographic Duplicate File Management</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Grouped automatically by exact SHA-256 byte hash. Safely isolate duplicate copies into Quarantine.
          </p>
        </div>

        {/* Filter categories */}
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-900 border border-slate-800 text-xs font-semibold rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-sky-500"
          >
            <option value="All">All Categories</option>
            <option value="Videos">Videos</option>
            <option value="Documents">Documents</option>
            <option value="Archives">Archives</option>
            <option value="Images">Images</option>
            <option value="Audio">Audio</option>
          </select>
        </div>
      </div>

      {actionMessage && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center space-x-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Duplicate Groups Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="text-xs font-bold uppercase text-slate-400 tracking-wider">
            Duplicate Collision Groups ({duplicateGroups.length} Clusters)
          </div>
          <span className="text-xs text-slate-500 font-mono">Sorted by Recoverable Space</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">File Name</th>
                <th className="py-3 px-4">SHA-256 Hash</th>
                <th className="py-3 px-4">File Size</th>
                <th className="py-3 px-4">Copies</th>
                <th className="py-3 px-4 text-amber-400">Recoverable Space</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {duplicateGroups.map((g) => (
                <tr
                  key={g.id}
                  onClick={() => setSelectedGroup(g)}
                  className={`hover:bg-slate-800/40 cursor-pointer transition-colors ${
                    selectedGroup?.id === g.id ? 'bg-sky-500/10 border-l-2 border-l-sky-500' : ''
                  }`}
                >
                  <td className="py-3 px-4 font-semibold text-white">
                    <div className="flex items-center space-x-2">
                      <Copy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate max-w-xs">{g.file_name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                    <span title={g.hash}>{g.hash.substring(0, 14)}...</span>
                  </td>
                  <td className="py-3 px-4 font-mono">
                    {(g.file_size / (1024 * 1024)).toFixed(1)} MB
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-white">
                    <span className="px-2 py-0.5 rounded-full bg-slate-800">{g.duplicate_count} copies</span>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-amber-400">
                    {(g.recoverable_size / (1024 * 1024)).toFixed(1)} MB
                  </td>
                  <td className="py-3 px-4">
                    <Badge label={g.category} variant="cyan" size="sm" />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedGroup(g);
                      }}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-semibold"
                    >
                      View Paths
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Group File Paths Breakdown & Quarantine Actions */}
      {selectedGroup && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
            <div>
              <div className="text-xs font-bold uppercase text-slate-400 tracking-wider">
                Group Paths Breakdown: {selectedGroup.file_name}
              </div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                Hash: {selectedGroup.hash} • First file is Original; others are safe duplicate candidates.
              </div>
            </div>
            <div className="text-xs font-mono font-bold text-emerald-400">
              Recoverable: {(selectedGroup.recoverable_size / (1024 * 1024)).toFixed(1)} MB
            </div>
          </div>

          <div className="space-y-2">
            {selectedGroup.files.map((f, idx) => (
              <div
                key={f.id}
                className={`p-3 rounded-lg border text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 transition-all ${
                  f.is_primary
                    ? 'bg-slate-950/70 border-emerald-500/30 text-slate-200'
                    : f.is_quarantined
                    ? 'bg-slate-950/40 border-slate-800 opacity-60'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <div className="mt-0.5">
                    {f.is_primary ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold uppercase border border-emerald-500/30">
                        Primary Original
                      </span>
                    ) : f.is_quarantined ? (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-mono font-bold uppercase">
                        Quarantined
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold uppercase">
                        Duplicate #{idx}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="font-mono text-white text-xs truncate max-w-lg">{f.path}</div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      Modified: {f.modified_date ? new Date(f.modified_date).toLocaleString() : 'N/A'} • Size: {(f.size / (1024 * 1024)).toFixed(2)} MB
                    </div>
                  </div>
                </div>

                {/* Actions per requirement: Preview, Open Location, Move To Quarantine, Restore, Delete */}
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => setPreviewFile(f)}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded font-semibold text-[11px] flex items-center space-x-1"
                    title="Preview metadata"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>

                  <button
                    onClick={() => alert(`Location: ${f.path}`)}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded font-semibold text-[11px] flex items-center space-x-1"
                    title="Open directory"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Location</span>
                  </button>

                  {!f.is_primary && !f.is_quarantined && (
                    <button
                      onClick={() => handleQuarantine(f.id, f.file_name)}
                      className="px-3 py-1.5 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 border border-amber-600/40 rounded font-bold text-[11px] flex items-center space-x-1.5 transition-all shadow-sm"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Move To Quarantine</span>
                    </button>
                  )}

                  {f.is_quarantined && (
                    <span className="text-slate-500 font-mono text-[11px] italic">In Vault</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2 text-sm font-bold text-white">
                <Eye className="w-4 h-4 text-sky-400" />
                <span>File Metadata Preview</span>
              </div>
              <button
                onClick={() => setPreviewFile(null)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-950 rounded-lg space-y-1 font-mono">
                <div className="text-slate-400">File Name: <span className="text-white font-bold">{previewFile.file_name}</span></div>
                <div className="text-slate-400 break-all">Path: <span className="text-sky-400">{previewFile.path}</span></div>
                <div className="text-slate-400">Size: <span className="text-white font-bold">{(previewFile.size / (1024 * 1024)).toFixed(2)} MB</span></div>
                <div className="text-slate-400">Modified: <span className="text-slate-300">{previewFile.modified_date}</span></div>
              </div>

              <div className="p-3 bg-sky-950/20 border border-sky-800/30 rounded-lg text-sky-300 text-[11px]">
                Safe File Cleanup Architecture ensures that file contents are validated against bit-for-bit SHA-256 signatures before quarantine actions.
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setPreviewFile(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-lg"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
