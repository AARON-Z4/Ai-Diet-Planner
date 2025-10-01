/* eslint-disable @typescript-eslint/no-explicit-any */
import { supabase } from '@/lib/supabase';

export interface MealPlanCreate {
  user_id: string;
  name: string;
  description?: string | null;
  start_date: string;
  end_date: string;
  is_active?: boolean;
  daily_calorie_target: number;
  daily_protein_target_g: number;
  daily_carbs_target_g: number;
  daily_fat_target_g: number;
  daily_fiber_target_g?: number | null;
  daily_water_target_ml?: number;
  ai_generated?: boolean;
  ai_model_version?: string | null;
  generation_parameters?: any;
}

export interface MealPlanWithMeals {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  is_active: boolean;
  daily_calorie_target: number;
  daily_protein_target_g: number;
  daily_carbs_target_g: number;
  daily_fat_target_g: number;
  daily_fiber_target_g: number | null;
  daily_water_target_ml: number;
  ai_generated: boolean;
  ai_model_version: string | null;
  generation_parameters: any;
  created_at: string;
  updated_at: string;
  meals?: any[];
}

/**
 * Get all meal plans for a user
 */
export const getMealPlans = async (userId: string): Promise<MealPlanWithMeals[]> => {
  const { data, error } = await supabase
    .from('meal_plans')
    .select(`
      *,
      meals (*)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as MealPlanWithMeals[]) || [];
};

/**
 * Get a specific meal plan by ID
 */
export const getMealPlan = async (planId: string): Promise<MealPlanWithMeals | null> => {
  const { data, error } = await supabase
    .from('meal_plans')
    .select(`
      *,
      meals (*)
    `)
    .eq('id', planId)
    .single();

  if (error) throw error;
  return data as MealPlanWithMeals;
};

/**
 * Get the active meal plan for a user
 */
export const getActiveMealPlan = async (userId: string): Promise<MealPlanWithMeals | null> => {
  const { data, error } = await supabase
    .from('meal_plans')
    .select(`
      *,
      meals (*)
    `)
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw error;
  return data as MealPlanWithMeals | null;
};

/**
 * Create a new meal plan
 */
export const createMealPlan = async (mealPlan: MealPlanCreate): Promise<MealPlan> => {
  // If this is being set as active, deactivate all other plans for the user
  if (mealPlan.is_active) {
    const { error: updateError } = await supabase
      .from('meal_plans')
      .update({ is_active: false } as any)
      .eq('user_id', mealPlan.user_id);
    
    if (updateError) console.error('Error deactivating plans:', updateError);
  }

  const { data, error } = await supabase
    .from('meal_plans')
    .insert(mealPlan as any)
    .select()
    .single();

  if (error) throw error;
  return data as any;
};

/**
 * Update an existing meal plan
 */
export const updateMealPlan = async (
  planId: string,
  updates: Partial<MealPlanCreate>
): Promise<MealPlan> => {
  // If setting this plan as active, deactivate others first
  if (updates.is_active && updates.user_id) {
    const { error: updateError } = await supabase
      .from('meal_plans')
      .update({ is_active: false } as any)
      .eq('user_id', updates.user_id)
      .neq('id', planId);
    
    if (updateError) console.error('Error deactivating plans:', updateError);
  }

  const { data, error } = await supabase
    .from('meal_plans')
    .update(updates as any)
    .eq('id', planId)
    .select()
    .single();

  if (error) throw error;
  return data as any;
};

/**
 * Delete a meal plan
 */
export const deleteMealPlan = async (planId: string): Promise<void> => {
  const { error } = await supabase
    .from('meal_plans')
    .delete()
    .eq('id', planId);

  if (error) throw error;
};

/**
 * Set a meal plan as active
 */
export const setActiveMealPlan = async (planId: string, userId: string): Promise<MealPlan> => {
  // Deactivate all other plans for this user
  const { error: deactivateError } = await supabase
    .from('meal_plans')
    .update({ is_active: false } as any)
    .eq('user_id', userId);
  
  if (deactivateError) console.error('Error deactivating plans:', deactivateError);

  // Activate the selected plan
  const { data, error } = await supabase
    .from('meal_plans')
    .update({ is_active: true } as any)
    .eq('id', planId)
    .select()
    .single();

  if (error) throw error;
  return data as any;
};

/**
 * Generate a meal plan using AI (placeholder for future implementation)
 */
export const generateAIMealPlan = async (
  userId: string,
  preferences: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    dietType: string;
    restrictions: string[];
  }
): Promise<MealPlan> => {
  // This would connect to an AI service in the future
  // For now, create a basic meal plan
  const mealPlan: MealPlanCreate = {
    user_id: userId,
    name: "AI Generated Meal Plan",
    description: "Personalized meal plan generated by AI",
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    daily_calorie_target: preferences.calories,
    daily_protein_target_g: preferences.protein,
    daily_carbs_target_g: preferences.carbs,
    daily_fat_target_g: preferences.fat,
    is_active: true,
    ai_generated: true,
    ai_model_version: "v1.0",
    generation_parameters: preferences,
  };

  return createMealPlan(mealPlan);
};