import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { CategoryItem } from '../../types';
import { PieChart as PieIcon } from 'lucide-react';

interface StorageUsagePieChartProps {
  data: CategoryItem[];
}

export const StorageUsagePieChart: React.FC<StorageUsagePieChartProps> = ({ data }) => {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <PieIcon className="w-5 h-5 text-indigo-400" />
          <h3 className="text-base font-bold text-white tracking-wide">Storage Usage by Category</h3>
        </div>
        <span className="text-xs text-slate-400 font-mono">Categorical Share</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-6 h-60 w-full flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={4}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color || '#64748b'} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload as CategoryItem;
                    return (
                      <div className="bg-slate-950 border border-slate-700 p-3 rounded-lg shadow-xl text-xs space-y-1 font-sans">
                        <div className="font-bold text-white flex items-center space-x-1.5">
                          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: item.color }} />
                          <span>{item.name}</span>
                        </div>
                        <div className="text-sky-400 font-mono">{item.value_formatted} ({item.percentage}%)</div>
                        <div className="text-slate-400 font-mono">{item.count} files</div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Category Legend list */}
        <div className="md:col-span-6 space-y-2">
          {data.map((item) => (
            <div key={item.name} className="flex items-center justify-between text-xs bg-slate-950/50 p-2 rounded border border-slate-800/60">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="font-medium text-slate-300">{item.name}</span>
              </div>
              <div className="flex items-center space-x-2 font-mono">
                <span className="font-bold text-white">{item.value_formatted}</span>
                <span className="text-slate-500 text-[11px]">({item.percentage}%)</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
