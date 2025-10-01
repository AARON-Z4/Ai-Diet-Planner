/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Enhanced Meal Generation Service
 * Provides comprehensive meal generation with AI integration and manual creation
 */

import { supabase } from '@/lib/supabase';
import { generateAIMealPlan } from '@/services/ai.service';

export interface MealGenerationParams {
  userId: string;
  planId: string;
  date: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_workout' | 'post_workout';
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  dietType?: string;
  restrictions?: string[];
  preferences?: string;
}

export interface GeneratedMeal {
  name: string;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  recipe?: string;
  ingredients?: Array<{
    name: string;
    quantity: number;
    unit: string;
  }>;
}

/**
 * Generate a single meal using AI
 */
export const generateSingleMeal = async (
  params: MealGenerationParams
): Promise<GeneratedMeal> => {
  const prompt = `Generate a single ${params.mealType} meal with these requirements:

NUTRITIONAL TARGETS:
- Calories: ${params.targetCalories} kcal
- Protein: ${params.targetProtein}g
- Carbs: ${params.targetCarbs}g
- Fat: ${params.targetFat}g

${params.dietType ? `DIET TYPE: ${params.dietType}` : ''}
${params.restrictions?.length ? `RESTRICTIONS: ${params.restrictions.join(', ')}` : ''}
${params.preferences ? `PREFERENCES: ${params.preferences}` : ''}

Return ONLY valid JSON in this exact format (no markdown, no extra text):
{
  "name": "Meal Name",
  "description": "Brief description",
  "calories": ${params.targetCalories},
  "protein": ${params.targetProtein},
  "carbs": ${params.targetCarbs},
  "fat": ${params.targetFat},
  "recipe": "Cooking instructions",
  "ingredients": [
    {"name": "Ingredient 1", "quantity": 100, "unit": "g"},
    {"name": "Ingredient 2", "quantity": 200, "unit": "ml"}
  ]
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
            content: 'You are a nutrition expert. Generate detailed meal plans in valid JSON format only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to generate meal');
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';
    
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from AI');
    }

    return JSON.parse(jsonMatch[0]);
  } catch (error: any) {
    console.error('AI Meal Generation Error:', error);
    throw new Error(error.message || 'Failed to generate meal');
  }
};

/**
 * Save generated meal to database
 */
export const saveMealToDatabase = async (
  params: MealGenerationParams,
  generatedMeal: GeneratedMeal
): Promise<any> => {
  const { data, error } = await supabase
    .from('meals')
    .insert({
      meal_plan_id: params.planId,
      user_id: params.userId,
      meal_date: params.date,
      meal_type: params.mealType,
      name: generatedMeal.name,
      description: generatedMeal.description || generatedMeal.recipe,
      total_calories: generatedMeal.calories,
      total_protein_g: generatedMeal.protein,
      total_carbs_g: generatedMeal.carbs,
      total_fat_g: generatedMeal.fat,
      is_logged: false,
      created_at: new Date().toISOString(),
    } as any)
    .select()
    .single();

  if (error) throw error;
  return data;
};

/**
 * Generate and save a complete day's meals
 */
export const generateDayMeals = async (
  userId: string,
  planId: string,
  date: string,
  dailyTargets: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  },
  dietType?: string,
  restrictions?: string[]
): Promise<any[]> => {
  const mealTypes: Array<'breakfast' | 'lunch' | 'dinner' | 'snack'> = [
    'breakfast',
    'lunch', 
    'dinner',
    'snack'
  ];
  
  const mealDistribution = {
    breakfast: 0.25,
    lunch: 0.35,
    dinner: 0.30,
    snack: 0.10,
  };

  const generatedMeals = [];

  for (const mealType of mealTypes) {
    const distribution = mealDistribution[mealType];
    
    const params: MealGenerationParams = {
      userId,
      planId,
      date,
      mealType,
      targetCalories: Math.round(dailyTargets.calories * distribution),
      targetProtein: Math.round(dailyTargets.protein * distribution),
      targetCarbs: Math.round(dailyTargets.carbs * distribution),
      targetFat: Math.round(dailyTargets.fat * distribution),
      dietType,
      restrictions,
    };

    try {
      const generatedMeal = await generateSingleMeal(params);
      const savedMeal = await saveMealToDatabase(params, generatedMeal);
      generatedMeals.push(savedMeal);
    } catch (error) {
      console.error(`Error generating ${mealType}:`, error);
      throw error;
    }
  }

  return generatedMeals;
};

/**
 * Generate quick meal suggestions based on available ingredients
 */
export const generateQuickMealSuggestions = async (
  mealType: string,
  targetCalories: number,
  dietType?: string,
  restrictions?: string[]
): Promise<GeneratedMeal[]> => {
  const prompt = `Suggest 3 quick ${mealType} options around ${targetCalories} calories each.
${dietType ? `Diet: ${dietType}` : ''}
${restrictions?.length ? `Avoid: ${restrictions.join(', ')}` : ''}

Return ONLY valid JSON array:
[
  {
    "name": "Meal 1",
    "description": "Quick description",
    "calories": ${targetCalories},
    "protein": 30,
    "carbs": 40,
    "fat": 15,
    "recipe": "Simple instructions"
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
            content: 'You are a nutrition expert. Provide meal suggestions in valid JSON format.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.9,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to get meal suggestions');
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';
    
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('Invalid response format');
    }

    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error('Error generating suggestions:', error);
    throw error;
  }
};

/**
 * Create a manual meal entry
 */
export const createManualMeal = async (
  userId: string,
  planId: string,
  mealData: {
    date: string;
    mealType: string;
    name: string;
    description?: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }
): Promise<any> => {
  const { data, error } = await supabase
    .from('meals')
    .insert({
      meal_plan_id: planId,
      user_id: userId,
      meal_date: mealData.date,
      meal_type: mealData.mealType,
      name: mealData.name,
      description: mealData.description,
      total_calories: mealData.calories,
      total_protein_g: mealData.protein,
      total_carbs_g: mealData.carbs,
      total_fat_g: mealData.fat,
      is_logged: false,
      created_at: new Date().toISOString(),
    } as any)
    .select()
    .single();

  if (error) throw error;
  return data;
};