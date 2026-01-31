
import React from 'react';

interface ProgressBarProps {
  current: number;
  max: number;
  color: string;
  label?: string;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ current, max, color, label }) => {
  const percentage = Math.min(Math.max((current / max) * 100, 0), 100);

  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between mb-1 text-xs font-pixel uppercase tracking-tighter">
          <span>{label}</span>
          <span>{Math.round(current)}/{max}</span>
        </div>
      )}
      <div className="h-4 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
        <div 
          className={`h-full ${color} hp-bar`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
