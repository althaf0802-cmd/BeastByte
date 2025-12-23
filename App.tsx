import React, { useState, useEffect, useMemo } from 'react';
import { 
  Camera, MessageSquare, Search, Settings as SettingsIcon,
  Crown, Scan, Activity, User as UserIcon, Clock, Plus,
  Flame, Target, Sparkles, ArrowRight, ChevronRight
} from 'lucide-react';

import { AppState, User, NutritionData, FoodLogEntry } from './types';
import { getUser, logout, checkLimit, recordScan, addToLog } from './services/userService';
import { analyzeFoodImage, searchFood } from './services/Service';

// Screens / components
import CameraCapture from './components/CameraCapture';
import NutritionDisplay from './components/NutritionDisplay';
import AuthScreen from './components/AuthScreen';
import SubscriptionPlans from './components/SubscriptionPlans';
import FitnessCoach from './components/FitnessCoach';
import FoodSearch from './components/FoodSearch';
import Settings from './components/Settings';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [appState, setAppState] = useState<AppState>(AppState.AUTH);

  // main navigation
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'coach' | 'settings'>('home');

  // scan state
  const [isScanning, setIsScanning] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<NutritionData | null>(null);

  // limits
  const [showLimitModal, setShowLimitModal] = useState<'scan' | 'coach' | null>(null);

  useEffect(() => {
    const storedUser = getUser();
    if (storedUser) {
      setUser(storedUser);
      setAppState(AppState.MAIN);
    }
  }, []);

  // daily logs + totals
  const todayLogs: FoodLogEntry[] = useMemo(() => {
    if (!user) return [];
    const dateKey = new Date().toISOString().split('T')[0];
    return user.dailyLog?.[dateKey] || [];
  }, [user]);

  const dailyStats = useMemo(
    () =>
      todayLogs.reduce(
        (acc, log) => ({
          calories: acc.calories + log.calories,
          protein: acc.protein + log.protein_g,
          carbs: acc.carbs + log.carbs_g,
          fats: acc.fats + log.fat_g,
        }),
        { calories: 0, protein: 0, carbs: 0, fats: 0 }
      ),
    [todayLogs]
  );

  const calorieGoal = 2200;
  const calorieProgress = Math.min((dailyStats.calories / calorieGoal) * 100, 100);

  // auth
  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    setAppState(AppState.MAIN);
  };

  const handleLogout = () => {
    logout();
    setUser(null);
    setAppState(AppState.AUTH);
    resetScanState();
  };

  // scan helpers
  const resetScanState = () => {
    setCapturedImage(null);
    setScanResult(null);
    setIsAnalyzing(false);
    setIsScanning(false);
  };

  const handleImageCaptured = async (imageSrc: string) => {
    if (!user) return;

    const { allowed } = checkLimit(user, 'scan');
    if (!allowed) {
      setShowLimitModal('scan');
      setIsScanning(false);
      return;
    }

    setCapturedImage(imageSrc);
    setIsScanning(false);
    setIsAnalyzing(true);

    try {
      // Groq Vision + OpenFoodFacts via Service.ts
      const data = await analyzeFoodImage(imageSrc);
      setScanResult(data);
      setUser(recordScan());
    } catch (error) {
      console.error('Analysis failed:', error);
      resetScanState();
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddToLog = (data: NutritionData) => {
    const entryData = { ...data, imageUrl: capturedImage || undefined };
    const updatedUser = addToLog(entryData as any);
    setUser(updatedUser);
    resetScanState();
    setActiveTab('home');
  };

  const onLimitReached = (type: 'scan' | 'coach') => {
    setShowLimitModal(type);
  };

  // entry screens
  if (appState === AppState.AUTH) {
    return <AuthScreen onLogin={handleLogin} />;
  }

  if (appState === AppState.SUBSCRIPTION) {
    return (
      <SubscriptionPlans
        onUpgrade={(u) => {
          setUser(u);
          setAppState(AppState.MAIN);
        }}
        onCancel={() => setAppState(AppState.MAIN)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#010409] text-[#f0f6fc] font-sans flex flex-col selection:bg-emerald-500/30">
      {/* camera overlay */}
      {isScanning && (
        <CameraCapture
          onCapture={handleImageCaptured}
          onClose={() => setIsScanning(false)}
        />
      )}

      {/* limit modal */}
      {showLimitModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={() => setShowLimitModal(null)}
          />
          <div className="bg-gray-900 border border-white/10 rounded-[40px] p-10 max-w-sm w-full relative z-10 text-center space-y-6 shadow-2xl">
            <div className="w-20 h-20 bg-amber-500/20 rounded-3xl flex items-center justify-center mx-auto border border-amber-500/30">
              <Crown className="text-amber-500" size={40} />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-white">Limit Reached</h2>
              <p className="text-gray-400 text-sm">
                You&apos;ve used your free sessions for this week.
              </p>
            </div>
            <div className="space-y-3">
              <button
                onClick={() => {
                  setShowLimitModal(null);
                  setAppState(AppState.SUBSCRIPTION);
                }}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-lg transition shadow-xl shadow-emerald-900/20 active:scale-95 flex items-center justify-center space-x-2"
              >
                <Crown size={20} />
                <span>Upgrade to Pro</span>
              </button>
              <button
                onClick={() => setShowLimitModal(null)}
                className="w-full py-4 text-gray-500 font-bold hover:text-white transition"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto pb-32">
        <div className="max-w-xl mx-auto w-full px-6 py-10">
          {/* HOME HUB (no scan result, not analyzing) */}
          {activeTab === 'home' && !scanResult && !isAnalyzing && (
            <div className="space-y-10 animate-in fade-in duration-700 slide-in-from-bottom-4">
              {/* header */}
              <div className="flex justify-between items-center px-2">
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-2xl flex items-center justify-center border border-white/10 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                      <UserIcon className="text-white" size={28} />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 border-4 border-[#010409] rounded-full" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-black tracking-tight">{user?.name}</h1>
                    <div className="flex items-center space-x-1 text-emerald-500 text-[10px] font-black uppercase tracking-widest">
                      <Flame size={12} fill="currentColor" />
                      <span>7 DAY STREAK</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('settings')}
                  className="p-3 bg-gray-900/50 rounded-2xl border border-white/5 text-gray-400 hover:text-white transition-all hover:scale-110 active:scale-90"
                >
                  <SettingsIcon size={22} />
                </button>
              </div>

              {/* free plan bar */}
              {user?.plan === 'free' && (
                <button
                  onClick={() => setAppState(AppState.SUBSCRIPTION)}
                  className="w-full bg-amber-500/10 border border-amber-500/20 p-4 rounded-3xl flex items-center justify-between group hover:bg-amber-500/20 transition-all"
                >
                  <div className="flex items-center space-x-3 text-amber-500">
                    <Crown size={18} />
                    <span className="text-[10px] font-black uppercase tracking-widest">
                      Upgrade to Pro for Unlimited Features
                    </span>
                  </div>
                  <ChevronRight
                    size={16}
                    className="text-amber-500 group-hover:translate-x-1 transition-transform"
                  />
                </button>
              )}

              {/* calories ring */}
              <div className="relative group">
                <div className="absolute inset-0 bg-emerald-500/20 blur-[100px] rounded-full -z-10 animate-pulse-slow" />
                <div className="bg-gray-900/40 border border-white/5 backdrop-blur-3xl rounded-[48px] p-10 flex flex-col items-center justify-center text-center shadow-2xl">
                  <div className="relative w-56 h-56 flex items-center justify-center">
                    <svg className="absolute inset-0 transform -rotate-90">
                      <circle
                        cx="112"
                        cy="112"
                        r="100"
                        fill="transparent"
                        stroke="rgba(255,255,255,0.03)"
                        strokeWidth="12"
                      />
                      <circle
                        cx="112"
                        cy="112"
                        r="100"
                        fill="transparent"
                        stroke="url(#gradient)"
                        strokeWidth="12"
                        strokeDasharray="628"
                        strokeDashoffset={628 - (628 * calorieProgress) / 100}
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-out"
                      />
                      <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#10b981" />
                          <stop offset="100%" stopColor="#34d399" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="relative z-10 flex flex-col items-center">
                      <span className="text-6xl font-black tracking-tighter tabular-nums">
                        {Math.round(dailyStats.calories)}
                      </span>
                      <span className="text-xs font-black uppercase tracking-[0.3em] text-gray-500 mt-1">
                        Cal / {calorieGoal}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 w-full gap-4 mt-8 pt-8 border-t border-white/5">
                    {[
                      { label: 'Prot', val: Math.round(dailyStats.protein), target: 180, color: 'text-blue-400' },
                      { label: 'Carb', val: Math.round(dailyStats.carbs), target: 250, color: 'text-amber-400' },
                      { label: 'Fats', val: Math.round(dailyStats.fats), target: 80, color: 'text-rose-400' },
                    ].map((m) => (
                      <div key={m.label} className="flex flex-col items-center">
                        <span className={`text-xl font-black ${m.color}`}>{m.val}g</span>
                        <span className="text-[9px] font-black uppercase text-gray-600 tracking-widest">
                          {m.label}
                        </span>
                        <div className="w-8 h-1 bg-gray-800 rounded-full mt-2 overflow-hidden">
                          <div
                            className={`h-full ${m.color.replace('text', 'bg')}`}
                            style={{ width: `${Math.min((m.val / m.target) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* main actions: scan vs search */}
              <div className="grid grid-cols-2 gap-4">
                {/* option 2: IMAGE SCAN FLOW */}
                <button
                  onClick={() => {
                    const { allowed } = checkLimit(user!, 'scan');
                    if (!allowed) setShowLimitModal('scan');
                    else setIsScanning(true);
                  }}
                  className="group relative bg-emerald-600 p-8 rounded-[36px] overflow-hidden transition-all hover:scale-[1.02] active:scale-95 shadow-xl shadow-emerald-900/20"
                >
                  <div className="absolute top-0 right-0 p-4 opacity-10 transform translate-x-2 -translate-y-2 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform">
                    <Camera size={80} />
                  </div>
                  <div className="relative z-10 text-left space-y-2">
                    <div className="bg-white/20 w-12 h-12 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/20">
                      <Camera size={24} className="text-white" />
                    </div>
                    <div>
                      <p className="text-white text-lg font-black tracking-tight">Scan Your Food</p>
                      <p className="text-emerald-100/60 text-xs font-medium">Groq Vision + OpenFoodFacts</p>
                    </div>
                  </div>
                </button>

                {/* option 3: TEXT SEARCH FLOW */}
                <button
                  onClick={() => setActiveTab('search')}
                  className="group relative bg-gray-900/80 p-8 rounded-[36px] border border-white/5 overflow-hidden transition-all hover:scale-[1.02] active:scale-95"
                >
                  <div className="absolute top-0 right-0 p-4 opacity-5 transform translate-x-2 -translate-y-2 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform">
                    <Search size={80} />
                  </div>
                  <div className="relative z-10 text-left space-y-2">
                    <div className="bg-emerald-500/10 w-12 h-12 rounded-2xl flex items-center justify-center border border-emerald-500/20">
                      <Search size={24} className="text-emerald-500" />
                    </div>
                    <div>
                      <p className="text-white text-lg font-black tracking-tight">Explore</p>
                      <p className="text-gray-500 text-xs font-medium">Search Library / Add Meals</p>
                    </div>
                  </div>
                </button>
              </div>

              {/* today logs */}
              <section className="space-y-6">
                <div className="flex justify-between items-center px-2">
                  <div className="flex items-center space-x-2">
                    <Clock size={16} className="text-gray-500" />
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-500">
                      Today&apos;s Journey
                    </h3>
                  </div>
                  <button
                    onClick={() => setActiveTab('search')}
                    className="text-[10px] font-black uppercase text-emerald-500 tracking-widest hover:underline"
                  >
                    View History
                  </button>
                </div>

                <div className="flex space-x-4 overflow-x-auto pb-6 custom-scrollbar snap-x snap-mandatory">
                  {todayLogs.length > 0 ? (
                    todayLogs.map((log) => (
                      <div
                        key={log.id}
                        className="snap-center shrink-0 w-44 bg-gray-900/50 rounded-[32px] border border-white/5 overflow-hidden group hover:border-emerald-500/30 transition-all"
                      >
                        <div className="h-32 bg-gray-800 relative">
                          {log.imageUrl ? (
                            <img
                              src={log.imageUrl}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center opacity-20">
                              <Activity size={32} />
                            </div>
                          )}
                          <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg text-[8px] font-black uppercase text-white border border-white/10">
                            {log.calories} kcal
                          </div>
                        </div>
                        <div className="p-4 space-y-1">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest truncate">
                            {log.food_name}
                          </p>
                          <p className="text-[8px] text-gray-600 font-bold">
                            {new Date(log.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="w-full py-12 flex flex-col items-center justify-center bg-gray-900/20 border-2 border-dashed border-white/5 rounded-[40px] text-gray-600">
                      <Target size={32} className="opacity-20 mb-3" />
                      <p className="text-xs font-black uppercase tracking-widest">
                        No fuel recorded yet
                      </p>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      const { allowed } = checkLimit(user!, 'scan');
                      if (!allowed) setShowLimitModal('scan');
                      else setIsScanning(true);
                    }}
                    className="shrink-0 w-44 h-[216px] bg-emerald-500/5 border-2 border-dashed border-emerald-500/20 rounded-[32px] flex flex-col items-center justify-center space-y-3 group hover:bg-emerald-500/10 transition-all"
                  >
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                      <Plus size={24} />
                    </div>
                    <span className="text-[10px] font-black uppercase text-emerald-500 tracking-widest">
                      Log Meal
                    </span>
                  </button>
                </div>
              </section>

              {/* option 1: COACH entry */}
              <div className="bg-indigo-600 p-8 rounded-[40px] shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-20 transform translate-x-4 -translate-y-4">
                  <MessageSquare size={120} />
                </div>
                <div className="relative z-10 flex flex-col h-full justify-between space-y-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-md border border-white/20">
                      <Sparkles size={20} className="text-white" />
                    </div>
                    <span className="text-xs font-black uppercase tracking-widest text-indigo-100">
                      Smart Training
                    </span>
                  </div>
                  <p className="text-xl font-black text-white leading-snug">
                    Need a personalized diet plan for your 7‑day mission?
                  </p>
                  <button
                    onClick={() => setActiveTab('coach')}
                    className="w-full py-4 bg-white text-indigo-600 rounded-2xl font-black hover:bg-indigo-50 transition active:scale-95 flex items-center justify-center space-x-2"
                  >
                    <span>Talk to Coach AI</span>
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* analyzing spinner for scan */}
          {isAnalyzing && (
            <div className="h-[70vh] flex flex-col items-center justify-center p-8 text-center space-y-10 animate-in zoom-in duration-500">
              <div className="relative">
                <div className="w-40 h-40 border-[8px] border-gray-900 border-t-emerald-500 rounded-full animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Scan size={48} className="text-emerald-500 animate-pulse" />
                </div>
                <div className="absolute inset-0 scale-125 border border-white/5 rounded-full animate-pulse-slow" />
              </div>
              <div className="space-y-3">
                <h2 className="text-4xl font-black tracking-tight">Groq Thinking...</h2>
                <p className="text-gray-500 font-medium text-lg max-w-xs mx-auto">
                  Deconstructing plate geometry and calculating caloric density.
                </p>
              </div>
              <div className="flex space-x-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.2}s` }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* scan result → NutritionDisplay */}
          {scanResult && !isAnalyzing && (
            <NutritionDisplay
              data={scanResult}
              imageSrc={capturedImage!}
              onReset={resetScanState}
              onAdd={handleAddToLog}
            />
          )}

          {/* text search tab (uses searchFood from Service.ts under the hood) */}
          {activeTab === 'search' && !scanResult && (
            <FoodSearch
              onAdd={handleAddToLog}
              onLimitReached={() => onLimitReached('scan')}
            />
          )}

          {/* coach tab */}
          {activeTab === 'coach' && (
            <FitnessCoach onLimitReached={() => onLimitReached('coach')} />
          )}

          {/* settings tab */}
          {activeTab === 'settings' && (
            <Settings
              user={user!}
              onManageSub={() => setAppState(AppState.MAIN)}
              onLogout={handleLogout}
            />
          )}
        </div>
      </main>

      {/* bottom nav */}
      {!isScanning && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[90%] max-w-lg z-50">
          <nav className="glass rounded-[32px] p-2 flex items-center justify-around shadow-2xl border border-white/10 ring-1 ring-white/5">
            {[
              { id: 'home', label: 'Hub', icon: Activity },
              { id: 'search', label: 'Scan', icon: Search },
              { id: 'coach', label: 'Sensei', icon: MessageSquare },
              { id: 'settings', label: 'Me', icon: UserIcon },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id as any);
                  resetScanState();
                }}
                className={`flex flex-col items-center justify-center w-16 h-16 rounded-[24px] transition-all duration-300 relative group ${
                  activeTab === item.id
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/40 scale-110'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                <item.icon size={22} strokeWidth={activeTab === item.id ? 3 : 2} />
                <span
                  className={`text-[8px] font-black uppercase tracking-widest mt-1 transition-opacity ${
                    activeTab === item.id ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {item.label}
                </span>
                {activeTab === item.id && (
                  <div className="absolute -top-1 w-1.5 h-1.5 bg-white rounded-full" />
                )}
              </button>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}

