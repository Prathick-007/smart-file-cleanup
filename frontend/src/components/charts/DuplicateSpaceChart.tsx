import React from 'react';
import { DuplicateSpaceAnalysis } from '../../types';
import { CopyCheck, ArrowDownCircle, HardDrive } from 'lucide-react';
import { ProgressBar } from '../common/ProgressBar';

interface DuplicateSpaceChartProps {
  data: DuplicateSpaceAnalysis;
}

export const DuplicateSpaceChart: React.FC<DuplicateSpaceChartProps> = ({ data }) => {
  const recoveryPct = data?.recovery_percentage || 0;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <CopyCheck className="w-5 h-5 text-amber-400" />
          <h3 className="text-base font-bold text-white tracking-wide">Duplicate Space Analysis</h3>
        </div>
        <span className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-1 rounded-md font-mono">
          Safe Recovery Potential
        </span>
      </div>

      {/* Hero Recovery Metric */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 mb-5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl">
            <ArrowDownCircle className="w-8 h-8" />
          </div>
          <div>
            <div className="text-xs uppercase font-bold text-slate-400 tracking-wider">Recoverable Duplicate Space</div>
            <div className="text-2xl font-black text-white font-mono">{data?.duplicate_storage_formatted || '0 B'}</div>
            <div className="text-xs text-slate-400 mt-0.5">Redundant copies ready for quarantine isolation</div>
          </div>
        </div>

        <div className="text-center md:text-right border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-6">
          <div className="text-xs uppercase font-bold text-slate-400 tracking-wider">Recovery Ratio</div>
          <div className="text-3xl font-black text-amber-400 font-mono">{recoveryPct}%</div>
          <div className="text-[11px] text-slate-500">of total storage</div>
        </div>
      </div>

      {/* Progress Breakdown Bar */}
      <div className="space-y-2 mb-4">
        <div className="flex justify-between text-xs font-mono text-slate-300">
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
            <span>Duplicate Waste: {data?.duplicate_storage_formatted}</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
            <span>Original Data: {data?.original_storage_formatted}</span>
          </span>
        </div>
        <ProgressBar progress={recoveryPct} color="from-amber-400 to-rose-500" height="h-3" />
      </div>

      {/* Quick summary grid */}
      <div className="grid grid-cols-3 gap-3 text-center pt-2">
        <div className="p-2.5 bg-slate-950/40 rounded-lg border border-slate-800/80">
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Total Storage</div>
          <div className="font-mono text-xs font-bold text-white mt-1">{data?.total_storage_formatted || '0 B'}</div>
        </div>
        <div className="p-2.5 bg-slate-950/40 rounded-lg border border-slate-800/80">
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Original Footprint</div>
          <div className="font-mono text-xs font-bold text-emerald-400 mt-1">{data?.original_storage_formatted || '0 B'}</div>
        </div>
        <div className="p-2.5 bg-slate-950/40 rounded-lg border border-slate-800/80">
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Recoverable Space</div>
          <div className="font-mono text-xs font-bold text-amber-400 mt-1">{data?.duplicate_storage_formatted || '0 B'}</div>
        </div>
      </div>
    </div>
  );
};
