
import React, { useState } from 'react';
import { User, PlanType } from '../types';
import { 
  User as UserIcon, Crown, CreditCard, Bell, Shield, 
  LogOut, ChevronRight, ArrowLeft, Download, Trash2, 
  CheckCircle2, FileText, Lock, Activity, QrCode, Wallet,
  Smartphone, ShieldCheck, AlertCircle, Camera, Search, Loader2,
  RefreshCcw
} from 'lucide-react';
import { clearScanHistory } from '../services/userService';

interface SettingsProps {
  user: User;
  onManageSub: () => void;
  onLogout: () => void;
}

type SettingsView = 'main' | 'billing' | 'privacy' | 'link_upi';

const SettingItem = ({ icon: Icon, label, value, onClick, highlight, danger }: any) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center justify-between p-4 bg-gray-900/50 hover:bg-gray-800/50 border border-gray-800 rounded-2xl transition-all group ${danger ? 'hover:border-red-500/30' : ''}`}
  >
    <div className="flex items-center space-x-4">
        <div className={`p-2.5 rounded-xl ${
          highlight ? 'bg-emerald-500/20 text-emerald-400' : 
          danger ? 'bg-red-500/10 text-red-400' : 
          'bg-gray-800 text-gray-400 group-hover:text-white'
        }`}>
            <Icon size={20} />
        </div>
        <span className={`font-bold ${danger ? 'text-red-400' : 'text-gray-200'}`}>{label}</span>
    </div>
    <div className="flex items-center space-x-2">
        {value && <span className="text-sm text-gray-500 font-medium">{value}</span>}
        {!danger && <ChevronRight size={18} className="text-gray-600 group-hover:text-gray-300" />}
    </div>
  </button>
);

const Settings: React.FC<SettingsProps> = ({ user, onManageSub, onLogout }) => {
  const [view, setView] = useState<SettingsView>('main');
  const [upiId, setUpiId] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{name: string, bank: string} | null>(null);
  const [linkedUpi, setLinkedUpi] = useState<string | null>(null);

  const handleExportData = () => {
    const dataStr = JSON.stringify(user, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `nutriscan_data_${user.name.toLowerCase()}_${new Date().toISOString().split('T')[0]}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleClearHistory = () => {
    if (window.confirm("ARE YOU SURE? This will permanently wipe your scan history and daily logs from the beast engine. This action is irreversible.")) {
      clearScanHistory();
      window.location.reload(); // Refresh to clear state
    }
  };

  const handleDeleteAccount = () => {
    if (window.confirm("Are you absolutely sure? This will permanently delete all your scanned meals and account data. This cannot be undone.")) {
      localStorage.clear();
      onLogout();
    }
  };

  const handleVerifyUpi = () => {
    if (!upiId.includes('@')) return;
    setIsVerifying(true);
    setTimeout(() => {
      setVerificationResult({
        name: user.name.split(' ')[0] + " (Verified)",
        bank: upiId.split('@')[1].toUpperCase().includes('OK') ? 'UPI Partner Bank' : 'Primary Bank'
      });
      setIsVerifying(false);
    }, 1200);
  };

  const handleConfirmLink = () => {
    setLinkedUpi(upiId);
    setView('billing');
    setVerificationResult(null);
  };

  if (view === 'link_upi') {
    return (
      <div className="w-full max-w-2xl mx-auto p-6 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <button onClick={() => { setView('billing'); setVerificationResult(null); }} className="flex items-center space-x-2 text-gray-400 hover:text-white transition group">
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-bold">Back to Billing</span>
        </button>

        <div className="text-center space-y-4">
            <div className="w-20 h-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center mx-auto border border-emerald-500/20 shadow-2xl shadow-emerald-500/10">
                <QrCode size={40} className="text-emerald-500" />
            </div>
            <h2 className="text-3xl font-black">UPI Payment Method</h2>
            <p className="text-gray-500 max-w-xs mx-auto text-sm font-medium">Link your VPA or scan a code to enable secure one-tap checkout.</p>
        </div>

        <div className="bg-gray-900/50 rounded-[40px] border border-gray-800 p-8 text-center space-y-6 relative overflow-hidden">
            {isScanning ? (
              <div className="relative aspect-square w-48 h-48 mx-auto bg-black rounded-3xl overflow-hidden border border-emerald-500/30">
                <div className="absolute inset-0 flex items-center justify-center opacity-40">
                  <div className="w-full h-full bg-[radial-gradient(circle_at_center,_transparent_0%,_#000_100%)]"></div>
                </div>
                <div className="absolute inset-0 border-2 border-emerald-500/20 m-4 rounded-xl"></div>
                <div className="absolute inset-x-0 h-[2px] bg-emerald-400 shadow-[0_0_15px_#10b981] animate-scan"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                   <div className="w-8 h-8 border-t-2 border-l-2 border-emerald-500 absolute top-8 left-8"></div>
                   <div className="w-8 h-8 border-t-2 border-r-2 border-emerald-500 absolute top-8 right-8"></div>
                   <div className="w-8 h-8 border-b-2 border-l-2 border-emerald-500 absolute bottom-8 left-8"></div>
                   <div className="w-8 h-8 border-b-2 border-r-2 border-emerald-500 absolute bottom-8 right-8"></div>
                   <p className="text-[10px] text-emerald-500 font-black uppercase tracking-widest mt-32">Scanning...</p>
                </div>
                <button 
                  onClick={() => setIsScanning(false)}
                  className="absolute top-2 right-2 p-1 bg-white/10 rounded-full text-white/60 hover:text-white"
                >
                  <AlertCircle size={14} />
                </button>
              </div>
            ) : (
              <div className="relative group mx-auto w-48 h-48 bg-white p-4 rounded-3xl shadow-2xl shadow-emerald-900/20 overflow-hidden cursor-pointer" onClick={() => setIsScanning(true)}>
                  <div className="absolute inset-0 bg-emerald-500/5 group-hover:bg-emerald-500/10 transition-colors flex items-center justify-center group-hover:opacity-100 opacity-0">
                      <div className="bg-emerald-500 text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase flex items-center space-x-1.5 shadow-xl">
                        <Camera size={12} />
                        <span>Tap to Scan</span>
                      </div>
                  </div>
                  <svg viewBox="0 0 100 100" className="w-full h-full text-gray-900 opacity-90 group-hover:opacity-100 transition-opacity">
                      <rect width="25" height="25" x="5" y="5" fill="currentColor" />
                      <rect width="25" height="25" x="70" y="5" fill="currentColor" />
                      <rect width="25" height="25" x="5" y="70" fill="currentColor" />
                      <rect width="10" height="10" x="12" y="12" fill="white" />
                      <rect width="10" height="10" x="77" y="12" fill="white" />
                      <rect width="10" height="10" x="12" y="77" fill="white" />
                      <path d="M40 5h5v5h-5zM50 5h5v5h-5zM60 5h5v5h-5zM40 15h5v5h-5zM50 25h5v5h-5zM60 15h5v5h-5zM40 35h5v5h-5zM50 35h15v5h-15zM5 40h5v15h-5zM15 40h5v5h-5zM25 40h10v5h-10zM15 50h15v5h-15zM40 45h5v15h-5zM50 45h5v5h-5zM60 45h15v5h-15zM45 65h5v5h-5zM55 65h10v5h-10zM70 65h5v5h-5zM5 60h30v5H5zM80 40h15v30h-15z" fill="currentColor" />
                  </svg>
              </div>
            )}
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Supports all major UPI apps</p>
        </div>

        <div className="space-y-4">
            <div className="relative">
                <input 
                    type="text" 
                    value={upiId}
                    onChange={(e) => { setUpiId(e.target.value); setVerificationResult(null); }}
                    placeholder="Enter UPI ID (e.g. user@okaxis)"
                    className="w-full px-6 py-5 bg-gray-900 border border-gray-800 rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 transition-all font-bold"
                />
                <div className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center space-x-2 text-emerald-500/40">
                    <Smartphone size={20} />
                </div>
            </div>

            {verificationResult && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-5 rounded-2xl animate-in slide-in-from-top-2 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="bg-emerald-500 p-2 rounded-lg">
                    <ShieldCheck size={20} className="text-white" />
                  </div>
                  <div>
                    <p className="text-white font-black text-sm">{verificationResult.name}</p>
                    <p className="text-[10px] text-emerald-400 uppercase font-black tracking-widest">{verificationResult.bank}</p>
                  </div>
                </div>
                <div className="bg-emerald-500/20 px-2 py-0.5 rounded text-[8px] font-black uppercase text-emerald-400">Verified</div>
              </div>
            )}
            
            {!verificationResult ? (
              <button 
                  onClick={handleVerifyUpi}
                  disabled={!upiId.includes('@') || isVerifying}
                  className="w-full py-5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:hover:bg-emerald-600 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-emerald-900/30 active:scale-95 flex items-center justify-center space-x-3"
              >
                  {isVerifying ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                      <>
                          <Search size={22} />
                          <span>Verify UPI ID</span>
                      </>
                  )}
              </button>
            ) : (
              <button 
                  onClick={handleConfirmLink}
                  className="w-full py-5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-emerald-900/30 active:scale-95 flex items-center justify-center space-x-3"
              >
                  <CheckCircle2 size={22} />
                  <span>Link This Account</span>
              </button>
            )}
        </div>
      </div>
    );
  }

  if (view === 'billing') {
    return (
      <div className="w-full max-w-2xl mx-auto p-6 space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
        <button onClick={() => setView('main')} className="flex items-center space-x-2 text-gray-400 hover:text-white transition group">
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-bold">Back to Settings</span>
        </button>

        <div className="space-y-2">
          <h2 className="text-3xl font-black">Billing Settings</h2>
          <p className="text-gray-500">Manage your payments and subscription history.</p>
        </div>

        <div className="bg-emerald-600 rounded-[32px] p-8 shadow-xl relative overflow-hidden">
           <div className="relative z-10 flex justify-between items-start">
             <div>
               <span className="text-emerald-100/80 text-[10px] font-black uppercase tracking-widest">Active Plan</span>
               <h3 className="text-3xl font-black capitalize mt-1">{user.plan}</h3>
               <p className="text-emerald-100/60 text-sm mt-1">Renews on {new Date(Date.now() + 2500000000).toLocaleDateString()}</p>
             </div>
             <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-md">
                <Crown size={24} className="text-white" />
             </div>
           </div>
           <button 
             onClick={onManageSub}
             className="mt-6 w-full py-4 bg-white text-emerald-700 rounded-2xl font-black hover:bg-emerald-50 transition active:scale-95"
           >
             Upgrade or Change Plan
           </button>
        </div>

        <div className="space-y-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest px-2 flex justify-between">
              <span>Payment Methods</span>
              <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="text-[10px] text-emerald-500 hover:underline">Billing Docs</a>
            </h3>
            <div className="space-y-3">
                {linkedUpi ? (
                    <div className="bg-gray-900/50 border border-emerald-500/20 p-5 rounded-2xl flex justify-between items-center group">
                        <div className="flex items-center space-x-4">
                            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400">
                                <QrCode size={20} />
                            </div>
                            <div>
                                <div className="flex items-center space-x-2">
                                  <p className="font-bold text-white uppercase tracking-tight">UPI ID</p>
                                  <div className="px-1.5 py-0.5 bg-emerald-500 text-white rounded text-[8px] font-black uppercase">Primary</div>
                                </div>
                                <p className="text-xs text-gray-500 font-medium">{linkedUpi}</p>
                            </div>
                        </div>
                        <button onClick={() => setLinkedUpi(null)} className="text-xs text-gray-600 hover:text-red-400 font-bold uppercase transition">Remove</button>
                    </div>
                ) : (
                    <button 
                        onClick={() => setView('link_upi')}
                        className="w-full p-5 border-2 border-dashed border-gray-800 rounded-2xl flex items-center justify-center space-x-3 text-gray-500 hover:text-emerald-500 hover:border-emerald-500/30 transition-all group"
                    >
                        <QrCode size={20} className="group-hover:scale-110 transition-transform" />
                        <span className="font-bold">Link UPI Account</span>
                    </button>
                )}
                <SettingItem icon={CreditCard} label="Add Credit/Debit Card" onClick={() => {}} />
            </div>
        </div>
      </div>
    );
  }

  if (view === 'privacy') {
    return (
      <div className="w-full max-w-2xl mx-auto p-6 space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
        <button onClick={() => setView('main')} className="flex items-center space-x-2 text-gray-400 hover:text-white transition group">
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-bold">Back to Settings</span>
        </button>

        <div className="space-y-2">
          <h2 className="text-3xl font-black">Privacy & Security</h2>
          <p className="text-gray-500">Your data is yours. Control how it's handled.</p>
        </div>

        <div className="space-y-6">
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest px-2">Data Management</h3>
            <SettingItem 
              icon={Download} 
              label="Export My Data" 
              value="JSON"
              onClick={handleExportData} 
            />
            <SettingItem 
              icon={RefreshCcw} 
              label="Clear Scan History" 
              danger={true}
              onClick={handleClearHistory} 
            />
            <p className="px-4 text-[11px] text-gray-600 leading-relaxed">
              Clears all previous food scans and logs from the AI's memory. This cannot be undone.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest px-2">Security</h3>
            <SettingItem 
              icon={Lock} 
              label="Biometric Unlock" 
              value="Face ID"
              onClick={() => {}} 
            />
          </section>

          <section className="space-y-3 pt-4 border-t border-gray-800">
             <h3 className="text-sm font-bold text-red-500/50 uppercase tracking-widest px-2">Danger Zone</h3>
             <SettingItem 
               icon={Trash2} 
               label="Delete Account & Data" 
               danger={true}
               onClick={handleDeleteAccount}
             />
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-6 space-y-8 pb-32 animate-in fade-in duration-500">
       <div className="flex items-center space-x-6 mb-10">
           <div className="relative">
              <div className="w-24 h-24 rounded-[32px] bg-gradient-to-tr from-emerald-500 to-teal-400 p-1 shadow-2xl shadow-emerald-500/20">
                  <div className="w-full h-full rounded-[28px] bg-gray-950 flex items-center justify-center text-emerald-400">
                      <UserIcon size={40} />
                  </div>
              </div>
           </div>
           <div>
               <h2 className="text-3xl font-black text-white">{user.name}</h2>
               <p className="text-gray-500 font-medium">{user.email}</p>
               <div className="mt-3 inline-flex items-center space-x-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-gray-900 text-emerald-500 border border-emerald-500/20">
                   <Activity size={12} />
                   <span>Member since {new Date(user.joinedAt).getFullYear()}</span>
               </div>
           </div>
       </div>

       <div className="space-y-8">
           <section>
               <h3 className="text-xs font-black text-gray-600 uppercase tracking-widest mb-4 px-2">Subscription</h3>
               <div className="bg-gray-900/30 rounded-[32px] border border-gray-800 p-6 flex justify-between items-center group hover:border-emerald-500/20 transition-all">
                    <div>
                        <div className="flex items-center space-x-2">
                            <h4 className="text-2xl font-black text-white capitalize">{user.plan}</h4>
                            {user.plan !== 'free' && <Crown size={18} className="text-amber-400 fill-amber-400" />}
                        </div>
                    </div>
                    <button 
                        onClick={onManageSub}
                        className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black rounded-2xl transition shadow-xl shadow-emerald-900/30 active:scale-95"
                    >
                        {user.plan === 'free' ? 'Upgrade' : 'Manage'}
                    </button>
               </div>
           </section>

           <section>
               <h3 className="text-xs font-black text-gray-600 uppercase tracking-widest mb-4 px-2">App Settings</h3>
               <div className="space-y-3">
                   <SettingItem icon={CreditCard} label="Billing Settings" onClick={() => setView('billing')} />
                   <SettingItem icon={Shield} label="Privacy & Security" onClick={() => setView('privacy')} />
               </div>
           </section>

           <section className="pt-4">
               <button 
                    onClick={onLogout}
                    className="w-full flex items-center justify-center space-x-3 p-5 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/10 rounded-[24px] transition-all font-black text-lg active:scale-[0.98]"
               >
                    <LogOut size={22} />
                    <span>Sign Out</span>
               </button>
           </section>
       </div>
    </div>
  );
};

export default Settings;
