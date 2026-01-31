
import React, { useMemo } from 'react';
import { VisionItem } from '../types';

interface FloatingVisionProps {
  vision: VisionItem;
  index: number;
}

const FloatingVision: React.FC<FloatingVisionProps> = ({ vision, index }) => {
  // Generate deterministic random positions based on index
  const style = useMemo(() => {
    const top = 15 + (index * 25) % 60; // Spread vertically
    const left = index % 2 === 0 ? (2 + (index * 7) % 15) : (75 + (index * 7) % 15); // Alternate sides
    const delay = index * 1.5;
    const duration = 5 + (index % 4);
    
    return {
      top: `${top}%`,
      left: `${left}%`,
      animationDelay: `${delay}s`,
      animationDuration: `${duration}s`,
    };
  }, [index]);

  return (
    <div 
      className="fixed vision-bubble z-0 hidden lg:flex flex-col items-center justify-center max-w-[180px]"
      style={style}
    >
      <div className="relative p-4 rounded-3xl bg-emerald-500/5 border border-emerald-500/20 backdrop-blur-sm shadow-[0_0_15px_rgba(16,185,129,0.1)]">
        <div className="absolute inset-0 bg-emerald-400/10 rounded-3xl animate-pulse"></div>
        <div className="relative text-center">
          <i className="fa-solid fa-sparkles text-emerald-400/40 text-[10px] block mb-2"></i>
          <p className="text-[11px] font-bold text-emerald-100/60 italic leading-tight uppercase tracking-wider">
            {vision.goal}
          </p>
        </div>
      </div>
      <div className="w-0.5 h-8 bg-gradient-to-b from-emerald-500/20 to-transparent mt-1"></div>
    </div>
  );
};

export default FloatingVision;
