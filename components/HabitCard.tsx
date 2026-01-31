
import React from 'react';
import { Habit, Difficulty } from '../types';

interface HabitCardProps {
  habit: Habit & { completed?: boolean };
  onToggle: (id: string) => void;
  onDelete?: (id: string) => void;
  isPlanning?: boolean;
}

const HabitCard: React.FC<HabitCardProps> = ({ habit, onToggle, onDelete, isPlanning = false }) => {
  const diffColors = {
    [Difficulty.EASY]: 'text-green-400 border-green-900/50 bg-green-950/20',
    [Difficulty.MEDIUM]: 'text-yellow-400 border-yellow-900/50 bg-yellow-950/20',
    [Difficulty.HARD]: 'text-red-400 border-red-900/50 bg-red-950/20',
  };

  return (
    <div className={`flex items-center justify-between p-4 rounded-xl border transition-all ${habit.completed ? 'opacity-40 grayscale blur-[0.5px]' : 'opacity-100'} ${diffColors[habit.difficulty]} border-opacity-30`}>
      <div className="flex items-center gap-4">
        {!isPlanning ? (
          <button 
            onClick={() => onToggle(habit.id)}
            className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center transition-all ${habit.completed ? 'bg-current border-transparent shadow-inner' : 'border-current hover:bg-white/5'}`}
          >
            {habit.completed && <i className="fa-solid fa-check text-slate-900 text-xl font-black"></i>}
          </button>
        ) : (
          <div className="w-10 h-10 rounded-xl border-2 border-slate-700 flex items-center justify-center">
            <i className={`fa-solid ${habit.isRecurring ? 'fa-infinity' : 'fa-calendar-day'} text-slate-700`}></i>
          </div>
        )}
        <div>
          <h3 className="font-bold text-lg leading-none mb-1">{habit.name}</h3>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-pixel opacity-70 uppercase">{habit.difficulty}</span>
            {habit.isRecurring && <span className="text-[9px] font-pixel text-purple-400 uppercase tracking-tighter"><i className="fa-solid fa-repeat text-[8px] mr-1"></i>Daily</span>}
            {!habit.isRecurring && isPlanning && <span className="text-[9px] font-pixel text-slate-500 uppercase tracking-tighter">{habit.date}</span>}
          </div>
        </div>
      </div>
      
      {onDelete && (
        <button onClick={() => onDelete(habit.id)} className="w-10 h-10 flex items-center justify-center text-slate-600 hover:text-red-500 transition-colors">
          <i className="fa-solid fa-trash-can"></i>
        </button>
      )}
    </div>
  );
};

export default HabitCard;
