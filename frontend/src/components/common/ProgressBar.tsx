import React from 'react';

interface ProgressBarProps {
  progress: number; // 0 to 100
  color?: string;
  height?: string;
  showText?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  color = 'from-sky-500 to-indigo-600',
  height = 'h-2.5',
  showText = false,
}) => {
  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <div className="w-full">
      {showText && (
        <div className="flex justify-between text-xs text-slate-400 mb-1 font-mono">
          <span>Progress</span>
          <span>{clamped.toFixed(1)}%</span>
        </div>
      )}
      <div className={`w-full bg-slate-800 rounded-full overflow-hidden ${height}`}>
        <div
          className={`h-full bg-gradient-to-r ${color} transition-all duration-300 rounded-full`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};
