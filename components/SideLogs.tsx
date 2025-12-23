import React from 'react';
import { User, FoodLogEntry } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Calendar, TrendingUp } from 'lucide-react';

interface SideLogsProps {
  user: User;
}

const SideLogs: React.FC<SideLogsProps> = ({ user }) => {
  const today = new Date().toISOString().split('T')[0];
  const logs = user.dailyLog?.[today] || [];

  const totalMacros = logs.reduce((acc, curr) => ({
    calories: acc.calories + curr.calories,
    protein: acc.protein + curr.protein_g,
    carbs: acc.carbs + curr.carbs_g,
    fat: acc.fat + curr.fat_g,
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  const chartData = [
    { name: 'Protein', value: totalMacros.protein, color: '#3B82F6' },
    { name: 'Carbs', value: totalMacros.carbs, color: '#EAB308' },
    { name: 'Fat', value: totalMacros.fat, color: '#EF4444' },
  ];

  const hasData = logs.length > 0;

  return (
    <div className="bg-gray-900 border-l border-gray-800 h-full flex flex-col w-full">
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center space-x-2 text-emerald-400 mb-1">
            <Calendar size={18} />
            <span className="font-bold uppercase tracking-wider text-xs">Today's Log</span>
        </div>
        <h2 className="text-2xl font-bold text-white">Daily Summary</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
        {/* Macro Summary */}
        <div className="bg-gray-800/50 rounded-2xl p-4 border border-gray-700">
             <div className="flex justify-between items-center mb-4">
                 <div>
                     <span className="text-gray-400 text-sm">Calories</span>
                     <div className="text-2xl font-bold text-white">{Math.round(totalMacros.calories)} <span className="text-xs text-gray-500 font-normal">kcal</span></div>
                 </div>
                 {hasData && (
                    <div className="w-16 h-16">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={chartData} cx="50%" cy="50%" innerRadius={20} outerRadius={30} dataKey="value" stroke="none">
                                    {chartData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                 )}
             </div>
             
             <div className="space-y-3">
                 <div className="space-y-1">
                     <div className="flex justify-between text-xs">
                         <span className="text-blue-400">Protein</span>
                         <span className="text-gray-300">{Math.round(totalMacros.protein)}g</span>
                     </div>
                     <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                         <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min((totalMacros.protein / 150) * 100, 100)}%` }}></div>
                     </div>
                 </div>
                 <div className="space-y-1">
                     <div className="flex justify-between text-xs">
                         <span className="text-yellow-400">Carbs</span>
                         <span className="text-gray-300">{Math.round(totalMacros.carbs)}g</span>
                     </div>
                     <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                         <div className="h-full bg-yellow-500 rounded-full" style={{ width: `${Math.min((totalMacros.carbs / 250) * 100, 100)}%` }}></div>
                     </div>
                 </div>
                 <div className="space-y-1">
                     <div className="flex justify-between text-xs">
                         <span className="text-red-400">Fat</span>
                         <span className="text-gray-300">{Math.round(totalMacros.fat)}g</span>
                     </div>
                     <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                         <div className="h-full bg-red-500 rounded-full" style={{ width: `${Math.min((totalMacros.fat / 70) * 100, 100)}%` }}></div>
                     </div>
                 </div>
             </div>
        </div>

        {/* Recent Entries */}
        <div>
            <div className="flex items-center space-x-2 mb-4 text-gray-300">
                <TrendingUp size={16} />
                <span className="font-semibold text-sm">Recent Entries</span>
            </div>
            
            {hasData ? (
                <div className="space-y-3">
                    {[...logs].reverse().map((log) => (
                        <div key={log.id} className="bg-gray-800/30 p-3 rounded-xl border border-gray-800 flex justify-between items-center group hover:bg-gray-800/60 transition">
                            <div>
                                <h4 className="font-medium text-white text-sm">{log.food_name}</h4>
                                <span className="text-xs text-gray-500">{new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            </div>
                            <div className="text-right">
                                <span className="block text-emerald-400 font-bold text-sm">{log.calories}</span>
                                <span className="text-xs text-gray-500">kcal</span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-8 text-gray-500 text-sm border-2 border-dashed border-gray-800 rounded-xl">
                    No food logged today.
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default SideLogs;