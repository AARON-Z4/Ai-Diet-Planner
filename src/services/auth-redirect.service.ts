import { supabase } from '@/lib/supabase';

export const checkOnboardingStatus = async (userId: string): Promise<boolean> => {
  try {
    const { data: healthProfile } = await supabase
      .from('user_health_profiles')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();

    return !!healthProfile;
  } catch (error) {
    console.error('Error checking onboarding status:', error);
    return false;
  }
};

export const getPostAuthRedirect = async (userId: string): Promise<string> => {
  const hasCompletedOnboarding = await checkOnboardingStatus(userId);
  return hasCompletedOnboarding ? '/dashboard' : '/onboarding';
};