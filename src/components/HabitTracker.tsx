import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Check, Flame, Plus, Loader2, Sparkles, AlertCircle, TrendingUp, Calendar } from "lucide-react";

interface HabitTrackerProps {
  token: string | null;
}

interface Habit {
  id: string;
  name: string;
  streak: number;
  maxStreak: number;
  consistencyScore: number;
  history: { [date: string]: boolean };
}

export default function HabitTracker({ token }: HabitTrackerProps) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [newHabitName, setNewHabitName] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadHabits = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch("/api/habits", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to load your habit tracker.");
      const data = await res.json();
      setHabits(data);
    } catch (e: any) {
      setError(e.message || "An issue occurred pulling your habits.");
    } finally {
      setLoading(false);
    }
  };

  const createHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;

    try {
      setError("");
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: newHabitName })
      });

      if (!res.ok) throw new Error("Could not add habit.");
      const added = await res.json();
      setHabits((prev) => [...prev, added]);
      setNewHabitName("");
    } catch (e: any) {
      setError(e.message || "Failed to create new habit blueprint.");
    }
  };

  const toggleComplete = async (habitId: string, dateStr: string, currentStatus: boolean) => {
    try {
      setActionLoading(`${habitId}-${dateStr}`);
      setError("");
      const res = await fetch("/api/habits/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          habitId,
          date: dateStr,
          completed: !currentStatus
        })
      });

      if (!res.ok) throw new Error("Failed to update status.");
      const updated = await res.json();
      
      // Update local state smoothly
      setHabits((prev) =>
        prev.map((h) => (h.id === habitId ? { ...h, ...updated } : h))
      );
    } catch (e: any) {
      setError(e.message || "Network issue completing item.");
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    if (token) loadHabits();
  }, [token]);

  // Generate date strings for the last 7 days (including today)
  const getLast7Days = () => {
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const str = d.toISOString().split("T")[0];
      const dayName = d.toLocaleDateString("en-US", { weekday: "narrow" });
      const dayNum = d.getDate();
      dates.push({ str, dayName, dayNum });
    }
    return dates;
  };

  const last7Days = getLast7Days();
  const todayStr = new Date().toISOString().split("T")[0];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-400 space-y-3">
        <Loader2 className="w-6 h-6 animate-spin text-teal-400" />
        <p className="text-sm">Mapping personal routines...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="habit-tracker-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight font-display text-slate-200 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-teal-400" /> Routine Anchor Center
          </h2>
          <p className="text-sm text-slate-400">Consistency in atomic actions establishes mental shields against burnout.</p>
        </div>
        
        {/* Create Habit Form */}
        <form onSubmit={createHabit} className="flex gap-2 w-full sm:w-auto">
          <input
            type="text"
            placeholder="Add habit (e.g. Meditation)..."
            value={newHabitName}
            onChange={(e) => setNewHabitName(e.target.value)}
            className="flex-1 sm:w-64 px-3.5 py-2 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:border-teal-500 text-slate-200 placeholder:text-slate-500"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-bold font-display tracking-wide uppercase rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 transition text-slate-950 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {habits.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-800/80 space-y-3">
          <p className="text-slate-400 text-sm">No regular habit anchors mapped yet. Begin by adding your initial commitment above!</p>
          <p className="text-xs text-slate-500">Suggested default habits are customized with user persona signups.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {habits.map((habit) => {
            const todayCompleted = habit.history?.[todayStr] === true;
            
            return (
              <motion.div
                key={habit.id}
                layout
                className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-5"
                id={`habit-card-${habit.id}`}
              >
                {/* Habit info columns */}
                <div className="space-y-3 md:space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-slate-100 font-display text-base">{habit.name}</span>
                    {habit.streak > 0 && (
                      <div className="flex items-center space-x-0.5 px-2 py-0.5 rounded-full bg-orange-500/15 border border-orange-500/20 text-orange-400 text-[10px] font-bold">
                        <Flame className="w-3 h-3 text-orange-500 fill-orange-500" />
                        <span>{habit.streak} DAY STREAK</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                    <span className="flex items-center gap-1 select-none">
                      <TrendingUp className="w-3.5 h-3.5 text-teal-400" /> Consistency:{" "}
                      <strong className="text-teal-300">{habit.consistencyScore}%</strong>
                    </span>
                    <span className="text-slate-500">|</span>
                    <span className="select-none">Max streak record: <strong className="text-orange-300 font-mono">{habit.maxStreak || 0}</strong></span>
                  </div>
                </div>

                {/* 7 Days tracker columns */}
                <div className="flex items-center self-end md:self-auto gap-1">
                  <div className="flex items-center space-x-1.5 mr-3 select-none">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">7-Day Matrix:</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {last7Days.map(({ str, dayName, dayNum }) => {
                      const completed = habit.history?.[str] === true;
                      const isAction = actionLoading === `${habit.id}-${str}`;
                      const isToday = str === todayStr;

                      return (
                        <button
                          key={str}
                          disabled={!!actionLoading}
                          onClick={() => toggleComplete(habit.id, str, completed)}
                          className={`w-10 h-12 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer relative border ${
                            completed
                              ? "bg-teal-500/20 border-teal-500/35 text-teal-300 shadow-[0_0_10px_rgba(20,184,166,0.1)]"
                              : isToday
                              ? "bg-slate-950 border-slate-700 text-slate-300"
                              : "bg-slate-950/40 border-slate-800/80 text-slate-500 hover:border-slate-700"
                          }`}
                          title={`${habit.name}: ${completed ? "Completed" : "Incomplete"} on ${str}`}
                          id={`habit-matrix-day-${habit.id}-${str}`}
                        >
                          <span className="text-[9px] font-bold uppercase tracking-wider mb-0.5">{dayName}</span>
                          <span className="text-xs font-black font-mono">{dayNum}</span>
                          
                          {/* Checked indicator dot */}
                          {completed && (
                            <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-teal-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
