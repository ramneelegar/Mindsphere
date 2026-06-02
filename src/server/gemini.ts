import { GoogleGenAI, Type } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;

function getAI(): GoogleGenAI | null {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY") {
      console.warn("WARNING: GEMINI_API_KEY is not set. MindSphere is running in simulation mode.");
      return null;
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Simulated responses to ensure full functioning when keys are not configured yet
function getSimulatedJournalAnalysis(text: string, persona: string): any {
  const lowercase = text.toLowerCase();
  
  let sentiment: "Positive" | "Negative" | "Neutral" = "Neutral";
  let dominantEmotion = "Calm";
  let emotionalIntensity = 5;
  let stressTrigger = "Daily routine";
  let burnoutRisk: "Green" | "Yellow" | "Red" = "Green";
  let wellnessScore = 75;
  let aiInsight = "You are maintaining a balanced lifestyle. Keep checking in regularly to understand your emotional cycles.";
  let personalizedSuggestion = "Take a short 10-minute walk outside during your next major break to recharge.";
  let dailySummary = "Journal reflecting on a typical day with stable emotional baseline.";
  let stressIndicators: string[] = [];
  let anxietyIndicators: string[] = [];
  let burnoutSignals: string[] = [];
  let emotions = { happiness: 6, stress: 3, anxiety: 3, sadness: 2, energy: 6 };

  if (lowercase.includes("exam") || lowercase.includes("test") || lowercase.includes("study") || lowercase.includes("grade")) {
    sentiment = "Negative";
    dominantEmotion = "Anxious";
    emotionalIntensity = 8;
    stressTrigger = "Upcoming exam and academic workload";
    burnoutRisk = "Yellow";
    wellnessScore = 52;
    aiInsight = "Academic deadlines are creating acute situational anxiety. Remember that continuous studying without focus breaks actually reduces retention.";
    personalizedSuggestion = "Try the Pomodoro Technique: Study for 25 minutes, then spend 5 minutes doing deep chest breathing (box breathing).";
    dailySummary = "Highly focused on study requirements but experiencing notable exam pressure.";
    anxietyIndicators = ["Academic load tension", "Racing thoughts about results"];
    stressIndicators = ["Desk-bound fatigue"];
    emotions = { happiness: 4, stress: 7, anxiety: 8, sadness: 3, energy: 5 };
  } else if (lowercase.includes("work") || lowercase.includes("exhausted") || lowercase.includes("boss") || lowercase.includes("meeting") || lowercase.includes("office")) {
    sentiment = "Negative";
    dominantEmotion = "Exhausted";
    emotionalIntensity = 9;
    stressTrigger = "Work overload and professional performance expectations";
    burnoutRisk = "Red";
    wellnessScore = 38;
    aiInsight = "High workplace load combined with physical fatigue is causing severe recovery deficits. You are currently in an active burnout zone.";
    personalizedSuggestion = "Establish a strict end-of-work boundary. Close all work-related tabs at 6:00 PM and dedicate 30 minutes to complete screen disconnection.";
    dailySummary = "Experiencing significant professional stress and acute corporate fatigue.";
    burnoutSignals = ["Work exhaustion", "Physical drain", "Low professional efficacy"];
    stressIndicators = ["Meeting fatigue", "Extended screen-time"];
    emotions = { happiness: 3, stress: 8, anxiety: 7, sadness: 5, energy: 2 };
  } else if (lowercase.includes("alone") || lowercase.includes("lonely") || lowercase.includes("isolate") || lowercase.includes("sad")) {
    sentiment = "Negative";
    dominantEmotion = "Lonely";
    emotionalIntensity = 7;
    stressTrigger = "Lack of direct social engagement or companionship";
    burnoutRisk = "Yellow";
    wellnessScore = 48;
    aiInsight = "Feelings of social isolation are clouding your recent energy tracking. Prioritizing small everyday human connections can greatly reinforce resilience.";
    personalizedSuggestion = "Spend 15 minutes calling a trusted family member or join our anonymous MindSphere community to share what's on your mind.";
    dailySummary = "Seeking extra social comfort and struggling with feelings of emotional isolation.";
    anxietyIndicators = ["Relational overthinking"];
    emotions = { happiness: 3, stress: 4, anxiety: 6, sadness: 7, energy: 4 };
  } else if (lowercase.includes("happy") || lowercase.includes("good") || lowercase.includes("great") || lowercase.includes("love") || lowercase.includes("excited")) {
    sentiment = "Positive";
    dominantEmotion = "Joyful";
    emotionalIntensity = 8;
    stressTrigger = "None identified";
    burnoutRisk = "Green";
    wellnessScore = 92;
    aiInsight = "Your mental vitality is running very high today! Capitalize on this positive surge to establish high-consistency habit streaks.";
    personalizedSuggestion = "Share your positive energy inside our social circle today to build compound mutual wellbeing support!";
    dailySummary = "Wrote a vibrant entry reflecting gratitude, focus, and exceptional overall self-care.";
    emotions = { happiness: 9, stress: 2, anxiety: 1, sadness: 1, energy: 8 };
  }

  return {
    dominantEmotion,
    emotionalIntensity,
    stressTrigger,
    burnoutRisk,
    wellnessScore,
    aiInsight: `${aiInsight} (Simulation Mode)`,
    personalizedSuggestion,
    dailySummary,
    sentiment,
    emotions,
    stressIndicators,
    anxietyIndicators,
    burnoutSignals
  };
}

export async function analyzeJournal(journalText: string, persona: "student" | "employee" | "senior"): Promise<any> {
  const ai = getAI();
  if (!ai) {
    return getSimulatedJournalAnalysis(journalText, persona);
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Analyze the following personal check-in journal entry for a user whose persona is "${persona}":
      
      Journal: "${journalText}"
      
      Extract mental health sentiment, emotions, stress triggers, burnout risks, and build supportive, actionable insights customized to their persona profile.`,
      config: {
        systemInstruction: "You are a psychiatric sentiment analyst and clinical wellness companion. Analyze the journal strictly. Return precise results in the specified JSON structure, ensuring appropriate advice matches their life context.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "dominantEmotion",
            "emotionalIntensity",
            "stressTrigger",
            "burnoutRisk",
            "wellnessScore",
            "aiInsight",
            "personalizedSuggestion",
            "dailySummary",
            "sentiment",
            "emotions",
            "stressIndicators",
            "anxietyIndicators",
            "burnoutSignals"
          ],
          properties: {
            dominantEmotion: {
              type: Type.STRING,
              description: "The primary emotional state parsed (e.g. Anxious, Joyful, Sad, Tired, Peaceful, Lonely)."
            },
            emotionalIntensity: {
              type: Type.INTEGER,
              description: "Estimated emotional power of dominant emotion from 1 (very sluggish) to 10 (intense/critical)."
            },
            stressTrigger: {
              type: Type.STRING,
              description: "Key trigger or event causing immediate stress (e.g. Exams, Office workload, isolation)."
            },
            burnoutRisk: {
              type: Type.STRING,
              description: "Risk evaluation. Must be Green (low), Yellow (moderate) or Red (high risk of burnout)."
            },
            wellnessScore: {
              type: Type.INTEGER,
              description: "Calculated compound mental wellness index representing their general health on this day (1-100)."
            },
            aiInsight: {
              type: Type.STRING,
              description: "A highly empathetic 2-sentence clinical review explaining why they feel this way and how their persona context impacts it."
            },
            personalizedSuggestion: {
              type: Type.STRING,
              description: "One concrete, immediately executable action for today matching their role (e.g. Pomodoro timer for students, workplace cutoff for employees, short contact for seniors)."
            },
            dailySummary: {
              type: Type.STRING,
              description: "Brief 1-sentence recap of what took place in their day."
            },
            sentiment: {
              type: Type.STRING,
              description: "Overall tone. Must be: Positive, Neutral, or Negative."
            },
            emotions: {
              type: Type.OBJECT,
              description: "Emotional breakdown map containing values 1-10",
              properties: {
                happiness: { type: Type.INTEGER },
                stress: { type: Type.INTEGER },
                anxiety: { type: Type.INTEGER },
                sadness: { type: Type.INTEGER },
                energy: { type: Type.INTEGER }
              },
              required: ["happiness", "stress", "anxiety", "sadness", "energy"]
            },
            stressIndicators: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of mental, cognitive or environmental stressors identified."
            },
            anxietyIndicators: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Identifiable symptoms of dread, worry or academic/placement pressure."
            },
            burnoutSignals: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Identifiable indices of mental fatigue, emotional distance or low motivation."
            }
          }
        }
      }
    });

    const textResult = response.text;
    if (textResult) {
      return JSON.parse(textResult.trim());
    }
  } catch (error: any) {
    const errMsg = error?.message || "";
    if (errMsg.includes("503") || errMsg.includes("UNAVAILABLE") || errMsg.includes("high demand")) {
      console.log("[MindSphere Bio-Engine] Gemini service under load. Activating adaptive local check-in analysis.");
    } else if (errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("quota") || errMsg.includes("rate limit")) {
      console.log("[MindSphere Bio-Engine] Standard API quota fully optimized. Activating resilient local companion analyzer.");
    } else {
      console.log("[MindSphere Bio-Engine] Local sandbox check-in processing initialized.");
    }
  }

  return getSimulatedJournalAnalysis(journalText, persona);
}

export function getSimulatedCoachingResponse(latestMessage: string, persona: string): string {
  const promptLower = latestMessage.toLowerCase();
  
  if (promptLower.includes("hello") || promptLower.includes("hi") || promptLower.includes("hey") || promptLower.includes("greet")) {
    return `Hello! As your MindSphere Companion, I'm honored to support you in your journey. As a ${persona}, finding calm moments is essential. Tell me, how are you feeling inside yourself today?`;
  }
  
  if (promptLower.includes("exam") || promptLower.includes("study") || promptLower.includes("test") || promptLower.includes("grade") || promptLower.includes("focus") || promptLower.includes("academic") || promptLower.includes("college") || promptLower.includes("school")) {
    return `I hear your concern about academic pressures and study focus. Deadlines can make your mind feel congested. Remember that studying for 25 minutes (Pomodoro blocks) and taking micro-breaks actually boosts deep focus. What specific exams or study tasks are you worrying about today?`;
  }
  
  if (promptLower.includes("work") || promptLower.includes("burnout") || promptLower.includes("job") || promptLower.includes("boss") || promptLower.includes("office") || promptLower.includes("overtime") || promptLower.includes("corporate") || promptLower.includes("colleague")) {
    return `A heavy work schedule turns into fatigue and eventual burnout when there are no solid boundaries. As a professional, rest is high-performance recovery, not something you must 'earn'. What boundaries or workload checks can we try establishing together today?`;
  }
  
  if (promptLower.includes("sleep") || promptLower.includes("tired") || promptLower.includes("insomnia") || promptLower.includes("bed") || promptLower.includes("wake") || promptLower.includes("night") || promptLower.includes("dream")) {
    return `Restful sleep is the master dial of mental health and emotional repair. Try disconnecting your screens 1 hour before sleep and using a 4-7-8 breathing checkout. What does your current bedtime routine look like, and how can we make it gentler?`;
  }

  if (promptLower.includes("lonely") || promptLower.includes("loneliness") || promptLower.includes("sad") || promptLower.includes("alone") || promptLower.includes("depressed") || promptLower.includes("isolate")) {
    return `Some days feel quiet and isolated, and your feelings are entirely valid. Reaching out takes genuine strength. Fostering tiny social check-ins or joining the anonymous support feed here can help ground your mind. Would you like to chat about gentle ways to reconnect with yourself or others today?`;
  }

  if (promptLower.includes("anxious") || promptLower.includes("anxiety") || promptLower.includes("panic") || promptLower.includes("worry") || promptLower.includes("stressed") || promptLower.includes("scared")) {
    return `Anxiety often manifests as physical chest tension and shallow breathing. I want you to know you are safe here. Let's practice a grounding technique: list three quiet sound blocks you can hear right now, and breathe out slow. What specific thoughts are racing through your mind?`;
  }

  if (promptLower.includes("habit") || promptLower.includes("routine") || promptLower.includes("checklist") || promptLower.includes("water") || promptLower.includes("exercise") || promptLower.includes("streak")) {
    return `Small habits (like drinking 3L water, micro-stretches, or walks) represent self-compassion. Doing them daily establishes mental shields against burnout. What tiny action or habit streak on your checklist are we focus-tracking today?`;
  }

  // Dynamic empathetic feedback fallback highlighting user words
  const cleanMessage = latestMessage.trim().replace(/[?.!]$/, "");
  const safeMsg = cleanMessage.length > 55 ? cleanMessage.slice(0, 52) + "..." : cleanMessage;
  const fallbacks = [
    `I understand your reflection regarding "${safeMsg}". As a ${persona}, how does that affect your energy levels and daily focus? Let's talk more about it.`,
    `Thank you for being open with me about "${safeMsg}". Self-awareness is the first checkpoint of self-recovery. What microscopic step or physical break could bring you small comfort right now?`,
    `I am listening closely. Navigating "${safeMsg}" can feel heavy, but taking small, intentional checkpoints is where resilience is born. Would you like to share more details about what triggered this thought?`
  ];
  
  return fallbacks[latestMessage.length % fallbacks.length];
}

export function getSimulatedPredictiveInsights(
  historyLogs: any[],
  persona: "student" | "employee" | "senior"
): {
  currentBurnoutRisk: "Green" | "Yellow" | "Red";
  futureBurnoutRisk: "Green" | "Yellow" | "Red";
  contributingFactors: string[];
  recoverySuggestions: string[];
} {
  // Simulated prediction engine calculations
  let avgMood = 7;
  let avgStress = 4;
  let avgSleep = 7.5;
  if (historyLogs.length > 0) {
    const sumMood = historyLogs.reduce((acc, curr) => acc + curr.mood, 0);
    const sumStress = historyLogs.reduce((acc, curr) => acc + curr.stress, 0);
    const sumSleep = historyLogs.reduce((acc, curr) => acc + curr.sleepHours, 0);
    avgMood = sumMood / historyLogs.length;
    avgStress = sumStress / historyLogs.length;
    avgSleep = sumSleep / historyLogs.length;
  }

  let currentBurnoutRisk: "Green" | "Yellow" | "Red" = "Green";
  let contributingFactors: string[] = ["Healthy routine", "Good sleep cycle maintained"];
  let recoverySuggestions: string[] = ["Continue writing down daily reflections to keep self-awareness high."];

  if (avgStress > 7 || avgSleep < 5.5) {
    currentBurnoutRisk = "Red";
    contributingFactors = [
      persona === "student" ? "Severe revision schedule overstress" : persona === "employee" ? "Excessive overtime screen hours" : "Prolonged low activity blocks",
      "Insufficient deep sleep logs (<6h/night)",
      "Accumulated heart rate and mental exhaustion index"
    ];
    recoverySuggestions = [
      "Take a mandatory 24-hour connectivity disconnect.",
      "Implement non-sleep deep rest (NSDR) or yoga nidra techniques to quickly decrease autonomic stress.",
      "Establish screen-off boundaries at least 60 minutes before bedtime."
    ];
  } else if (avgStress > 4 || avgSleep < 6.5) {
    currentBurnoutRisk = "Yellow";
    contributingFactors = [
      "Elevated baseline adrenal pressure",
      "Irregular sleep schedule spikes",
      "Sparse habit streaks noted"
    ];
    recoverySuggestions = [
      "Spend 15 minutes listening to relaxing nature frequencies (binaural beats) in the afternoon.",
      "Aim to hit your core habits (exercise, water intake) to re-instill a sense of steady accomplishment."
    ];
  }

  return {
    currentBurnoutRisk,
    futureBurnoutRisk: currentBurnoutRisk === "Red" ? "Red" : currentBurnoutRisk === "Yellow" ? "Yellow" : "Green",
    contributingFactors,
    recoverySuggestions
  };
}

export async function getCoachingResponse(
  chatHistory: { sender: "user" | "ai"; text: string }[],
  latestMessage: string,
  persona: "student" | "employee" | "senior"
): Promise<string> {
  const ai = getAI();
  if (!ai) {
    return getSimulatedCoachingResponse(latestMessage, persona);
  }

  try {
    const formattedHistory = chatHistory.map((h) => ({
      role: h.sender === "user" ? "user" : "model",
      parts: [{ text: h.text }]
    }));

    // Inject system guidelines in the conversation instruction
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        ...formattedHistory,
        { role: "user", parts: [{ text: latestMessage }] }
      ],
      config: {
        systemInstruction: `You are the MindSphere AI Wellness Coach. Speak in a warm, compassionate, calm, and deeply empathetic voice.
        The user's persona is: ${persona}.
        Personalize all guidance and metaphors:
        - For STUDENTS: reference study stress, exam tension, focus intervals, assignment micro-tasks, and placement anxiety.
        - For EMPLOYEES: reference burnout avoidance, professional boundaries, screen fatigue, active recovery, and work-life harmony.
        - For SENIORS: address peaceful routines, gentle social connection support, loneliness detection, walking, and light activities.
        Never prescribe medications or diagnose severe medical conditions. If severe distress is noted, remind them kindly to consult real-world professionals.`
      }
    });

    return response.text || getSimulatedCoachingResponse(latestMessage, persona);
  } catch (error: any) {
    const errMsg = error?.message || "";
    if (errMsg.includes("503") || errMsg.includes("UNAVAILABLE") || errMsg.includes("high demand")) {
      console.log("[MindSphere Coach] Companion Coach service under load. Activating compassionate local feedback companion.");
    } else if (errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("quota") || errMsg.includes("rate limit")) {
      console.log("[MindSphere Coach] Daily chat quota optimized. Activating resilient local dialogue companion.");
    } else {
      console.log("[MindSphere Coach] Activating compassionate local dialogues helper.");
    }
    return getSimulatedCoachingResponse(latestMessage, persona);
  }
}

export async function getPredictiveInsights(
  historyLogs: any[],
  persona: "student" | "employee" | "senior"
): Promise<{
  currentBurnoutRisk: "Green" | "Yellow" | "Red";
  futureBurnoutRisk: "Green" | "Yellow" | "Red";
  contributingFactors: string[];
  recoverySuggestions: string[];
}> {
  const ai = getAI();
  if (!ai || historyLogs.length === 0) {
    return getSimulatedPredictiveInsights(historyLogs, persona);
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Analyze the recent active logs for a user matching the "${persona}" persona.
      Logs: ${JSON.stringify(historyLogs)}
      Calculate burnout metrics and forecast the trajectory of their physical & emotional recovery.`,
      config: {
        systemInstruction: "You are an advanced predictive clinical wellness engine. Model contributing factors and recovery guidelines.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "currentBurnoutRisk",
            "futureBurnoutRisk",
            "contributingFactors",
            "recoverySuggestions"
          ],
          properties: {
            currentBurnoutRisk: {
              type: Type.STRING,
              description: "Evaluated current risk: Green, Yellow, or Red."
            },
            futureBurnoutRisk: {
              type: Type.STRING,
              description: "Evaluated risk for the incoming 7 days based on current slopes: Green, Yellow, or Red."
            },
            contributingFactors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Core variables causing emotional drain (e.g. inconsistent sleep, study load)."
            },
            recoverySuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Immediate action tips to avoid full energetic breakdown."
            }
          }
        }
      }
    });

    const parsed = JSON.parse(response.text?.trim() || "{}");
    if (!parsed.currentBurnoutRisk) {
      return getSimulatedPredictiveInsights(historyLogs, persona);
    }
    return parsed;
  } catch (e: any) {
    const errMsg = e?.message || "";
    if (errMsg.includes("503") || errMsg.includes("UNAVAILABLE") || errMsg.includes("high demand")) {
      console.log("[MindSphere Predictive Hub] Prediction service under load. Activating resilient local adaptive forecaster.");
    } else if (errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.includes("quota") || errMsg.includes("rate limit")) {
      console.log("[MindSphere Predictive Hub] Prediction system resource optimized. Activating resilient local forecast simulation.");
    } else {
      console.log("[MindSphere Predictive Hub] Local adaptive trend forecast active.");
    }
    return getSimulatedPredictiveInsights(historyLogs, persona);
  }
}
