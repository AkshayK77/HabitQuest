
import React from 'react';
import { VisionItem } from '../types';

interface VisionCardProps {
  vision: VisionItem;
  onDelete: (id: string) => void;
}

const VisionCard: React.FC<VisionCardProps> = ({ vision, onDelete }) => {
  return (
    <div className="relative group p-6 rounded-2xl bg-gradient-to-br from-emerald-900/40 to-cyan-900/20 border border-emerald-500/30 overflow-hidden transition-all hover:border-emerald-400/60 hover:shadow-[0_0_20px_rgba(52,211,153,0.15)]">
      <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => onDelete(vision.id)} className="text-slate-400 hover:text-red-400 p-2">
          <i className="fa-solid fa-xmark"></i>
        </button>
      </div>
      
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-emerald-400">
          <i className="fa-solid fa-star text-xs animate-pulse"></i>
          <h3 className="font-pixel text-xs uppercase tracking-tighter">Manifestation</h3>
        </div>
        <p className="text-xl font-bold text-white leading-tight mt-1">{vision.goal}</p>
        <div className="mt-4 pt-4 border-t border-emerald-500/10 italic text-slate-400 text-sm">
          <span className="text-emerald-500/60 font-bold not-italic text-[10px] uppercase block mb-1">Soul Anchor:</span>
          "{vision.anchor}"
        </div>
      </div>
      
      {/* Decorative Shard Effect */}
      <div className="absolute -bottom-4 -right-4 w-16 h-16 bg-emerald-500/10 rotate-45 blur-xl group-hover:bg-emerald-500/20 transition-all"></div>
    </div>
  );
};

export default VisionCard;
