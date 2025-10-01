/* eslint-disable @typescript-eslint/no-explicit-any */
/* @ts-nocheck - Database types need regeneration */

import { supabase } from '@/lib/supabase';
import { updateDailyLogStreak } from './streak.service';

/**
 * Meal Logging Service
 * Handles CRUD operations for daily nutrition logs (meal logging)
 */

export interface MealLog {
  id: string;
  user_id: string;
  meal_plan_id?: string;
  date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  meal_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  notes?: string;
  created_at: string;
}

/**
 * Get all meal logs for a specific date
 */
export const getMealLogsByDate = async (userId: string, date: string): Promise<MealLog[]> => {
  const { data, error } = await supabase
    .from('meals')
    .select('*')
    .eq('user_id', userId)
    .eq('meal_date', date)
    .eq('is_logged', true)
    .order('created_at', { ascending: true });

  if (error) throw error;
  
  // Map meals table columns to MealLog interface
  return (data || []).map((meal: any) => ({
    id: meal.id,
    user_id: meal.user_id,
    meal_plan_id: meal.meal_plan_id,
    date: meal.meal_date,
    meal_type: meal.meal_type,
    meal_name: meal.name,
    calories: meal.total_calories,
    protein: meal.total_protein_g,
    carbs: meal.total_carbs_g,
    fat: meal.total_fat_g,
    notes: meal.description,
    created_at: meal.created_at,
  }));
};

/**
 * Get meal logs for a date range
 */
export const getMealLogsByDateRange = async (
  userId: string,
  startDate: string,
  endDate: string
): Promise<MealLog[]> => {
  const { data, error } = await supabase
    .from('meals')
    .select('*')
    .eq('user_id', userId)
    .eq('is_logged', true)
    .gte('meal_date', startDate)
    .lte('meal_date', endDate)
    .order('meal_date', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) throw error;
  
  return (data || []).map((meal: any) => ({
    id: meal.id,
    user_id: meal.user_id,
    meal_plan_id: meal.meal_plan_id,
    date: meal.meal_date,
    meal_type: meal.meal_type,
    meal_name: meal.name,
    calories: meal.total_calories,
    protein: meal.total_protein_g,
    carbs: meal.total_carbs_g,
    fat: meal.total_fat_g,
    notes: meal.description,
    created_at: meal.created_at,
  }));
};

/**
 * Get daily nutrition totals for a specific date
 */
export const getDailyTotals = async (userId: string, date: string) => {
  const logs = await getMealLogsByDate(userId, date);
  
  return logs.reduce(
    (totals, log) => ({
      calories: totals.calories + (log.calories || 0),
      protein: totals.protein + (log.protein || 0),
      carbs: totals.carbs + (log.carbs || 0),
      fat: totals.fat + (log.fat || 0),
      meals: totals.meals + 1,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, meals: 0 }
  );
};

/**
 * Create a new meal log entry
 */
export const createMealLog = async (mealLog: Omit<MealLog, 'id' | 'created_at'>) => {
  // Insert the meal
  const { data, error } = await supabase
    .from('meals')
    .insert({
      user_id: mealLog.user_id,
      meal_plan_id: mealLog.meal_plan_id,
      meal_date: mealLog.date,
      meal_type: mealLog.meal_type,
      name: mealLog.meal_name,
      total_calories: mealLog.calories,
      total_protein_g: mealLog.protein,
      total_carbs_g: mealLog.carbs,
      total_fat_g: mealLog.fat,
      description: mealLog.notes,
      is_logged: true,
      logged_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    } as any)
    .select()
    .single();

  if (error) throw error;

  // Update daily nutrition log
  await updateDailyNutritionLog(mealLog.user_id, mealLog.date, {
    calories: mealLog.calories,
    protein: mealLog.protein,
    carbs: mealLog.carbs,
    fat: mealLog.fat,
  });

  // Update user's daily logging streak
  try {
    await updateDailyLogStreak(mealLog.user_id);
  } catch (error) {
    console.error('Error updating streak:', error);
    // Don't fail the meal log if streak update fails
  }

  return data;
};

/**
 * Update or create daily nutrition log entry
 */
const updateDailyNutritionLog = async (
  userId: string,
  date: string,
  nutrients: { calories: number; protein: number; carbs: number; fat: number }
) => {
  // Get existing log for today
  const { data: existingLog } = await supabase
    .from('daily_nutrition_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .maybeSingle();

  const logData: any = {
    user_id: userId,
    log_date: date,
    calories_consumed: (existingLog?.calories_consumed || 0) + nutrients.calories,
    protein_consumed_g: (existingLog?.protein_consumed_g || 0) + nutrients.protein,
    carbs_consumed_g: (existingLog?.carbs_consumed_g || 0) + nutrients.carbs,
    fat_consumed_g: (existingLog?.fat_consumed_g || 0) + nutrients.fat,
    meals_logged: (existingLog?.meals_logged || 0) + 1,
  };

  const { error } = await supabase
    .from('daily_nutrition_logs')
    .upsert(logData, { onConflict: 'user_id,log_date' });

  if (error) throw error;
};

/**
 * Update an existing meal log
 */
export const updateMealLog = async (
  logId: string,
  updates: Partial<Omit<MealLog, 'id' | 'user_id' | 'created_at'>>
) => {
  const updateData: any = {};
  
  if (updates.date) updateData.meal_date = updates.date;
  if (updates.meal_type) updateData.meal_type = updates.meal_type;
  if (updates.meal_name) updateData.name = updates.meal_name;
  if (updates.calories !== undefined) updateData.total_calories = updates.calories;
  if (updates.protein !== undefined) updateData.total_protein_g = updates.protein;
  if (updates.carbs !== undefined) updateData.total_carbs_g = updates.carbs;
  if (updates.fat !== undefined) updateData.total_fat_g = updates.fat;
  if (updates.notes) updateData.description = updates.notes;
  
  const { data, error } = await supabase
    .from('meals')
    .update(updateData)
    .eq('id', logId)
    .select()
    .single();

  if (error) throw error;
  return data;
};

/**
 * Delete a meal log
 */
export const deleteMealLog = async (logId: string) => {
  // Get the meal data before deleting
  const { data: meal } = await supabase
    .from('meals')
    .select('user_id, meal_date, total_calories, total_protein_g, total_carbs_g, total_fat_g')
    .eq('id', logId)
    .single();

  // Delete the meal
  const { error } = await supabase
    .from('meals')
    .delete()
    .eq('id', logId);

  if (error) throw error;

  // Update daily nutrition log (subtract the meal's nutrients)
  if (meal) {
    const { data: existingLog } = await supabase
      .from('daily_nutrition_logs')
      .select('*')
      .eq('user_id', meal.user_id)
      .eq('log_date', meal.meal_date)
      .maybeSingle();

    if (existingLog) {
      await supabase
        .from('daily_nutrition_logs')
        .update({
          calories_consumed: Math.max(0, (existingLog.calories_consumed || 0) - (meal.total_calories || 0)),
          protein_consumed_g: Math.max(0, (existingLog.protein_consumed_g || 0) - (meal.total_protein_g || 0)),
          carbs_consumed_g: Math.max(0, (existingLog.carbs_consumed_g || 0) - (meal.total_carbs_g || 0)),
          fat_consumed_g: Math.max(0, (existingLog.fat_consumed_g || 0) - (meal.total_fat_g || 0)),
          meals_logged: Math.max(0, (existingLog.meals_logged || 0) - 1),
        } as any)
        .eq('user_id', meal.user_id)
        .eq('log_date', meal.meal_date);
    }
  }
};

/**
 * Get weekly nutrition summary
 */
export const getWeeklySummary = async (userId: string, weekStartDate: string) => {
  const endDate = new Date(weekStartDate);
  endDate.setDate(endDate.getDate() + 6);
  
  const logs = await getMealLogsByDateRange(
    userId,
    weekStartDate,
    endDate.toISOString().split('T')[0]
  );

  // Group by date
  const dailyData: Record<string, any> = {};
  
  logs.forEach((log) => {
    if (!dailyData[log.date]) {
      dailyData[log.date] = {
        date: log.date,
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        meals: 0,
      };
    }
    
    dailyData[log.date].calories += log.calories || 0;
    dailyData[log.date].protein += log.protein || 0;
    dailyData[log.date].carbs += log.carbs || 0;
    dailyData[log.date].fat += log.fat || 0;
    dailyData[log.date].meals += 1;
  });

  return Object.values(dailyData);
};

/**
 * Quick log a meal from the active meal plan
 */
export const quickLogMeal = async (
  userId: string,
  mealPlanId: string,
  mealId: string,
  date: string,
  mealType: string
) => {
  // Get meal details from the meal plan
  const { data: meal, error: mealError } = await supabase
    .from('meals')
    .select('*')
    .eq('id', mealId)
    .single();

  if (mealError) throw mealError;

  // Create log entry
  return createMealLog({
    user_id: userId,
    meal_plan_id: mealPlanId,
    date,
    meal_type: mealType as any,
    meal_name: meal.name,
    calories: meal.calories,
    protein: meal.protein,
    carbs: meal.carbs,
    fat: meal.fat,
    notes: 'Logged from meal plan',
  });
};

/**
 * Get most frequently logged meals
 */
export const getFrequentMeals = async (userId: string, limit: number = 10) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const { data, error } = await supabase
    .from('meals')
    .select('name, total_calories, total_protein_g, total_carbs_g, total_fat_g')
    .eq('user_id', userId)
    .eq('is_logged', true)
    .gte('meal_date', thirtyDaysAgo.toISOString().split('T')[0])
    .limit(100);

  if (error) throw error;

  // Count meal occurrences
  const mealCounts: Record<string, any> = {};
  
  (data as any[])?.forEach((log: any) => {
    const key = log.name.toLowerCase();
    if (!mealCounts[key]) {
      mealCounts[key] = {
        meal_name: log.name,
        calories: log.total_calories,
        protein: log.total_protein_g,
        carbs: log.total_carbs_g,
        fat: log.total_fat_g,
        count: 0,
      };
    }
    mealCounts[key].count += 1;
  });

  return Object.values(mealCounts)
    .sort((a: any, b: any) => b.count - a.count)
    .slice(0, limit);
};