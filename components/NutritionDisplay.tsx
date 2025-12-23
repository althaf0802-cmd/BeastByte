import React, { useState, useMemo, useEffect } from 'react';
import { User } from '../types';
import { NutritionData } from '../types';
import { RefreshCw, Activity, Scale, Plus, Sparkles, AlertCircle, Edit3, Percent, Crown } from 'lucide-react';
import { recordScan, addToLog, getUser } from '../services/userService';
interface NutritionDisplayProps {
  data: NutritionData;
  imageSrc: string;
  onReset: () => void;
  onAdd?: (scaledData: NutritionData) => void;
  onLimitReached?: () => void;  // ✅ NEW: Pro modal trigger
}

const NutritionDisplay: React.FC<NutritionDisplayProps> = ({ 
  data, 
  imageSrc, 
  onReset, 
  onAdd, 
  onLimitReached 
}) => {
  const [userQuantity, setUserQuantity] = useState(data.estimated_quantity);
  const [inputValue, setInputValue] = useState(data.estimated_quantity.toString());
  const [isUpdating, setIsUpdating] = useState(false);
  const user = getUser();  // ✅ Get user for pro status

  // ✅ PRO BADGE - Show if user is Pro
  const isPro = user?.isPro && user.proUntil && new Date(user.proUntil) > new Date();
  const today = new Date().toISOString().split('T')[0];
  const todayScans = user?.featureUsage?.[today]?.scans || 0;
  const hasScansLeft = 10 - todayScans > 0;

  // Synchronize input value with slider state
  useEffect(() => {
    setInputValue(userQuantity.toString());
    setIsUpdating(true);
    const timer = setTimeout(() => setIsUpdating(false), 300);
    return () => clearTimeout(timer);
  }, [userQuantity]);

  // Dynamic scaling logic with safety checks
  const ratio = useMemo(() => {
    if (typeof data.estimated_quantity !== 'number' || data.estimated_quantity <= 0) return 1;
    return userQuantity / data.estimated_quantity;
  }, [userQuantity, data.estimated_quantity]);

  const scaled = useMemo(() => {
    try {
      const vals = {
        calories: Math.round(data.calories * ratio),
        protein: (data.protein_g * ratio).toFixed(1),
        carbs: (data.carbs_g * ratio).toFixed(1),
        fat: (data.fat_g * ratio).toFixed(1),
        fiber: (data.fiber_g * ratio).toFixed(1),
      };

      const isValid = Object.values(vals).every(val => {
        const num = parseFloat(val.toString());
        return isFinite(num) && !isNaN(num);
      });

      if (!isValid) throw new Error("Calculation resulted in invalid values");
      
      return { ...vals, error: false };
    } catch (e) {
      console.error("Scaling error:", e);
      return { calories: 0, protein: '0', carbs: '0', fat: '0', fiber: '0', error: true };
    }
  }, [data, ratio]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num >= 0) {
      setUserQuantity(num);
    }
  };

  const setMultiplier = (multiplier: number) => {
    const newQty = Math.round(data.estimated_quantity * multiplier * 10) / 10;
    setUserQuantity(newQty);
  };

  // ✅ UPDATED: Add to log with subscription check
  const handleAdd = () => {
    if (scaled.error) return;
    
    // ✅ Record scan usage BEFORE adding (scan already used to get here)
    recordScan();
    
    if (onAdd) {
      onAdd({
        ...data,
        calories: scaled.calories,
        protein_g: parseFloat(scaled.protein),
        carbs_g: parseFloat(scaled.carbs),
        fat_g: parseFloat(scaled.fat),
        fiber_g: parseFloat(scaled.fiber),
        estimated_quantity: userQuantity,
      });
    }
    
    // Add directly to daily log
    addToLog({
      ...data,
      calories: scaled.calories,
      protein_g: parseFloat(scaled.protein),
      carbs_g: parseFloat(scaled.carbs),
      fat_g: parseFloat(scaled.fat),
      fiber_g: parseFloat(scaled.fiber),
      estimated_quantity: userQuantity,
    });
  };

  // Variance calculation for visual feedback
  const variance = Math.round((ratio - 1) * 100);

  // ✅ REMAINING SCANS COUNTER
  const remainingScans = isPro 
    ? '∞' 
    : (hasScansLeft ? '10+' : '0');

  return (
    <div className="w-full max-w-lg mx-auto pb-32 animate-in fade-in slide-in-from-bottom-6 duration-500">
      {/* ✅ PRO HEADER WITH COUNTER */}
      <div className="flex items-center justify-between mb-6 p-4 bg-gray-900/50 rounded-3xl border border-gray-800 backdrop-blur-xl">
        <div className="flex items-center space-x-2">
          <Sparkles className="text-emerald-400" size={20} />
          <span className="font-black text-[12px] uppercase tracking-wider text-emerald-400">
            AI Scan Complete
          </span>
        </div>
        <div className="flex items-center space-x-3">
          {isPro ? (
            <div className="flex items-center space-x-1 bg-emerald-500/20 border border-emerald-500/30 px-3 py-1 rounded-full">
              <Crown className="w-3 h-3 text-emerald-400" />
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">PRO ∞</span>
            </div>
          ) : (
            <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
              remainingScans === '0' 
                ? 'bg-rose-500/20 border-rose-500/30 text-rose-400' 
                : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
            }`}>
              {remainingScans} Scans
            </div>
          )}
        </div>
      </div>

      <div className="relative w-full h-72 rounded-b-[56px] overflow-hidden shadow-2xl mb-8 group">
        <img src={imageSrc} alt="Food Analysis" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/40 to-transparent"></div>
        
        <div className="absolute bottom-8 left-8 right-8 space-y-2">
            <h2 className="text-4xl font-black text-white drop-shadow-lg tracking-tight">{data.food_name}</h2>
            {!scaled.error && (
              <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2 text-emerald-400">
                      <Activity size={20} />
                      <span className={`font-black text-3xl tracking-tight transition-transform duration-200 ${isUpdating ? 'scale-110' : 'scale-100'}`}>
                        {scaled.calories} 
                        <span className="text-xs font-bold uppercase opacity-70 ml-1">kcal</span>
                      </span>
                  </div>
                  {variance !== 0 && (
                    <div className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-colors ${variance > 0 ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' : 'bg-blue-500/10 border-blue-500/30 text-blue-400'}`}>
                       {variance > 0 ? '+' : ''}{variance}% Serving
                    </div>
                  )}
              </div>
            )}
        </div>
      </div>

      <div className="px-6 space-y-8">
        {scaled.error ? (
        <div className="bg-red-500/10 border border-red-500/20 p-8 rounded-[32px] text-center space-y-4 animate-in zoom-in duration-300">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="text-red-500" size={32} />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-black text-white">Calculation Error</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Portion size limits exceeded. Reset to original serving?
              </p>
            </div>
            <button 
              onClick={() => {
                setUserQuantity(data.estimated_quantity);
                setInputValue(data.estimated_quantity.toString());
              }}
              className="px-6 py-3 bg-red-500 text-white rounded-2xl font-bold text-sm transition hover:bg-red-600 active:scale-95"
            >
              Reset to AI Estimate
            </button>
          </div>
        ) : (
          <>
            {/* Dynamic Quantity Controller */}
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
                        <span className="text-[10px] text-gray-600 uppercase font-black pr-2">{data.unit}</span>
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
                  min={Math.max(1, Math.round(data.estimated_quantity * 0.1))} 
                  max={Math.round(data.estimated_quantity * 4)} 
                  step={data.unit === 'pieces' ? 0.5 : 5}
                  value={userQuantity} 
                  onChange={(e) => setUserQuantity(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                
                <div className="flex justify-between text-[8px] text-gray-600 font-black uppercase tracking-widest px-1">
                    <span>Snack</span>
                    <button onClick={() => setMultiplier(1.0)} className="hover:text-emerald-500 transition-colors">Original ({data.estimated_quantity})</button>
                    <span>Meal</span>
                </div>
            </div>

            {/* Macros Grid */}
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

            {/* AI Insight Section */}
            <div className="bg-indigo-500/10 border border-indigo-500/20 p-6 rounded-[36px] flex items-start space-x-5 shadow-2xl relative overflow-hidden group">
                <div className="p-3 bg-indigo-500/20 rounded-2xl ring-1 ring-indigo-400/30">
                    <Sparkles className="text-indigo-400 shrink-0" size={24} />
                </div>
                <div className="space-y-1 relative z-10">
                    <span className="text-[10px] text-indigo-400 font-black uppercase tracking-[0.2em]">Coach Insight</span>
                    <p className="text-indigo-50/90 text-sm leading-relaxed font-medium italic">
                      "{data.health_tip}"
                    </p>
                </div>
            </div>
          </>
        )}

        <div className="grid grid-cols-1 gap-3 pt-6">
            <button 
                onClick={handleAdd}
                disabled={scaled.error}
                className={`w-full py-6 rounded-[28px] font-black text-xl flex items-center justify-center space-x-3 shadow-2xl transition-all active:scale-95 ${
                  isPro 
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/40' 
                    : 'bg-emerald-500/80 hover:bg-emerald-500 text-white/90 border border-emerald-500/30 shadow-emerald-500/20'
                }`}
            >
                <Plus size={24} />
                <span>{isPro ? 'Add to Daily Log (∞)' : 'Add to Daily Log'}</span>
            </button>
            <button 
                onClick={onReset} 
                className="w-full py-5 bg-transparent text-gray-400 rounded-[28px] font-black text-sm flex items-center justify-center space-x-2 border border-gray-800 hover:bg-gray-900/50 hover:text-white transition-all active:scale-95"
            >
                <RefreshCw size={18} />
                <span>Discard & Rescan</span>
            </button>
        </div>
      </div>
    </div>
  );
};

export default NutritionDisplay;

