import React, { useState } from 'react';
import { Check, Star, Crown, Zap } from 'lucide-react';
import { PlanType, User } from '../types';
import { upgradePlan } from '../services/userService';

interface SubscriptionPlansProps {
  onUpgrade: (user: User) => void;
  onCancel: () => void;
}

const PlanCard = ({ 
    title, price, duration, features, recommended, icon: Icon, type, onSelect, loading 
}: any) => (
  <button 
    onClick={() => onSelect(type)}
    disabled={loading}
    className={`relative flex flex-col p-6 rounded-3xl border-2 text-left transition-all duration-300 hover:scale-[1.02] ${
      recommended 
        ? 'bg-gray-800/80 border-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.15)]' 
        : 'bg-gray-900/50 border-gray-800 hover:border-gray-700'
    }`}
  >
    {recommended && (
      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
        MOST POPULAR
      </div>
    )}
    
    <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-2xl ${recommended ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-800 text-gray-400'}`}>
            <Icon size={24} />
        </div>
        <div className="text-right">
            <span className="text-2xl font-bold text-white">₹{price}</span>
            <span className="text-gray-500 text-sm font-medium block">{duration}</span>
        </div>
    </div>
    
    <h3 className="text-lg font-bold text-white mb-4">{title}</h3>
    
    <ul className="space-y-3 mb-6 flex-1">
      {features.map((feature: string, idx: number) => (
        <li key={idx} className="flex items-start space-x-3 text-sm text-gray-300">
          <Check size={16} className="text-emerald-500 mt-0.5 shrink-0" />
          <span>{feature}</span>
        </li>
      ))}
    </ul>

    <div className={`w-full py-3 rounded-xl font-bold text-center transition-colors ${
        recommended ? 'bg-emerald-500 text-white hover:bg-emerald-400' : 'bg-gray-800 text-white hover:bg-gray-700'
    }`}>
        {loading ? 'Processing...' : 'Choose Plan'}
    </div>
  </button>
);

const SubscriptionPlans: React.FC<SubscriptionPlansProps> = ({ onUpgrade, onCancel }) => {
  const [processing, setProcessing] = useState<PlanType | null>(null);

  const handleSelect = async (plan: PlanType) => {
    setProcessing(plan);
    try {
        const updatedUser = await upgradePlan(plan);
        onUpgrade(updatedUser);
    } catch (e) {
        console.error(e);
        setProcessing(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 p-4 sm:p-8 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-12">
        <div className="text-center space-y-4 pt-8">
            <h2 className="text-4xl font-extrabold text-white">Unlock Your Full Potential</h2>
            <p className="text-gray-400 max-w-2xl mx-auto text-lg">
                Get unlimited food analysis, personalized AI coaching, and detailed macro tracking to crush your fitness goals.
            </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <PlanCard 
                title="Starter"
                price="59"
                duration="per month"
                type="monthly"
                icon={Zap}
                features={[
                    "Unlimited Food Scans",
                    "Basic Macro Tracking",
                    "Standard Support",
                    "Cancel Anytime"
                ]}
                onSelect={handleSelect}
                loading={processing === 'monthly'}
            />
            <PlanCard 
                title="Pro Value"
                price="399"
                duration="per 6 months"
                type="biannual"
                icon={Star}
                recommended={true}
                features={[
                    "Everything in Starter",
                    "Priority AI Coach Access",
                    "Detailed Health Insights",
                    "Save ₹154 vs Monthly"
                ]}
                onSelect={handleSelect}
                loading={processing === 'biannual'}
            />
            <PlanCard 
                title="Elite Annual"
                price="899"
                duration="per year"
                type="annual"
                icon={Crown}
                features={[
                    "All Pro Features",
                    "Advanced Trend Analysis",
                    "Beta Features Access",
                    "Best Value (Save ₹300+)"
                ]}
                onSelect={handleSelect}
                loading={processing === 'annual'}
            />
        </div>

        <div className="text-center">
            <button onClick={onCancel} className="text-gray-500 hover:text-white transition-colors text-sm font-medium">
                No thanks, I'll stick to the free plan
            </button>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionPlans;