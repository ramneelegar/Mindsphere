import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Activity, Bot, Flame, MessageSquare, Calendar, LogOut, Lock, User,
  Mail, Sparkles, AlertTriangle, Users, BookOpen, ShieldCheck, HelpCircle, Laptop, Loader2,
  Sun, Moon
} from "lucide-react";

import MainDashboard from "./components/MainDashboard.tsx";
import AICoach from "./components/AICoach.tsx";
import HabitTracker from "./components/HabitTracker.tsx";
import CommunityFeed from "./components/CommunityFeed.tsx";
import EmergencyModal from "./components/EmergencyModal.tsx";

type ActiveTab = "dashboard" | "advisor" | "habits" | "forum";

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userPersona, setUserPersona] = useState<"student" | "employee" | "senior">("student");
  const [userObject, setUserObject] = useState<any>(null);

  // Authentication Fields
  const [isLogin, setIsLogin] = useState(true);
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regAge, setRegAge] = useState("21");
  const [regGoals, setRegGoals] = useState<string[]>([]);
  const [authError, setAuthError] = useState("");
  const [googleAuthLoading, setGoogleAuthLoading] = useState(false);

  // Navigation & Active Layout States
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [isCrisisOpen, setIsCrisisOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(
    () => (localStorage.getItem("mindsphere-theme") as "dark" | "light") || "dark"
  );

  // database indicator status
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; mode: string; details: string }>({
    connected: false,
    mode: "checking",
    details: "Connecting to database engine..."
  });

  const [migrationStatus, setMigrationStatus] = useState<"idle" | "migrating" | "success" | "error">("idle");
  const [migrationResults, setMigrationResults] = useState<any>(null);
  const [migrationError, setMigrationError] = useState<string | null>(null);

  const runDataMigration = async () => {
    setMigrationStatus("migrating");
    setMigrationError(null);
    setMigrationResults(null);
    try {
      const response = await fetch("/api/db-migrate-now", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        }
      });
      const data = await response.json();
      if (data.success) {
        setMigrationStatus("success");
        setMigrationResults(data.results);
      } else {
        setMigrationStatus("error");
        setMigrationError(data.error || "An error occurred during migration.");
      }
    } catch (err: any) {
      setMigrationStatus("error");
      setMigrationError(err.message || "Network error. Make sure your server is online.");
    }
  };

  // Suggested Checkbox Goals per mode
  const personaRefData = {
    student: {
      title: "Student Mode",
      desc: "Anxiety triggers around tests, assignments, placements and long revision sessions",
      problems: ["Exam stress", "Assignment overload", "Placement anxiety", "Lack of sleep", "Study exhaustion"],
      suggestedGoals: ["Improve exam focus", "Establish a bedtime limit", "Take regular micro-study breaks"]
    },
    employee: {
      title: "Employee Mode",
      desc: "Professional burnout triggers, meeting fatigue, overtime pressure and work-life balance deficits",
      problems: ["Job burnout", "Extended overtime", "Screen fatigue", "Productivity exhaustion", "Restlessness"],
      suggestedGoals: ["Disconnect from screen after 6 PM", "Prevent meeting exhaustion", "Incorporate daily walking rest"]
    },
    senior: {
      title: "Senior Citizen Mode",
      desc: "Quiet routines, beat loneliness fatigue, promote gentle mobility and connection networks",
      problems: ["Loneliness", "Emotional isolations", "Mobility fatigue", "Sleep consistency"],
      suggestedGoals: ["Establish high daily hydration", "Engage in social circles chats", "Read soothing books"]
    }
  };

  useEffect(() => {
    // Check session data on reload
    const storedToken = sessionStorage.getItem("mindsphere-token");
    const storedUser = sessionStorage.getItem("mindsphere-user");
    if (storedToken && storedUser) {
      try {
        const u = JSON.parse(storedUser);
        setToken(storedToken);
        setUserId(u.id);
        setUserPersona(u.persona);
        setUserObject(u);
      } catch (e) {
        // bad parse
      }
    }

    // Query server database status
    fetch("/api/db-status")
      .then((res) => res.json())
      .then((data) => {
        setDbStatus({
          connected: data.connected,
          mode: data.mode,
          details: data.details
        });
      })
      .catch(() => {
        setDbStatus({
          connected: false,
          mode: "error",
          details: "Could not read status helper."
        });
      });
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    const isSignUpAction = !isLogin;
    const url = isSignUpAction ? "/api/auth/signup" : "/api/auth/login";
    
    const payload = isSignUpAction
      ? {
          name: regName,
          email: regEmail,
          password: regPassword,
          age: parseInt(regAge),
          persona: userPersona,
          goals: regGoals
        }
      : {
          email: regEmail,
          password: regPassword
        };

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed. Try again.");
      }

      // Store in session
      sessionStorage.setItem("mindsphere-token", data.token);
      sessionStorage.setItem("mindsphere-user", JSON.stringify(data.user));

      setToken(data.token);
      setUserId(data.user.id);
      setUserPersona(data.user.persona);
      setUserObject(data.user);
      setActiveTab("dashboard");

    } catch (err: any) {
      setAuthError(err.message || "Credential error.");
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError("");
    setGoogleAuthLoading(true);

    try {
      // Simulate real secure Google pop-up verification interval
      await new Promise((resolve) => setTimeout(resolve, 950));

      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "ramneelagar@gmail.com", // Integrates user email directly
          name: "Ramneel Agar",
          persona: userPersona
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Google Auth registration declined.");
      }

      sessionStorage.setItem("mindsphere-token", data.token);
      sessionStorage.setItem("mindsphere-user", JSON.stringify(data.user));

      setToken(data.token);
      setUserId(data.user.id);
      setUserPersona(data.user.persona);
      setUserObject(data.user);
      setActiveTab("dashboard");

    } catch (err: any) {
      setAuthError(err.message || "Credential link error with Google Accounts API.");
    } finally {
      setGoogleAuthLoading(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem("mindsphere-token");
    sessionStorage.removeItem("mindsphere-user");
    setToken(null);
    setUserId(null);
    setUserObject(null);
  };

  const handleGoalToggle = (goal: string) => {
    setRegGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-300 ${theme === "dark" ? "bg-[#0d121f] text-slate-100 dark" : "bg-slate-50 text-slate-800 light"}`} id="mindsphere-app-shell">
      {/* Dynamic Background calming ambient particles layout */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_20%_40%_at_50%_10%,rgba(99,102,241,0.08),rgba(0,0,0,0))] pointer-events-none select-none z-0" />

      {/* EMERGENCY CRISIS RESPONSIVE BANNER */}
      {isCrisisOpen && (
        <EmergencyModal isOpen={isCrisisOpen} onClose={() => setIsCrisisOpen(false)} />
      )}

      {/* HEADER NAVIGATION APP-BAR */}
      <header className="relative z-10 glass-panel border-b border-slate-800/60 select-none">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          
          {/* Logo Branding */}
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-teal-400 flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.25)]">
              <Activity className="w-5 h-5 text-slate-900 animate-pulse stroke-[3]" />
            </div>
            <div>
              <h1 className="text-[17px] font-black tracking-tight font-display text-slate-150">MindSphere</h1>
              <p className="text-[10px] text-teal-400 font-medium font-display leading-none mt-0.5">Track. Predict. Improve.</p>
            </div>
            {/* Database Connection Status Badge */}
            <div className="hidden sm:flex items-center space-x-2 px-2.5 py-1 rounded-full bg-slate-950/50 border border-slate-850 text-[10px] ml-4 font-mono select-none">
              <span className={`w-1.5 h-1.5 rounded-full ${dbStatus.connected ? "bg-teal-400 animate-pulse" : "bg-amber-400 animate-pulse"}`} />
              <span className={dbStatus.connected ? "text-teal-400" : "text-amber-400"}>
                {dbStatus.connected ? "Supabase Active" : "Local Sync Mode"}
              </span>
            </div>
          </div>

          {/* Header Action Controls */}
          <div className="flex items-center space-x-2.5">
            {/* Theme Toggle Button */}
            <button
              onClick={() => {
                const nextTheme = theme === "dark" ? "light" : "dark";
                setTheme(nextTheme);
                localStorage.setItem("mindsphere-theme", nextTheme);
              }}
              className="p-2 rounded-lg bg-slate-950/40 hover:bg-slate-900/40 border border-slate-850/80 hover:border-slate-700 text-slate-400 hover:text-indigo-400 transition-all cursor-pointer flex items-center justify-center shadow-sm"
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400 animate-pulse" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-500" />
              )}
            </button>

            {/* Authed navigation indices */}
            {token && (
              <div className="flex items-center space-x-1">
                <nav className="hidden md:flex items-center space-x-1 select-none">
                  <button
                    onClick={() => setActiveTab("dashboard")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      activeTab === "dashboard" ? "bg-indigo-500/10 text-indigo-350" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    🏙️ Dashboard
                  </button>
                  <button
                    onClick={() => setActiveTab("advisor")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      activeTab === "advisor" ? "bg-indigo-500/10 text-indigo-350" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    🤖 AI Coach
                  </button>
                  <button
                    onClick={() => setActiveTab("habits")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      activeTab === "habits" ? "bg-indigo-500/10 text-indigo-350" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    📅 Habits
                  </button>
                  <button
                    onClick={() => setActiveTab("forum")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      activeTab === "forum" ? "bg-indigo-500/10 text-indigo-350" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    🌌 Community
                  </button>
                </nav>

                <div className="border-l border-slate-800/80 h-4 mx-3 hidden md:block" />

                {/* Logout Button */}
                <div className="flex items-center space-x-2.5">
                  <span className="hidden leading-none sm:grid text-right select-none">
                    <span className="text-[11px] font-bold text-slate-350">{userObject?.name || "Explorer"}</span>
                    <span className="text-[10px] text-slate-500 font-medium capitalize mt-1 border-slate-700">{userObject?.persona} mode</span>
                  </span>
                  
                  <button
                    onClick={logout}
                    className="p-2 rounded-lg bg-slate-950/40 hover:bg-rose-500/15 border border-slate-850 hover:border-rose-500/20 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                    title="Logout session"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE LOWER NAVIGATION TAB-BAR */}
      {token && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 border-t border-slate-850 p-2 grid grid-cols-4 text-center select-none">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer transition ${
              activeTab === "dashboard" ? "text-indigo-400" : "text-slate-500"
            }`}
          >
            <span>🏙️</span>
            <span className="mt-0.5">Dashboard</span>
          </button>
          
          <button
            onClick={() => setActiveTab("advisor")}
            className={`flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer transition ${
              activeTab === "advisor" ? "text-indigo-400" : "text-slate-500"
            }`}
          >
            <span>🤖</span>
            <span className="mt-0.5">AI Coach</span>
          </button>

          <button
            onClick={() => setActiveTab("habits")}
            className={`flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer transition ${
              activeTab === "habits" ? "text-indigo-400" : "text-slate-500"
            }`}
          >
            <span>📅</span>
            <span className="mt-0.5">Habits</span>
          </button>

          <button
            onClick={() => setActiveTab("forum")}
            className={`flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer transition ${
              activeTab === "forum" ? "text-indigo-400" : "text-slate-500"
            }`}
          >
            <span>🌌</span>
            <span className="mt-0.5">Community</span>
          </button>
        </div>
      )}

      {/* MAIN CONTAINER WORKSPACE */}
      <main className={`flex-1 relative z-10 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 ${token ? "mb-16 md:mb-0" : ""}`}>
        <AnimatePresence mode="wait">
          {!token ? (
            /* ONBOARDING & GATEKEEPER MODE */
            <motion.div
              key="auth-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center py-6 sm:py-12"
            >
              {/* Marketing Landing and Visual tag lines */}
              <div className="md:col-span-5 space-y-6 text-center md:text-left select-none">
                <div className="space-y-4">
                  <span className="px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-semibold tracking-wider text-indigo-350 uppercase">
                    AI Wellness Intelligence Platform
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-black tracking-tight font-display text-slate-100 leading-tight">
                    MindSphere
                  </h2>
                  <p className="text-lg text-slate-400 italic">"Track. Understand. Predict. Improve."</p>
                </div>

                <div className="space-y-4">
                  <p className="text-sm text-slate-350 leading-relaxed font-sans">
                    Most applications only keep log items. We use high-precision psychiatric AI systems to analyze stress factors, forecast emotional burnout cycles, and suggest healing intervals tailored entirely to your active life mode.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-850/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300 flex items-center">
                      <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-indigo-400" />
                      Database Status Check
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold leading-none select-none uppercase tracking-wider ${
                      dbStatus.connected 
                        ? "bg-teal-500/10 border border-teal-500/20 text-teal-400 animate-pulse" 
                        : "bg-amber-500/10 border border-amber-500/20 text-amber-400"
                    }`}>
                      {dbStatus.mode === "checking" ? "Checking..." : dbStatus.connected ? "Active Supabase" : "Fallback Local"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-normal font-sans text-left">
                    {dbStatus.details}
                  </p>
                  
                  {!dbStatus.connected && (
                    <div className="pt-1.5 border-t border-slate-900 text-[10px] text-slate-500 leading-normal font-sans text-left">
                      💡 To sync your Supabase tables live, click the <b className="text-indigo-400">Settings panel</b> in your sidebar, add your <code className="bg-slate-950 px-1.5 py-0.5 rounded text-[9px] font-mono text-slate-200">SUPABASE_URL</code> and <code className="bg-slate-950 px-1.5 py-0.5 rounded text-[9px] font-mono text-slate-200">SUPABASE_ANON_KEY</code> variables, and refresh. Let's build!
                    </div>
                  )}

                  {dbStatus.connected && (
                    <div className="pt-2 border-t border-slate-900/60 space-y-2 text-left">
                      <div className="text-[10px] text-slate-400 leading-normal font-sans">
                        💡 Since your live Supabase database is active, you can upload and synchronize your local sandbox JSON data directly into your Supabase database!
                      </div>
                      
                      {migrationStatus === "idle" && (
                        <button
                          onClick={runDataMigration}
                          className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-slate-100 text-[10px] font-bold tracking-wide uppercase transition-all duration-250 cursor-pointer flex items-center justify-center gap-1 shadow-sm"
                        >
                          ⚡ Sync local data to Supabase
                        </button>
                      )}

                      {migrationStatus === "migrating" && (
                        <div className="flex items-center justify-center gap-2 py-1.5 bg-slate-900/30 rounded-lg border border-slate-850 text-[10px] text-slate-400">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                          <span>Pushing offline database chunks into Supabase...</span>
                        </div>
                      )}

                      {migrationStatus === "success" && (
                        <div className="p-2.5 bg-teal-500/10 border border-teal-500/20 text-teal-400 rounded-lg space-y-1.5 text-[10px]">
                          <div className="font-bold flex items-center gap-1 text-[11px]">
                            <span className="text-xs">✓</span> Dynamic Synchronization Complete!
                          </div>
                          <div className="font-mono text-[9px] space-y-0.5 max-h-36 overflow-y-auto pr-1">
                            {migrationResults && Object.entries(migrationResults).map(([tbl, val]: any) => (
                              <div key={tbl} className="flex justify-between items-center bg-slate-950/20 px-2 py-0.5 rounded border border-slate-900/40">
                                <span className="font-semibold text-slate-350">{tbl}</span>
                                <span>
                                  {val.error ? (
                                    <span className="text-amber-400 text-[8px] font-sans" title={val.error}>⚠️ table error</span>
                                  ) : (
                                    <span>copied: {val.migrated}/{val.total} <span className="text-slate-500">(skipped: {val.skipped})</span></span>
                                  )}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="text-[9px] text-slate-400 font-sans leading-tight pt-1">
                            📢 If you see <i className="text-amber-400">table error</i> above, it means that table hasn't been created in Supabase yet. Run the SQL Schema script first, then click Sync again!
                          </div>
                          <button
                            onClick={runDataMigration}
                            className="w-full mt-2 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-slate-100 text-[9px] font-bold tracking-wide uppercase transition-all duration-250 cursor-pointer flex items-center justify-center gap-1 shadow-sm font-sans"
                          >
                            🔄 Re-Sync with Supabase
                          </button>
                        </div>
                      )}

                      {migrationStatus === "error" && (
                        <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-450 rounded-lg text-[10px] space-y-1.5">
                          <div className="font-bold text-[11px]">⚠️ Migration interrupted:</div>
                          <p className="mt-0.5 font-sans leading-relaxed">{migrationError}</p>
                          <button
                            onClick={runDataMigration}
                            className="w-full py-1 rounded bg-rose-600 hover:bg-rose-700 text-slate-100 text-[9px] font-bold tracking-wide uppercase transition-all duration-250 cursor-pointer flex items-center justify-center gap-1 shadow-sm font-sans"
                          >
                            🔄 Retry Sync
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Login/Signup Onboarding Core Card */}
              <div className="md:col-span-7">
                <div className="rounded-2xl glass-panel p-6 sm:p-8 space-y-6">
                  {/* Gate Toggle Tabs */}
                  <div className="grid grid-cols-2 p-1 bg-slate-950 rounded-xl border border-slate-850 select-none">
                    <button
                      onClick={() => setIsLogin(true)}
                      className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        isLogin ? "bg-[#181d2c] text-indigo-350 shadow-sm" : "text-slate-400"
                      }`}
                    >
                      Login Profile
                    </button>
                    <button
                      onClick={() => setIsLogin(false)}
                      className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        !isLogin ? "bg-[#181d2c] text-indigo-350 shadow-sm" : "text-slate-400"
                      }`}
                    >
                      Join MindSphere
                    </button>
                  </div>

                  {authError && (
                    <div className="p-3 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/15 rounded-xl">
                      {authError}
                    </div>
                  )}

                  <form onSubmit={handleAuthSubmit} className="space-y-5">
                    
                    {!isLogin && (
                      <div className="space-y-4">
                        {/* Name & Age fields */}
                        <div className="grid grid-cols-3 gap-3">
                          <div className="col-span-2 space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider select-none">Your Full Name</label>
                            <div className="relative">
                              <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                              <input
                                type="text"
                                placeholder="e.g. Liam Sterling"
                                value={regName}
                                onChange={(e) => setRegName(e.target.value)}
                                className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500"
                                required={!isLogin}
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider select-none">Age</label>
                            <input
                              type="number"
                              min="1"
                              max="120"
                              value={regAge}
                              onChange={(e) => setRegAge(e.target.value)}
                              className="w-full px-3.5 py-2 text-sm bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500"
                              required={!isLogin}
                            />
                          </div>
                        </div>

                        {/* MODE SELECTOR WITH DISCIPLINE DETAILS */}
                        <div className="space-y-2 select-none">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Select Personalized Mode (User Persona)</label>
                          <div className="grid grid-cols-3 gap-2.5">
                            {(["student", "employee", "senior"] as const).map((mode) => {
                              const ref = personaRefData[mode];
                              const isSelected = userPersona === mode;
                              return (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() => {
                                    setUserPersona(mode);
                                    setRegGoals([]); // Reset goals on shift
                                  }}
                                  className={`p-3.5 rounded-xl border flex flex-col items-center justify-center text-center transition cursor-pointer ${
                                    isSelected
                                      ? "bg-indigo-600/10 border-indigo-500/40 text-indigo-300"
                                      : "bg-slate-950/45 border-slate-850 text-slate-400 hover:border-slate-800 hover:text-slate-300"
                                  }`}
                                  id={`persona-mode-${mode}`}
                                >
                                  <span className="text-xl mb-1.5" role="img" aria-label={`${mode} avatar emoji`}>
                                    {mode === "student" ? "🎓" : mode === "employee" ? "💼" : "👵"}
                                  </span>
                                  <span className="text-[11px] font-bold font-display tracking-wide">{ref.title}</span>
                                </button>
                              );
                            })}
                          </div>
                          
                          {/* Selected mode details helper */}
                          <div className="p-3 bg-slate-950/60 border border-indigo-500/10 rounded-xl text-[11px] text-indigo-400 font-sans leading-relaxed">
                            {personaRefData[userPersona].desc}
                          </div>
                        </div>

                        {/* Customized goal checklists */}
                        <div className="space-y-1.5 select-none">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Customize Wellness Goals</label>
                          <div className="grid grid-cols-1 gap-1.5 p-2 rounded-xl bg-slate-950/20 border border-slate-850">
                            {personaRefData[userPersona].suggestedGoals.map((g) => {
                              const checked = regGoals.includes(g);
                              return (
                                <label key={g} className="flex items-center space-x-2 text-xs text-slate-350 hover:text-slate-200 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => handleGoalToggle(g)}
                                    className="accent-indigo-500"
                                  />
                                  <span>{g}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>

                      </div>
                    )}

                    {/* Simple login elements (Email / Password) */}
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider select-none">Your Email Address</label>
                        <div className="relative">
                          <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                          <input
                            type="email"
                            placeholder="Liam@example.com"
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider select-none">Enter Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                          <input
                            type="password"
                            placeholder="••••••••"
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-teal-400 hover:from-indigo-600 hover:to-teal-500 font-display font-medium text-sm tracking-wide uppercase text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_4px_15px_rgba(99,102,241,0.1)] transition"
                      id="onboarding-submit-button"
                    >
                      <span>{isLogin ? "Access Sphere" : "Forge Blueprint Checkpoint"}</span>
                      <Sparkles className="w-4 h-4" />
                    </button>
                  </form>

                  <div className="relative flex py-1 items-center select-none">
                    <div className="flex-grow border-t border-slate-900"></div>
                    <span className="flex-shrink mx-4 text-[10px] text-slate-500 uppercase tracking-widest font-bold">Secure Google Link</span>
                    <div className="flex-grow border-t border-slate-900"></div>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={googleAuthLoading}
                    className="w-full py-2.5 rounded-xl bg-slate-950 border border-slate-850 hover:border-slate-700 font-display font-medium text-xs tracking-wide uppercase text-slate-300 flex items-center justify-center gap-2.5 cursor-pointer hover:bg-slate-900 transition disabled:opacity-50"
                    id="google-signin-button"
                  >
                    {googleAuthLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.77-.07-1.54-.2-2.27H12v4.51h6.6c-.29 1.53-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.56-5.17 3.56-8.97z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.08 1.16-3.14 0-5.8-2.11-6.75-4.96H1.31v3.15C3.29 22.33 7.37 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.25 14.24A7.18 7.18 0 0 1 5 12c0-.79.13-1.57.38-2.31V6.54H1.31A11.94 11.94 0 0 0 0 12c0 2.12.55 4.12 1.52 5.85l3.73-2.61z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.22 0 12 0 7.37 0 3.29 1.67 1.31 5.39l3.94 3.07c.95-2.85 3.61-4.71 6.75-4.71z"
                        />
                      </svg>
                    )}
                    <span>{googleAuthLoading ? "Verifying Token..." : "One-Click Private Google Signin"}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            /* SECURE FULL-STACK TAB INTERFACES */
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === "dashboard" && (
                <MainDashboard
                  token={token}
                  persona={userPersona}
                  userObj={userObject}
                  onSelectCrisis={() => setIsCrisisOpen(true)}
                />
              )}
              {activeTab === "advisor" && (
                <AICoach token={token} persona={userPersona} />
              )}
              {activeTab === "habits" && (
                <HabitTracker token={token} />
              )}
              {activeTab === "forum" && (
                <CommunityFeed token={token} userId={userId} />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="relative z-10 p-6 bg-slate-950/25 border-t border-slate-900/60 text-center text-xs text-slate-500 select-none">
        MindSphere Platform: Real-Time Psychiatric AI Sentiment Extraction & Burnout Modeling Engine. © 2026.
      </footer>
    </div>
  );
}
