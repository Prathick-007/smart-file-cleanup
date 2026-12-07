import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { SizeDistributionItem } from '../../types';
import { BarChart3 } from 'lucide-react';

interface SizeDistributionChartProps {
  data: SizeDistributionItem[];
}

export const SizeDistributionChart: React.FC<SizeDistributionChartProps> = ({ data }) => {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <BarChart3 className="w-5 h-5 text-emerald-400" />
          <h3 className="text-base font-bold text-white tracking-wide">File Size Distribution</h3>
        </div>
        <span className="text-xs text-slate-400 font-mono">5 Standard Size Buckets</span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
            <XAxis
              dataKey="range_label"
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#334155' }}
            />
            <YAxis
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#334155' }}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload as SizeDistributionItem;
                  return (
                    <div className="bg-slate-950 border border-slate-700 p-3 rounded-lg shadow-xl text-xs space-y-1 font-sans">
                      <div className="font-bold text-white">{item.range_label}</div>
                      <div className="text-emerald-400 font-mono">Count: {item.count} files</div>
                      <div className="text-slate-300 font-mono">Storage: {item.total_size_formatted}</div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color || '#3b82f6'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Summary Footer */}
      <div className="grid grid-cols-5 gap-2 pt-3 border-t border-slate-800/80 text-center">
        {data.map((b) => (
          <div key={b.range_label} className="text-center">
            <div className="text-[10px] text-slate-400 truncate">{b.range_label}</div>
            <div className="font-mono text-xs font-bold text-white mt-0.5">{b.count}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
