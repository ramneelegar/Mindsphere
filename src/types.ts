/**
 * Shared Type Definitions for MindSphere Platform
 */

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  age: number;
  persona: "student" | "employee" | "senior";
  goals: string[];
  createdAt: string;
}

export interface WellnessLog {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  mood: number; // 1-10
  stress: number; // 1-10
  sleepHours: number;
  journalText: string;
  energyLevel?: number; // 1-10
  waterIntake?: number; // ml or glasses
  exerciseDuration?: number; // minutes
  screenTime?: number; // hours
  socialInteractionLevel?: number; // 1-10
  createdAt: string;
}

export interface JournalAnalysis {
  dominantEmotion: string;
  emotionalIntensity: number; // 1-10
  stressTrigger: string;
  burnoutRisk: "Green" | "Yellow" | "Red";
  wellnessScore: number; // 1-100
  aiInsight: string;
  personalizedSuggestion: string;
  dailySummary: string;
  sentiment: "Positive" | "Negative" | "Neutral";
  emotions: { [key: string]: number }; // e.g. { happiness: 2, anxiety: 8, etc. }
  stressIndicators: string[];
  anxietyIndicators: string[];
  burnoutSignals: string[];
}

export interface JournalEntry {
  id: string;
  userId: string;
  date: string;
  content: string;
  analysis?: JournalAnalysis;
  createdAt: string;
}

export interface AIInsight {
  id: string;
  userId: string;
  date: string;
  category: "burnout" | "mood" | "sleep" | "focus" | "social";
  insight: string;
  actionPlan: string[];
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  streak: number;
  maxStreak: number;
  history: { [date: string]: boolean }; // YYYY-MM-DD -> completed
  consistencyScore: number; // 0-100
  createdAt: string;
}

export interface Recommendation {
  id: string;
  userId: string;
  category: "sleep" | "stress" | "exercise" | "wellness" | "focus";
  icon: string;
  suggestion: string;
  actionSteps: string[];
  createdAt: string;
}

export interface CommunityComment {
  id: string;
  userId: string;
  name: string;
  content: string;
  timestamp: string;
}

export interface CommunityPost {
  id: string;
  userId: string;
  name: string; // Anonymous or Pseudonym (e.g. "Peaceful Otter")
  avatar: string; // Emoji or custom string
  content: string;
  category: string;
  timestamp: string;
  likes: string[]; // List of userIds
  comments: CommunityComment[];
}

export interface WellnessAnalytics {
  userId: string;
  wellnessScore: number;
  stressScore: number;
  emotionalStabilityScore: number;
  burnoutScore: number;
  sleepScore: number;
  lastUpdated: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: "warning" | "achievement" | "recommendation" | "info";
  read: boolean;
  createdAt: string;
}

export interface GamificationState {
  userId: string;
  level: number;
  experience: number;
  totalCheckIns: number;
  streak: number;
  badges: Badge[];
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  unlockedAt: string;
}
