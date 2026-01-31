
import React, { useState, useEffect, useMemo } from 'react';
import { Habit, UserStats, Difficulty, VisionItem } from './types';
import { XP_REWARDS, XP_PENALTIES, LEVEL_THRESHOLD } from './constants';
import ProgressBar from './components/ProgressBar';
import HabitCard from './components/HabitCard';
import VisionCard from './components/VisionCard';
import FloatingVision from './components/FloatingVision';
import { getCoachFeedback, suggestNextDayHabits, getVisionInterpretation } from './services/geminiService';

const App: React.FC = () => {
  const todayStr = new Date().toISOString().split('T')[0];

  // --- STATE ---
  const [stats, setStats] = useState<UserStats>(() => {
    const saved = localStorage.getItem('habit_stats');
    return saved ? JSON.parse(saved) : { xp: 0, level: 1, streak: 0, health: 100, totalCompleted: 0, totalMissed: 0 };
  });

  const [allHabits, setAllHabits] = useState<Habit[]>(() => {
    const saved = localStorage.getItem('habit_registry');
    return saved ? JSON.parse(saved) : [];
  });

  const [completionMap, setCompletionMap] = useState<Record<string, boolean>>(() => {
    const saved = localStorage.getItem('habit_completion_map');
    return saved ? JSON.parse(saved) : {};
  });

  const [visionItems, setVisionItems] = useState<VisionItem[]>(() => {
    const saved = localStorage.getItem('vision_items');
    return saved ? JSON.parse(saved) : [];
  });

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [activeTab, setActiveTab] = useState<'today' | 'tomorrow' | 'vision' | 'stats'>('today');
  const [coachMsg, setCoachMsg] = useState<string>("The ledger is open, Hero. What paths shall we tread?");
  const [oracleMsg, setOracleMsg] = useState<string>("");
  const [isCoachLoading, setIsCoachLoading] = useState(false);
  const [isOracleLoading, setIsOracleLoading] = useState(false);

  // Form State
  const [newGoalName, setNewGoalName] = useState("");
  const [newGoalDiff, setNewGoalDiff] = useState<Difficulty>(Difficulty.EASY);
  const [newGoalDate, setNewGoalDate] = useState(todayStr);
  const [isRecurring, setIsRecurring] = useState(false);

  const [newVisionGoal, setNewVisionGoal] = useState("");
  const [newVisionAnchor, setNewVisionAnchor] = useState("");

  // --- PERSISTENCE ---
  useEffect(() => { localStorage.setItem('habit_stats', JSON.stringify(stats)); }, [stats]);
  useEffect(() => { localStorage.setItem('habit_registry', JSON.stringify(allHabits)); }, [allHabits]);
  useEffect(() => { localStorage.setItem('habit_completion_map', JSON.stringify(completionMap)); }, [completionMap]);
  useEffect(() => { localStorage.setItem('vision_items', JSON.stringify(visionItems)); }, [visionItems]);

  // --- DERIVED DATA ---
  const calendarDates = useMemo(() => {
    const dates = [];
    for (let i = -3; i < 11; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
  }, []);

  const visibleHabits = useMemo(() => {
    return allHabits.filter(h => h.isRecurring || h.date === selectedDate);
  }, [allHabits, selectedDate]);

  // --- ACTIONS ---
  const toggleHabit = (habitId: string) => {
    const key = `${habitId}_${selectedDate}`;
    const isNowCompleted = !completionMap[key];
    const habit = allHabits.find(h => h.id === habitId);
    if (!habit) return;

    setCompletionMap(prev => ({ ...prev, [key]: isNowCompleted }));

    const reward = isNowCompleted ? XP_REWARDS[habit.difficulty] : -XP_REWARDS[habit.difficulty];
    setStats(s => {
      let newXp = s.xp + reward;
      let newLevel = s.level;
      if (newXp >= LEVEL_THRESHOLD) { newLevel++; newXp -= LEVEL_THRESHOLD; }
      else if (newXp < 0 && newLevel > 1) { newLevel--; newXp = LEVEL_THRESHOLD + newXp; }
      return { ...s, xp: Math.max(0, newXp), level: newLevel, totalCompleted: s.totalCompleted + (isNowCompleted ? 1 : -1) };
    });
  };

  const addHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalName.trim()) return;

    const newHabit: Habit = {
      id: Date.now().toString(),
      name: newGoalName,
      difficulty: newGoalDiff,
      date: newGoalDate,
      isRecurring: isRecurring
    };

    setAllHabits(prev => [...prev, newHabit]);
    setNewGoalName("");
    setNewGoalDate(todayStr);
    setIsRecurring(false);
    setActiveTab('today');
    setSelectedDate(newHabit.date);
  };

  const deleteHabit = (id: string) => {
    setAllHabits(prev => prev.filter(h => h.id !== id));
  };

  const finalizeDay = async () => {
    const missed = visibleHabits.filter(h => !completionMap[`${h.id}_${selectedDate}`]);
    let penalty = 0;
    missed.forEach(h => { penalty += Math.abs(XP_PENALTIES[h.difficulty]); });

    setStats(s => ({
      ...s,
      xp: Math.max(0, s.xp - penalty),
      totalMissed: s.totalMissed + missed.length,
      streak: (visibleHabits.length > 0 && missed.length === 0) ? s.streak + 1 : 0
    }));

    setIsCoachLoading(true);
    const habitsWithStatus = visibleHabits.map(h => ({
      ...h,
      completed: !!completionMap[`${h.id}_${selectedDate}`]
    }));
    const msg = await getCoachFeedback(stats, habitsWithStatus);
    setCoachMsg(msg);
    setIsCoachLoading(false);
  };

  const addVisionItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVisionGoal.trim()) return;
    const newItem: VisionItem = { id: Date.now().toString(), goal: newVisionGoal, anchor: newVisionAnchor || "Destiny calls.", createdAt: Date.now() };
    setVisionItems(prev => [newItem, ...prev]);
    setNewVisionGoal(""); setNewVisionAnchor("");
  };

  return (
    <div className="min-h-screen ambient-glow relative">
      {activeTab === 'today' && visionItems.map((v, i) => <FloatingVision key={v.id} vision={v} index={i} />)}

      <div className="max-w-2xl mx-auto px-4 py-8 flex flex-col gap-6 relative z-10 min-h-screen">
        <header className="glass-panel p-6 rounded-3xl shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-pixel text-cyan-400">LVL {stats.level}</h1>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Master of Time</p>
            </div>
            <div className="text-right">
              <div className="text-orange-400 flex items-center gap-2 justify-end">
                <i className="fa-solid fa-fire text-lg"></i>
                <span className="font-pixel text-lg">{stats.streak}</span>
              </div>
              <p className="text-slate-400 text-[10px] uppercase tracking-tighter">Streak</p>
            </div>
          </div>
          <ProgressBar current={stats.xp} max={LEVEL_THRESHOLD} color="bg-gradient-to-r from-cyan-500 to-blue-500" label="Soul Resonance (XP)" />
        </header>

        {/* Date Selector / Quest Ledger */}
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar px-1">
          {calendarDates.map(date => {
            const isSelected = selectedDate === date;
            const isToday = todayStr === date;
            const dObj = new Date(date + 'T00:00:00');
            return (
              <button
                key={date}
                onClick={() => { setSelectedDate(date); setActiveTab('today'); }}
                className={`flex-shrink-0 w-14 p-2 rounded-2xl border flex flex-col items-center justify-center transition-all ${isSelected ? 'bg-cyan-500 border-cyan-400 text-slate-900 shadow-[0_0_15px_rgba(34,211,238,0.4)]' : 'bg-slate-900/50 border-slate-800 text-slate-500 hover:border-slate-600'}`}
              >
                <span className="text-[8px] uppercase font-bold">{dObj.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                <span className="text-base font-bold">{dObj.getDate()}</span>
                {isToday && <div className={`w-1 h-1 rounded-full mt-1 ${isSelected ? 'bg-slate-900' : 'bg-cyan-500'}`}></div>}
              </button>
            );
          })}
        </div>

        <main className="flex-1 overflow-y-auto">
          {activeTab === 'today' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="glass-panel p-4 rounded-2xl border-l-4 border-cyan-500 mb-6 relative overflow-hidden">
                <p className="text-slate-300 italic text-sm">"{coachMsg}"</p>
                <p className="text-cyan-400 text-[10px] font-pixel mt-2 uppercase tracking-tighter">— The Chronicler</p>
              </div>

              <div className="flex justify-between items-center mb-4 px-1">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <i className="fa-solid fa-bolt text-cyan-400"></i>
                  {selectedDate === todayStr ? "Today's Quest" : `Quest: ${selectedDate}`}
                </h2>
                <span className="text-[10px] bg-slate-800 px-3 py-1 rounded-full text-slate-400 font-bold uppercase">
                  {visibleHabits.filter(h => completionMap[`${h.id}_${selectedDate}`]).length}/{visibleHabits.length}
                </span>
              </div>

              <div className="space-y-3">
                {visibleHabits.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed border-slate-800 rounded-2xl text-slate-500 italic text-sm">
                    No quests recorded for this timeline.
                  </div>
                ) : (
                  visibleHabits.map(h => (
                    <HabitCard 
                      key={h.id} 
                      habit={{ ...h, completed: !!completionMap[`${h.id}_${selectedDate}`] }} 
                      onToggle={() => toggleHabit(h.id)} 
                      onDelete={() => deleteHabit(h.id)}
                      isPlanning={activeTab !== 'today'}
                    />
                  ))
                )}
              </div>

              {visibleHabits.length > 0 && (
                <button onClick={finalizeDay} className="w-full mt-8 py-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold border border-slate-700 transition-all flex items-center justify-center gap-2 active:scale-95">
                  <i className="fa-solid fa-feather-pointed"></i> Tally Rituals
                </button>
              )}
            </div>
          )}

          {activeTab === 'tomorrow' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <i className="fa-solid fa-fire-burner text-purple-400"></i> The Quest Forge
              </h2>
              
              <form onSubmit={addHabit} className="glass-panel p-5 rounded-3xl border border-purple-900/30">
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="text-[10px] font-pixel text-slate-500 uppercase ml-1">Objective</label>
                    <input 
                      type="text" value={newGoalName} onChange={e => setNewGoalName(e.target.value)}
                      placeholder="e.g. Meditate for 10 min"
                      className="w-full bg-slate-900/50 border border-slate-800 rounded-xl p-4 text-slate-200 mt-1 focus:border-purple-500 outline-none text-base"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-pixel text-slate-500 uppercase ml-1">Manifest Date</label>
                      <input 
                        type="date" value={newGoalDate} onChange={e => setNewGoalDate(e.target.value)}
                        className="w-full bg-slate-900/50 border border-slate-800 rounded-xl p-3 text-slate-200 mt-1 focus:border-purple-500 outline-none text-sm"
                        disabled={isRecurring}
                      />
                    </div>
                    <div className="flex flex-col justify-end">
                      <button 
                        type="button" 
                        onClick={() => setIsRecurring(!isRecurring)}
                        className={`w-full py-3 rounded-xl border flex items-center justify-center gap-2 transition-all text-xs font-bold ${isRecurring ? 'bg-purple-600 border-purple-400 text-white shadow-lg' : 'bg-slate-900/50 border-slate-800 text-slate-500'}`}
                      >
                        <i className={`fa-solid ${isRecurring ? 'fa-infinity' : 'fa-clock'}`}></i>
                        {isRecurring ? "Daily" : "Single"}
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {(Object.keys(Difficulty) as Array<keyof typeof Difficulty>).map(diff => (
                      <button key={diff} type="button" onClick={() => setNewGoalDiff(Difficulty[diff])}
                        className={`flex-1 py-2 rounded-xl text-[8px] font-pixel uppercase border transition-all ${newGoalDiff === Difficulty[diff] ? 'bg-purple-600 border-purple-400 text-white' : 'bg-slate-900/50 border-slate-800 text-slate-500'}`}>
                        {diff}
                      </button>
                    ))}
                  </div>

                  <button type="submit" className="bg-purple-600 hover:bg-purple-500 text-white font-bold py-4 rounded-2xl shadow-xl mt-2 active:scale-95">
                    Forge New Quest
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'vision' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
               <div className="flex justify-between items-center mb-6 px-1">
                <h2 className="text-lg font-bold flex items-center gap-2 text-emerald-400">
                  <i className="fa-solid fa-eye"></i> Vision Board
                </h2>
                <button onClick={async () => { setIsOracleLoading(true); setOracleMsg(await getVisionInterpretation(visionItems)); setIsOracleLoading(false); }}
                  disabled={isOracleLoading || visionItems.length === 0}
                  className="text-[10px] bg-emerald-900/40 text-emerald-300 px-3 py-1 rounded-full border border-emerald-800 disabled:opacity-50 font-bold">
                  <i className="fa-solid fa-crystal-ball mr-1"></i> Oracle
                </button>
              </div>

              {oracleMsg && (
                <div className="mb-8 p-5 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 text-emerald-100 italic text-center text-sm leading-relaxed">
                  "{oracleMsg}"
                </div>
              )}

              <form onSubmit={addVisionItem} className="glass-panel p-6 rounded-3xl mb-8 border border-emerald-500/20">
                <div className="flex flex-col gap-4">
                  <input type="text" value={newVisionGoal} onChange={e => setNewVisionGoal(e.target.value)} placeholder="What is your ultimate dream?" className="w-full bg-slate-900/50 border border-slate-800 rounded-xl p-4 text-emerald-50 outline-none" />
                  <textarea value={newVisionAnchor} onChange={e => setNewVisionAnchor(e.target.value)} placeholder="Why must this happen?" className="w-full bg-slate-900/50 border border-slate-800 rounded-xl p-4 text-emerald-50 outline-none resize-none" rows={2} />
                  <button type="submit" className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-lg active:scale-95">Forge Vision Shard</button>
                </div>
              </form>

              <div className="grid grid-cols-1 gap-4">
                {visionItems.map(v => <VisionCard key={v.id} vision={v} onDelete={id => setVisionItems(prev => prev.filter(vi => vi.id !== id))} />)}
              </div>
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
               <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-orange-400"><i className="fa-solid fa-vault"></i> Character Vault</h2>
               <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="glass-panel p-5 rounded-2xl text-center">
                  <p className="text-[8px] text-slate-400 uppercase font-pixel mb-2">Victories</p>
                  <p className="text-3xl font-bold text-green-400">{stats.totalCompleted}</p>
                </div>
                <div className="glass-panel p-5 rounded-2xl text-center">
                  <p className="text-[8px] text-slate-400 uppercase font-pixel mb-2">Failures</p>
                  <p className="text-3xl font-bold text-red-400">{stats.totalMissed}</p>
                </div>
              </div>
              <div className="glass-panel p-5 rounded-2xl space-y-4">
                <Achievement title="Pathfinder" desc="Complete 10 habits" reached={stats.totalCompleted >= 10} />
                <Achievement title="Chronomancer" desc="Maintain a 7-day streak" reached={stats.streak >= 7} />
                <Achievement title="Demigod" desc="Reach Level 10" reached={stats.level >= 10} />
              </div>
            </div>
          )}
        </main>

        {/* Mobile App Style Bottom Navigation */}
        <nav className="fixed bottom-0 left-0 right-0 p-4 bg-slate-900/90 backdrop-blur-xl border-t border-slate-800 z-50 flex justify-around items-center pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button onClick={() => setActiveTab('today')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'today' ? 'text-cyan-400' : 'text-slate-500'}`}>
            <i className="fa-solid fa-scroll text-xl"></i>
            <span className="text-[10px] font-bold">Quest</span>
          </button>
          <button onClick={() => setActiveTab('tomorrow')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'tomorrow' ? 'text-purple-400' : 'text-slate-500'}`}>
            <i className="fa-solid fa-hammer text-xl"></i>
            <span className="text-[10px] font-bold">Forge</span>
          </button>
          <button onClick={() => setActiveTab('vision')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'vision' ? 'text-emerald-400' : 'text-slate-500'}`}>
            <i className="fa-solid fa-eye text-xl"></i>
            <span className="text-[10px] font-bold">Vision</span>
          </button>
          <button onClick={() => setActiveTab('stats')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'stats' ? 'text-orange-400' : 'text-slate-500'}`}>
            <i className="fa-solid fa-vault text-xl"></i>
            <span className="text-[10px] font-bold">Vault</span>
          </button>
        </nav>
      </div>
    </div>
  );
};

const Achievement: React.FC<{ title: string, desc: string, reached: boolean }> = ({ title, desc, reached }) => (
  <div className={`flex items-center gap-4 p-3 rounded-2xl border ${reached ? 'border-yellow-600/30 bg-yellow-600/10' : 'border-slate-800 bg-slate-900/50 opacity-50'}`}>
    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${reached ? 'border-yellow-500 text-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.3)]' : 'border-slate-700 text-slate-700'}`}>
      <i className={`fa-solid ${reached ? 'fa-award' : 'fa-lock'} text-base`}></i>
    </div>
    <div className="flex-1">
      <h4 className="font-bold text-xs">{title}</h4>
      <p className="text-[10px] text-slate-500 leading-tight">{desc}</p>
    </div>
  </div>
);

export default App;
