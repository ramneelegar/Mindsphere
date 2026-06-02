import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { BarChart2, Users, Heart, UsersRound, Terminal, RotateCw } from "lucide-react";

interface AdminMetricsProps {
  token: string | null;
}

interface AnalyticsData {
  totalRegisteredUsers: number;
  averageWellnessIndex: number;
  personaDistribution: {
    students: number;
    employees: number;
    seniors: number;
  };
  communityEngagementCount: number;
  currentPlatformStabilityStatus: string;
}

export default function AdminMetrics({ token }: AdminMetricsProps) {
  const [metrics, setMetrics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMetrics = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch("/api/admin/metrics", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error("Failed to load admin intelligence index.");
      }
      const data = await response.json();
      setMetrics(data);
    } catch (e: any) {
      setError(e.message || "Credential validation failed or compile error.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadMetrics();
    }
  }, [token]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-400 space-y-3">
        <RotateCw className="w-6 h-6 animate-spin text-indigo-400" />
        <p className="text-sm">Synthesizing admin telemetry...</p>
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 text-center text-rose-400 text-sm">
        {error || "Telemetry indexing offline."}
      </div>
    );
  }

  const { students, employees, seniors } = metrics.personaDistribution;
  const total = (students + employees + seniors) || 1;
  const studentPct = Math.round((students / total) * 100);
  const employeePct = Math.round((employees / total) * 100);
  const seniorPct = Math.round((seniors / total) * 100);

  return (
    <div className="space-y-6" id="admin-telemetry-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black tracking-tight font-display text-slate-200">System Telemetry & Ratios</h2>
          <p className="text-sm text-slate-400">Secure real-time metrics across registered cohorts and anonymous engagements</p>
        </div>
        <button
          onClick={loadMetrics}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-indigo-500/10 border border-indigo-500/25 hover:bg-indigo-500/20 text-indigo-300 transition-all cursor-pointer self-start sm:self-auto"
        >
          <RotateCw className="w-3.5 h-3.5" /> Reload Stats
        </button>
      </div>

      {/* Grid of Key Performance Indexes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-2">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Registered Base</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black font-display text-slate-100">{metrics.totalRegisteredUsers}</span>
            <span className="text-xs text-lime-400 font-medium font-sans">+100% active</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-2">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Global Well Index</span>
            <Heart className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black font-display text-slate-100">{metrics.averageWellnessIndex}%</span>
            <span className="text-xs text-indigo-300 font-medium">Standard baseline</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-2">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Circle Shares</span>
            <UsersRound className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black font-display text-slate-100">{metrics.communityEngagementCount}</span>
            <span className="text-xs text-purple-400">support threads</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-2">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Stability Grade</span>
            <Terminal className="w-4 h-4 text-indigo-400 animate-pulse" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-md font-bold tracking-wider font-mono text-indigo-300">{metrics.currentPlatformStabilityStatus}</span>
          </div>
        </div>
      </div>

      {/* Cohort Density Analysis Visualizer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-5">
          <h3 className="font-semibold text-slate-200 text-base font-display">User Persona Demographics</h3>
          
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-400 mb-1.5">
                <span>🎓 STUDENT COHORT</span>
                <span className="text-indigo-300 font-mono">{students} members ({studentPct}%)</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${studentPct}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-500"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-400 mb-1.5">
                <span>💼 EMPLOYEE COHORT</span>
                <span className="text-emerald-300 font-mono">{employees} members ({employeePct}%)</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${employeePct}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-400 mb-1.5">
                <span>👵 SENIOR HEALTH ADVOCATES</span>
                <span className="text-purple-300 font-mono">{seniors} members ({seniorPct}%)</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${seniorPct}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Visual Rings card representation */}
        <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 flex flex-col justify-between">
          <div className="space-y-1">
            <h4 className="font-semibold text-slate-200 text-sm font-display">Spheriod Metrics Indicator</h4>
            <p className="text-xs text-slate-400">Ratio mapping relative to target platform limits</p>
          </div>

          <div className="my-6 flex justify-center">
            {/* Custom SVG gauge showing ratio splits */}
            <svg width="120" height="120" viewBox="0 0 100 100" className="rotate-[-90deg]">
              <circle cx="50" cy="50" r="40" fill="transparent" stroke="#1e293b" strokeWidth="8" />
              <circle
                cx="50" cy="50" r="40"
                fill="transparent"
                stroke="#6366f1"
                strokeWidth="8"
                strokeDasharray="251.2"
                strokeDashoffset={251.2 - (251.2 * studentPct) / 100}
                strokeLinecap="round"
              />
            </svg>
          </div>

          <p className="text-[11px] text-slate-500 text-center leading-relaxed">
            Students are highly active log writers with heavy daily schedule variations.
          </p>
        </div>
      </div>
    </div>
  );
}
