import React, { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { MessageSquare, Send, Sparkles, RefreshCw, Loader2, Bot, Sliders, Mic, MicOff } from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}

interface AICoachProps {
  token: string | null;
  persona: "student" | "employee" | "senior";
}

export default function AICoach({ token, persona }: AICoachProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  
  const [isListening, setIsListening] = useState(false);
  const [recognitionInstance, setRecognitionInstance] = useState<any>(null);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  // Instantiate Voice Speech recognition helper for the coach input
  useEffect(() => {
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
          setInputText((prev) => {
            const trimmed = prev.trim();
            return trimmed ? `${trimmed} ${finalTranscript}` : finalTranscript;
          });
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      setRecognitionInstance(recognition);
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionInstance) {
      alert("Microphone Speech Recognition is not supported or accessible on this web browser device. Try manual typing!");
      return;
    }

    if (isListening) {
      recognitionInstance.stop();
      setIsListening(false);
    } else {
      try {
        recognitionInstance.start();
        setIsListening(true);
      } catch (e) {
        console.error("Failed to start speech recognition:", e);
      }
    }
  };

  // Persona personalized quick topics helper chips
  const quickChips = {
    student: [
      { text: "Help me reduce exam panic right now.", label: "🌪️ Exam Calm Down" },
      { text: "Design a study schedule for an overloaded brain.", label: "📅 Focus Schedule" },
      { text: "What are some micro-stretches for desk tension?", label: "🧘 Desk Stretches" }
    ],
    employee: [
      { text: "I'm feeling severe workplace burnout today.", label: "🔥 Burnout Relief" },
      { text: "How can I politely decline overtime work boundaries?", label: "🚪 Setting Boundaries" },
      { text: "Quick 2-minute physical recovery exercise?", label: "⚡ Fast Recovery" }
    ],
    senior: [
      { text: "Suggestions to cope with lonely afternoons?", label: "🤝 Beat Loneliness" },
      { text: "What are some relaxing, quiet bedtime habits?", label: "🌙 Gentle Sleep" },
      { text: "Give me ideas for gentle mobility exercises.", label: "🚶 Warm Mobility" }
    ]
  };

  const currentChips = quickChips[persona] || quickChips.student;

  const loadHistory = async () => {
    try {
      setHistoryLoading(true);
      setError("");
      const res = await fetch("/api/chat/history", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Could not pull coach advice records.");
      const data = await res.json();
      setMessages(data);
    } catch (err: any) {
      setError(err.message || "Advice log indexing error.");
    } finally {
      setHistoryLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 200);
    }
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    // Optimistically add user message block to list
    const tempUserMsg: ChatMessage = {
      id: Math.random().toString(),
      sender: "user",
      text: textToSend,
      timestamp: new Date().toISOString()
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setInputText("");
    setLoading(true);
    setError("");

    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);

    try {
      const res = await fetch("/api/chat/message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ message: textToSend })
      });

      if (!res.ok) throw new Error("Gemini coach connection timeout.");
      const data = await res.json();
      
      // Update with exact logged values from database
      setMessages((prev) => [
        ...prev.filter(m => m.id !== tempUserMsg.id),
        data.userMessage,
        data.aiMessage
      ]);
    } catch (e: any) {
      setError(e.message || "Failed to parse advice stream. Retry.");
      // Ensure we clean the loading state
    } finally {
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 150);
    }
  };

  useEffect(() => {
    if (token) loadHistory();
  }, [token]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[76vh]" id="ai-coach-workspace">
      {/* Sidebar: Tailored Coaching Manual */}
      <div className="lg:col-span-1 p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 flex flex-col justify-between space-y-4">
        <div className="space-y-4 text-slate-350 select-none">
          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center space-x-2.5">
            <Bot className="w-5 h-5 text-indigo-400 animate-pulse" />
            <span className="font-extrabold text-xs tracking-wider text-indigo-350 uppercase">MindSphere Advisor</span>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-200 text-sm font-display flex items-center gap-1">
              <Sliders className="w-4 h-4 text-emerald-450" /> Persona Adaptability
            </h3>
            <p className="text-xs leading-relaxed text-slate-400">
              The AI coach analyzes your current persona (<strong>{persona.toUpperCase()} MODE</strong>) to prioritize role-specific stressors, routines, and physical habits.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-[10px] font-black tracking-widest text-slate-500 uppercase">SUGGESTED INTRO CODES</h4>
            <div className="flex flex-col gap-2">
              {currentChips.map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(chip.text)}
                  className="w-full text-left p-2.5 rounded-xl bg-slate-950/60 border border-slate-850 hover:border-slate-700 hover:bg-slate-950 text-slate-300 hover:text-slate-100 text-xs transition duration-150 cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="text-[10px] text-slate-500 italic p-3 bg-slate-950/40 border border-slate-850 rounded-xl leading-relaxed">
          Advisor context includes current daily log ratings automatically.
        </div>
      </div>

      {/* Main Chat Feed */}
      <div className="lg:col-span-3 flex flex-col rounded-2xl bg-slate-900/40 border border-slate-800/80 overflow-hidden h-full">
        {/* Chat Feed Header */}
        <div className="p-4 bg-slate-950/60 border-b border-slate-800/60 flex items-center justify-between">
          <div className="flex items-center space-x-2 select-none">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <h3 className="text-sm font-bold font-display text-slate-200">Live Empathetic Coach</h3>
          </div>
          <button
            onClick={loadHistory}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
            title="Reload history data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Message timeline list */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {historyLoading ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
              <span className="text-xs">Gathering advice transcripts...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 max-w-sm mx-auto text-center space-y-3 select-none">
              <div className="p-4 rounded-full bg-slate-950/60 border border-slate-800">
                <MessageSquare className="w-6 h-6 text-indigo-400" />
              </div>
              <h4 className="font-bold text-sm text-slate-300">Start Your Healing Checkpoint</h4>
              <p className="text-xs text-slate-500">
                Write freely about any stress triggers, sleep patterns, or mental goals. We are here to listen with absolute confidentiality.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m) => {
                const isUser = m.sender === "user";
                return (
                  <div
                    key={m.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                    id={`chat-msg-${m.id}`}
                  >
                    <div
                      className={`max-w-[75%] p-3.5 rounded-2xl text-sm leading-relaxed ${
                        isUser
                          ? "bg-indigo-600 text-indigo-50 rounded-br-none"
                          : "bg-slate-950 text-slate-200 rounded-bl-none border border-slate-850"
                      }`}
                    >
                      <p className="whitespace-pre-line font-sans">{m.text}</p>
                      <div
                        className={`text-[9px] mt-1.5 font-medium select-none ${
                          isUser ? "text-indigo-350" : "text-slate-500"
                        }`}
                      >
                        {new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex justify-start">
                  <div className="max-w-[75%] p-4 rounded-2xl bg-slate-950 text-slate-400 rounded-bl-none border border-slate-850 flex items-center space-x-2">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                    <span className="text-xs select-none">AI Wellness Coach is typing...</span>
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3 text-center rounded-xl bg-orange-500/15 border border-orange-500/25 text-orange-300 text-xs">
                  {error}
                </div>
              )}
              
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800/60">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (isListening) {
                recognitionInstance?.stop();
                setIsListening(false);
              }
              handleSendMessage(inputText);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <input
                type="text"
                placeholder={isListening ? "Listening... Speak into your mic." : "Ask anything regarding stress, sleep, habits to your Coach..."}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className={`w-full pl-4 pr-12 py-2.5 bg-slate-950 border rounded-xl text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 font-sans transition ${
                  isListening ? "border-teal-500/50 shadow-[0_0_12px_rgba(20,184,166,0.15)] ring-1 ring-teal-500/30" : "border-slate-800"
                }`}
              />
              <button
                type="button"
                onClick={toggleListening}
                className={`absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-all focus:outline-none ${
                  isListening 
                    ? "text-teal-400 hover:text-teal-350 bg-teal-500/10 animate-pulse" 
                    : "text-slate-400 hover:text-slate-300 hover:bg-slate-900"
                }`}
                title={isListening ? "Stop listening" : "Voice dictation (speech to text)"}
              >
                {isListening ? <Mic className="w-4 h-4 text-teal-400" /> : <MicOff className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="px-4 py-2.5 text-xs font-bold font-display uppercase rounded-xl bg-gradient-to-r from-indigo-500 to-blue-500 hover:from-indigo-600 hover:to-blue-600 transition text-slate-100 flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
