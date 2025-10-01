/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Enhanced Meal Logging Service
 * Provides comprehensive meal logging with AI assistance, quick logging, and analytics
 */

import { supabase } from '@/lib/supabase';
import { MealLog, createMealLog, getMealLogsByDate } from './meal-logging.service';

export interface QuickLogEntry {
  userId: string;
  date: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  mealName: string;
  estimatedCalories?: number;
}

export interface NutritionEstimate {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Estimate nutrition from meal description using AI
 */
export const estimateNutritionFromDescription = async (
  mealDescription: string
): Promise<NutritionEstimate> => {
  const prompt = `Estimate the nutritional content for: "${mealDescription}"

Provide realistic estimates based on typical serving sizes.

Return ONLY valid JSON:
{
  "calories": 500,
  "protein": 30,
  "carbs": 50,
  "fat": 20,
  "confidence": "medium"
}`;

  try {
    const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
    const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
    
    if (!GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY not configured');
    }

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are a nutrition expert. Provide accurate nutritional estimates in JSON format.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.5,
        max_tokens: 300,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to estimate nutrition');
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';
    
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format');
    }

    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error('Error estimating nutrition:', error);
    // Return default estimate on error
    return {
      calories: 400,
      protein: 20,
      carbs: 40,
      fat: 15,
      confidence: 'low',
    };
  }
};

/**
 * Quick log a meal with AI-assisted nutrition estimation
 */
export const quickLogMealWithAI = async (
  entry: QuickLogEntry
): Promise<MealLog> => {
  // Get AI nutrition estimate
  const nutrition = await estimateNutritionFromDescription(entry.mealName);
  
  // Create the log entry
  const mealData = {
    user_id: entry.userId,
    date: entry.date,
    meal_type: entry.mealType,
    meal_name: entry.mealName,
    calories: entry.estimatedCalories || nutrition.calories,
    protein: nutrition.protein,
    carbs: nutrition.carbs,
    fat: nutrition.fat,
    notes: `AI-estimated with ${nutrition.confidence} confidence`,
  };

  return createMealLog(mealData);
};

/**
 * Log meal from photo description (future feature)
 */
export const logMealFromPhoto = async (
  userId: string,
  date: string,
  mealType: string,
  photoDescription: string
): Promise<MealLog> => {
  // This would integrate with vision AI in the future
  // For now, use text-based estimation
  return quickLogMealWithAI({
    userId,
    date,
    mealType: mealType as any,
    mealName: photoDescription,
  });
};

/**
 * Get meal logging statistics
 */
export const getMealLoggingStats = async (
  userId: string,
  startDate: string,
  endDate: string
): Promise<{
  totalMeals: number;
  avgCaloriesPerDay: number;
  avgProteinPerDay: number;
  mostLoggedMealType: string;
  loggingStreak: number;
}> => {
  const { data, error } = await supabase
    .from('daily_nutrition_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('date', startDate)
    .lte('date', endDate);

  if (error) throw error;

  const logs: any[] = data || [];
  const totalDays = logs.length || 1;

  // Calculate meal type frequency
  const mealTypeCounts: Record<string, number> = {};
  let totalCalories = 0;
  let totalProtein = 0;

  logs.forEach((log) => {
    totalCalories += log.calories || 0;
    totalProtein += log.protein || 0;
    
    const mealType = log.meal_type || 'unknown';
    mealTypeCounts[mealType] = (mealTypeCounts[mealType] || 0) + 1;
  });

  const mostLoggedMealType = Object.entries(mealTypeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'none';

  // Calculate logging streak
  const sortedDates = logs.map(l => l.date).sort();
  let currentStreak = 0;
  let longestStreak = 0;
  let previousDate: Date | null = null;

  sortedDates.forEach(dateStr => {
    const currentDate = new Date(dateStr);
    
    if (!previousDate) {
      currentStreak = 1;
    } else {
      const daysDiff = Math.floor((currentDate.getTime() - previousDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysDiff === 1) {
        currentStreak++;
      } else {
        longestStreak = Math.max(longestStreak, currentStreak);
        currentStreak = 1;
      }
    }
    
    previousDate = currentDate;
  });

  longestStreak = Math.max(longestStreak, currentStreak);

  return {
    totalMeals: logs.length,
    avgCaloriesPerDay: Math.round(totalCalories / totalDays),
    avgProteinPerDay: Math.round(totalProtein / totalDays),
    mostLoggedMealType,
    loggingStreak: longestStreak,
  };
};

/**
 * Bulk import meals from text (e.g., "Breakfast: Oatmeal, Lunch: Chicken Salad")
 */
export const bulkImportMeals = async (
  userId: string,
  date: string,
  mealsText: string
): Promise<MealLog[]> => {
  const prompt = `Parse this meal log text and extract individual meals:
"${mealsText}"

Return ONLY valid JSON array:
[
  {
    "mealType": "breakfast",
    "mealName": "Oatmeal with berries",
    "calories": 300,
    "protein": 10,
    "carbs": 45,
    "fat": 8
  }
]`;

  try {
    const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
    const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
    
    if (!GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY not configured');
    }

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are a nutrition expert. Parse meal logs and return JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to parse meals');
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';
    
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('Invalid response format');
    }

    const parsedMeals = JSON.parse(jsonMatch[0]);
    
    // Create log entries for each parsed meal
    const createdLogs = [];
    for (const meal of parsedMeals) {
      const log = await createMealLog({
        user_id: userId,
        date,
        meal_type: meal.mealType,
        meal_name: meal.mealName,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
        notes: 'Bulk imported',
      });
      createdLogs.push(log);
    }

    return createdLogs;
  } catch (error) {
    console.error('Error bulk importing meals:', error);
    throw error;
  }
};

/**
 * Get personalized meal suggestions based on recent logs
 */
export const getPersonalizedSuggestions = async (
  userId: string,
  mealType: string
): Promise<Array<{ name: string; calories: number }>> => {
  // Get user's recent logs
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const { data, error } = await supabase
    .from('daily_nutrition_logs')
    .select('meal_name, calories, meal_type')
    .eq('user_id', userId)
    .eq('meal_type', mealType)
    .gte('date', thirtyDaysAgo.toISOString().split('T')[0])
    .limit(50);

  if (error || !data || data.length === 0) {
    return [];
  }

  // Count meal frequencies
  const mealCounts: Record<string, { count: number; avgCalories: number; totalCalories: number }> = {};
  
  (data as any[]).forEach((log: any) => {
    const key = log.meal_name.toLowerCase();
    if (!mealCounts[key]) {
      mealCounts[key] = { count: 0, avgCalories: 0, totalCalories: 0 };
    }
    mealCounts[key].count++;
    mealCounts[key].totalCalories += log.calories;
  });

  // Calculate averages and sort by frequency
  const suggestions = Object.entries(mealCounts)
    .map(([name, data]) => ({
      name,
      calories: Math.round(data.totalCalories / data.count),
      count: data.count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map(({ name, calories }) => ({ name, calories }));

  return suggestions;
};

/**
 * Copy yesterday's meals to today
 */
export const copyYesterdaysMeals = async (
  userId: string,
  targetDate: string
): Promise<MealLog[]> => {
  const yesterday = new Date(targetDate);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayDate = yesterday.toISOString().split('T')[0];

  const yesterdaysMeals = await getMealLogsByDate(userId, yesterdayDate);
  
  if (yesterdaysMeals.length === 0) {
    throw new Error('No meals found from yesterday');
  }

  const copiedMeals = [];
  for (const meal of yesterdaysMeals) {
    const newMeal = await createMealLog({
      user_id: userId,
      date: targetDate,
      meal_type: meal.meal_type,
      meal_name: meal.meal_name,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
      notes: `Copied from ${yesterdayDate}`,
    });
    copiedMeals.push(newMeal);
  }

  return copiedMeals;
};