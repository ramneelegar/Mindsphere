import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Heart, X, Phone, Shield, Anchor, Wind } from "lucide-react";

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function EmergencyModal({ isOpen, onClose }: EmergencyModalProps) {
  const [breathPhase, setBreathPhase] = useState<"Inhale" | "Hold (Full)" | "Exhale" | "Hold (Empty)">("Inhale");
  const [breathVal, setBreathVal] = useState(4);

  // Simple box breathing simulator
  useEffect(() => {
    if (!isOpen) return;
    
    const interval = setInterval(() => {
      setBreathVal((prev) => {
        if (prev <= 1) {
          setBreathPhase((curr) => {
            switch (curr) {
              case "Inhale": return "Hold (Full)";
              case "Hold (Full)": return "Exhale";
              case "Exhale": return "Hold (Empty)";
              case "Hold (Empty)": return "Inhale";
              default: return "Inhale";
            }
          });
          return 4;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, breathPhase]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-2xl overflow-hidden rounded-2xl glass-panel-vibrant border-rose-500/30 text-slate-100"
          id="crisis-modal-container"
        >
          {/* Header Banner */}
          <div className="p-6 bg-gradient-to-r from-red-500/20 to-rose-600/20 border-b border-rose-500/10 flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3.5 rounded-xl bg-rose-500/20 text-rose-400">
                <Heart className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="text-xl font-bold font-display text-rose-200">You are not alone. Let us help.</h3>
                <p className="text-sm text-slate-400 font-sans mt-0.5">MindSphere Crisis Companion & Immediate Grounding Support</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
              aria-label="Close crisis support panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[80vh] overflow-y-auto">
            {/* Helpline and Guides */}
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h4 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-rose-400" /> Immediate Medical / Emotional Resources (India)
                </h4>
                <div className="space-y-2">
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-850">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-200 text-sm">National Emergency Number</span>
                      <a href="tel:112" className="px-3 py-1 text-xs font-bold font-mono rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 transition-all border border-rose-500/20">
                        Dial 112
                      </a>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Available 24/7. Single nationwide helpline for police, medical, and fire emergencies.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-850">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-200 text-sm">Kiran Mental Health Care</span>
                      <a href="tel:18005990019" className="px-3 py-1 text-xs font-bold font-mono rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 transition-all border border-indigo-500/20">
                        Dial 1800-599-0019
                      </a>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Available 24/7. Govt of India's free, confidential mental health rehabilitation helpline.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-850">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-200 text-sm">Vandrevala Foundation</span>
                      <a href="tel:+919999666555" className="px-3 py-1 text-xs font-bold font-mono rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 transition-all border border-indigo-500/20 flex-shrink-0">
                        Dial +91 9999 666 555
                      </a>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Available 24/7. Mental therapy, counselling, and suicide prevention assistance.</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-850">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-200 text-sm">Global Direct Resources</span>
                      <a href="https://findahelpline.com/" target="_blank" rel="noreferrer" className="px-3 py-1 text-xs font-bold rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 transition-all border border-teal-500/20">
                        Find A Helpline
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 space-y-2">
                <h5 className="text-xs font-bold text-slate-355 uppercase flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-blue-400" /> Crisis Safety Commitment
                </h5>
                <p className="text-xs leading-relaxed text-slate-400">
                  MindSphere provides intelligent wellness tracking, emotional pattern analysis, and prediction tools. We do <strong>not</strong> diagnose medical conditions, prescribe pharmaceuticals, or substitute for professional medical therapies.
                </p>
              </div>
            </div>

            {/* Interactive Box Breathing Grounding Station */}
            <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-slate-950/50 border border-slate-800/80">
              <div className="flex items-center space-x-1.5 text-slate-300 mb-6 font-display font-medium text-sm">
                <Wind className="w-4 h-4 text-teal-400 animate-pulse" />
                <span>Relaxing Box Breathing Guide</span>
              </div>

              <div className="relative w-40 h-40 flex items-center justify-center">
                {/* Visual pulsating breathing circle */}
                <motion.div
                  animate={{
                    scale:
                      breathPhase === "Inhale"
                        ? [1, 1.4]
                        : breathPhase === "Hold (Full)"
                        ? 1.4
                        : breathPhase === "Exhale"
                        ? [1.4, 1]
                        : 1,
                  }}
                  transition={{
                    duration: 4,
                    ease: "easeInOut",
                  }}
                  className={`absolute inset-4 rounded-full border shadow-[0_0_40px_rgba(20,184,166,0.15)] ${
                    breathPhase.startsWith("Hold")
                      ? "bg-slate-800/40 border-amber-500/45 text-amber-400"
                      : "bg-teal-500/10 border-teal-500/40 text-teal-400"
                  }`}
                />

                <div className="z-10 flex flex-col items-center text-center">
                  <span className={`text-[13px] font-bold tracking-wider font-display transition-colors ${
                    breathPhase.startsWith("Hold") ? "text-amber-400" : "text-teal-300"
                  }`}>
                    {breathPhase}
                  </span>
                  <span className="text-2xl font-black font-mono text-slate-100 mt-1">
                    {breathVal}s
                  </span>
                </div>
              </div>

              <div className="mt-6 text-center space-y-1">
                <p className="text-xs text-slate-400 italic">"Slowly match the expansion of the circle."</p>
                <p className="text-[11px] text-slate-500">Box breathing triggers deep parasympathetic nervous system recovery to prevent acute panic states.</p>
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border-t border-slate-800/60 text-center text-xs text-slate-400">
            Please reach out to a trusted loved one or counselor today. You don't have to carry this alone.
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
