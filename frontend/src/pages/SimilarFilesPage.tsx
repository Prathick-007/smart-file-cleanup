import React, { useState, useEffect } from 'react';
import { ApiService } from '../services/api';
import { FileSearch, ArrowRight, ShieldAlert, CheckCircle, Percent } from 'lucide-react';
import { Badge } from '../components/common/Badge';

export const SimilarFilesPage: React.FC = () => {
  const [similarPairs, setSimilarPairs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchSimilar = async () => {
      try {
        const data = await ApiService.getSimilarFiles();
        setSimilarPairs(data);
      } catch {
        // Fallback
      } finally {
        setIsLoading(false);
      }
    };
    fetchSimilar();
  }, []);

  const handleQuarantine = async (fileId: number, name: string) => {
    try {
      await ApiService.quarantineFile(fileId, 'Similar file candidate isolated');
      setActionSuccess(`Moved "${name}" to Quarantine Center.`);
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-800">
        <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
          <FileSearch className="w-6 h-6 text-indigo-400" />
          <span>Similar & Near-Duplicate File Detection</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Identifies files with near-identical size variance (&lt; 2%) or naming revision tags ('copy', '(1)', '_v2').
        </p>
      </div>

      {actionSuccess && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      <div className="space-y-4">
        {similarPairs.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-12 text-center text-slate-400 text-xs">
            No near-duplicate files detected. File sizes and structures are clearly distinguished.
          </div>
        ) : (
          similarPairs.map((pair, idx) => (
            <div
              key={idx}
              className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4 hover:border-slate-700 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
                <div className="flex items-center space-x-2">
                  <span className="p-1.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono text-xs font-bold">
                    Similarity: {pair.similarity_score}%
                  </span>
                  <span className="text-xs text-slate-400">{pair.match_reason}</span>
                </div>
                <Badge label="Candidate Match" variant="purple" size="sm" />
              </div>

              {/* Side-by-side comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* File 1: Original candidate */}
                <div className="p-3.5 bg-slate-950/70 border border-slate-800/80 rounded-xl space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 font-mono">
                    Baseline File
                  </div>
                  <div className="text-sm font-bold text-white truncate">{pair.original.file_name}</div>
                  <div className="text-xs text-slate-400 font-mono truncate">{pair.original.path}</div>
                  <div className="flex justify-between text-[11px] text-slate-500 font-mono pt-1">
                    <span>Size: {(pair.original.size / (1024 * 1024)).toFixed(2)} MB</span>
                    <span>Ext: .{pair.original.extension}</span>
                  </div>
                </div>

                {/* File 2: Near duplicate candidate */}
                <div className="p-3.5 bg-slate-950/70 border border-slate-800/80 rounded-xl space-y-2 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 font-mono">
                      Similar Candidate
                    </div>
                    <div className="text-sm font-bold text-white truncate">{pair.similar.file_name}</div>
                    <div className="text-xs text-slate-400 font-mono truncate">{pair.similar.path}</div>
                    <div className="flex justify-between text-[11px] text-slate-500 font-mono pt-1">
                      <span>Size: {(pair.similar.size / (1024 * 1024)).toFixed(2)} MB</span>
                      <span>Ext: .{pair.similar.extension}</span>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => handleQuarantine(pair.similar.id, pair.similar.file_name)}
                      className="px-3 py-1.5 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 border border-amber-600/40 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Quarantine Similar</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
