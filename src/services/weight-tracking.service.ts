import { supabase } from '@/lib/supabase';

export interface WeightEntry {
  id: string;
  user_id: string;
  weight_kg: number;
  log_date: string;
  log_time?: string;
  notes?: string;
  measurement_method?: 'manual' | 'smart_scale' | 'wearable';
  created_at: string;
}

export interface WeightStats {
  currentWeight: number;
  startWeight: number;
  goalWeight: number;
  weightChange: number;
  percentToGoal: number;
  recentEntries: WeightEntry[];
}

/**
 * Log a new weight entry
 */
export const logWeight = async (
  userId: string,
  weightKg: number,
  notes?: string,
  logDate?: string,
  measurementMethod?: 'manual' | 'smart_scale' | 'wearable'
): Promise<WeightEntry> => {
  const today = new Date().toISOString().split('T')[0];
  
  const { data, error } = await supabase
    .from('weight_logs')
    .insert({
      user_id: userId,
      weight_kg: weightKg,
      log_date: logDate || today,
      notes: notes || null,
      measurement_method: measurementMethod || 'manual',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

/**
 * Get all weight entries for a user
 */
export const getWeightHistory = async (
  userId: string,
  limit?: number
): Promise<WeightEntry[]> => {
  let query = supabase
    .from('weight_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .order('log_time', { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data || [];
};

/**
 * Get weight entries within a date range
 */
export const getWeightHistoryByDateRange = async (
  userId: string,
  startDate: string,
  endDate: string
): Promise<WeightEntry[]> => {
  const { data, error } = await supabase
    .from('weight_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('log_date', startDate)
    .lte('log_date', endDate)
    .order('log_date', { ascending: true })
    .order('log_time', { ascending: true});

  if (error) throw error;
  return data || [];
};

/**
 * Get latest weight entry
 */
export const getLatestWeight = async (
  userId: string
): Promise<WeightEntry | null> => {
  const { data, error } = await supabase
    .from('weight_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .order('log_time', { ascending: false })
    .limit(1)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // No rows found
    throw error;
  }
  
  return data;
};

/**
 * Calculate weight statistics
 */
export const getWeightStats = async (userId: string): Promise<WeightStats | null> => {
  // Get user health profile for goal weight and starting weight
  const { data: profile, error: profileError } = await supabase
    .from('user_health_profiles')
    .select('current_weight_kg, target_weight_kg')
    .eq('user_id', userId)
    .single();

  if (profileError) {
    if (profileError.code === 'PGRST116') return null; // No profile found
    throw profileError;
  }

  if (!profile) return null;

  // Get weight history
  const weightHistory = await getWeightHistory(userId, 10);

  if (weightHistory.length === 0) {
    return null;
  }

  const currentWeight = weightHistory[0].weight_kg;
  const startWeight = profile.current_weight_kg || currentWeight;
  const goalWeight = profile.target_weight_kg || currentWeight;

  const weightChange = currentWeight - startWeight;
  const totalChange = goalWeight - startWeight;
  const percentToGoal = totalChange !== 0 
    ? Math.min(100, Math.max(0, ((currentWeight - startWeight) / totalChange) * 100))
    : 0;

  return {
    currentWeight,
    startWeight,
    goalWeight,
    weightChange,
    percentToGoal,
    recentEntries: weightHistory,
  };
};

/**
 * Update a weight entry
 */
export const updateWeightEntry = async (
  entryId: string,
  updates: Partial<Pick<WeightEntry, 'weight_kg' | 'notes' | 'log_date' | 'log_time' | 'measurement_method'>>
): Promise<WeightEntry> => {
  const { data, error } = await supabase
    .from('weight_logs')
    .update(updates)
    .eq('id', entryId)
    .select()
    .single();

  if (error) throw error;
  return data;
};

/**
 * Delete a weight entry
 */
export const deleteWeightEntry = async (entryId: string): Promise<void> => {
  const { error } = await supabase
    .from('weight_logs')
    .delete()
    .eq('id', entryId);

  if (error) throw error;
};

/**
 * Get weight trend (average change per week)
 */
export const getWeightTrend = async (
  userId: string,
  weeks: number = 4
): Promise<number> => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - (weeks * 7));

  const entries = await getWeightHistoryByDateRange(
    userId,
    startDate.toISOString(),
    endDate.toISOString()
  );

  if (entries.length < 2) return 0;

  const firstEntry = entries[0];
  const lastEntry = entries[entries.length - 1];
  
  const weightChange = lastEntry.weight_kg - firstEntry.weight_kg;
  const daysDiff = Math.max(1,
    (new Date(lastEntry.log_date).getTime() - new Date(firstEntry.log_date).getTime())
    / (1000 * 60 * 60 * 24)
  );
  
  // Return average change per week
  return (weightChange / daysDiff) * 7;
};