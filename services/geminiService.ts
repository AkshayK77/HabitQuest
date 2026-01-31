
import { GoogleGenAI } from "@google/genai";
import { Habit, UserStats, VisionItem } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Fix: Updated signature to accept habits with completion status to resolve property error
export async function getCoachFeedback(stats: UserStats, habits: (Habit & { completed: boolean })[]): Promise<string> {
  const model = "gemini-3-flash-preview";
  
  // Fix: habits now correctly identifies 'completed' property
  const completedCount = habits.filter(h => h.completed).length;
  const totalCount = habits.length;
  
  const prompt = `
    You are an RPG Dungeon Master coaching a player on their real-life habits.
    Current Player Stats: Level ${stats.level}, XP ${stats.xp}, Streak ${stats.streak} days.
    Today's Quest Progress: ${completedCount}/${totalCount} tasks finished.
    Tasks: ${habits.map(h => `${h.name} (${h.difficulty}) - ${h.completed ? 'COMPLETED' : 'PENDING'}`).join(', ')}

    Provide a short, punchy (max 3 sentences) motivational feedback in the style of an epic fantasy narrator. 
    If they are doing well, praise them. If they are failing, give them a stern but encouraging warning about the darkness approaching.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: 0.8,
        topP: 0.9,
      }
    });
    return response.text || "The fates are silent today, traveler. Keep your sword sharp.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The mists of the future are clouded. Stay the course.";
  }
}

export async function getVisionInterpretation(visions: VisionItem[]): Promise<string> {
  if (visions.length === 0) return "The horizon is empty. Define your destiny to see the path ahead.";
  
  const model = "gemini-3-flash-preview";
  const prompt = `
    As a wise Oracle, interpret these long-term aspirations (Vision Board items) for the player:
    ${visions.map(v => `Goal: ${v.goal}, Motivation: ${v.anchor}`).join('\n')}

    Speak of these visions as a "Grand Prophecy". How do these aspirations shape the player into a Legend? 
    Keep it poetic, mystical, and encouraging. Max 4 sentences.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text || "The stars align in your favor, champion.";
  } catch (error) {
    return "Your destiny is vast and bright, though the details are currently veiled in starlight.";
  }
}

export async function suggestNextDayHabits(currentHabits: Habit[]): Promise<string[]> {
  const model = "gemini-3-flash-preview";
  const prompt = `
    Based on these recent habits: ${currentHabits.map(h => h.name).join(', ')}.
    Suggest 3 new 'Quest Objectives' (habits) for tomorrow that would complement these. 
    Return them as a simple comma-separated list of strings. No extra text.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    // Fix: Safely handle response.text being potentially undefined
    const result = response.text;
    if (!result) return ["Read 10 pages", "Drink 2L water", "10 min stretching"];
    return result.split(',').map(s => s.trim());
  } catch (error) {
    return ["Read 10 pages", "Drink 2L water", "10 min stretching"];
  }
}
