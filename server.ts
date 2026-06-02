import express, { Request, Response, NextFunction } from "express";
import path from "path";
import dns from "dns";
import fs from "fs";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { db, isSupabaseActive, getSupabaseClient } from "./src/server/db.js";
import { analyzeJournal, getCoachingResponse, getPredictiveInsights } from "./src/server/gemini.js";

dotenv.config();

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "mindsphere-secret-jwt-key-2026";

app.use(express.json());

// List of fun, anonymous pen-names for community
const COMMUNITY_ADJECTIVES = ["Calm", "Mindful", "Resilient", "Serene", "Gentle", "Radiant", "Joyful", "Peaceful", "Vibrant", "Steady"];
const COMMUNITY_CREATURES = ["Otter", "Koala", "Panda", "Fox", "Dolphin", "Deer", "Elephant", "Turtle", "Sparrow", "Squirrel"];
const COMMUNITY_AVATARS = ["🦦", "🐨", "🐼", "🦊", "🐬", "🦌", "🐘", "🐢", "🐦", "🐿️"];

function getRandomAnonymousProfile(): { name: string; avatar: string } {
  const adj = COMMUNITY_ADJECTIVES[Math.floor(Math.random() * COMMUNITY_ADJECTIVES.length)];
  const critter = COMMUNITY_CREATURES[Math.floor(Math.random() * COMMUNITY_CREATURES.length)];
  const avatarIdx = Math.floor(Math.random() * COMMUNITY_AVATARS.length);
  return {
    name: `${adj} ${critter}`,
    avatar: COMMUNITY_AVATARS[avatarIdx],
  };
}

// Calculates consecutive unique calendar check-in days going backward
function calculateStreak(datesSet: Set<string>, startDateStr: string): number {
  let streak = 0;
  const parts = startDateStr.split("-");
  let currentDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  
  while (true) {
    const yyyy = currentDate.getFullYear();
    const mm = String(currentDate.getMonth() + 1).padStart(2, "0");
    const dd = String(currentDate.getDate()).padStart(2, "0");
    const dateStr = `${yyyy}-${mm}-${dd}`;
    
    if (datesSet.has(dateStr)) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

// Global Middleware to Authenticate JWT
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    persona: "student" | "employee" | "senior";
  };
}

function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    res.status(401).json({ error: "Access denied. Token missing." });
    return;
  }

  jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
    if (err) {
      res.status(403).json({ error: "Invalid, expired, or corrupted token." });
      return;
    }
    req.user = decoded;
    next();
  });
}

// API Health check
app.get("/api/health", (req: Request, res: Response) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// database status check
app.get("/api/db-status", (req: Request, res: Response) => {
  res.json({
    connected: isSupabaseActive(),
    mode: isSupabaseActive() ? "cloud-supabase" : "sandbox-local-json",
    details: isSupabaseActive() 
      ? "Connected successfully to live Supabase database."
      : "Relying on local secure file-system backup. Add SUPABASE_URL and SUPABASE_ANON_KEY to your settings to bind to Supabase!"
  });
});

// migrate local offline database records to Supabase tables
app.post("/api/db-migrate-now", async (req: Request, res: Response) => {
  const supabase = getSupabaseClient();
  if (!supabase) {
    res.status(400).json({
      success: false,
      error: "Supabase connection is inactive. Setup SUPABASE_URL and SUPABASE_ANON_KEY first in Web Settings."
    });
    return;
  }

  const results: Record<string, { migrated: number; total: number; skipped: number; error?: string }> = {};
  const collections = [
    "users",
    "wellness_logs",
    "journal_entries",
    "ai_insights",
    "chat_history",
    "habits",
    "recommendations",
    "community_posts",
    "analytics",
    "notifications",
    "gamification"
  ];

  for (const table of collections) {
    try {
      results[table] = { migrated: 0, total: 0, skipped: 0 };
      const filePath = path.join(process.cwd(), "data", `${table}.json`);
      if (!fs.existsSync(filePath)) {
        continue;
      }

      const raw = fs.readFileSync(filePath, "utf-8");
      const records = JSON.parse(raw || "[]");
      if (!Array.isArray(records) || records.length === 0) {
        continue;
      }

      results[table].total = records.length;

      // Fetch all existing IDs in the table to prevent duplicate/key errors
      const { data: existing, error: fetchError } = await supabase.from(table).select("id");
      if (fetchError) {
        results[table].error = `Table does not exist. Please run Schema query in Supabase SQL editor first! Detail: ${fetchError.message}`;
        continue;
      }

      const existingIds = new Set(existing ? existing.map((x: any) => String( x.id )) : []);
      const newRecords = records.filter((r: any) => !existingIds.has(String(r.id)));

      results[table].skipped = records.length - newRecords.length;

      if (newRecords.length > 0) {
        // Bulk insert records for maximum speed
        const { error: insertError } = await supabase.from(table).insert(newRecords);
        if (insertError) {
          results[table].error = `Insert Error: ${insertError.message}`;
        } else {
          results[table].migrated = newRecords.length;
        }
      }
    } catch (err: any) {
      results[table].error = err.message;
    }
  }

  res.json({
    success: true,
    message: "Migration routine complete.",
    results
  });
});

// --- AUTHENTICATION ENDPOINTS ---

app.post("/api/auth/signup", async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, age, persona, goals } = req.body;

    if (!name || !email || !password || !age || !persona) {
      res.status(400).json({ error: "Missing required profile fields." });
      return;
    }

    const existingUser = await db.Users.findOne({ email });
    if (existingUser) {
      res.status(400).json({ error: "An account with this email already exists." });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await db.Users.create({
      name,
      email,
      password: hashedPassword,
      age: parseInt(age),
      persona,
      goals: goals || [],
    });

    // Initialize Gamification profile for the new member
    await db.Gamification.create({
      userId: newUser.id,
      level: 1,
      experience: 100,
      totalCheckIns: 0,
      streak: 0,
      badges: [
        {
          id: "welcome",
          name: "Sphere Explorer",
          description: "Initiated your mental peace checkpoint journey with MindSphere.",
          icon: "Sparkles",
          color: "from-blue-500 to-indigo-500",
          unlockedAt: new Date().toISOString()
        }
      ]
    });

    // Default habits according to selected persona to get them started right away!
    const defaultHabits = 
      persona === "student" 
        ? ["Sleep Before 11 PM", "Drink 3L Water", "25-Min Focus study blocks", "Gentle Exercise"]
        : persona === "employee"
        ? ["Disconnect From Screen", "Meditation Break", "Walking", "Gratitude journaling"]
        : ["Mindful tea/coffee", "Gentle walking", "Call a family member", "Daily reading"];

    for (const h of defaultHabits) {
      await db.Habits.create({
        userId: newUser.id,
        name: h,
        streak: 0,
        maxStreak: 0,
        history: {},
        consistencyScore: 100
      });
    }

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, persona: newUser.persona },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        persona: newUser.persona,
        age: newUser.age,
        goals: newUser.goals
      }
    });
  } catch (error: any) {
    console.error("Signup error", error);
    res.status(500).json({ error: "An unexpected error occurred during signup." });
  }
});

app.post("/api/auth/login", async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "Missing email or password credentials." });
      return;
    }

    const user = await db.Users.findOne({ email });
    if (!user) {
      res.status(401).json({ error: "Invalid email or matching password profile." });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(401).json({ error: "Invalid email or matching password profile." });
      return;
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, persona: user.persona },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        persona: user.persona,
        age: user.age,
        goals: user.goals
      }
    });
  } catch (error) {
    console.error("Login error", error);
    res.status(500).json({ error: "An unexpected error occurred during login." });
  }
});

app.post("/api/auth/google", async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, name, persona } = req.body;

    if (!email || !name) {
      res.status(400).json({ error: "Missing required Google account parameters." });
      return;
    }

    let user = await db.Users.findOne({ email });

    if (!user) {
      const selectedPersona = persona || "student";
      // Generate a mock secure hashed password for OAuth users
      const hashedPassword = await bcrypt.hash(Math.random().toString(36), 10);
      user = await db.Users.create({
        name,
        email,
        password: hashedPassword,
        age: 21,
        persona: selectedPersona,
        goals: []
      });

      // Initialize Gamification profile for Google-authorized user
      await db.Gamification.create({
        userId: user.id,
        level: 1,
        experience: 100,
        totalCheckIns: 0,
        streak: 0,
        badges: [
          {
            id: "welcome",
            name: "Sphere Explorer",
            description: "Initiated your mental peace checkpoint journey with MindSphere.",
            icon: "Sparkles",
            color: "from-blue-500 to-indigo-500",
            unlockedAt: new Date().toISOString()
          },
          {
            id: "google_login",
            name: "Google Authenticated",
            description: "Successfully linked Google Secure Login credentials.",
            icon: "ShieldAlert",
            color: "from-amber-400 to-red-500",
            unlockedAt: new Date().toISOString()
          }
        ]
      });

      // Default habits according to selected persona
      const defaultHabits = 
        selectedPersona === "student" 
          ? ["Sleep Before 11 PM", "Drink 3L Water", "25-Min Focus study blocks", "Gentle Exercise"]
          : selectedPersona === "employee"
          ? ["Disconnect From Screen", "Meditation Break", "Walking", "Gratitude journaling"]
          : ["Mindful tea/coffee", "Gentle walking", "Call a family member", "Daily reading"];

      for (const h of defaultHabits) {
        await db.Habits.create({
          userId: user.id,
          name: h,
          streak: 0,
          maxStreak: 0,
          history: {},
          consistencyScore: 100
        });
      }
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, persona: user.persona },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        persona: user.persona,
        age: user.age,
        goals: user.goals || []
      }
    });

  } catch (err: any) {
    console.error("Google login error", err);
    res.status(500).json({ error: "Could not authenticate with Google authorization system." });
  }
});

app.get("/api/auth/profile", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await db.Users.findById(req.user!.id);
    if (!user) {
      res.status(404).json({ error: "User credentials profile not recognized." });
      return;
    }
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      persona: user.persona,
      age: user.age,
      goals: user.goals,
      createdAt: user.createdAt
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to grab profile index." });
  }
});

// --- WELLNESS CHECK-IN & LOG DETAILS ---

app.post("/api/wellness/checkin", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      mood,
      stress,
      sleepHours,
      journalText,
      energyLevel,
      waterIntake,
      exerciseDuration,
      screenTime,
      socialInteractionLevel,
      date // Should come as YYYY-MM-DD
    } = req.body;

    if (!mood || !stress || !sleepHours) {
      res.status(400).json({ error: "Core checkpoint readings (Mood, Stress, and Sleep) are mandatory." });
      return;
    }

    const userId = req.user!.id;
    const checkInDate = date || new Date().toISOString().split("T")[0];

    // Create or locate matching log
    await db.WellnessLogs.deleteMany({ userId, date: checkInDate });
    const log = await db.WellnessLogs.create({
      userId,
      date: checkInDate,
      mood: parseInt(mood),
      stress: parseInt(stress),
      sleepHours: parseFloat(sleepHours),
      journalText: journalText || "",
      energyLevel: energyLevel ? parseInt(energyLevel) : undefined,
      waterIntake: waterIntake ? parseInt(waterIntake) : undefined,
      exerciseDuration: exerciseDuration ? parseInt(exerciseDuration) : undefined,
      screenTime: screenTime ? parseFloat(screenTime) : undefined,
      socialInteractionLevel: socialInteractionLevel ? parseInt(socialInteractionLevel) : undefined,
    });

    // Run smart clinical sentiment modeling with Gemini
    let journalAnalysisResult = null;
    if (journalText && journalText.trim().length > 3) {
      journalAnalysisResult = await analyzeJournal(journalText, req.user!.persona);
      
      // Save inside Journal Entries Collection
      await db.JournalEntries.create({
        userId,
        date: checkInDate,
        content: journalText,
        analysis: journalAnalysisResult,
      });

      // Save inside AI Insights Collection
      await db.AIInsights.create({
        userId,
        date: checkInDate,
        category: "wellness",
        insight: journalAnalysisResult.aiInsight,
        actionPlan: [journalAnalysisResult.personalizedSuggestion],
      });

      // Insert actionable notification recommendation
      await db.Notifications.create({
        userId,
        title: "New AI Recommendation",
        message: journalAnalysisResult.personalizedSuggestion,
        type: "recommendation",
        read: false,
      });
    }

    // Dynamic Wellness Intelligence scoring calculations
    // Base Scores mapped instantly
    const moodScore = parseInt(mood) * 10;
    const stressScore = (11 - parseInt(stress)) * 10; // Inverse stress
    const sleepRating = parseFloat(sleepHours) >= 8 ? 100 : parseFloat(sleepHours) >= 6 ? 80 : 50;
    const compoundScore = Math.round((moodScore * 0.4) + (stressScore * 0.4) + (sleepRating * 0.2));

    await db.Analytics.deleteMany({ userId, date: checkInDate });
    await db.Analytics.create({
      userId,
      date: checkInDate,
      wellnessScore: compoundScore,
      stressScore: parseInt(stress) * 10,
      burnoutScore: Math.round(((parseInt(stress) + (10 - parseInt(mood)) + (10 - Math.min(parseFloat(sleepHours), 10))) / 3) * 10),
      sleepScore: sleepRating,
      emotionalStabilityScore: Math.round(90 - Math.abs(5 - parseInt(mood)) * 10),
      lastUpdated: new Date().toISOString()
    });

    // Update streaks and gamified systems
    const gamification = await db.Gamification.findOne({ userId });
    if (gamification) {
      const newTotalCheckIns = (gamification.totalCheckIns || 0) + 1;
      
      // Compute correct consecutive calendar check-in days
      const userLogs = await db.WellnessLogs.find({ userId });
      const logDatesSet = new Set([...userLogs.map((l: any) => l.date), checkInDate]);
      const newStreak = calculateStreak(logDatesSet, checkInDate);
      
      let newExperience = (gamification.experience || 0) + 120; // 120 XP for checking in
      let currentLevel = gamification.level || 1;

      // Level up milestones
      if (newExperience >= currentLevel * 1000) {
        currentLevel += 1;
        newExperience = newExperience % 1000;
        
        await db.Notifications.create({
          userId,
          title: `Peak Leveled Up!`,
          message: `Congratulations! You unlocked level ${currentLevel} in MindSphere.`,
          type: "achievement",
          read: false,
        });
      }

      // Unlock badges based on milestones
      const unlockedBadges = [...(gamification.badges || [])];
      
      if (newTotalCheckIns === 1 && !unlockedBadges.find((b: any) => b.id === "first_step")) {
        unlockedBadges.push({
          id: "first_step",
          name: "First Light",
          description: "Logged your initial daily wellness check-in successfully.",
          icon: "Compass",
          color: "from-teal-500 to-green-500",
          unlockedAt: new Date().toISOString()
        });
      }
      
      if (newTotalCheckIns === 7 && !unlockedBadges.find((b: any) => b.id === "seven_stars")) {
        unlockedBadges.push({
          id: "seven_stars",
          name: "Weekly Anchor",
          description: "Kept yourself anchored for 7 consecutive logs.",
          icon: "Award",
          color: "from-amber-400 to-orange-500",
          unlockedAt: new Date().toISOString()
        });
      }

      if (journalText && journalText.length > 50 && !unlockedBadges.find((b: any) => b.id === "deep_journal")) {
        unlockedBadges.push({
          id: "deep_journal",
          name: "Mindful Scribe",
          description: "Explored long-form emotional journaling for analytical insights.",
          icon: "BookOpen",
          color: "from-fuchsia-500 to-purple-500",
          unlockedAt: new Date().toISOString()
        });
      }

      await db.Gamification.findByIdAndUpdate(gamification.id, {
        totalCheckIns: newTotalCheckIns,
        streak: newStreak,
        experience: newExperience,
        level: currentLevel,
        badges: unlockedBadges
      });
    }

    res.status(201).json({
      success: true,
      log,
      analysis: journalAnalysisResult
    });
  } catch (error) {
    console.error("Checkin log crash", error);
    res.status(500).json({ error: "Failed to record daily checkpoint wellness entry." });
  }
});

app.get("/api/wellness/history", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const logs = await db.WellnessLogs.find({ userId: req.user!.id });
    
    // Sort logs manually by date (newest first or oldest first depending on chart mapping)
    // We'll return them in oldest-to-newest for linear charting
    const sorted = logs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    // Grab corresponding intelligence analytics logs if they exist
    const analytics = await db.Analytics.find({ userId: req.user!.id });
    const journalEntries = await db.JournalEntries.find({ userId: req.user!.id });

    res.json({
      logs: sorted,
      analytics,
      journalEntries: journalEntries.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to load log index logs." });
  }
});

// --- BURNOUT PREDICTION API WORKSPACE ---

app.get("/api/burnout/prediction", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const logs = await db.WellnessLogs.find({ userId: req.user!.id });
    const prediction = await getPredictiveInsights(
      logs.slice(-7), // Use last 7 logs for clean trend mapping
      req.user!.persona
    );
    res.json(prediction);
  } catch (e) {
    res.status(500).json({ error: "Failed to parse emotional burnout trends." });
  }
});

// --- GAMIFICATION DETAILS ---

app.get("/api/gamification/status", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const gamification = await db.Gamification.findOne({ userId });
    
    // Recalculate streak based on actual check-in dates
    const userLogs = await db.WellnessLogs.find({ userId });
    const logDatesSet = new Set(userLogs.map((l: any) => l.date));
    
    // Get today's local date string
    const todayStr = new Date().toISOString().split("T")[0];
    const parts = todayStr.split("-");
    const today = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    
    // Get yesterday's local date string
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
    
    let activeStreak = 0;
    if (logDatesSet.has(todayStr)) {
      activeStreak = calculateStreak(logDatesSet, todayStr);
    } else if (logDatesSet.has(yesterdayStr)) {
      activeStreak = calculateStreak(logDatesSet, yesterdayStr);
    }
    
    if (gamification) {
      if (gamification.streak !== activeStreak) {
        await db.Gamification.findByIdAndUpdate(gamification.id, { streak: activeStreak });
        gamification.streak = activeStreak;
      }
      res.json(gamification);
    } else {
      res.json({ level: 1, experience: 0, totalCheckIns: 0, streak: activeStreak, badges: [] });
    }
  } catch (e) {
    console.error("Failed to load level progress", e);
    res.status(500).json({ error: "Failed to load level progress." });
  }
});

// --- HABIT BLOCK TRACKING ---

app.get("/api/habits", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const habitsList = await db.Habits.find({ userId: req.user!.id });
    res.json(habitsList);
  } catch (error) {
    res.status(500).json({ error: "Failed to grab habit index." });
  }
});

app.post("/api/habits", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name } = req.body;
    if (!name) {
      res.status(400).json({ error: "Habit name is required to start logs." });
      return;
    }

    const item = await db.Habits.create({
      userId: req.user!.id,
      name,
      streak: 0,
      maxStreak: 0,
      history: {},
      consistencyScore: 100
    });

    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ error: "Failed to create new habit blueprint." });
  }
});

app.post("/api/habits/complete", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { habitId, date, completed } = req.body;
    if (!habitId || !date) {
      res.status(400).json({ error: "Habit reference ID and target date are required." });
      return;
    }

    const habit = await db.Habits.findById(habitId);
    if (!habit) {
      res.status(404).json({ error: "No matching habit record located." });
      return;
    }

    const currentHistory = { ...(habit.history || {}) };
    currentHistory[date] = completed;

    // Recalculate streak counters
    const dates = Object.keys(currentHistory).sort();
    let computedStreak = 0;
    let computedMax = habit.maxStreak || 0;
    
    // Sort and evaluate forward streak ending on today/yesterday
    let tempStreak = 0;
    const uniqueDays = Array.from(new Set(dates));
    
    for (const d of uniqueDays) {
      if (currentHistory[d] === true) {
        tempStreak++;
        if (tempStreak > computedMax) computedMax = tempStreak;
      } else {
        tempStreak = 0;
      }
    }
    
    computedStreak = tempStreak;

    // Consistency score is percentage of positive completion blocks over entire recorded days
    const totalRecordedDays = Object.values(currentHistory).length;
    const completedDays = Object.values(currentHistory).filter(Boolean).length;
    const consistencyScore = totalRecordedDays > 0 ? Math.round((completedDays / totalRecordedDays) * 100) : 100;

    const updated = await db.Habits.findByIdAndUpdate(habitId, {
      history: currentHistory,
      streak: computedStreak,
      maxStreak: computedMax,
      consistencyScore
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Failed to toggle completed streak log." });
  }
});

// --- AI COACH CONVERSATION STREAM ---

app.get("/api/chat/history", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const chat = await db.ChatHistory.find({ userId: req.user!.id });
    res.json(chat.sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()));
  } catch (error) {
    res.status(500).json({ error: "Could not fetch advice logs." });
  }
});

app.post("/api/chat/message", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message } = req.body;
    if (!message) {
      res.status(400).json({ error: "Your message content cannot be blank." });
      return;
    }

    const userId = req.user!.id;
    
    // Grabbing previous conversation context (limit to last 6 blocks for memory limits stability)
    const rawHistory = await db.ChatHistory.find({ userId });
    const formattedHistory = rawHistory
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .slice(-6)
      .map((m: any) => ({
        sender: m.sender,
        text: m.text
      }));

    // Record user message block
    const userMsg = await db.ChatHistory.create({
      userId,
      sender: "user",
      text: message,
      timestamp: new Date().toISOString()
    });

    // Run Compassionate Gemini Coach
    const responseText = await getCoachingResponse(formattedHistory, message, req.user!.persona);

    // Save AI message block
    const aiMsg = await db.ChatHistory.create({
      userId,
      sender: "ai",
      text: responseText,
      timestamp: new Date().toISOString()
    });

    res.status(201).json({
      userMessage: userMsg,
      aiMessage: aiMsg
    });
  } catch (e) {
    res.status(500).json({ error: "Failed to generate AI advice. Verify server console logs." });
  }
});

// --- ANONYMOUS COMMUNITY FORUM ---

app.get("/api/community", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { category } = req.query;
    const queryProps = category ? { category: category.toString() } : {};
    const posts = await db.CommunityPosts.find(queryProps);

    // Sort community feeds (newest first)
    res.json(posts.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
  } catch (error) {
    res.status(500).json({ error: "Unable to retrieve support feed blogs." });
  }
});

app.post("/api/community/post", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { content, category } = req.body;
    if (!content || !category) {
      res.status(400).json({ error: "Post context and supportive tags are required." });
      return;
    }

    // Generate neat, secure pen name + companion emoji internally for extreme user trust protection
    const { name, avatar } = getRandomAnonymousProfile();

    const newPost = await db.CommunityPosts.create({
      userId: req.user!.id,
      name,
      avatar,
      content,
      category,
      likes: [],
      comments: [],
      timestamp: new Date().toISOString()
    });

    res.status(201).json(newPost);
  } catch (e) {
    res.status(500).json({ error: "Failed to post anonymously." });
  }
});

app.post("/api/community/like", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.body;
    const userId = req.user!.id;

    if (!postId) {
      res.status(400).json({ error: "Post ID reference is required." });
      return;
    }

    const post = await db.CommunityPosts.findById(postId);
    if (!post) {
      res.status(404).json({ error: "Discussion post not found." });
      return;
    }

    const currentLikes = [...(post.likes || [])];
    const userIndex = currentLikes.indexOf(userId);

    if (userIndex > -1) {
      // Remove like
      currentLikes.splice(userIndex, 1);
    } else {
      // Add like
      currentLikes.push(userId);
    }

    const updated = await db.CommunityPosts.findByIdAndUpdate(postId, {
      likes: currentLikes
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Failed to toggle heart/like." });
  }
});

app.post("/api/community/comment", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId, content } = req.body;
    if (!postId || !content) {
      res.status(400).json({ error: "Validation fails: Comment body is fully required." });
      return;
    }

    const post = await db.CommunityPosts.findById(postId);
    if (!post) {
      res.status(404).json({ error: "Discussion post not found." });
      return;
    }

    const { name } = getRandomAnonymousProfile(); // Anonymous pen-name for commentator

    const comments = [...(post.comments || [])];
    comments.push({
      id: Math.random().toString(36).substring(2, 9),
      userId: req.user!.id,
      name: `${name} (Anon)`,
      content,
      timestamp: new Date().toISOString()
    });

    const updated = await db.CommunityPosts.findByIdAndUpdate(postId, { comments });
    res.status(201).json(updated);
  } catch (error) {
    res.status(500).json({ error: "Failed to leave a constructive reply." });
  }
});

// --- ADMIN MANAGEMENT METRICS API ---

app.get("/api/admin/metrics", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await db.Users.find();
    const wellnessLogs = await db.WellnessLogs.find();
    const posts = await db.CommunityPosts.find();

    const studentCount = users.filter(u => u.persona === "student").length;
    const employeeCount = users.filter(u => u.persona === "employee").length;
    const seniorCount = users.filter(u => u.persona === "senior").length;

    let averageWellnessIndex = 75; // Baseline default
    if (wellnessLogs.length > 0) {
      const sumMood = wellnessLogs.reduce((acc, curr) => acc + (curr.mood || 7), 0);
      averageWellnessIndex = Math.round((sumMood / wellnessLogs.length) * 10);
    }

    res.json({
      totalRegisteredUsers: users.length,
      averageWellnessIndex,
      personaDistribution: {
        students: studentCount,
        employees: employeeCount,
        seniors: seniorCount
      },
      communityEngagementCount: posts.length,
      currentPlatformStabilityStatus: "Exceptional"
    });
  } catch (error) {
    res.status(500).json({ error: "Access denied or analytical compile fault." });
  }
});

// --- SYSTEM NOTIFICATIONS LOGSERVICE ---

app.get("/api/notifications", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const list = await db.Notifications.find({ userId: req.user!.id });
    res.json(list.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  } catch (error) {
    res.status(500).json({ error: "Could not read notifications." });
  }
});

app.post("/api/notifications/read", authenticateToken as any, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { notificationId } = req.body;
    if (notificationId) {
      await db.Notifications.findByIdAndUpdate(notificationId, { read: true });
    } else {
      // Mark all read for this user
      const usersNotifs = await db.Notifications.find({ userId: req.user!.id });
      for (const n of usersNotifs) {
        await db.Notifications.findByIdAndUpdate(n.id, { read: true });
      }
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to clear notifications." });
  }
});

// --- INTEGRATING VITE DEVELOPMENT MIDDLEWARE OR STATIC SERVER ---

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[MindSphere Server] Listening successfully at http://localhost:${PORT}`);
  });
}

startServer();
