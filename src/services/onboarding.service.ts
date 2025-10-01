import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';

type UserHealthProfile = Database['public']['Tables']['user_health_profiles']['Insert'];
type UserDietaryPreferences = Database['public']['Tables']['user_dietary_preferences']['Insert'];

export interface OnboardingData {
  // Step 1: Goals
  goal: 'lose_weight' | 'gain_weight' | 'maintain_weight' | 'improve_health';
  
  // Step 2: Profile
  age: number;
  gender: 'male' | 'female' | 'other';
  weight: number;
  height: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  
  // Step 3: Preferences
  dietType: 'balanced' | 'vegetarian' | 'vegan' | 'keto' | 'paleo';
  allergies: string[];
}

export const saveUserHealthProfile = async (userId: string, data: OnboardingData) => {
  // Get current user for email
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('User not authenticated');
  }

  // Check if user profile exists, create if it doesn't
  const { data: userProfile, error: profileError } = await supabase
    .from('user_profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (profileError && profileError.code !== 'PGRST116') {
    // PGRST116 is "no rows returned" which we can handle
    console.error('Error checking user profile:', profileError);
    throw new Error(`Database error: ${profileError.message}. Please ensure migrations are run.`);
  }

  if (!userProfile) {
    // Create user profile if it doesn't exist
    console.log('User profile not found, creating...');
    const { error: createError } = await supabase
      .from('user_profiles')
      .insert({
        id: userId,
        email: user.email!,
        full_name: user.user_metadata?.full_name || user.user_metadata?.name || '',
      });

    if (createError) {
      console.error('Error creating user profile:', createError);
      throw new Error(`Failed to create user profile: ${createError.message}`);
    }
  }

  // Calculate BMI, BMR, and TDEE
  const heightM = data.height / 100;
  const bmi = data.weight / (heightM * heightM);
  
  // Calculate BMR using Mifflin-St Jeor Equation
  let bmr: number;
  if (data.gender === 'male') {
    bmr = (10 * data.weight) + (6.25 * data.height) - (5 * data.age) + 5;
  } else {
    bmr = (10 * data.weight) + (6.25 * data.height) - (5 * data.age) - 161;
  }

  // Calculate TDEE based on activity level
  const activityMultipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9
  };
  const tdee = bmr * activityMultipliers[data.activityLevel];

  const healthProfile: UserHealthProfile = {
    user_id: userId,
    age: data.age,
    gender: data.gender,
    height_cm: data.height,
    current_weight_kg: data.weight,
    activity_level: data.activityLevel,
    health_goal: data.goal,
    bmi: Math.round(bmi * 100) / 100,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
  };

  const { data: result, error } = await supabase
    .from('user_health_profiles')
    .insert(healthProfile)
    .select()
    .single();

  if (error) {
    console.error('Error saving health profile:', error);
    throw new Error(`Failed to save health profile: ${error.message}`);
  }
  
  return result;
};

export const saveUserDietaryPreferences = async (userId: string, data: OnboardingData) => {
  const dietaryPrefs: UserDietaryPreferences = {
    user_id: userId,
    diet_type: data.dietType,
    allergies: data.allergies,
    meal_frequency: 3,
  };

  const { data: result, error } = await supabase
    .from('user_dietary_preferences')
    .insert(dietaryPrefs)
    .select()
    .single();

  if (error) throw error;
  return result;
};

export const completeOnboarding = async (userId: string, onboardingData: OnboardingData) => {
  try {
    // Save health profile
    const healthProfile = await saveUserHealthProfile(userId, onboardingData);
    
    // Save dietary preferences
    const dietaryPreferences = await saveUserDietaryPreferences(userId, onboardingData);
    
    return {
      success: true,
      healthProfile,
      dietaryPreferences,
    };
  } catch (error) {
    console.error('Error completing onboarding:', error);
    throw error;
  }
};