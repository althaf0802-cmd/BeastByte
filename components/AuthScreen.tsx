import React, { useState } from 'react';
import { Flame, ArrowRight, Sparkles, Crown } from 'lucide-react';
import { mockLogin } from '../services/userService';
import { User } from '../types';

interface AuthScreenProps {
  onLogin: (user: User) => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const user = await mockLogin(email);
      onLogin(user);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-orange-900/20 via-gray-950 to-gray-950">
      
      <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 bg-orange-500/10 rounded-2xl flex items-center justify-center border border-orange-500/20 backdrop-blur-xl shadow-[0_0_30px_rgba(249,115,22,0.2)]">
            <Flame className="w-10 h-10 text-orange-500" />
          </div>
          <h1 className="text-5xl font-black tracking-tighter text-white uppercase italic">
            Beast<span className="text-orange-500">Byte</span> AI
          </h1>
          <p className="text-gray-400 text-lg font-medium">
            Elite Human Optimization & Tactical Fueling.
          </p>
          
          {/* ✅ PRO BADGE - Shows if user already pro */}
          <div className="flex items-center justify-center space-x-2 bg-emerald-500/20 border border-emerald-500/30 px-4 py-2 rounded-full">
            <Crown className="w-4 h-4 text-emerald-400" />
            {/* <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300">PRO READY</span> */}
          </div>
        </div>

        <div className="bg-gray-900/50 backdrop-blur-xl p-8 rounded-[40px] border border-gray-800 shadow-2xl">
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="email" className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1"> EMAIL</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter Your Email"
                className="w-full px-5 py-4 bg-gray-950/50 border border-gray-700 rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500 transition-all font-bold"
              />
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 bg-orange-600 hover:bg-orange-500 text-black rounded-2xl font-black text-xl uppercase italic tracking-tighter shadow-lg shadow-orange-900/20 transition-all flex items-center justify-center space-x-3 active:scale-[0.98]"
            >
              {loading ? (
                <div className="w-6 h-6 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              ) : (
                <>
                  <span>Initiate Protocol</span>
                  <ArrowRight size={22} />
                </>
              )}
            </button>
          </form>

          {/* ✅ FREE TIER INFO */}
          <div className="mt-8 pt-6 border-t border-orange-500/20">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-black text-emerald-400">10</div>
                <div className="text-[9px] uppercase font-black text-gray-500 tracking-wider mt-1">Daily Scans</div>
              </div>
              <div>
                <div className="text-2xl font-black text-emerald-400">10</div>
                <div className="text-[9px] uppercase font-black text-gray-500 tracking-wider mt-1">Coach Chats</div>
              </div>
              <div>
                <div className="text-2xl font-black text-orange-400">∞</div>
                <div className="text-[9px] uppercase font-black text-gray-500 tracking-wider mt-1">Food Search</div>
              </div>
            </div>
          </div>
        </div>

        {/* <div className="flex items-center justify-center space-x-6 text-[10px] font-black uppercase tracking-widest text-gray-600">
          <div className="flex items-center space-x-2">
            <Sparkles size={14} className="text-orange-400" />
            <span>Gemini 3 Pro Engine</span>
          </div>
          <div className="w-1 h-1 bg-gray-800 rounded-full"></div>
          <span>Encrypted Data</span>
          <div className="w-1 h-1 bg-gray-800 rounded-full"></div>
          <span>Pro Unlimited</span>
        </div> */}
      </div>
    </div>
  );
};

export default AuthScreen;
