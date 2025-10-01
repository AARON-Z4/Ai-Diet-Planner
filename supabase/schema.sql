-- AI Diet Planner Database Schema
-- Version: 1.0
-- Description: Comprehensive schema for personalized nutrition and meal planning

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- USER PROFILES & AUTHENTICATION
-- =====================================================

-- User profiles table (extends Supabase auth.users)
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

-- User health profiles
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
    bmr DECIMAL(8,2), -- Basal Metabolic Rate
    tdee DECIMAL(8,2), -- Total Daily Energy Expenditure
    bmi DECIMAL(5,2), -- Body Mass Index
    medical_conditions TEXT[], -- Array of medical conditions
    medications TEXT[], -- Current medications
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- User dietary preferences
CREATE TABLE public.user_dietary_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    diet_type TEXT NOT NULL CHECK (diet_type IN ('balanced', 'vegetarian', 'vegan', 'keto', 'paleo', 'mediterranean', 'low_carb', 'high_protein', 'gluten_free', 'custom')),
    allergies TEXT[], -- Food allergies
    intolerances TEXT[], -- Food intolerances
    dislikes TEXT[], -- Foods user doesn't like
    preferences TEXT[], -- Preferred foods
    cuisine_preferences TEXT[], -- Preferred cuisines (Indian, Chinese, Italian, etc.)
    meal_frequency INTEGER DEFAULT 3 CHECK (meal_frequency >= 1 AND meal_frequency <= 8),
    budget_range TEXT CHECK (budget_range IN ('low', 'medium', 'high', 'unlimited')),
    cooking_time_preference TEXT CHECK (cooking_time_preference IN ('quick', 'moderate', 'elaborate', 'any')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- =====================================================
-- FOOD DATABASE
-- =====================================================

-- Food items database
CREATE TABLE public.food_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    name_local JSONB, -- Localized names {"hi": "चावल", "ta": "அரிசி"}
    category TEXT NOT NULL CHECK (category IN ('grains', 'proteins', 'vegetables', 'fruits', 'dairy', 'fats', 'beverages', 'snacks', 'condiments', 'other')),
    subcategory TEXT,
    cuisine_type TEXT[], -- Indian, Chinese, Italian, etc.
    is_vegetarian BOOLEAN DEFAULT false,
    is_vegan BOOLEAN DEFAULT false,
    is_gluten_free BOOLEAN DEFAULT false,
    common_allergens TEXT[], -- nuts, dairy, eggs, etc.
    serving_size_g DECIMAL(10,2) NOT NULL,
    serving_size_ml DECIMAL(10,2),
    serving_description TEXT, -- "1 cup", "1 medium", etc.
    
    -- Macronutrients (per serving)
    calories DECIMAL(8,2) NOT NULL,
    protein_g DECIMAL(8,2) NOT NULL DEFAULT 0,
    carbs_g DECIMAL(8,2) NOT NULL DEFAULT 0,
    fiber_g DECIMAL(8,2) DEFAULT 0,
    sugar_g DECIMAL(8,2) DEFAULT 0,
    fat_g DECIMAL(8,2) NOT NULL DEFAULT 0,
    saturated_fat_g DECIMAL(8,2) DEFAULT 0,
    trans_fat_g DECIMAL(8,2) DEFAULT 0,
    cholesterol_mg DECIMAL(8,2) DEFAULT 0,
    sodium_mg DECIMAL(8,2) DEFAULT 0,
    
    -- Micronutrients (per serving)
    vitamin_a_iu DECIMAL(8,2),
    vitamin_c_mg DECIMAL(8,2),
    vitamin_d_iu DECIMAL(8,2),
    calcium_mg DECIMAL(8,2),
    iron_mg DECIMAL(8,2),
    potassium_mg DECIMAL(8,2),
    
    -- Pricing and availability
    avg_price_inr DECIMAL(10,2),
    price_range TEXT CHECK (price_range IN ('budget', 'moderate', 'premium')),
    availability TEXT CHECK (availability IN ('common', 'seasonal', 'rare')),
    
    -- Metadata
    source TEXT, -- USDA, Indian Food Database, Custom
    barcode TEXT,
    brand TEXT,
    image_url TEXT,
    is_approved BOOLEAN DEFAULT false,
    created_by UUID REFERENCES public.user_profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for food items
CREATE INDEX idx_food_items_name ON public.food_items(name);
CREATE INDEX idx_food_items_category ON public.food_items(category);
CREATE INDEX idx_food_items_is_vegetarian ON public.food_items(is_vegetarian);
CREATE INDEX idx_food_items_is_vegan ON public.food_items(is_vegan);

-- =====================================================
-- MEAL PLANNING
-- =====================================================

-- Meal plans
CREATE TABLE public.meal_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    
    -- Nutritional goals
    daily_calorie_target DECIMAL(8,2) NOT NULL,
    daily_protein_target_g DECIMAL(8,2) NOT NULL,
    daily_carbs_target_g DECIMAL(8,2) NOT NULL,
    daily_fat_target_g DECIMAL(8,2) NOT NULL,
    daily_fiber_target_g DECIMAL(8,2),
    daily_water_target_ml DECIMAL(8,2) DEFAULT 2000,
    
    -- AI metadata
    ai_generated BOOLEAN DEFAULT false,
    ai_model_version TEXT,
    generation_parameters JSONB,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Individual meals
CREATE TABLE public.meals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meal_plan_id UUID NOT NULL REFERENCES public.meal_plans(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    meal_date DATE NOT NULL,
    meal_type TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack', 'pre_workout', 'post_workout')),
    meal_time TIME,
    name TEXT NOT NULL,
    description TEXT,
    recipe_id UUID, -- Link to recipes table
    
    -- Nutritional content
    total_calories DECIMAL(8,2) NOT NULL,
    total_protein_g DECIMAL(8,2) NOT NULL,
    total_carbs_g DECIMAL(8,2) NOT NULL,
    total_fat_g DECIMAL(8,2) NOT NULL,
    total_fiber_g DECIMAL(8,2),
    
    -- Status
    is_logged BOOLEAN DEFAULT false,
    logged_at TIMESTAMPTZ,
    is_favorite BOOLEAN DEFAULT false,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Meal food items (many-to-many relationship)
CREATE TABLE public.meal_food_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meal_id UUID NOT NULL REFERENCES public.meals(id) ON DELETE CASCADE,
    food_item_id UUID NOT NULL REFERENCES public.food_items(id) ON DELETE CASCADE,
    quantity DECIMAL(10,2) NOT NULL,
    unit TEXT NOT NULL, -- g, ml, piece, cup, etc.
    calories DECIMAL(8,2) NOT NULL,
    protein_g DECIMAL(8,2) NOT NULL,
    carbs_g DECIMAL(8,2) NOT NULL,
    fat_g DECIMAL(8,2) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- RECIPES
-- =====================================================

-- Recipes database
CREATE TABLE public.recipes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    cuisine_type TEXT,
    difficulty_level TEXT CHECK (difficulty_level IN ('easy', 'medium', 'hard')),
    prep_time_minutes INTEGER,
    cook_time_minutes INTEGER,
    total_time_minutes INTEGER GENERATED ALWAYS AS (prep_time_minutes + cook_time_minutes) STORED,
    servings INTEGER NOT NULL DEFAULT 1,
    
    -- Nutritional info per serving
    calories_per_serving DECIMAL(8,2),
    protein_per_serving_g DECIMAL(8,2),
    carbs_per_serving_g DECIMAL(8,2),
    fat_per_serving_g DECIMAL(8,2),
    
    -- Recipe details
    ingredients JSONB NOT NULL, -- [{"food_item_id": "uuid", "quantity": 100, "unit": "g"}]
    instructions JSONB NOT NULL, -- [{"step": 1, "instruction": "..."}]
    cooking_method TEXT[], -- baking, grilling, boiling, etc.
    equipment_needed TEXT[],
    
    -- Dietary flags
    is_vegetarian BOOLEAN DEFAULT false,
    is_vegan BOOLEAN DEFAULT false,
    is_gluten_free BOOLEAN DEFAULT false,
    diet_types TEXT[], -- keto, paleo, etc.
    
    -- Media
    image_url TEXT,
    video_url TEXT,
    
    -- Cost and availability
    estimated_cost_inr DECIMAL(10,2),
    cost_range TEXT CHECK (cost_range IN ('budget', 'moderate', 'premium')),
    
    -- Rating and popularity
    rating DECIMAL(3,2) CHECK (rating >= 0 AND rating <= 5),
    total_ratings INTEGER DEFAULT 0,
    times_cooked INTEGER DEFAULT 0,
    
    -- Metadata
    source TEXT,
    created_by UUID REFERENCES public.user_profiles(id),
    is_approved BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for recipes
CREATE INDEX idx_recipes_cuisine_type ON public.recipes(cuisine_type);
CREATE INDEX idx_recipes_difficulty_level ON public.recipes(difficulty_level);
CREATE INDEX idx_recipes_is_vegetarian ON public.recipes(is_vegetarian);
CREATE INDEX idx_recipes_rating ON public.recipes(rating DESC);

-- =====================================================
-- PROGRESS TRACKING
-- =====================================================

-- Weight tracking
CREATE TABLE public.weight_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    weight_kg DECIMAL(5,2) NOT NULL CHECK (weight_kg >= 20 AND weight_kg <= 500),
    log_date DATE NOT NULL,
    log_time TIME DEFAULT CURRENT_TIME,
    notes TEXT,
    measurement_method TEXT CHECK (measurement_method IN ('manual', 'smart_scale', 'wearable')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_weight_logs_user_date ON public.weight_logs(user_id, log_date DESC);

-- Daily nutrition logs
CREATE TABLE public.daily_nutrition_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    log_date DATE NOT NULL,
    
    -- Actual consumption
    calories_consumed DECIMAL(8,2) NOT NULL DEFAULT 0,
    protein_consumed_g DECIMAL(8,2) NOT NULL DEFAULT 0,
    carbs_consumed_g DECIMAL(8,2) NOT NULL DEFAULT 0,
    fat_consumed_g DECIMAL(8,2) NOT NULL DEFAULT 0,
    fiber_consumed_g DECIMAL(8,2) DEFAULT 0,
    water_consumed_ml DECIMAL(8,2) DEFAULT 0,
    
    -- Goals
    calorie_goal DECIMAL(8,2),
    protein_goal_g DECIMAL(8,2),
    carbs_goal_g DECIMAL(8,2),
    fat_goal_g DECIMAL(8,2),
    
    -- Additional metrics
    meals_logged INTEGER DEFAULT 0,
    exercise_calories_burned DECIMAL(8,2) DEFAULT 0,
    steps INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, log_date)
);

-- Body measurements
CREATE TABLE public.body_measurements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    measurement_date DATE NOT NULL,
    weight_kg DECIMAL(5,2),
    body_fat_percentage DECIMAL(5,2),
    muscle_mass_kg DECIMAL(5,2),
    waist_cm DECIMAL(5,2),
    chest_cm DECIMAL(5,2),
    hips_cm DECIMAL(5,2),
    thigh_cm DECIMAL(5,2),
    arm_cm DECIMAL(5,2),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- ENGAGEMENT & GAMIFICATION
-- =====================================================

-- User streaks
CREATE TABLE public.user_streaks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    streak_type TEXT NOT NULL CHECK (streak_type IN ('daily_log', 'calorie_goal', 'water_goal', 'exercise', 'meal_plan')),
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_activity_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, streak_type)
);

-- Achievements and badges
CREATE TABLE public.achievements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    category TEXT CHECK (category IN ('consistency', 'nutrition', 'weight_loss', 'weight_gain', 'milestones', 'special')),
    icon_url TEXT,
    criteria JSONB NOT NULL, -- {"type": "streak", "days": 7}
    points INTEGER DEFAULT 0,
    rarity TEXT CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User achievements
CREATE TABLE public.user_achievements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
    earned_at TIMESTAMPTZ DEFAULT NOW(),
    progress DECIMAL(5,2) DEFAULT 0, -- Percentage towards achievement
    UNIQUE(user_id, achievement_id)
);

-- =====================================================
-- REMINDERS & NOTIFICATIONS
-- =====================================================

-- User reminders
CREATE TABLE public.user_reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    reminder_type TEXT NOT NULL CHECK (reminder_type IN ('meal', 'water', 'supplement', 'exercise', 'weigh_in', 'custom')),
    title TEXT NOT NULL,
    message TEXT,
    reminder_time TIME NOT NULL,
    days_of_week INTEGER[] CHECK (array_length(days_of_week, 1) <= 7), -- 0=Sunday, 6=Saturday
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications log
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    notification_type TEXT NOT NULL CHECK (notification_type IN ('reminder', 'achievement', 'milestone', 'tip', 'social', 'system')),
    title TEXT NOT NULL,
    message TEXT,
    action_url TEXT,
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read) WHERE is_read = false;

-- =====================================================
-- GROCERY LIST
-- =====================================================

-- Grocery lists
CREATE TABLE public.grocery_lists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    meal_plan_id UUID REFERENCES public.meal_plans(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    start_date DATE,
    end_date DATE,
    estimated_cost_inr DECIMAL(10,2),
    is_completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Grocery list items
CREATE TABLE public.grocery_list_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    grocery_list_id UUID NOT NULL REFERENCES public.grocery_lists(id) ON DELETE CASCADE,
    food_item_id UUID REFERENCES public.food_items(id) ON DELETE SET NULL,
    item_name TEXT NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    unit TEXT NOT NULL,
    category TEXT,
    estimated_price_inr DECIMAL(10,2),
    is_purchased BOOLEAN DEFAULT false,
    purchased_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- AI CHAT & INTERACTIONS
-- =====================================================

-- Chat conversations
CREATE TABLE public.chat_conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    title TEXT,
    conversation_type TEXT CHECK (conversation_type IN ('meal_planning', 'nutrition_advice', 'recipe_search', 'food_logging', 'general')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat messages
CREATE TABLE public.chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
    sender_type TEXT NOT NULL CHECK (sender_type IN ('user', 'ai')),
    message TEXT NOT NULL,
    metadata JSONB, -- Store additional context, food suggestions, etc.
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_conversation ON public.chat_messages(conversation_id, created_at);

-- =====================================================
-- ADMIN & ANALYTICS
-- =====================================================

-- User activity logs
CREATE TABLE public.user_activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    activity_type TEXT NOT NULL,
    activity_data JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_user_date ON public.user_activity_logs(user_id, created_at DESC);

-- System feedback
CREATE TABLE public.user_feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    feedback_type TEXT CHECK (feedback_type IN ('bug', 'feature_request', 'meal_plan_rating', 'recipe_rating', 'general')),
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    subject TEXT,
    message TEXT NOT NULL,
    related_entity_type TEXT,
    related_entity_id UUID,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'closed')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_health_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_dietary_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_food_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weight_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_nutrition_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grocery_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grocery_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- User profiles policies
CREATE POLICY "Users can view own profile" ON public.user_profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.user_profiles FOR UPDATE USING (auth.uid() = id);

-- Health profiles policies
CREATE POLICY "Users can view own health profile" ON public.user_health_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own health profile" ON public.user_health_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own health profile" ON public.user_health_profiles FOR UPDATE USING (auth.uid() = user_id);

-- Dietary preferences policies
CREATE POLICY "Users can view own dietary preferences" ON public.user_dietary_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own dietary preferences" ON public.user_dietary_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own dietary preferences" ON public.user_dietary_preferences FOR UPDATE USING (auth.uid() = user_id);

-- Meal plans policies
CREATE POLICY "Users can view own meal plans" ON public.meal_plans FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own meal plans" ON public.meal_plans FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own meal plans" ON public.meal_plans FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own meal plans" ON public.meal_plans FOR DELETE USING (auth.uid() = user_id);

-- Meals policies
CREATE POLICY "Users can view own meals" ON public.meals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own meals" ON public.meals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own meals" ON public.meals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own meals" ON public.meals FOR DELETE USING (auth.uid() = user_id);

-- Food items - public read, authenticated create
CREATE POLICY "Anyone can view approved food items" ON public.food_items FOR SELECT USING (is_approved = true);
CREATE POLICY "Authenticated users can create food items" ON public.food_items FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Recipes - public read, authenticated create
CREATE POLICY "Anyone can view approved recipes" ON public.recipes FOR SELECT USING (is_approved = true);
CREATE POLICY "Authenticated users can create recipes" ON public.recipes FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Weight logs policies
CREATE POLICY "Users can view own weight logs" ON public.weight_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own weight logs" ON public.weight_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own weight logs" ON public.weight_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own weight logs" ON public.weight_logs FOR DELETE USING (auth.uid() = user_id);

-- Similar policies for other user-specific tables
CREATE POLICY "Users can manage own nutrition logs" ON public.daily_nutrition_logs FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own body measurements" ON public.body_measurements FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own streaks" ON public.user_streaks FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can view own achievements" ON public.user_achievements FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own reminders" ON public.user_reminders FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own grocery lists" ON public.grocery_lists FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own chat conversations" ON public.chat_conversations FOR ALL USING (auth.uid() = user_id);

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON public.user_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_health_profiles_updated_at BEFORE UPDATE ON public.user_health_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_dietary_preferences_updated_at BEFORE UPDATE ON public.user_dietary_preferences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_meal_plans_updated_at BEFORE UPDATE ON public.meal_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_meals_updated_at BEFORE UPDATE ON public.meals FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_food_items_updated_at BEFORE UPDATE ON public.food_items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_recipes_updated_at BEFORE UPDATE ON public.recipes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate BMI
CREATE OR REPLACE FUNCTION calculate_bmi(weight_kg DECIMAL, height_cm DECIMAL)
RETURNS DECIMAL AS $$
BEGIN
    RETURN ROUND((weight_kg / POWER(height_cm / 100, 2))::DECIMAL, 2);
END;
$$ LANGUAGE plpgsql;

-- Function to calculate BMR (Mifflin-St Jeor Equation)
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

-- Function to calculate TDEE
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

-- Trigger to auto-calculate BMI, BMR, and TDEE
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

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

CREATE INDEX idx_meals_user_date ON public.meals(user_id, meal_date DESC);
CREATE INDEX idx_meals_meal_plan ON public.meals(meal_plan_id);
CREATE INDEX idx_meal_food_items_meal ON public.meal_food_items(meal_id);
CREATE INDEX idx_grocery_list_items_list ON public.grocery_list_items(grocery_list_id);
CREATE INDEX idx_user_achievements_user ON public.user_achievements(user_id);

-- =====================================================
-- INITIAL DATA SEEDS
-- =====================================================

-- Insert default achievements
INSERT INTO public.achievements (name, description, category, points, rarity, criteria) VALUES
('First Step', 'Complete your first day of logging', 'consistency', 10, 'common', '{"type": "daily_log", "count": 1}'),
('Week Warrior', 'Log your meals for 7 consecutive days', 'consistency', 50, 'common', '{"type": "streak", "days": 7}'),
('Month Master', 'Log your meals for 30 consecutive days', 'consistency', 200, 'rare', '{"type": "streak", "days": 30}'),
('Calorie Counter', 'Hit your calorie goal 5 times', 'nutrition', 30, 'common', '{"type": "calorie_goal", "count": 5}'),
('Protein Pro', 'Meet your protein goal 10 times', 'nutrition', 50, 'common', '{"type": "protein_goal", "count": 10}'),
('Weight Loss Victory', 'Lose 5kg towards your goal', 'weight_loss', 100, 'rare', '{"type": "weight_loss", "kg": 5}'),
('Weight Gain Champion', 'Gain 5kg towards your goal', 'weight_gain', 100, 'rare', '{"type": "weight_gain", "kg": 5}'),
('Hydration Hero', 'Meet water goal for 7 consecutive days', 'consistency', 40, 'common', '{"type": "water_streak", "days": 7}'),
('Century Club', 'Log 100 days total', 'milestones', 300, 'epic', '{"type": "total_logs", "count": 100}'),
('Legendary Streak', 'Maintain a 100-day streak', 'consistency', 500, 'legendary', '{"type": "streak", "days": 100}');

COMMENT ON TABLE public.user_profiles IS 'Core user profile information extending Supabase auth';
COMMENT ON TABLE public.user_health_profiles IS 'Detailed health metrics and goals for personalized recommendations';
COMMENT ON TABLE public.food_items IS 'Comprehensive food database with nutritional information';
COMMENT ON TABLE public.recipes IS 'Recipe database with instructions and nutritional data';
COMMENT ON TABLE public.meal_plans IS 'AI-generated or custom meal plans for users';
COMMENT ON TABLE public.daily_nutrition_logs IS 'Daily aggregated nutrition tracking';