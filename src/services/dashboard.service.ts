import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';

type MealPlan = Database['public']['Tables']['meal_plans']['Row'];
type Meal = Database['public']['Tables']['meals']['Row'];
type DailyNutritionLog = Database['public']['Tables']['daily_nutrition_logs']['Row'];
type UserHealthProfile = Database['public']['Tables']['user_health_profiles']['Row'];
type UserProfile = Database['public']['Tables']['user_profiles']['Row'];

export interface DashboardStats {
  caloriesConsumed: number;
  caloriesGoal: number;
  protein: number;
  proteinGoal: number;
  carbs: number;
  carbsGoal: number;
  fats: number;
  fatsGoal: number;
  water: number;
  waterGoal: number;
}

export interface MealWithDetails extends Meal {
  food_items?: Array<{
    id: string;
    name: string;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  }>;
}

export const getUserProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data as UserProfile;
};

export const getUserHealthProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('user_health_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data as UserHealthProfile | null;
};

export const getTodayNutritionLog = async (userId: string) => {
  const today = new Date().toISOString().split('T')[0];
  
  const { data, error } = await supabase
    .from('daily_nutrition_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', today)
    .maybeSingle();

  if (error) throw error;
  return data as DailyNutritionLog | null;
};

export const getActiveMealPlan = async (userId: string) => {
  const { data, error } = await supabase
    .from('meal_plans')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as MealPlan | null;
};

export const getTodayMeals = async (userId: string) => {
  const today = new Date().toISOString().split('T')[0];
  
  const { data, error } = await supabase
    .from('meals')
    .select('*')
    .eq('user_id', userId)
    .eq('meal_date', today)
    .order('meal_time', { ascending: true });

  if (error) throw error;
  return data as Meal[] || [];
};

export const getDashboardStats = async (userId: string): Promise<DashboardStats> => {
  const [nutritionLog, healthProfile] = await Promise.all([
    getTodayNutritionLog(userId),
    getUserHealthProfile(userId),
  ]);

  // Calculate goals based on TDEE or use defaults
  const tdee = healthProfile?.tdee || 2000;
  const proteinGoal = Math.round((tdee * 0.3) / 4); // 30% of calories, 4 cal/g
  const carbsGoal = Math.round((tdee * 0.45) / 4); // 45% of calories, 4 cal/g
  const fatsGoal = Math.round((tdee * 0.25) / 9); // 25% of calories, 9 cal/g

  return {
    caloriesConsumed: nutritionLog?.calories_consumed || 0,
    caloriesGoal: tdee,
    protein: nutritionLog?.protein_consumed_g || 0,
    proteinGoal,
    carbs: nutritionLog?.carbs_consumed_g || 0,
    carbsGoal,
    fats: nutritionLog?.fat_consumed_g || 0,
    fatsGoal,
    water: nutritionLog?.water_consumed_ml ? Math.round(nutritionLog.water_consumed_ml / 250) : 0,
    waterGoal: 8,
  };
};

export const getWeeklyProgress = async (userId: string) => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('daily_nutrition_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('log_date', sevenDaysAgoStr)
    .order('log_date', { ascending: true });

  if (error) throw error;
  return (data as DailyNutritionLog[]) || [];
};

export const getUserStreak = async (userId: string) => {
  const { data, error } = await supabase
    .from('user_streaks')
    .select('*')
    .eq('user_id', userId)
    .eq('streak_type', 'daily_log')
    .maybeSingle();

  if (error && error.code !== 'PGRST116') throw error; // Ignore not found error
  return data;
};

export const logWaterIntake = async (userId: string, amountMl: number) => {
  const today = new Date().toISOString().split('T')[0];
  
  const { data: existingLog } = await supabase
    .from('daily_nutrition_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', today)
    .maybeSingle();

  const currentWater = (existingLog?.water_consumed_ml ?? 0);
  const newWater = currentWater + amountMl;

  const logData: Database['public']['Tables']['daily_nutrition_logs']['Insert'] = {
    user_id: userId,
    log_date: today,
    water_consumed_ml: newWater,
    calories_consumed: (existingLog?.calories_consumed ?? 0),
    protein_consumed_g: (existingLog?.protein_consumed_g ?? 0),
    carbs_consumed_g: (existingLog?.carbs_consumed_g ?? 0),
    fat_consumed_g: (existingLog?.fat_consumed_g ?? 0),
    fiber_consumed_g: (existingLog?.fiber_consumed_g ?? 0),
    meals_logged: (existingLog?.meals_logged ?? 0),
    exercise_calories_burned: (existingLog?.exercise_calories_burned ?? 0),
    steps: (existingLog?.steps ?? 0),
  };

  const { data, error } = await supabase
    .from('daily_nutrition_logs')
    .upsert(logData, { onConflict: 'user_id,log_date' })
    .select()
    .single();

  if (error) throw error;
  return data;
};