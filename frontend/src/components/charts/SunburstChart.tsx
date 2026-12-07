import React, { useState } from 'react';
import { SunburstData, SunburstCategoryNode } from '../../types';
import { Layers, HardDrive } from 'lucide-react';

interface SunburstChartProps {
  data: SunburstData;
}

export const SunburstChart: React.FC<SunburstChartProps> = ({ data }) => {
  const [activeCategory, setActiveCategory] = useState<SunburstCategoryNode | null>(null);

  const categories = data?.children || [];
  const totalSize = data?.total_size || 1;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Layers className="w-5 h-5 text-sky-400" />
          <h3 className="text-base font-bold text-white tracking-wide">Sunburst Storage Breakdown</h3>
        </div>
        <span className="text-xs bg-slate-800 text-slate-400 px-2.5 py-1 rounded-md font-mono">
          Hierarchy: Storage ➔ Category ➔ Extension
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Interactive Radial Visual */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center relative py-6">
          {/* Circular Rings Simulation */}
          <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center">
            {/* Outer Ring: Extensions */}
            <div className="absolute inset-0 rounded-full border border-slate-800 flex items-center justify-center animate-spin-slow">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {categories.map((cat, idx) => {
                  const pct = (cat.value / totalSize) * 100;
                  const strokeDash = `${pct} ${100 - pct}`;
                  const offset = categories
                    .slice(0, idx)
                    .reduce((sum, c) => sum + (c.value / totalSize) * 100, 0);

                  return (
                    <circle
                      key={cat.name}
                      cx="50"
                      cy="50"
                      r="44"
                      fill="transparent"
                      stroke={cat.color}
                      strokeWidth="8"
                      strokeDasharray={strokeDash}
                      strokeDashoffset={-offset}
                      className="transition-all duration-300 hover:opacity-100 opacity-80 cursor-pointer"
                      onClick={() => setActiveCategory(cat)}
                    />
                  );
                })}
              </svg>
            </div>

            {/* Inner Ring: Category Layer */}
            <div className="absolute inset-8 rounded-full border border-slate-800/60 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {categories.map((cat, idx) => {
                  const pct = (cat.value / totalSize) * 100;
                  const strokeDash = `${pct} ${100 - pct}`;
                  const offset = categories
                    .slice(0, idx)
                    .reduce((sum, c) => sum + (c.value / totalSize) * 100, 0);

                  return (
                    <circle
                      key={`inner-${cat.name}`}
                      cx="50"
                      cy="50"
                      r="36"
                      fill="transparent"
                      stroke={cat.color}
                      strokeWidth="10"
                      strokeDasharray={strokeDash}
                      strokeDashoffset={-offset}
                      className="opacity-90 hover:opacity-100 cursor-pointer transition-all"
                      onClick={() => setActiveCategory(cat)}
                    />
                  );
                })}
              </svg>
            </div>

            {/* Center Core: Total Storage Display */}
            <div className="relative z-10 text-center p-4 rounded-full bg-slate-950/90 border border-slate-700/80 w-36 h-36 flex flex-col items-center justify-center shadow-inner">
              <HardDrive className="w-5 h-5 text-sky-400 mb-1" />
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Storage</div>
              <div className="text-sm md:text-base font-extrabold text-white font-mono mt-0.5">
                {data?.total_size_formatted || '0 B'}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Scanned Footprint</div>
            </div>
          </div>
        </div>

        {/* Category Details & Extension Drilldown */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {activeCategory ? `Extensions in ${activeCategory.name}` : 'Click Category to Inspect Formats'}
          </div>

          {activeCategory ? (
            <div className="bg-slate-950/80 rounded-lg p-4 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: activeCategory.color }} />
                  <span className="font-bold text-white text-sm">{activeCategory.name}</span>
                </div>
                <span className="font-mono text-xs font-bold text-sky-400">{activeCategory.value_formatted}</span>
              </div>
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                {activeCategory.children.map((child) => (
                  <div key={child.name} className="flex items-center justify-between text-xs bg-slate-900/60 p-2 rounded">
                    <span className="font-mono font-bold text-slate-300">.{child.name.toLowerCase()}</span>
                    <span className="text-slate-400 font-mono">{child.value_formatted}</span>
                    <span className="text-[11px] text-slate-500">{child.count} files</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setActiveCategory(null)}
                className="text-xs text-sky-400 hover:underline pt-1 block"
              >
                ← View All Categories
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {categories.map((cat) => {
                const pct = ((cat.value / totalSize) * 100).toFixed(1);
                return (
                  <div
                    key={cat.name}
                    onClick={() => setActiveCategory(cat)}
                    className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 cursor-pointer transition-all"
                  >
                    <div className="flex items-center space-x-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="text-xs font-medium text-slate-200 truncate">{cat.name}</span>
                    </div>
                    <div className="mt-1 font-mono text-xs font-bold text-white">{cat.value_formatted}</div>
                    <div className="text-[10px] text-slate-400">{pct}% of total</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
