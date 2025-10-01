-- AI Diet Planner - Initial Database Schema Migration
-- This migration creates the complete database structure for the application
-- Run this file in your Supabase SQL Editor to set up the database

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- USER PROFILES & AUTHENTICATION
-- =====================================================

CREATE TABLE public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    phone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'premium', 'professional')),
    preferences JSONB DEFAULT '{}'::jsonb
);

CREATE TABLE public.user_health_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    age INTEGER NOT NULL CHECK (age >= 10 AND age <= 120),
    gender TEXT NOT NULL CHECK (gender IN ('male', 'female', 'other')),
    height_cm DECIMAL(5,2) NOT NULL CHECK (height_cm >= 50 AND height_cm <= 300),
    current_weight_kg DECIMAL(5,2) NOT NULL CHECK (current_weight_kg >= 20 AND current_weight_kg <= 500),
    target_weight_kg DECIMAL(5,2) CHECK (target_weight_kg >= 20 AND target_weight_kg <= 500),
    activity_level TEXT NOT NULL CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'active', 'very_active')),
    health_goal TEXT NOT NULL CHECK (health_goal IN ('lose_weight', 'gain_weight', 'maintain_weight', 'improve_health', 'medical_condition')),
    bmr DECIMAL(8,2),
    tdee DECIMAL(8,2),
    bmi DECIMAL(5,2),
    medical_conditions TEXT[],
    medications TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

CREATE TABLE public.user_dietary_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    diet_type TEXT NOT NULL CHECK (diet_type IN ('balanced', 'vegetarian', 'vegan', 'keto', 'paleo', 'mediterranean', 'low_carb', 'high_protein', 'gluten_free', 'custom')),
    allergies TEXT[],
    intolerances TEXT[],
    dislikes TEXT[],
    preferences TEXT[],
    cuisine_preferences TEXT[],
    meal_frequency INTEGER DEFAULT 3 CHECK (meal_frequency >= 1 AND meal_frequency <= 8),
    budget_range TEXT CHECK (budget_range IN ('low', 'medium', 'high', 'unlimited')),
    cooking_time_preference TEXT CHECK (cooking_time_preference IN ('quick', 'moderate', 'elaborate', 'any')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_health_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_dietary_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.user_profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.user_profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can view own health profile" ON public.user_health_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own health profile" ON public.user_health_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own health profile" ON public.user_health_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can view own dietary preferences" ON public.user_dietary_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own dietary preferences" ON public.user_dietary_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own dietary preferences" ON public.user_dietary_preferences FOR UPDATE USING (auth.uid() = user_id);

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON public.user_profiles 
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_health_profiles_updated_at BEFORE UPDATE ON public.user_health_profiles 
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_dietary_preferences_updated_at BEFORE UPDATE ON public.user_dietary_preferences 
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Health calculation functions
CREATE OR REPLACE FUNCTION calculate_bmi(weight_kg DECIMAL, height_cm DECIMAL)
RETURNS DECIMAL AS $$
BEGIN
    RETURN ROUND((weight_kg / POWER(height_cm / 100, 2))::DECIMAL, 2);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calculate_bmr(weight_kg DECIMAL, height_cm DECIMAL, age INTEGER, gender TEXT)
RETURNS DECIMAL AS $$
BEGIN
    IF gender = 'male' THEN
        RETURN ROUND((10 * weight_kg + 6.25 * height_cm - 5 * age + 5)::DECIMAL, 2);
    ELSE
        RETURN ROUND((10 * weight_kg + 6.25 * height_cm - 5 * age - 161)::DECIMAL, 2);
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calculate_tdee(bmr DECIMAL, activity_level TEXT)
RETURNS DECIMAL AS $$
DECLARE
    multiplier DECIMAL;
BEGIN
    multiplier := CASE activity_level
        WHEN 'sedentary' THEN 1.2
        WHEN 'light' THEN 1.375
        WHEN 'moderate' THEN 1.55
        WHEN 'active' THEN 1.725
        WHEN 'very_active' THEN 1.9
        ELSE 1.2
    END;
    RETURN ROUND((bmr * multiplier)::DECIMAL, 2);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_health_calculations()
RETURNS TRIGGER AS $$
BEGIN
    NEW.bmi := calculate_bmi(NEW.current_weight_kg, NEW.height_cm);
    NEW.bmr := calculate_bmr(NEW.current_weight_kg, NEW.height_cm, NEW.age, NEW.gender);
    NEW.tdee := calculate_tdee(NEW.bmr, NEW.activity_level);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER calculate_health_metrics BEFORE INSERT OR UPDATE ON public.user_health_profiles
FOR EACH ROW EXECUTE FUNCTION update_health_calculations();

-- Comments
COMMENT ON TABLE public.user_profiles IS 'Core user profile information extending Supabase auth';
COMMENT ON TABLE public.user_health_profiles IS 'Detailed health metrics and goals for personalized recommendations';
COMMENT ON TABLE public.user_dietary_preferences IS 'User dietary preferences and restrictions';