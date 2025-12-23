import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Loader2, Plus, Mic, MicOff, Sparkles, Scale, RefreshCw, AlertCircle, Crown 
} from 'lucide-react';
import { searchFood } from "../services/Service";
import { NutritionData, User } from '../types';
// ✅ CORRECT - Remove canUseFeature, use inline logic
import { getUser, recordScan, addToLog } from '../services/userService';

interface FoodSearchProps {
  onAdd: (data: NutritionData) => void;
  onLimitReached?: () => void;
}

const FoodSearch: React.FC<FoodSearchProps> = ({ onAdd, onLimitReached }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NutritionData | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  
  // Quantity adjustment state (same as NutritionDisplay)
  const [userQuantity, setUserQuantity] = useState(100);
  const [inputValue, setInputValue] = useState('100');
  const [isUpdating, setIsUpdating] = useState(false);
  
  const [recognition, setRecognition] = useState<any>(null);

  // ✅ FIXED: Subscription status with proper null checks
  const isPro = user?.isPro && user.proUntil && new Date(user.proUntil) > new Date();
  const today = new Date().toISOString().split('T')[0];
  const todayScans = user?.featureUsage?.[today]?.scans || 0;
  const remainingScans = isPro ? '∞' : (10 - todayScans > 0 ? `${10 - todayScans}` : '0');

  useEffect(() => {
    const currentUser = getUser();
    setUser(currentUser);
    
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setQuery(transcript);
        setIsRecording(false);
        triggerSearch(transcript);
      };

      rec.onerror = () => setIsRecording(false);
      rec.onend = () => setIsRecording(false);

      setRecognition(rec);
    }
  }, []);

  // Reset quantity when new search result comes in
  useEffect(() => {
    if (result) {
      setUserQuantity(result.estimated_quantity || 100);
      setInputValue((result.estimated_quantity || 100).toString());
    }
  }, [result]);

  // Live scaling logic (same as NutritionDisplay)
  const ratio = useMemo(() => {
    if (!result || typeof result.estimated_quantity !== 'number' || result.estimated_quantity <= 0) return 1;
    return userQuantity / result.estimated_quantity;
  }, [userQuantity, result]);

  // ✅ FIXED: Proper type for scaled
  const scaled = useMemo(() => {
    if (!result) return null;
    try {
      const vals = {
        calories: Math.round(result.calories * ratio),
        protein: (result.protein_g * ratio).toFixed(1),
        carbs: (result.carbs_g * ratio).toFixed(1),
        fat: (result.fat_g * ratio).toFixed(1),
        fiber: (result.fiber_g * ratio).toFixed(1),
      };

      const isValid = Object.values(vals).every(val => {
        const num = parseFloat(val.toString());
        return isFinite(num) && !isNaN(num);
      });

      if (!isValid) throw new Error("Calculation resulted in invalid values");
      return { ...vals, error: false } as {
        calories: number;
        protein: string;
        carbs: string;
        fat: string;
        fiber: string;
        error: boolean;
      };
    } catch (e) {
      console.error("Scaling error:", e);
      return { calories: 0, protein: '0', carbs: '0', fat: '0', fiber: '0', error: true } as {
        calories: number;
        protein: string;
        carbs: string;
        fat: string;
        fiber: string;
        error: boolean;
      };
    }
  }, [result, ratio]);

  // Sync input with slider
  useEffect(() => {
    if (result) {
      setInputValue(userQuantity.toString());
      setIsUpdating(true);
      const timer = setTimeout(() => setIsUpdating(false), 300);
      return () => clearTimeout(timer);
    }
  }, [userQuantity]);

  const triggerSearch = async (searchTerm: string) => {
    if (!searchTerm.trim()) return;

    setLoading(true);
    setResult(null);
    try {
      const data = await searchFood(searchTerm);
      setResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    triggerSearch(query);
  };

  const toggleRecording = () => {
    if (isRecording) {
      recognition?.stop();
    } else {
      setQuery('');
      recognition?.start();
      setIsRecording(true);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num >= 0) {
      setUserQuantity(num);
    }
  };

  const setMultiplier = (multiplier: number) => {
    if (!result) return;
    const newQty = Math.round((result.estimated_quantity || 100) * multiplier * 10) / 10;
    setUserQuantity(newQty);
  };

  // ✅ FIXED: Type-safe handleAdd
  const handleAdd = () => {
    if (!result || !scaled || scaled.error || !user) return;

    // ✅ Record search usage (unlimited for marketing, but tracks engagement)
    recordScan(); 
    
    // ✅ FIXED: Type-safe NutritionData
    const scaledData: NutritionData = {
      ...result,
      calories: scaled.calories,
      protein_g: parseFloat(scaled.protein),
      carbs_g: parseFloat(scaled.carbs),
      fat_g: parseFloat(scaled.fat),
      fiber_g: parseFloat(scaled.fiber),
      estimated_quantity: userQuantity,
    };

    // Add directly to daily log
    addToLog(scaledData);
    
    // Call parent callback
    onAdd(scaledData);
    
    // Clear search after adding
    setQuery('');
    setResult(null);
  };

  const variance = result ? Math.round((ratio - 1) * 100) : 0;

  return (
    <div className="w-full h-full p-4 sm:p-8 flex flex-col max-w-2xl mx-auto space-y-10">
      {/* ✅ PRO HEADER WITH COUNTER */}
      <div className="flex items-center justify-between mb-6 p-4 bg-gray-900/50 rounded-3xl border border-gray-800 backdrop-blur-xl">
        <div className="flex items-center space-x-2">
          <Sparkles className="text-emerald-400" size={20} />
          <span className="font-black text-[12px] uppercase tracking-wider text-emerald-400">
            Unlimited Food Search
          </span>
        </div>
        <div className="flex items-center space-x-3">
          {isPro ? (
            <div className="flex items-center space-x-1 bg-emerald-500/20 border border-emerald-500/30 px-3 py-1 rounded-full">
              <Crown className="w-3 h-3 text-emerald-400" />
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">PRO</span>
            </div>
          ) : (
            <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
              remainingScans === '0' 
                ? 'bg-rose-500/20 border-rose-500/30 text-rose-400' 
                : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
            }`}>
              {remainingScans} Scans Left
            </div>
          )}
        </div>
      </div>

      <div className="text-center space-y-3">
        <h2 className="text-3xl font-black text-white">Food Explorer</h2>
        <div className="flex flex-col items-center space-y-2">
          <p className="text-gray-500 text-sm">Search or speak to analyze complex meals instantly.</p>
          <div className="flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Unlimited Free Search</span>
          </div>
        </div>
      </div>

      <div className="relative group">
        <form onSubmit={handleSearch}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., Bowl of muesli with almond milk..."
            className="w-full pl-14 pr-32 py-5 bg-gray-900 border border-gray-800 rounded-[28px] text-white focus:outline-none focus:border-emerald-500 transition-all shadow-xl"
          />
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-600" size={20} />
          
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center space-x-2">
            <button 
              type="button"
              onClick={toggleRecording}
              className={`p-3 rounded-2xl transition-all ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-800 text-gray-400 hover:text-white'}`}
            >
              {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
            </button>
            <button 
              type="submit"
              disabled={loading || !query}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-sm disabled:opacity-50 transition-all active:scale-95 shadow-lg shadow-emerald-900/20"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : "Search"}
            </button>
          </div>
        </form>
        {isRecording && (
          <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 flex items-center space-x-3 text-red-500 font-black text-[10px] uppercase tracking-widest">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
            <span>Listening to your meal...</span>
          </div>
        )}
      </div>

      {result && scaled && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
          {/* Header with image-style display */}
          <div className="bg-gray-900 border border-gray-800 rounded-[40px] p-8 text-center overflow-hidden shadow-2xl relative">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-blue-500/5 rounded-[40px] -z-10" />
            <div className="relative z-10">
              <h3 className="text-3xl font-black text-white mb-2">{result.food_name}</h3>
              <div className="flex items-center justify-center space-x-4 mb-4">
                <div className="flex items-center space-x-2 text-emerald-400">
                  <Sparkles size={20} />
                  <span className={`font-black text-4xl tracking-tight transition-transform duration-200 ${isUpdating ? 'scale-110' : 'scale-100'}`}>
                    {scaled.calories} 
                    <span className="text-lg font-bold opacity-80 ml-1">kcal</span>
                  </span>
                </div>
                {variance !== 0 && (
                  <div className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-widest border transition-all ${variance > 0 ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-blue-500/10 border-blue-500/30 text-blue-400'}`}>
                    {variance > 0 ? '+' : ''}{variance}% Serving
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quantity Controller (identical to NutritionDisplay) */}
          <div className="bg-gray-900/60 p-8 rounded-[40px] border border-gray-800 backdrop-blur-md space-y-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 text-gray-400">
                <Scale size={20} className="text-emerald-500" />
                <span className="font-black text-[10px] uppercase tracking-[0.2em]">Adjust Portion</span>
              </div>
              
              <div className="flex items-center space-x-2 bg-gray-950 p-2 rounded-2xl border border-gray-800 focus-within:border-emerald-500/50 transition-all">
                <input 
                  type="number"
                  value={inputValue}
                  onChange={handleInputChange}
                  className="bg-transparent text-white font-black text-xl w-16 text-center focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="text-[10px] text-gray-600 uppercase font-black pr-2">{result.unit || 'g'}</span>
              </div>
            </div>

            {/* Quick Multipliers */}
            <div className="grid grid-cols-4 gap-2">
              {[0.5, 1.0, 1.5, 2.0].map((m) => (
                <button
                  key={m}
                  onClick={() => setMultiplier(m)}
                  className={`py-2.5 rounded-xl text-[10px] font-black transition-all border ${
                    Math.abs(ratio - m) < 0.05 
                      ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/20' 
                      : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white hover:border-gray-600'
                  }`}
                >
                  {m}x
                </button>
              ))}
            </div>
            
            <input 
              type="range" 
              min={Math.max(1, Math.round((result.estimated_quantity || 100) * 0.1))} 
              max={Math.round((result.estimated_quantity || 100) * 4)} 
              step={(result.unit || 'g') === 'piece' ? 0.5 : 5}
              value={userQuantity} 
              onChange={(e) => setUserQuantity(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            
            <div className="flex justify-between text-[8px] text-gray-600 font-black uppercase tracking-widest px-1">
              <span>Snack</span>
              <button onClick={() => setMultiplier(1.0)} className="hover:text-emerald-500 transition-colors">
                Original ({Math.round(result.estimated_quantity || 100)})
              </button>
              <span>Meal</span>
            </div>
          </div>

          {/* ✅ FIXED: Macros Grid - safe optional chaining */}
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Protein', value: scaled.protein, color: 'text-blue-400', bg: 'bg-blue-500/5', border: 'border-blue-500/10' },
              { label: 'Carbs', value: scaled.carbs, color: 'text-amber-400', bg: 'bg-amber-500/5', border: 'border-amber-500/10' },
              { label: 'Fats', value: scaled.fat, color: 'text-rose-400', bg: 'bg-rose-500/5', border: 'border-rose-500/10' },
              { label: 'Fiber', value: scaled.fiber, color: 'text-emerald-400', bg: 'bg-emerald-500/5', border: 'border-emerald-500/10' },
            ].map(m => (
              <div key={m.label} className={`${m.bg} ${m.border} p-6 rounded-[32px] border backdrop-blur-sm transition-all duration-200 ${isUpdating ? 'scale-95 opacity-80' : 'scale-100 opacity-100'}`}>
                <span className={`block text-3xl font-black ${m.color} tracking-tighter`}>{m.value}<span className="text-xs ml-0.5">g</span></span>
                <span className="text-[10px] text-gray-500 uppercase font-black tracking-[0.2em] mt-1 block">{m.label}</span>
              </div>
            ))}
          </div>

          {/* AI Insight */}
          <div className="bg-indigo-500/10 border border-indigo-500/20 p-6 rounded-[36px] flex items-start space-x-5 shadow-2xl relative overflow-hidden group">
            <div className="p-3 bg-indigo-500/20 rounded-2xl ring-1 ring-indigo-400/30">
              <Sparkles className="text-indigo-400 shrink-0" size={24} />
            </div>
            <div className="space-y-1 relative z-10">
              <span className="text-[10px] text-indigo-400 font-black uppercase tracking-[0.2em]">AI Insight</span>
              <p className="text-indigo-50/90 text-sm leading-relaxed font-medium italic">
                "{result.health_tip}"
              </p>
            </div>
          </div>

          {/* ✅ UPGRADED Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-6">
            <button 
              onClick={handleAdd}
              disabled={scaled?.error || !user}
              className={`col-span-2 py-6 rounded-[28px] font-black text-xl flex items-center justify-center space-x-3 shadow-2xl transition-all active:scale-95 ${
                isPro 
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40' 
                  : 'bg-emerald-500/80 hover:bg-emerald-500 text-white/90 border border-emerald-500/30 shadow-emerald-500/20'
              } disabled:opacity-50 disabled:bg-gray-800`}
            >
              <Plus size={24} />
              <span>{isPro ? 'Add to Log (Unlimited)' : 'Add to Daily Log'}</span>
            </button>
            <button 
              onClick={() => {
                setResult(null);
                setQuery('');
              }} 
              className="py-5 bg-transparent text-gray-400 rounded-[28px] font-black text-sm flex items-center justify-center space-x-2 border border-gray-800 hover:bg-gray-900/50 hover:text-white transition-all active:scale-95"
            >
              <RefreshCw size={18} />
              <span>New Search</span>
            </button>
          </div>
        </div>
      )}

      {!result && !loading && (
        <div className="flex-1 flex flex-col items-center justify-center text-gray-500 pt-20">
          <Sparkles size={48} className="mb-6 opacity-20" />
          <p className="text-lg font-black uppercase tracking-widest text-center">Search any food to get instant nutrition</p>
          <p className="text-sm mt-2 text-center opacity-75">Works with Indian foods, global brands, and complex meals</p>
        </div>
      )}
    </div>
  );
};

export default FoodSearch;
