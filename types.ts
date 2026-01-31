
export enum Difficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD'
}

export interface Habit {
  id: string;
  name: string;
  difficulty: Difficulty;
  date: string; // YYYY-MM-DD
  isRecurring: boolean;
}

export interface VisionItem {
  id: string;
  goal: string;
  anchor: string; // The "why" behind the goal
  createdAt: number;
}

export interface UserStats {
  xp: number;
  level: number;
  streak: number;
  health: number; // 0-100
  totalCompleted: number;
  totalMissed: number;
}

export interface CoachMessage {
  role: 'system' | 'ai';
  content: string;
}
