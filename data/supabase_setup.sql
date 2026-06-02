-- ==========================================
-- MindSphere Supabase DB Set-Up SQL Script
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/.../sql/new)
-- ==========================================

-- 1. USERS COLLECTION
DROP TABLE IF EXISTS public.users CASCADE;
CREATE TABLE public.users (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  name TEXT,
  email TEXT,
  password TEXT,
  age INT,
  persona TEXT,
  goals JSONB,
  _id TEXT
);

-- 2. WELLNESS LOGS COLLECTION
DROP TABLE IF EXISTS public.wellness_logs CASCADE;
CREATE TABLE public.wellness_logs (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  "userId" TEXT,
  date TEXT,
  mood INT,
  stress INT,
  "sleepHours" NUMERIC,
  "journalText" TEXT,
  "energyLevel" INT,
  "waterIntake" INT,
  "exerciseDuration" INT,
  "screenTime" NUMERIC,
  "socialInteractionLevel" INT,
  _id TEXT
);

-- 3. JOURNAL ENTRIES COLLECTION
DROP TABLE IF EXISTS public.journal_entries CASCADE;
CREATE TABLE public.journal_entries (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  "userId" TEXT,
  date TEXT,
  content TEXT,
  analysis JSONB,
  _id TEXT
);

-- 4. AI INSIGHTS COLLECTION
DROP TABLE IF EXISTS public.ai_insights CASCADE;
CREATE TABLE public.ai_insights (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  "userId" TEXT,
  date TEXT,
  category TEXT,
  insight TEXT,
  "actionPlan" JSONB,
  _id TEXT
);

-- 5. CHAT HISTORY COLLECTION
DROP TABLE IF EXISTS public.chat_history CASCADE;
CREATE TABLE public.chat_history (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  "userId" TEXT,
  sender TEXT,
  text TEXT,
  timestamp TEXT,
  _id TEXT
);

-- 6. HABITS COLLECTION
DROP TABLE IF EXISTS public.habits CASCADE;
CREATE TABLE public.habits (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  "userId" TEXT,
  name TEXT,
  streak INT,
  "maxStreak" INT,
  history JSONB,
  "consistencyScore" NUMERIC,
  _id TEXT
);

-- 7. RECOMMENDATIONS COLLECTION
DROP TABLE IF EXISTS public.recommendations CASCADE;
CREATE TABLE public.recommendations (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  "userId" TEXT,
  category TEXT,
  icon TEXT,
  suggestion TEXT,
  "actionSteps" JSONB,
  _id TEXT
);

-- 8. COMMUNITY POSTS COLLECTION
DROP TABLE IF EXISTS public.community_posts CASCADE;
CREATE TABLE public.community_posts (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  "userId" TEXT,
  name TEXT,
  avatar TEXT,
  content TEXT,
  category TEXT,
  timestamp TEXT,
  likes JSONB,
  comments JSONB,
  _id TEXT
);

-- 9. ANALYTICS COLLECTION
DROP TABLE IF EXISTS public.analytics CASCADE;
CREATE TABLE public.analytics (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  "userId" TEXT,
  date TEXT,
  "wellnessScore" NUMERIC,
  "stressScore" NUMERIC,
  "burnoutScore" NUMERIC,
  "sleepScore" NUMERIC,
  "emotionalStabilityScore" NUMERIC,
  "lastUpdated" TEXT,
  _id TEXT
);

-- 10. NOTIFICATIONS COLLECTION
DROP TABLE IF EXISTS public.notifications CASCADE;
CREATE TABLE public.notifications (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  "userId" TEXT,
  title TEXT,
  message TEXT,
  type TEXT,
  read BOOLEAN,
  _id TEXT
);

-- 11. GAMIFICATION COLLECTION
DROP TABLE IF EXISTS public.gamification CASCADE;
CREATE TABLE public.gamification (
  id TEXT PRIMARY KEY,
  "createdAt" TEXT,
  "userId" TEXT,
  level INT,
  experience INT,
  "totalCheckIns" INT,
  streak INT,
  badges JSONB,
  _id TEXT
);
