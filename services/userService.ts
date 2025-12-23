import { User, PlanType, FoodLogEntry, NutritionData } from '../types';

const USER_STORAGE_KEY = 'beastbyte_user_data';

export const mockLogin = async (email: string): Promise<User> => {
  await new Promise(resolve => setTimeout(resolve, 800));
  
  const existing = localStorage.getItem(USER_STORAGE_KEY);
  if (existing) {
    const user = JSON.parse(existing) as User;
    if (user.email === email) {
      // ✅ ENSURE ALL REQUIRED FIELDS EXIST
      ensureUserFields(user);
      return user;
    }
  }

  // ✅ NEW USER WITH PRO FIELDS
  const newUser: User = {
    id: Math.random().toString(36).substr(2, 9),
    email,
    name: email.split('@')[0].toUpperCase(),
    plan: 'free',
    scanHistory: [],
    coachHistory: [],
    searchHistory: [],
    joinedAt: Date.now(),
    dailyLog: {},
    // ✅ ADD PRO FIELDS
    isPro: false,
    proUntil: '',
    proPlan: null,
    featureUsage: {}
  };
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));
  return newUser;
};

// ✅ HELPER: Ensure all required fields exist
const ensureUserFields = (user: User): User => {
  user.dailyLog ??= {};
  user.scanHistory ??= [];
  user.coachHistory ??= [];
  user.searchHistory ??= [];
  user.isPro ??= false;
  user.proUntil ??= '';
  user.proPlan ??= null;
  user.featureUsage ??= {};
  return user;
};

export const logout = () => {
  localStorage.removeItem(USER_STORAGE_KEY);
};

export const getUser = (): User | null => {
  const data = localStorage.getItem(USER_STORAGE_KEY);
  if (!data) return null;
  const user = JSON.parse(data) as User;
  return ensureUserFields(user);
};

// ✅ UPDATED: Use new proPlan field
export const upgradePlan = async (plan: PlanType): Promise<User> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  const user = getUser();
  if (!user) throw new Error("No user found");
  
  user.plan = plan;
  if (plan === 'monthly') {
    user.proPlan = 'monthly';
    user.proUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  } else if (plan === 'yearly') {
    user.proPlan = 'yearly';
    user.proUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  }
  user.isPro = true;
  
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  return user;
};

// ✅ NEW: Daily feature usage tracking (10 scans + 10 coach)
export const recordFeatureUse = (feature: 'scan' | 'coach'): User => {
  const user = getUser();
  if (!user) throw new Error("No user found");
  
  const today = new Date().toISOString().split('T')[0];
  user.featureUsage[today] = {
    ...(user.featureUsage[today] || { scans: 0, coach: 0 }),
    [feature]: (user.featureUsage[today]?.[feature as keyof typeof user.featureUsage[today]] || 0) + 1
  };
  
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  return user;
};

// ✅ UPDATED: Use new tracking
export const recordScan = (): User => recordFeatureUse('scan');
export const recordCoachUse = (): User => recordFeatureUse('coach');
export const recordSearchUse = (): User => recordFeatureUse('scan'); // Search unlimited

export const clearScanHistory = (): User => {
  const user = getUser();
  if (!user) throw new Error("No user found");
  user.scanHistory = [];
  user.dailyLog = {};
  user.featureUsage = {};
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  return user;
};

export const addToLog = (data: NutritionData): User => {
  const user = getUser();
  if (!user) throw new Error("No user found");

  const today = new Date().toISOString().split('T')[0];
  user.dailyLog[today] ??= [];

  const entry: FoodLogEntry = {
    ...data,
    id: Date.now().toString(),
    timestamp: Date.now(),
    mealType: 'snack'
  };

  user.dailyLog[today].push(entry);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  return user;
};

// ✅ FIXED: NEW checkLimit using featureUsage + daily limits
export const checkLimit = (user: User, type: 'scan' | 'coach' | 'search'): { allowed: boolean; remaining: number } => {
  if (type === 'search') return { allowed: true, remaining: 9999 };
  
  // ✅ PRO USERS UNLIMITED
  if (user.isPro && new Date(user.proUntil) > new Date()) {
    return { allowed: true, remaining: 9999 };
  }

  const today = new Date().toISOString().split('T')[0];
  const todayUsage = user.featureUsage[today] || { scans: 0, coach: 0 };
  const used = type === 'scan' ? todayUsage.scans : todayUsage.coach;
  const limit = 10; // ✅ 10 scans + 10 coach per day
  
  return {
    allowed: used < limit,
    remaining: Math.max(0, limit - used)
  };
};

