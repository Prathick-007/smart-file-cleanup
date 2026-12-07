import React, { useState, useEffect } from 'react';
import { ApiService } from '../services/api';
import { LargestFile } from '../types';
import { FileArchive, ShieldAlert, CheckCircle, FolderOpen, ArrowUpDown } from 'lucide-react';
import { Badge } from '../components/common/Badge';

export const LargestFilesPage: React.FC = () => {
  const [files, setFiles] = useState<LargestFile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notification, setNotification] = useState<string | null>(null);

  const fetchLargest = async () => {
    setIsLoading(true);
    try {
      const data = await ApiService.getLargestFiles(50);
      setFiles(data);
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLargest();
  }, []);

  const handleQuarantine = async (fileId: number, name: string) => {
    try {
      await ApiService.quarantineFile(fileId, 'Quarantined large file candidate');
      setNotification(`File "${name}" moved to Quarantine Vault.`);
      setTimeout(() => setNotification(null), 4000);
      fetchLargest();
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
            <FileArchive className="w-6 h-6 text-sky-400" />
            <span>Top Storage Consumption Files</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Top 50 largest files consuming workstation and server drives. Quickly reclaim massive chunks of storage.
          </p>
        </div>
        <span className="text-xs text-slate-400 font-mono">Ranked by Size (Descending)</span>
      </div>

      {notification && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">File Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Storage Size</th>
                <th className="py-3 px-4">Filesystem Path</th>
                <th className="py-3 px-4">Modified</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {files.map((f, idx) => (
                <tr key={f.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-sky-400">
                    #{idx + 1}
                  </td>
                  <td className="py-3 px-4 font-semibold text-white">
                    <span className="truncate max-w-xs block" title={f.file_name}>{f.file_name}</span>
                  </td>
                  <td className="py-3 px-4">
                    <Badge label={f.category} variant="cyan" size="sm" />
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-amber-400 text-sm">
                    {f.size_formatted}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400 truncate max-w-xs" title={f.path}>
                    {f.path}
                  </td>
                  <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                    {f.modified_date ? new Date(f.modified_date).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleQuarantine(f.id, f.file_name)}
                      className="px-2.5 py-1 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 border border-amber-600/40 rounded text-[11px] font-bold flex items-center space-x-1 ml-auto"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Quarantine</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
