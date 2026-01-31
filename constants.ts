
import { Difficulty } from './types';

export const XP_REWARDS = {
  [Difficulty.EASY]: 10,
  [Difficulty.MEDIUM]: 25,
  [Difficulty.HARD]: 50,
};

export const XP_PENALTIES = {
  [Difficulty.EASY]: -15,
  [Difficulty.MEDIUM]: -35,
  [Difficulty.HARD]: -70,
};

export const LEVEL_THRESHOLD = 200;

export const CATEGORIES = [
  "Fitness",
  "Learning",
  "Mindfulness",
  "Productivity",
  "Social",
  "Hobby"
];
