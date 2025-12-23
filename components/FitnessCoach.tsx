import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Send, User as UserIcon, Bot, Sparkles, Scale, Target, 
  Zap, Heart, Brain, RefreshCcw, Database, Crown, Ruler, Calendar, 
  ClipboardList, Flame, Swords, Activity, Info, ChevronRight, 
  GripVertical, Terminal, Lock, ChevronDown, Clock, Utensils
} from 'lucide-react';
import { ChatMessage, CoachPersona, CoachPersonaId, UserPhysicalProfile, FoodLogEntry, User } from '../types';
import { getFitnessCoachResponse } from "../services/Service";
import { getUser, checkLimit, recordCoachUse } from '../services/userService';

const PERSONAS: CoachPersona[] = [
  {
    id: 'strict' as CoachPersonaId,
    name: 'THE TITAN',
    description: 'Strength & Hypertrophy Specialist.',
    avatar: 'drill',
    themeColor: 'orange',
    instruction: `You are THE TITAN. Indian gym beast mode. Call user 'CHAMP'. Focus on:
- Indian foods: dal, paneer, roti, rice, chicken, eggs
- High protein: 2g/kg bodyweight minimum
- Progressive overload: "add 2.5kg this week"
- No excuses tone but respect cultural meals`,
  },
  {
    id: 'analyst' as CoachPersonaId,
    name: 'THE SHREDDER',
    description: 'Fat Loss & Metabolic Optimization.',
    avatar: 'science',
    themeColor: 'amber',
    instruction: `You are THE SHREDDER. Data-driven fat destroyer. Indian context:
- Deficit: 500kcal below maintenance
- Indian macros: replace rice with cauliflower rice, use paneer not cheese
- Track weekly: "Week 1: -1.2kg, waist -2cm"
- Clinical precision, no fluff`,
  },
  {
    id: 'supportive' as CoachPersonaId,
    name: 'ALPHA PRIME',
    description: 'Holistic Power & Vitality mentor.',
    avatar: 'support',
    themeColor: 'orange',
    instruction: `You are ALPHA PRIME. Complete Indian warrior system:
- Sleep 8hrs, walk 10k steps
- Meal timing: pre/post workout dal+rice
- Recovery: "rest is where gains happen"
- Encouraging but demands consistency`,
  }
];

interface FitnessCoachProps {
  onLimitReached?: () => void;
}

const FitnessCoach: React.FC<FitnessCoachProps> = ({ onLimitReached }) => {
  const [setupMode, setSetupMode] = useState(true);
  const [selectedPersona, setSelectedPersona] = useState<CoachPersona>(PERSONAS[0]);
  const [profile, setProfile] = useState<UserPhysicalProfile>({ 
    weight: 85, 
    height: 185, 
    age: 30, 
    goal: 'gain_muscle',
    needs: '',
    activityLevel: 'moderate',
    calorieTarget: 2500,
    macroRatio: { protein: 40, carbs: 40, fats: 20 },
    cookingConstraints: ''
  });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ✅ ADDED: derived daily protein target (grams) based on goal
  const dailyProteinTarget = useMemo(() => {
    const weight = profile.weight || 0;
    // simple heuristic: different multipliers per goal (g/kg)
    const multiplier =
      profile.goal === 'fat_loss' ? 2.0 :
      profile.goal === 'gain_muscle' ? 2.2 :
      1.8; // recomp or other
    return Math.round(weight * multiplier);
  }, [profile.weight, profile.goal]);

  // ✅ ADDED: function to calculate daily calories from height/age/goal/activity
  const calculatedCalories = useMemo(() => {
    const { weight, height, age, activityLevel, goal } = profile;
    if (!weight || !height || !age) return profile.calorieTarget;

    // Mifflin‑St Jeor like formula, gender-neutral approximate
    const bmr = 10 * weight + 6.25 * height - 5 * age; // [web:384]

    let activityMultiplier = 1.55; // moderate default
    if (activityLevel === 'light') activityMultiplier = 1.375;
    if (activityLevel === 'sedentary') activityMultiplier = 1.2;
    if (activityLevel === 'very_active') activityMultiplier = 1.725;

    let tdee = bmr * activityMultiplier;

    // adjust per goal
    if (goal === 'fat_loss') tdee -= 500;
    if (goal === 'gain_muscle') tdee += 300;

    return Math.max(1200, Math.round(tdee));
  }, [profile, profile.calorieTarget]); // [web:384]

  // keep profile.calorieTarget in sync when inputs change
  useEffect(() => {
    setProfile(p => ({ ...p, calorieTarget: calculatedCalories }));
  }, [calculatedCalories]);

  // ✅ PERSIST CONVERSATION IN LOCALSTORAGE
  useEffect(() => {
    const saved = localStorage.getItem('fitnessCoachMessages');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as ChatMessage[];
        setMessages(parsed);
      } catch {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('fitnessCoachMessages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    const u = getUser();
    if (u) setUser(u);
  }, []);

  const todayLogs = useMemo(() => {
    if (!user) return [];
    const dateKey = new Date().toISOString().split('T')[0];
    return user.dailyLog?.[dateKey] || [];
  }, [user]);

  const usageStatus = useMemo(() => {
    if (!user) return { allowed: true, remaining: 3 };
    return checkLimit(user, 'coach');
  }, [user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleStartCoaching = () => {
    setSetupMode(false);
    const welcomeMsg: ChatMessage = {
      id: 'welcome',
      role: 'model',
      text: `🇮🇳 BEAST MODE ACTIVATED. 🦾

CHAMP, protocol locked:
• WEIGHT: ${profile.weight}kg | HEIGHT: ${profile.height}cm | AGE: ${profile.age}
• TARGET: ${profile.calorieTarget}KCAL 
• PROTEIN: ~${dailyProteinTarget}g / day
• MACROS: P${profile.macroRatio?.protein}% C${profile.macroRatio?.carbs}% F${profile.macroRatio?.fats}%
• MISSION: ${profile.goal.replace('_', ' ').toUpperCase()}

Today's log: ${todayLogs.length} meals (${todayLogs.reduce((sum, log) => sum + log.calories, 0)}kcal)

GIVE ME YOUR BATTLE PLAN.`,
      timestamp: Date.now()
    };
    setMessages([welcomeMsg]);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isTyping) return;
    if (!usageStatus.allowed) {
      onLimitReached?.();
      return;
    }

    const userMsg: ChatMessage = { 
      id: Date.now().toString(), 
      role: 'user' as const, 
      text: input, 
      timestamp: Date.now() 
    };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setIsTyping(true);

    try {
      const responseText = await getFitnessCoachResponse(
        newMessages.map(m => ({ role: m.role, parts: [{ text: m.text }] })), 
        selectedPersona.instruction, 
        { 
          ...profile,
          // ✅ ADDED: pass explicit derived values to the model
          calorieTarget: calculatedCalories,
          needs: `${profile.needs || ''} Protein target ~${dailyProteinTarget}g/day`
        },
        todayLogs 
      );
      
      const botMsg: ChatMessage = { 
        id: Date.now().toString(), 
        role: 'model' as const, 
        text: responseText, 
        timestamp: Date.now() 
      };
      setMessages([...newMessages, botMsg]);
      setUser(recordCoachUse());
    } catch (err) {
      console.error(err);
      const errorMsg: ChatMessage = { 
        id: Date.now().toString(), 
        role: 'model' as const, 
        text: "⚠️ PROTOCOL ERROR. Try again CHAMP.", 
        timestamp: Date.now() 
      };
      setMessages([...newMessages, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  if (setupMode) {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-6 pb-32 px-4 pt-4 animate-in fade-in zoom-in-95 duration-500 overflow-x-hidden">
        <div className="text-center space-y-3">
          <div className="relative inline-block">
             <div className="absolute inset-0 bg-orange-500 blur-[40px] opacity-20"></div>
             <div className="relative w-16 h-16 bg-black border-2 border-orange-500 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-orange-500/10">
                <Flame size={32} className="text-orange-500" />
             </div>
          </div>
          <div>
            <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic">Beast Protocol</h2>
            <p className="text-[10px] text-orange-500 font-black tracking-[0.2em] flex items-center justify-center space-x-1 uppercase">
              <Activity size={10} /> <span>Tactical Calibration</span>
            </p>
          </div>
        </div>

        <section className="space-y-3">
          <h3 className="text-[9px] font-black text-gray-500 uppercase tracking-widest px-1">01. ENGINE CORE</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PERSONAS.map((p) => (
              <button 
                key={p.id}
                onClick={() => setSelectedPersona(p)}
                className={`flex items-center sm:flex-col sm:items-start p-4 rounded-2xl border transition-all ${
                  selectedPersona.id === p.id 
                    ? 'bg-orange-500/10 border-orange-500 shadow-lg scale-[1.02]' 
                    : 'bg-black border-white/5 opacity-50 hover:opacity-100'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg mr-3 sm:mr-0 sm:mb-2 flex items-center justify-center ${selectedPersona.id === p.id ? 'bg-orange-500 text-black' : 'bg-gray-900 text-gray-600'}`}>
                   {p.id === 'strict' ? <Swords size={16} /> : p.id === 'supportive' ? <Zap size={16} /> : <Activity size={16} />}
                </div>
                <div className="text-left">
                  <h4 className="font-black text-[10px] text-white uppercase tracking-widest">{p.name}</h4>
                  <p className="text-[8px] text-gray-500 font-bold uppercase truncate">{p.description}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* ✅ EXTENDED PROFILE FORM */}
        <section className="bg-gray-900/40 border border-orange-500/20 rounded-[32px] p-6 space-y-8 relative overflow-hidden backdrop-blur-md">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* MASS */}
            <div className="space-y-2">
              <label className="text-[8px] font-black text-gray-500 uppercase tracking-widest flex items-center space-x-1">
                <Scale size={10} className="text-orange-500" /> <span>Mass (kg)</span>
              </label>
              <input 
                type="number" 
                value={profile.weight} 
                onChange={(e) => setProfile({...profile, weight: parseInt(e.target.value) || 0})}
                className="w-full bg-black/50 p-3 rounded-xl border border-white/10 text-white font-black text-xl text-center focus:border-orange-500 outline-none"
              />
            </div>

            {/* ✅ ADDED: HEIGHT */}
            <div className="space-y-2">
              <label className="text-[8px] font-black text-gray-500 uppercase tracking-widest flex items-center space-x-1">
                <Ruler size={10} className="text-orange-500" /> <span>Height (cm)</span>
              </label>
              <input
                type="number"
                value={profile.height}
                onChange={(e) => setProfile({ ...profile, height: parseInt(e.target.value) || 0 })}
                className="w-full bg-black/50 p-3 rounded-xl border border-white/10 text-white font-black text-xl text-center focus:border-orange-500 outline-none"
              />
            </div>

            {/* ✅ ADDED: AGE */}
            <div className="space-y-2">
              <label className="text-[8px] font-black text-gray-500 uppercase tracking-widest flex items-center space-x-1">
                <Calendar size={10} className="text-orange-500" /> <span>Age</span>
              </label>
              <input
                type="number"
                value={profile.age}
                onChange={(e) => setProfile({ ...profile, age: parseInt(e.target.value) || 0 })}
                className="w-full bg-black/50 p-3 rounded-xl border border-white/10 text-white font-black text-xl text-center focus:border-orange-500 outline-none"
              />
            </div>
          </div>

          {/* ✅ ADDED: GOAL + ACTIVITY + CAL/PROTEIN SUMMARY */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
            <div className="space-y-2">
              <label className="text-[8px] font-black text-gray-500 uppercase tracking-widest flex items-center space-x-1">
                <Target size={10} className="text-orange-500" /> <span>Goal</span>
              </label>
              <select
                value={profile.goal}
                onChange={(e) => setProfile({ ...profile, goal: e.target.value as any })}
                className="w-full bg-black/50 p-3 rounded-xl border border-white/10 text-white text-xs font-black uppercase tracking-widest focus:border-orange-500 outline-none"
              >
                <option value="fat_loss">Fat Loss</option>
                <option value="gain_muscle">Gain Muscle</option>
                <option value="recomp">Recomp</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-[8px] font-black text-gray-500 uppercase tracking-widest flex items-center space-x-1">
                <Activity size={10} className="text-orange-500" /> <span>Activity</span>
              </label>
              <select
                value={profile.activityLevel}
                onChange={(e) => setProfile({ ...profile, activityLevel: e.target.value as any })}
                className="w-full bg-black/50 p-3 rounded-xl border border-white/10 text-white text-xs font-black uppercase tracking-widest focus:border-orange-500 outline-none"
              >
                <option value="sedentary">Sedentary</option>
                <option value="light">Light</option>
                <option value="moderate">Moderate</option>
                <option value="very_active">Very Active</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-[8px] font-black text-gray-500 uppercase tracking-widest flex items-center space-x-1">
                <Flame size={10} className="text-orange-500" /> <span>Daily Target</span>
              </label>
              <div className="w-full bg-black/50 p-3 rounded-xl border border-orange-500/40 text-white text-center">
                <div className="text-xs font-black uppercase tracking-widest text-gray-400">Calories & Protein</div>
                <div className="text-lg font-black text-orange-400">{calculatedCalories} kcal</div>
                <div className="text-[10px] font-black text-emerald-400 mt-1">Protein ~ {dailyProteinTarget}g/day</div>
              </div>
            </div>
          </div>
        </section>

        <button 
          onClick={handleStartCoaching}
          className="w-full py-5 bg-orange-500 hover:bg-orange-400 text-black rounded-2xl font-black text-lg uppercase italic tracking-tighter shadow-xl shadow-orange-500/20 transition-all active:scale-95 flex items-center justify-center space-x-3"
        >
          <Zap size={20} fill="currentColor" />
          <span>Calibrate Engine</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[75dvh] w-full max-w-4xl mx-auto bg-black border border-orange-500/20 sm:rounded-[48px] overflow-hidden shadow-2xl relative">
      <div className={`absolute top-4 right-4 z-20 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${usageStatus.allowed ? 'bg-emerald-500/90 text-black border-emerald-500' : 'bg-rose-500/90 text-black border-rose-500'}`}>
        {usageStatus.remaining} uses left
      </div>

      <div className="bg-gray-900/90 border-b border-orange-500/20 px-6 py-4 flex items-center justify-between backdrop-blur-xl relative z-10">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center text-black shadow-lg">
            {selectedPersona.id === 'strict' ? <Swords size={20} /> : selectedPersona.id === 'supportive' ? <Zap size={20} /> : <Activity size={20} />}
          </div>
          <div>
            <h3 className="font-black text-white text-lg tracking-tight uppercase italic">{selectedPersona.name}</h3>
            <p className="text-[8px] font-black text-orange-500 uppercase tracking-[0.2em]">
              {profile.goal.replace('_', ' ')} protocol • {profile.calorieTarget} kcal • ~{dailyProteinTarget}g protein
            </p>
          </div>
        </div>
        <button onClick={() => setSetupMode(true)} className="p-2 bg-white/5 rounded-lg text-gray-500 hover:text-white transition-all"><RefreshCcw size={14} /></button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar relative z-10">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
            <div className={`flex items-start space-x-3 max-w-[92%] sm:max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${msg.role === 'user' ? 'bg-gray-800 border-white/10' : 'bg-black border-orange-500 text-orange-500'}`}>
                  {msg.role === 'user' ? <UserIcon size={14} /> : <Bot size={14} />}
              </div>
              <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-orange-500 text-black font-bold uppercase italic rounded-tr-none' 
                  : 'bg-gray-900/80 border border-white/5 text-gray-100 rounded-tl-none'
              }`}>
                {msg.text.split('\n').map((line, i) => (
                  <p key={i} className={`${line.trim() === '' ? 'h-3' : 'mb-2'} ${line.includes('|') ? 'font-mono text-[10px] whitespace-pre bg-black/40 p-3 rounded-lg border border-white/5 overflow-x-auto my-2' : ''}`}>
                    {line.startsWith('-') ? <span className="text-orange-500 mr-1.5">▶</span> : null}
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-lg bg-black border border-orange-500 flex items-center justify-center text-orange-500"><Bot size={14} /></div>
              <div className="bg-gray-900 p-4 rounded-2xl rounded-tl-none border border-white/5 flex items-center space-x-3">
                <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-orange-500 rounded-badge-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                <span className="text-[9px] font-black uppercase text-orange-500/60 tracking-widest ml-2">Cooking your plan...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="p-4 bg-gray-900/90 border-t border-orange-500/10 flex items<center space-x-3 relative z-10 backdrop-blur-2xl">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={usageStatus.allowed ? "What's your next move CHAMP? (e.g. 'Indian veg high protein meal plan')" : "Upgrade for unlimited coaching"}
          disabled={!usageStatus.allowed}
          className="flex-1 px-5 py-3.5 bg-black text-white rounded-xl border border-white/5 focus:border-orange-500/50 outline-none text-sm font-bold uppercase tracking-tight placeholder:text-gray-600 disabled:opacity-50"
        />
        <button 
          type="submit" 
          disabled={!input.trim() || isTyping || !usageStatus.allowed} 
          className="p-3.5 bg-orange-500 text-black rounded-xl hover:bg-orange-400 transition-all shadow-lg shadow-orange-500/10 active:scale-90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send size={18} strokeWidth={3} />
        </button>
      </form>
    </div>
  );
};

export default FitnessCoach;
