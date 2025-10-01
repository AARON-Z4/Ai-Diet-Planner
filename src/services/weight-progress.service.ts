import { supabase } from '@/lib/supabase';

export interface WeightLog {
  id: string;
  user_id: string;
  weight_kg: number;
  log_date: string;
  log_time?: string;
  notes?: string;
  measurement_method?: 'manual' | 'smart_scale' | 'wearable';
  created_at: string;
}

export interface WeightGoalProgress {
  currentWeight: number;
  startWeight: number;
  goalWeight: number;
  weightChange: number;
  weightToGo: number;
  progressPercentage: number;
  isOnTrack: boolean;
  daysElapsed: number;
  estimatedDaysToGoal: number;
  averageWeightLossPerWeek: number;
}

/**
 * Log a new weight entry
 */
export const logWeight = async (
  userId: string,
  weightKg: number,
  notes?: string,
  measurementMethod: 'manual' | 'smart_scale' | 'wearable' = 'manual'
): Promise<WeightLog> => {
  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('weight_logs')
    .insert({
      user_id: userId,
      weight_kg: weightKg,
      log_date: today,
      notes,
      measurement_method: measurementMethod,
    })
    .select()
    .single();

  if (error) throw error;
  return data as WeightLog;
};

/**
 * Get user's weight logs within a date range
 */
export const getWeightLogs = async (
  userId: string,
  startDate?: string,
  endDate?: string
): Promise<WeightLog[]> => {
  let query = supabase
    .from('weight_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false });

  if (startDate) {
    query = query.gte('log_date', startDate);
  }

  if (endDate) {
    query = query.lte('log_date', endDate);
  }

  const { data, error } = await query;

  if (error) throw error;
  return (data as WeightLog[]) || [];
};

/**
 * Get the most recent weight log
 */
export const getLatestWeight = async (userId: string): Promise<WeightLog | null> => {
  const { data, error } = await supabase
    .from('weight_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as WeightLog | null;
};

/**
 * Calculate weight goal progress
 */
export const calculateWeightProgress = async (userId: string): Promise<WeightGoalProgress | null> => {
  // Get user's health profile for goal weight
  const { data: healthProfile } = await supabase
    .from('user_health_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (!healthProfile || !healthProfile.goal_weight_kg) {
    return null;
  }

  // Get all weight logs
  const weightLogs = await getWeightLogs(userId);

  if (weightLogs.length === 0) {
    return null;
  }

  // Get current and start weight
  const currentWeight = weightLogs[0].weight_kg;
  const startWeight = weightLogs[weightLogs.length - 1].weight_kg;
  const goalWeight = healthProfile.goal_weight_kg;

  // Calculate changes
  const weightChange = startWeight - currentWeight;
  const weightToGo = currentWeight - goalWeight;
  const totalWeightToLose = startWeight - goalWeight;
  
  // Calculate progress percentage
  let progressPercentage = 0;
  if (totalWeightToLose !== 0) {
    progressPercentage = Math.max(0, Math.min(100, (weightChange / totalWeightToLose) * 100));
  }

  // Calculate days elapsed
  const startDate = new Date(weightLogs[weightLogs.length - 1].log_date);
  const currentDate = new Date(weightLogs[0].log_date);
  const daysElapsed = Math.floor((currentDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

  // Calculate average weight loss per week
  const weeksElapsed = daysElapsed / 7;
  const averageWeightLossPerWeek = weeksElapsed > 0 ? weightChange / weeksElapsed : 0;

  // Estimate days to goal (if making progress)
  let estimatedDaysToGoal = 0;
  if (averageWeightLossPerWeek > 0) {
    const weeksToGo = Math.abs(weightToGo) / averageWeightLossPerWeek;
    estimatedDaysToGoal = Math.ceil(weeksToGo * 7);
  }

  // Determine if on track (healthy weight loss is 0.5-1 kg per week)
  const isOnTrack = averageWeightLossPerWeek >= 0.5 && averageWeightLossPerWeek <= 1.5;

  return {
    currentWeight,
    startWeight,
    goalWeight,
    weightChange,
    weightToGo: Math.abs(weightToGo),
    progressPercentage,
    isOnTrack,
    daysElapsed,
    estimatedDaysToGoal,
    averageWeightLossPerWeek,
  };
};

/**
 * Get weight trend over last N days
 */
export const getWeightTrend = async (userId: string, days: number = 30): Promise<WeightLog[]> => {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  const startDateStr = startDate.toISOString().split('T')[0];

  return await getWeightLogs(userId, startDateStr);
};

/**
 * Calculate BMI from weight and height
 */
export const calculateBMI = (weightKg: number, heightCm: number): number => {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
};

/**
 * Get BMI category
 */
export const getBMICategory = (bmi: number): string => {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal weight';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
};

/**
 * Update weight log entry
 */
export const updateWeightLog = async (
  logId: string,
  updates: Partial<Omit<WeightLog, 'id' | 'user_id' | 'created_at'>>
): Promise<WeightLog> => {
  const { data, error } = await supabase
    .from('weight_logs')
    .update(updates)
    .eq('id', logId)
    .select()
    .single();

  if (error) throw error;
  return data as WeightLog;
};

/**
 * Delete weight log entry
 */
export const deleteWeightLog = async (logId: string): Promise<void> => {
  const { error } = await supabase
    .from('weight_logs')
    .delete()
    .eq('id', logId);

  if (error) throw error;
};

/**
 * Get weight statistics
 */
export const getWeightStats = async (userId: string) => {
  const logs = await getWeightLogs(userId);

  if (logs.length === 0) {
    return null;
  }

  const weights = logs.map(log => log.weight_kg);
  const maxWeight = Math.max(...weights);
  const minWeight = Math.min(...weights);
  const avgWeight = weights.reduce((sum, w) => sum + w, 0) / weights.length;

  return {
    totalLogs: logs.length,
    currentWeight: weights[0],
    maxWeight,
    minWeight,
    avgWeight: Math.round(avgWeight * 10) / 10,
    totalWeightChange: logs[logs.length - 1].weight_kg - weights[0],
  };
};