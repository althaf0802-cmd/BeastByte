export interface NutritionData {
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fiber_g: number;
  fat_g: number;
  health_tip: string;
  estimated_quantity: number;
  unit: string;
}

export interface FoodLogEntry extends NutritionData {
  id: string;
  timestamp: number;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  imageUrl?: string;
}

export enum AppState {
  AUTH = 'AUTH',
  MAIN = 'MAIN',
  SUBSCRIPTION = 'SUBSCRIPTION',
}

export type PlanType = 'free' | 'monthly' | 'yearly';  // ✅ Fixed

export interface User {
  id: string;
  email: string;
  name: string;
  plan: PlanType;
  scanHistory: number[];
  coachHistory: number[];
  searchHistory: number[];
  joinedAt: number;
  dailyLog: { [dateKey: string]: FoodLogEntry[] };
  // ✅ PRO FIELDS ADDED
  isPro: boolean;
  proUntil: string;
  proPlan: 'monthly' | 'yearly' | null;
  featureUsage: Record<string, { scans: number; coach: number }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export type CoachPersonaId = 'strict' | 'supportive' | 'analyst';

export interface CoachPersona {
  id: CoachPersonaId;
  name: string;
  description: string;
  instruction: string;
  avatar: string;
  themeColor: string;
}

export interface UserPhysicalProfile {
  weight: number;
  height: number;
  age: number;
  goal: 'lose_fat' | 'gain_muscle' | 'recomp';
  needs?: string;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
  calorieTarget?: number;
  macroRatio?: {
    protein: number;
    carbs: number;
    fats: number;
  };
  cookingConstraints?: string;
}
