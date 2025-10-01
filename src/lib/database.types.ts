export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          phone: string | null
          created_at: string
          updated_at: string
          last_login: string | null
          is_active: boolean
          subscription_tier: 'free' | 'premium' | 'professional'
          preferences: Json
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          phone?: string | null
          created_at?: string
          updated_at?: string
          last_login?: string | null
          is_active?: boolean
          subscription_tier?: 'free' | 'premium' | 'professional'
          preferences?: Json
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          phone?: string | null
          created_at?: string
          updated_at?: string
          last_login?: string | null
          is_active?: boolean
          subscription_tier?: 'free' | 'premium' | 'professional'
          preferences?: Json
        }
      }
      user_health_profiles: {
        Row: {
          id: string
          user_id: string
          age: number
          gender: 'male' | 'female' | 'other'
          height_cm: number
          current_weight_kg: number
          target_weight_kg: number | null
          activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
          health_goal: 'lose_weight' | 'gain_weight' | 'maintain_weight' | 'improve_health' | 'medical_condition'
          bmr: number | null
          tdee: number | null
          bmi: number | null
          medical_conditions: string[] | null
          medications: string[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          age: number
          gender: 'male' | 'female' | 'other'
          height_cm: number
          current_weight_kg: number
          target_weight_kg?: number | null
          activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
          health_goal: 'lose_weight' | 'gain_weight' | 'maintain_weight' | 'improve_health' | 'medical_condition'
          bmr?: number | null
          tdee?: number | null
          bmi?: number | null
          medical_conditions?: string[] | null
          medications?: string[] | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          age?: number
          gender?: 'male' | 'female' | 'other'
          height_cm?: number
          current_weight_kg?: number
          target_weight_kg?: number | null
          activity_level?: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
          health_goal?: 'lose_weight' | 'gain_weight' | 'maintain_weight' | 'improve_health' | 'medical_condition'
          bmr?: number | null
          tdee?: number | null
          bmi?: number | null
          medical_conditions?: string[] | null
          medications?: string[] | null
          created_at?: string
          updated_at?: string
        }
      }
      user_dietary_preferences: {
        Row: {
          id: string
          user_id: string
          diet_type: 'balanced' | 'vegetarian' | 'vegan' | 'keto' | 'paleo' | 'mediterranean' | 'low_carb' | 'high_protein' | 'gluten_free' | 'custom'
          allergies: string[] | null
          intolerances: string[] | null
          dislikes: string[] | null
          preferences: string[] | null
          cuisine_preferences: string[] | null
          meal_frequency: number
          budget_range: 'low' | 'medium' | 'high' | 'unlimited' | null
          cooking_time_preference: 'quick' | 'moderate' | 'elaborate' | 'any' | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          diet_type: 'balanced' | 'vegetarian' | 'vegan' | 'keto' | 'paleo' | 'mediterranean' | 'low_carb' | 'high_protein' | 'gluten_free' | 'custom'
          allergies?: string[] | null
          intolerances?: string[] | null
          dislikes?: string[] | null
          preferences?: string[] | null
          cuisine_preferences?: string[] | null
          meal_frequency?: number
          budget_range?: 'low' | 'medium' | 'high' | 'unlimited' | null
          cooking_time_preference?: 'quick' | 'moderate' | 'elaborate' | 'any' | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          diet_type?: 'balanced' | 'vegetarian' | 'vegan' | 'keto' | 'paleo' | 'mediterranean' | 'low_carb' | 'high_protein' | 'gluten_free' | 'custom'
          allergies?: string[] | null
          intolerances?: string[] | null
          dislikes?: string[] | null
          preferences?: string[] | null
          cuisine_preferences?: string[] | null
          meal_frequency?: number
          budget_range?: 'low' | 'medium' | 'high' | 'unlimited' | null
          cooking_time_preference?: 'quick' | 'moderate' | 'elaborate' | 'any' | null
          created_at?: string
          updated_at?: string
        }
      }
      meal_plans: {
        Row: {
          id: string
          user_id: string
          name: string
          description: string | null
          start_date: string
          end_date: string
          is_active: boolean
          daily_calorie_target: number
          daily_protein_target_g: number
          daily_carbs_target_g: number
          daily_fat_target_g: number
          daily_fiber_target_g: number | null
          daily_water_target_ml: number
          ai_generated: boolean
          ai_model_version: string | null
          generation_parameters: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          description?: string | null
          start_date: string
          end_date: string
          is_active?: boolean
          daily_calorie_target: number
          daily_protein_target_g: number
          daily_carbs_target_g: number
          daily_fat_target_g: number
          daily_fiber_target_g?: number | null
          daily_water_target_ml?: number
          ai_generated?: boolean
          ai_model_version?: string | null
          generation_parameters?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          description?: string | null
          start_date?: string
          end_date?: string
          is_active?: boolean
          daily_calorie_target?: number
          daily_protein_target_g?: number
          daily_carbs_target_g?: number
          daily_fat_target_g?: number
          daily_fiber_target_g?: number | null
          daily_water_target_ml?: number
          ai_generated?: boolean
          ai_model_version?: string | null
          generation_parameters?: Json | null
          created_at?: string
          updated_at?: string
        }
      }
      meals: {
        Row: {
          id: string
          meal_plan_id: string
          user_id: string
          meal_date: string
          meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_workout' | 'post_workout'
          meal_time: string | null
          name: string
          description: string | null
          recipe_id: string | null
          total_calories: number
          total_protein_g: number
          total_carbs_g: number
          total_fat_g: number
          total_fiber_g: number | null
          is_logged: boolean
          logged_at: string | null
          is_favorite: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          meal_plan_id: string
          user_id: string
          meal_date: string
          meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_workout' | 'post_workout'
          meal_time?: string | null
          name: string
          description?: string | null
          recipe_id?: string | null
          total_calories: number
          total_protein_g: number
          total_carbs_g: number
          total_fat_g: number
          total_fiber_g?: number | null
          is_logged?: boolean
          logged_at?: string | null
          is_favorite?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          meal_plan_id?: string
          user_id?: string
          meal_date?: string
          meal_type?: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_workout' | 'post_workout'
          meal_time?: string | null
          name?: string
          description?: string | null
          recipe_id?: string | null
          total_calories?: number
          total_protein_g?: number
          total_carbs_g?: number
          total_fat_g?: number
          total_fiber_g?: number | null
          is_logged?: boolean
          logged_at?: string | null
          is_favorite?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      weight_logs: {
        Row: {
          id: string
          user_id: string
          weight_kg: number
          log_date: string
          log_time: string
          notes: string | null
          measurement_method: 'manual' | 'smart_scale' | 'wearable' | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          weight_kg: number
          log_date: string
          log_time?: string
          notes?: string | null
          measurement_method?: 'manual' | 'smart_scale' | 'wearable' | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          weight_kg?: number
          log_date?: string
          log_time?: string
          notes?: string | null
          measurement_method?: 'manual' | 'smart_scale' | 'wearable' | null
          created_at?: string
        }
      }
      daily_nutrition_logs: {
        Row: {
          id: string
          user_id: string
          log_date: string
          calories_consumed: number
          protein_consumed_g: number
          carbs_consumed_g: number
          fat_consumed_g: number
          fiber_consumed_g: number
          water_consumed_ml: number
          calorie_goal: number | null
          protein_goal_g: number | null
          carbs_goal_g: number | null
          fat_goal_g: number | null
          meals_logged: number
          exercise_calories_burned: number
          steps: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          log_date: string
          calories_consumed?: number
          protein_consumed_g?: number
          carbs_consumed_g?: number
          fat_consumed_g?: number
          fiber_consumed_g?: number
          water_consumed_ml?: number
          calorie_goal?: number | null
          protein_goal_g?: number | null
          carbs_goal_g?: number | null
          fat_goal_g?: number | null
          meals_logged?: number
          exercise_calories_burned?: number
          steps?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          log_date?: string
          calories_consumed?: number
          protein_consumed_g?: number
          carbs_consumed_g?: number
          fat_consumed_g?: number
          fiber_consumed_g?: number
          water_consumed_ml?: number
          calorie_goal?: number | null
          protein_goal_g?: number | null
          carbs_goal_g?: number | null
          fat_goal_g?: number | null
          meals_logged?: number
          exercise_calories_burned?: number
          steps?: number
          created_at?: string
          updated_at?: string
        }
      }
      user_streaks: {
        Row: {
          id: string
          user_id: string
          streak_type: 'daily_log' | 'calorie_goal' | 'water_goal' | 'exercise' | 'meal_plan'
          current_streak: number
          longest_streak: number
          last_activity_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          streak_type: 'daily_log' | 'calorie_goal' | 'water_goal' | 'exercise' | 'meal_plan'
          current_streak?: number
          longest_streak?: number
          last_activity_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          streak_type?: 'daily_log' | 'calorie_goal' | 'water_goal' | 'exercise' | 'meal_plan'
          current_streak?: number
          longest_streak?: number
          last_activity_date?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      achievements: {
        Row: {
          id: string
          name: string
          description: string | null
          category: 'consistency' | 'nutrition' | 'weight_loss' | 'weight_gain' | 'milestones' | 'special' | null
          icon_url: string | null
          criteria: Json
          points: number
          rarity: 'common' | 'rare' | 'epic' | 'legendary' | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          category?: 'consistency' | 'nutrition' | 'weight_loss' | 'weight_gain' | 'milestones' | 'special' | null
          icon_url?: string | null
          criteria: Json
          points?: number
          rarity?: 'common' | 'rare' | 'epic' | 'legendary' | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          category?: 'consistency' | 'nutrition' | 'weight_loss' | 'weight_gain' | 'milestones' | 'special' | null
          icon_url?: string | null
          criteria?: Json
          points?: number
          rarity?: 'common' | 'rare' | 'epic' | 'legendary' | null
          created_at?: string
        }
      }
      user_achievements: {
        Row: {
          id: string
          user_id: string
          achievement_id: string
          earned_at: string
          progress: number
        }
        Insert: {
          id?: string
          user_id: string
          achievement_id: string
          earned_at?: string
          progress?: number
        }
        Update: {
          id?: string
          user_id?: string
          achievement_id?: string
          earned_at?: string
          progress?: number
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          notification_type: 'reminder' | 'achievement' | 'milestone' | 'tip' | 'social' | 'system'
          title: string
          message: string | null
          action_url: string | null
          is_read: boolean
          read_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          notification_type: 'reminder' | 'achievement' | 'milestone' | 'tip' | 'social' | 'system'
          title: string
          message?: string | null
          action_url?: string | null
          is_read?: boolean
          read_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          notification_type?: 'reminder' | 'achievement' | 'milestone' | 'tip' | 'social' | 'system'
          title?: string
          message?: string | null
          action_url?: string | null
          is_read?: boolean
          read_at?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_bmi: {
        Args: {
          weight_kg: number
          height_cm: number
        }
        Returns: number
      }
      calculate_bmr: {
        Args: {
          weight_kg: number
          height_cm: number
          age: number
          gender: string
        }
        Returns: number
      }
      calculate_tdee: {
        Args: {
          bmr: number
          activity_level: string
        }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}