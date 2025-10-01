import { supabase } from '@/lib/supabase';

export interface StreakData {
  id: string;
  user_id: string;
  streak_type: 'daily_log' | 'weekly_goal' | 'weight_tracking';
  current_streak: number;
  longest_streak: number;
  last_activity_date: string;
  created_at: string;
  updated_at: string;
}

/**
 * Update user's daily logging streak when they log a meal
 */
export const updateDailyLogStreak = async (userId: string): Promise<StreakData> => {
  const today = new Date().toISOString().split('T')[0];
  
  // Get existing streak
  const { data: existingStreak } = await supabase
    .from('user_streaks')
    .select('*')
    .eq('user_id', userId)
    .eq('streak_type', 'daily_log')
    .maybeSingle();

  let currentStreak = 1;
  let longestStreak = 1;

  if (existingStreak) {
    const lastActivityDate = new Date(existingStreak.last_activity_date);
    const todayDate = new Date(today);
    const diffDays = Math.floor((todayDate.getTime() - lastActivityDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      // Same day - no change to streak
      return existingStreak as StreakData;
    } else if (diffDays === 1) {
      // Consecutive day - increment streak
      currentStreak = existingStreak.current_streak + 1;
      longestStreak = Math.max(currentStreak, existingStreak.longest_streak);
    } else {
      // Streak broken - reset to 1
      currentStreak = 1;
      longestStreak = existingStreak.longest_streak;
    }
  }

  // Upsert streak data
  const { data, error } = await supabase
    .from('user_streaks')
    .upsert({
      user_id: userId,
      streak_type: 'daily_log',
      current_streak: currentStreak,
      longest_streak: longestStreak,
      last_activity_date: today,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id,streak_type',
    })
    .select()
    .single();

  if (error) throw error;
  return data as StreakData;
};

/**
 * Get user's current streak
 */
export const getUserStreak = async (userId: string, streakType: string = 'daily_log'): Promise<StreakData | null> => {
  const { data, error } = await supabase
    .from('user_streaks')
    .select('*')
    .eq('user_id', userId)
    .eq('streak_type', streakType)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') throw error;
  return data as StreakData | null;
};

/**
 * Check if streak should be maintained or broken
 */
export const checkAndMaintainStreak = async (userId: string): Promise<StreakData | null> => {
  const today = new Date().toISOString().split('T')[0];
  const streak = await getUserStreak(userId, 'daily_log');

  if (!streak) return null;

  const lastActivityDate = new Date(streak.last_activity_date);
  const todayDate = new Date(today);
  const diffDays = Math.floor((todayDate.getTime() - lastActivityDate.getTime()) / (1000 * 60 * 60 * 24));

  // If more than 1 day has passed, break the streak
  if (diffDays > 1) {
    const { data, error } = await supabase
      .from('user_streaks')
      .update({
        current_streak: 0,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('streak_type', 'daily_log')
      .select()
      .single();

    if (error) throw error;
    return data as StreakData;
  }

  return streak;
};

/**
 * Get streak statistics for all streak types
 */
export const getAllStreaks = async (userId: string) => {
  const { data, error } = await supabase
    .from('user_streaks')
    .select('*')
    .eq('user_id', userId);

  if (error) throw error;
  return data as StreakData[];
};

/**
 * Get streak milestones achieved
 */
export const getStreakMilestones = (currentStreak: number): string[] => {
  const milestones: string[] = [];
  
  if (currentStreak >= 3) milestones.push('3-day streak! 🔥');
  if (currentStreak >= 7) milestones.push('1-week streak! 🌟');
  if (currentStreak >= 14) milestones.push('2-week streak! ⭐');
  if (currentStreak >= 30) milestones.push('1-month streak! 🏆');
  if (currentStreak >= 60) milestones.push('2-month streak! 💎');
  if (currentStreak >= 90) milestones.push('3-month streak! 👑');
  if (currentStreak >= 180) milestones.push('6-month streak! 🎖️');
  if (currentStreak >= 365) milestones.push('1-year streak! 🏅');

  return milestones;
};

/**
 * Calculate streak percentage for progress display
 */
export const getStreakProgress = (currentStreak: number, targetDays: number = 30): number => {
  return Math.min(100, (currentStreak / targetDays) * 100);
};