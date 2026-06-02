import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Activity, Sparkles, Smile, Flame, Moon, Compass, Battery, Droplet,
  Tv, Users, Bell, AlertTriangle, ShieldCheck, Heart, RotateCw, Mic, MicOff,
  Volume2, ExternalLink, RefreshCw, Trophy, BookOpen, Clock, Waves, ChevronRight, Loader2
} from "lucide-react";

interface MainDashboardProps {
  token: string | null;
  persona: "student" | "employee" | "senior";
  userObj: any;
  onSelectCrisis: () => void;
}

interface LogEntry {
  id: string;
  date: string;
  mood: number;
  stress: number;
  sleepHours: number;
  journalText: string;
  energyLevel?: number;
  waterIntake?: number;
  exerciseDuration?: number;
  screenTime?: number;
  socialInteractionLevel?: number;
}

interface PredictionData {
  currentBurnoutRisk: "Green" | "Yellow" | "Red";
  futureBurnoutRisk: "Green" | "Yellow" | "Red";
  contributingFactors: string[];
  recoverySuggestions: string[];
}

export default function MainDashboard({ token, persona, userObj, onSelectCrisis }: MainDashboardProps) {
  // Check-In Form States
  const [mood, setMood] = useState<number>(7);
  const [stress, setStress] = useState<number>(4);
  const [sleepHours, setSleepHours] = useState<string>("7");
  const [journalText, setJournalText] = useState("");
  const [energyLevel, setEnergyLevel] = useState<number>(6);
  const [waterIntake, setWaterIntake] = useState<string>("1500");
  const [exerciseDuration, setExerciseDuration] = useState<string>("20");
  const [screenTime, setScreenTime] = useState<string>("4");
  const [socialLevel, setSocialLevel] = useState<number>(5);
  
  // Custom metrics flags
  const [showOptionalMetrics, setShowOptionalMetrics] = useState(false);

  // Applet Telemetry & Database States
  const [history, setHistory] = useState<LogEntry[]>([]);
  const [prediction, setPrediction] = useState<PredictionData | null>(null);
  const [notificationList, setNotificationList] = useState<any[]>([]);
  const [gamification, setGamification] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Speech Recognition API States
  const [isRecording, setIsRecording] = useState(false);
  const [recognitionInstance, setRecognitionInstance] = useState<any>(null);

  // Load essential dashboard intelligence layers
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");
      
      const headers = { Authorization: `Bearer ${token}` };

      // Load checkpoint logs
      const logsRes = await fetch("/api/wellness/history", { headers });
      const logsData = await logsRes.json();
      setHistory(logsData.logs || []);

      // Load dynamic burnout predictions
      const predictionRes = await fetch("/api/burnout/prediction", { headers });
      const predictionData = await predictionRes.json();
      setPrediction(predictionData);

      // Load notification indices
      const notifsRes = await fetch("/api/notifications", { headers });
      const notifsData = await notifsRes.json();
      setNotificationList(notifsData || []);

      // Load gamification levels
      const levelRes = await fetch("/api/gamification/status", { headers });
      const levelData = await levelRes.json();
      setGamification(levelData);

    } catch (e: any) {
      setError("Failed to consolidate dashboard indexes. Refresh workspace.");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
      setSuccessMsg("");

      // Emergency validation
      const crisisTriggers = ["hopeless", "give up", "die", "suicide", "cancel myself", "can't handle", "cannot handle", "end it"];
      const lowerJournal = journalText.toLowerCase();
      if (crisisTriggers.some(trigger => lowerJournal.includes(trigger))) {
        onSelectCrisis();
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/wellness/checkin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          mood,
          stress,
          sleepHours: parseFloat(sleepHours) || 0,
          journalText,
          energyLevel,
          waterIntake: parseFloat(waterIntake) || undefined,
          exerciseDuration: parseFloat(exerciseDuration) || undefined,
          screenTime: parseFloat(screenTime) || undefined,
          socialInteractionLevel: socialLevel,
          date: new Date().toISOString().split("T")[0] // today
        })
      });

      if (!res.ok) throw new Error("Wellness log registration timed out.");
      
      setSuccessMsg("Check-in logged! AI analyzed your trends and updated metrics.");
      setJournalText("");
      
      // Reload lists instantly
      await fetchDashboardData();
    } catch (e: any) {
      setError(e.message || "Failed checklist submission.");
    } finally {
      setSubmitting(false);
      setTimeout(() => setSuccessMsg(""), 6000);
    }
  };

  const clearNotifications = async () => {
    try {
      await fetch("/api/notifications/read", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotificationList([]);
    } catch (e) {
      // ignore
    }
  };

  // Instantiating Voice Speech recognition helpers
  useEffect(() => {
    if (token) {
      fetchDashboardData();
    }

    // Capture browser speech API
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event: any) => {
        let interimTranscript = "";
        let finalTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript) {
          setJournalText((prev) => prev + " " + finalTranscript);
        }
      };

      recognition.onerror = () => {
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      setRecognitionInstance(recognition);
    }
  }, [token]);

  const toggleRecording = () => {
    if (!recognitionInstance) {
      alert("Web Speech API has iframe frame limitations or is un-supported on this browser core. Please type manually!");
      return;
    }

    if (isRecording) {
      recognitionInstance.stop();
      setIsRecording(false);
    } else {
      try {
        recognitionInstance.start();
        setIsRecording(true);
      } catch (e) {
        // error
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-slate-400 space-y-3">
        <RotateCw className="w-8 h-8 animate-spin text-indigo-400" />
        <p className="text-sm">Synthesizing personal MindSphere elements...</p>
      </div>
    );
  }

  // Derived wellness dashboard stats
  const last7Logs = history.slice(-7);
  const avgMood = last7Logs.length > 0 ? (last7Logs.reduce((acc, curr) => acc + curr.mood,0) / last7Logs.length).toFixed(1) : "0.0";
  const avgStress = last7Logs.length > 0 ? (last7Logs.reduce((acc, curr) => acc + curr.stress,0) / last7Logs.length).toFixed(1) : "0.0";
  const avgSleepHours = last7Logs.length > 0 ? (last7Logs.reduce((acc, curr) => acc + curr.sleepHours,0) / last7Logs.length).toFixed(1) : "0.0";

  // Score Calculations
  const calculatedWellnessIndex = Math.round(parseFloat(avgMood) * 10) || 70;
  const calculatedResilienceScore = Math.round(100 - (parseFloat(avgStress) * 10)) || 65;

  return (
    <div className="space-y-6" id="dashboard-core-view">
      {/* Upper Navigation Widget: Streaks & Levels */}
      {gamification && (
        <div className="p-4 rounded-2xl bg-slate-900/30 border border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-4 select-none">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-black font-display text-xl">
              Lvl {gamification.level}
            </div>
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-205 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" /> Progression: {gamification.experience} XP
              </div>
              <div className="w-48 sm:w-60 h-2 bg-slate-950 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-teal-500"
                  style={{ width: `${(gamification.experience % 1000) / 10}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center space-x-1.5 text-xs font-bold text-orange-400 px-3.5 py-1.5 bg-orange-500/10 border border-orange-500/15 rounded-xl">
              <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
              <span>{gamification.streak} DAY CHECK-IN STREAK</span>
            </div>
            
            {/* Crisis Fast Alert Button */}
            <button
              onClick={onSelectCrisis}
              className="px-3.5 py-1.5 text-xs font-bold font-display rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 flex items-center gap-1 cursor-pointer transition animate-pulse"
            >
              <AlertTriangle className="w-3.5 h-3.5" /> Crisis Guidances
            </button>
          </div>
        </div>
      )}

      {/* Main Grid: Check-In & Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (8 cols): Daily Check-in and Visualizations */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Check-In Card Module */}
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-5">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-bold font-display text-slate-100">Daily Wellness Check-In</h3>
                <p className="text-xs text-slate-400">Keep it lightweight. Logging takes under 45 seconds.</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/25 text-[10px] font-bold text-indigo-300 tracking-widest uppercase select-none">
                {persona} mode active
              </span>
            </div>

            {error && (
              <div className="p-3.5 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/15 rounded-xl">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/15 rounded-xl">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleCheckInSubmit} className="space-y-5">
              
              {/* Sliders Area */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-850 space-y-2.5">
                  <div className="flex justify-between text-xs font-bold text-slate-350">
                    <span className="flex items-center gap-1 select-none">😊 Mood Level</span>
                    <span className="text-indigo-400 font-mono text-sm">{mood}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={mood}
                    onChange={(e) => setMood(parseInt(e.target.value))}
                    className="w-full accent-indigo-500 bg-slate-900 h-1.5 rounded cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 select-none">
                    <span>Exhausted</span>
                    <span>Stable</span>
                    <span>Vibrant</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-850 space-y-2.5">
                  <div className="flex justify-between text-xs font-bold text-slate-350">
                    <span className="flex items-center gap-1 select-none">🌪️ Stress Level</span>
                    <span className="text-rose-400 font-mono text-sm">{stress}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={stress}
                    onChange={(e) => setStress(parseInt(e.target.value))}
                    className="w-full accent-rose-500 bg-slate-900 h-1.5 rounded cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 select-none">
                    <span>Zen / Calm</span>
                    <span>Moderate</span>
                    <span>Overwhelmed</span>
                  </div>
                </div>
              </div>

              {/* Core numbers */}
              <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-850 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-350 flex items-center gap-1 select-none">
                    <Moon className="w-4 h-4 text-blue-400" /> Sleep Duration (Hours)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="20"
                    placeholder="e.g. 7.5"
                    value={sleepHours}
                    onChange={(e) => setSleepHours(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-800 rounded-lg text-slate-205 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-350 select-none">Optional metrics</label>
                  <button
                    type="button"
                    onClick={() => setShowOptionalMetrics(!showOptionalMetrics)}
                    className="w-full text-center py-2 text-xs font-semibold rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-300 transition cursor-pointer"
                  >
                    {showOptionalMetrics ? "Hide custom fields ✕" : "Add custom fields (Water, screen-time...) ＋"}
                  </button>
                </div>
              </div>

              {/* Optional metrics details */}
              <AnimatePresence>
                {showOptionalMetrics && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden space-y-4"
                  >
                    <div className="p-4 rounded-xl bg-slate-950/20 border border-slate-850/80 grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                          <Battery className="w-3.5 h-3.5 text-emerald-400" /> Energy (1-10)
                        </label>
                        <select
                          value={energyLevel}
                          onChange={(e) => setEnergyLevel(parseInt(e.target.value))}
                          className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded-lg text-slate-300"
                        >
                          {[1,2,3,4,5,6,7,8,9,10].map(val => (
                            <option key={val} value={val}>{val}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                          <Droplet className="w-3.5 h-3.5 text-blue-400" /> Water (ml)
                        </label>
                        <input
                          type="number"
                          placeholder="e.g. 2000"
                          value={waterIntake}
                          onChange={(e) => setWaterIntake(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                          <Tv className="w-3.5 h-3.5 text-rose-400" /> Screen (Hrs)
                        </label>
                        <input
                          type="number"
                          placeholder="e.g. 5"
                          value={screenTime}
                          onChange={(e) => setScreenTime(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-teal-400" /> Social (1-10)
                        </label>
                        <select
                          value={socialLevel}
                          onChange={(e) => setSocialLevel(parseInt(e.target.value))}
                          className="w-full px-2 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded-lg text-slate-300"
                        >
                          {[1,2,3,4,5,6,7,8,9,10].map(val => (
                            <option key={val} value={val}>{val}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Speech-to-Text smart journaling box */}
              <div className="space-y-1.5 relative">
                <div className="flex justify-between items-center text-xs font-bold text-slate-300">
                  <label className="flex items-center gap-1 select-none">
                    <BookOpen className="w-4 h-4 text-indigo-400" /> Journal Entry (Triggers AI Sentiment extract)
                  </label>
                  <button
                    type="button"
                    onClick={toggleRecording}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition font-display font-semibold select-none cursor-pointer ${
                      isRecording
                        ? "bg-rose-500/20 text-rose-300 border-rose-500/30 animate-pulse"
                        : "bg-slate-950 hover:bg-slate-900 text-slate-300 border-slate-800"
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5 text-teal-400" />
                    <span>{isRecording ? "Listening... (Click Stop)" : "Voice dictation"}</span>
                  </button>
                </div>

                <div className="relative">
                  <textarea
                    placeholder="Record how your physical schedule, exam, or professional overtime workloads impacted your focus or anxiety today... We keep entries secure."
                    value={journalText}
                    onChange={(e) => setJournalText(e.target.value)}
                    className="w-full h-24 px-3.5 py-2 text-sm bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 resize-none font-sans"
                  />
                  
                  {isRecording && (
                    <div className="absolute inset-0 bg-slate-950/80 rounded-xl flex items-center justify-center space-x-3 text-sm text-teal-400 select-none border border-teal-500/20">
                      <Volume2 className="w-5 h-5 animate-bounce" />
                      <span className="font-display font-medium">Dictating journal with Web Speech API... speak clearly.</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit triggers */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 font-display font-bold text-sm tracking-wide uppercase text-slate-100 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 transition-all shadow-[0_4px_20px_rgba(99,102,241,0.15)]"
              >
                {submitting ? (
                  <Loader2 className="w-5 h-5 animate-spin text-slate-200" />
                ) : (
                  <>
                    <ShieldCheck className="w-4.5 h-4.5" /> Commit Today's Log & Analyze
                  </>
                )}
              </button>
            </form>
          </div>

          {/* High-Contrast Dynamic SVG Analytics Charts */}
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold font-display text-slate-100 flex items-center gap-1.5 select-none">
                  <Activity className="w-5 h-5 text-teal-400" /> Wellbeing Indexes Over Time
                </h3>
                <p className="text-xs text-slate-400">Weekly logs tracking Mood timelines, Sleep lines, & Stress patterns.</p>
              </div>
            </div>

            {last7Logs.length === 0 ? (
              <div className="py-20 text-center rounded-xl bg-slate-950/30 border border-dashed border-slate-800 text-slate-400 select-none">
                Submit check-ins to map responsive linear visual charts automatically!
              </div>
            ) : (
              <div className="space-y-6">
                {/* SVG Live Mood Dashboard Chart */}
                <div className="space-y-2">
                  <span className="text-[10px] font-black tracking-widest text-slate-500 uppercase select-none">😊 MOOD PATTERN TREND</span>
                  <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-850">
                    {/* SVG Curve */}
                    <svg viewBox="0 0 500 120" className="w-full overflow-visible">
                      <defs>
                        <gradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3"/>
                          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0"/>
                        </gradient>
                      </defs>
                      {/* Grid guidelines */}
                      <line x1="0" y1="20" x2="500" y2="20" stroke="#1e293b" strokeDasharray="3,3" />
                      <line x1="0" y1="60" x2="500" y2="60" stroke="#1e293b" strokeDasharray="3,3" />
                      <line x1="0" y1="100" x2="500" y2="100" stroke="#1e293b" strokeDasharray="3,3" />
                      
                      {/* Plotting points & path line */}
                      {(() => {
                        const widthStep = 500 / Math.max(last7Logs.length - 1, 1);
                        const points = last7Logs.map((log, index) => {
                          const x = index * widthStep;
                          // Invert scaling: 10 mood maps to height 20 (high), 1 mood maps to height 100 (low)
                          const y = 100 - ((log.mood - 1) * 8.8);
                          return { x, y, log };
                        });

                        const pathD = points.length > 1
                          ? `M ${points.map(p => `${p.x},${p.y}`).join(" L ")}`
                          : `M 0,${100 - ((last7Logs[0].mood - 1) * 8.8)} L 500,${100 - ((last7Logs[0].mood - 1) * 8.8)}`;

                        const areaD = points.length > 1
                          ? `${pathD} L ${points[points.length - 1].x},110 L 0,110 Z`
                          : `M 0,${100 - ((last7Logs[0].mood - 1) * 8.8)} L 500,${100 - ((last7Logs[0].mood - 1) * 8.8)} L 500,110 L 0,110 Z`;

                        return (
                          <>
                            {/* Gradient Fill */}
                            <path d={areaD} fill="url(#moodGrad)" />
                            
                            {/* Path outline */}
                            <path d={pathD} fill="none" stroke="#6366f1" strokeWidth="2.5" />
                            
                            {/* Points overlay */}
                            {points.map((p, idx) => (
                              <g key={p.log.id}>
                                <circle cx={p.x} cy={p.y} r="4" className="fill-slate-900 stroke-indigo-400 stroke-[2] cursor-pointer hover:r-5 transition-all text-xs" />
                                <text x={p.x} y={p.y - 8} textAnchor="middle" className="text-[10px] font-bold font-mono fill-indigo-300">
                                  {p.log.mood}
                                </text>
                                <text x={p.x} y="118" textAnchor="middle" className="text-[9px] font-semibold fill-slate-500">
                                  {p.log.date.substring(5)}
                                </text>
                              </g>
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                </div>

                {/* SVG Stress Levels Bar representation */}
                <div className="space-y-2">
                  <span className="text-[10px] font-black tracking-widest text-slate-500 uppercase select-none">🌪️ STRESS BAR TIMELINE</span>
                  <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-850">
                    <svg viewBox="0 0 500 110" className="w-full overflow-visible">
                      {last7Logs.map((log, index) => {
                        const widthStep = 500 / last7Logs.length;
                        const barWidth = Math.min(25, widthStep * 0.4);
                        const x = (index * widthStep) + (widthStep / 2) - (barWidth / 2);
                        // Scale height: 10 stress maps to 80px high
                        const barHeight = (log.stress / 10) * 80;
                        const y = 90 - barHeight;

                        return (
                          <g key={log.id}>
                            {/* Background pillar */}
                            <rect x={x} y="10" width={barWidth} height="80" rx="3" fill="#1e293b" opacity="0.3" />
                            
                            {/* Active stress bar indicator */}
                            <rect
                              x={x} y={y}
                              width={barWidth}
                              height={barHeight}
                              rx="3"
                              className={log.stress > 7 ? "fill-rose-500" : log.stress > 4 ? "fill-amber-500" : "fill-emerald-400"}
                            />
                            
                            <text x={x + barWidth/2} y={y - 5} textAnchor="middle" className="text-[9px] font-black font-mono fill-slate-300">
                              {log.stress}
                            </text>
                            
                            <text x={x + barWidth/2} y="102" textAnchor="middle" className="text-[9px] font-semibold fill-slate-500 select-none">
                              {log.date.substring(8)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (4 cols): AI Insight Feed & Predictive Burnout Meter */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Circular Burnout Risk Meter */}
          {prediction && (
            <div className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-5 text-slate-201 select-none">
              <div className="space-y-1">
                <h4 className="font-semibold text-slate-200 text-sm font-display flex items-center gap-1.5">
                  <Waves className="text-indigo-400 w-4 h-4 animate-pulse" /> Burnout Predictor Gauge
                </h4>
                <p className="text-[11px] text-slate-500">Gemini-powered evaluation model matching consistent habits</p>
              </div>

              {/* Large circular gauge layout */}
              <div className="flex flex-col items-center justify-center p-3.5 bg-slate-950/40 border border-slate-850 rounded-xl">
                <div className="relative w-32 h-32 flex items-center justify-center">
                  <svg width="100%" height="100%" viewBox="0 0 100 100" className="rotate-[-90deg]">
                    <circle cx="50" cy="50" r="42" fill="transparent" stroke="#1e293b" strokeWidth="8" />
                    <circle
                      cx="50" cy="50" r="42"
                      fill="transparent"
                      stroke={prediction.currentBurnoutRisk === "Red" ? "#f43f5e" : prediction.currentBurnoutRisk === "Yellow" ? "#f59e0b" : "#10b981"}
                      strokeWidth="8"
                      strokeDasharray="263.8"
                      strokeDashoffset={prediction.currentBurnoutRisk === "Red" ? "65" : prediction.currentBurnoutRisk === "Yellow" ? "140" : "210"}
                      strokeLinecap="round"
                    />
                  </svg>
                  
                  <div className="absolute flex flex-col items-center">
                    <span className="text-[9px] uppercase tracking-widest text-slate-400 font-bold font-sans">Burnout risk</span>
                    <span className={`text-xl font-black tracking-tight font-display ${
                      prediction.currentBurnoutRisk === "Red" ? "text-rose-400" : prediction.currentBurnoutRisk === "Yellow" ? "text-amber-400" : "text-emerald-400"
                    }`}>
                      {prediction.currentBurnoutRisk}
                    </span>
                  </div>
                </div>

                {/* Factors checklist */}
                <div className="w-full mt-4 space-y-2 text-left">
                  <span className="text-[9px] tracking-widest uppercase font-black text-slate-500 block">Contributing Variables:</span>
                  <div className="space-y-1.5">
                    {prediction.contributingFactors.map((factor, idx) => (
                      <div key={idx} className="flex items-start text-xs text-slate-350 space-x-1.5">
                        <span className="text-indigo-400 mt-1 flex-shrink-0">•</span>
                        <p className="leading-tight font-sans">{factor}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Healing recommendations */}
                <div className="w-full mt-4 pt-4 border-t border-slate-800/60 text-left space-y-2">
                  <span className="text-[9px] tracking-widest uppercase font-black text-rose-300 block">AI Intervention Plan:</span>
                  <div className="space-y-2">
                    {prediction.recoverySuggestions.map((sug, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-indigo-500/5 border border-indigo-500/10 text-[11px] leading-relaxed text-slate-300 flex items-start space-x-1.5">
                        <ChevronRight className="w-3.5 h-3.5 mt-0.5 text-teal-400 flex-shrink-0" />
                        <span>{sug}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Grid scorecard indices representing mental capabilities */}
          <div className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-4 text-slate-201">
            <h4 className="font-semibold text-slate-200 text-xs tracking-wider uppercase select-none">Wellness Scores</h4>
            
            <div className="space-y-3 select-none">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-400 leading-none">
                  <span>Mental Health</span>
                  <span className="text-teal-300 font-mono text-xs">{calculatedWellnessIndex}%</span>
                </div>
                <div className="h-2 bg-slate-950 rounded-full overflow-hidden">
                  <div className="h-full bg-teal-400 rounded-full" style={{ width: `${calculatedWellnessIndex}%` }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-400 leading-none">
                  <span>Stress Control</span>
                  <span className="text-indigo-300 font-mono text-xs">{calculatedResilienceScore}%</span>
                </div>
                <div className="h-2 bg-slate-950 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${calculatedResilienceScore}%` }} />
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
