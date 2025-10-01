import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Utensils, TrendingUp, Target, Calendar, Apple, Flame, Droplets, Loader2, ChevronLeft, ChevronRight, Scale, Zap } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import {
  getDashboardStats,
  getTodayMeals,
  getUserProfile,
  getUserStreak,
  type DashboardStats
} from "@/services/dashboard.service";
import { calculateWeightProgress, type WeightGoalProgress } from "@/services/weight-progress.service";
import { getMealLogsByDateRange } from "@/services/meal-logging.service";
import { getLatestWeight, getWeightHistory } from "@/services/weight-tracking.service";
import { getStreakMilestones, getStreakProgress } from "@/services/streak.service";
import { useToast } from "@/hooks/use-toast";
import LogMealDialog from "@/components/LogMealDialog";
import GenerateMealDialog from "@/components/GenerateMealDialog";
import LogWeightDialog from "@/components/LogWeightDialog";

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [userName, setUserName] = useState("there");
  const [todayMeals, setTodayMeals] = useState<any[]>([]);
  const [streak, setStreak] = useState(0);
  const [weightProgress, setWeightProgress] = useState<WeightGoalProgress | null>(null);
  const [isLogMealOpen, setIsLogMealOpen] = useState(false);
  const [isGenerateMealOpen, setIsGenerateMealOpen] = useState(false);
  const [isLogWeightOpen, setIsLogWeightOpen] = useState(false);
  const [selectedWeekStart, setSelectedWeekStart] = useState<Date>(getWeekStart(new Date()));
  const [weekMeals, setWeekMeals] = useState<any[]>([]);
  const [selectedDayForLog, setSelectedDayForLog] = useState<string>("");
  const [currentWeight, setCurrentWeight] = useState<number | null>(null);
  const [weightHistory, setWeightHistory] = useState<any[]>([]);

  // Helper function to get week start (Monday)
  function getWeekStart(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  // Helper function to get week dates
  function getWeekDates(weekStart: Date): Date[] {
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      return date;
    });
  }

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      const [dashboardStats, profile, meals, streakData, weightProgressData, latestWeight, weightHistoryData] = await Promise.all([
        getDashboardStats(user.id),
        getUserProfile(user.id),
        getTodayMeals(user.id),
        getUserStreak(user.id),
        calculateWeightProgress(user.id).catch(() => null),
        getLatestWeight(user.id).catch(() => null),
        getWeightHistory(user.id, 7).catch(() => []),
      ]);

      setStats(dashboardStats);
      setUserName(profile.full_name?.split(' ')[0] || "there");
      setTodayMeals(meals);
      setStreak(streakData?.current_streak || 0);
      setWeightProgress(weightProgressData);
      setCurrentWeight(latestWeight?.weight_kg || null);
      setWeightHistory(weightHistoryData);
      
      // Load week meals
      await loadWeekMeals();
    } catch (error) {
      console.error("Error loading dashboard:", error);
      toast({
        variant: "destructive",
        title: "Error loading dashboard",
        description: "There was a problem loading your data. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadWeekMeals = async () => {
    if (!user) return;

    const weekDates = getWeekDates(selectedWeekStart);
    const startDate = weekDates[0].toISOString().split('T')[0];
    const endDate = weekDates[6].toISOString().split('T')[0];

    const meals = await getMealLogsByDateRange(user.id, startDate, endDate);
    setWeekMeals(meals);
  };

  // Load week meals when week changes
  useEffect(() => {
    if (user) {
      loadWeekMeals();
    }
  }, [selectedWeekStart, user]);

  const handlePreviousWeek = () => {
    const newStart = new Date(selectedWeekStart);
    newStart.setDate(newStart.getDate() - 7);
    setSelectedWeekStart(newStart);
  };

  const handleNextWeek = () => {
    const newStart = new Date(selectedWeekStart);
    newStart.setDate(newStart.getDate() + 7);
    setSelectedWeekStart(newStart);
  };

  const handleThisWeek = () => {
    setSelectedWeekStart(getWeekStart(new Date()));
  };

  const getDayMeals = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return weekMeals.filter(meal => meal.date === dateStr);
  };

  const calculateDayTotals = (dayMeals: any[]) => {
    return dayMeals.reduce(
      (totals, meal) => ({
        calories: totals.calories + (meal.calories || 0),
        protein: totals.protein + (meal.protein || 0),
        carbs: totals.carbs + (meal.carbs || 0),
        fat: totals.fat + (meal.fat || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  };

  const calculateWeekSummary = () => {
    const daysWithMeals = new Set(weekMeals.map(m => m.date)).size;
    const totals = weekMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + (meal.calories || 0),
        protein: acc.protein + (meal.protein || 0),
        carbs: acc.carbs + (meal.carbs || 0),
        fat: acc.fat + (meal.fat || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    return {
      daysLogged: daysWithMeals,
      avgCalories: daysWithMeals > 0 ? Math.round(totals.calories / daysWithMeals) : 0,
      avgProtein: daysWithMeals > 0 ? Math.round(totals.protein / daysWithMeals) : 0,
      avgCarbs: daysWithMeals > 0 ? Math.round(totals.carbs / daysWithMeals) : 0,
      avgFat: daysWithMeals > 0 ? Math.round(totals.fat / daysWithMeals) : 0,
    };
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Unable to load dashboard data</p>
          <Button onClick={loadDashboardData}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-subtle">
      {/* Header */}
      <header className="bg-card border-b shadow-soft">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
              <Apple className="w-6 h-6 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold">AI Diet Planner</h1>
          </div>
          <Button variant="outline" onClick={handleSignOut}>
            Sign Out
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome back, {userName}!</h2>
          <p className="text-muted-foreground">Here's your nutrition overview for today</p>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="p-6 shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Calories</span>
              <Flame className="w-5 h-5 text-secondary" />
            </div>
            <div className="text-2xl font-bold mb-1">{stats.caloriesConsumed}</div>
            <Progress value={(stats.caloriesConsumed / stats.caloriesGoal) * 100} className="h-2 mb-2" />
            <span className="text-xs text-muted-foreground">of {stats.caloriesGoal} kcal goal</span>
          </Card>

          <Card className="p-6 shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Protein</span>
              <Target className="w-5 h-5 text-accent" />
            </div>
            <div className="text-2xl font-bold mb-1">{stats.protein}g</div>
            <Progress value={(stats.protein / stats.proteinGoal) * 100} className="h-2 mb-2" />
            <span className="text-xs text-muted-foreground">of {stats.proteinGoal}g goal</span>
          </Card>

          <Card className="p-6 shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Carbs</span>
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <div className="text-2xl font-bold mb-1">{stats.carbs}g</div>
            <Progress value={(stats.carbs / stats.carbsGoal) * 100} className="h-2 mb-2" />
            <span className="text-xs text-muted-foreground">of {stats.carbsGoal}g goal</span>
          </Card>

          <Card className="p-6 shadow-soft">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Water</span>
              <Droplets className="w-5 h-5 text-primary" />
            </div>
            <div className="text-2xl font-bold mb-1">{stats.water} cups</div>
            <Progress value={(stats.water / stats.waterGoal) * 100} className="h-2 mb-2" />
            <span className="text-xs text-muted-foreground">of {stats.waterGoal} cups goal</span>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Today's Meals */}
          <Card className="lg:col-span-2 p-6 shadow-soft">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
                  <Utensils className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold">Today's Meals</h3>
                  <p className="text-sm text-muted-foreground">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/week-view')}
              >
                <Calendar className="w-4 h-4 mr-2" />
                View Week
              </Button>
            </div>

            <div className="space-y-4">
              {todayMeals.length > 0 ? (
                todayMeals.map((meal, index) => (
                  <div 
                    key={index}
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-smooth"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg gradient-subtle flex items-center justify-center">
                        <Utensils className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <div className="font-medium">{meal.name}</div>
                        <div className="text-sm text-muted-foreground">{meal.meal_type}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-primary">{meal.total_calories || 0}</div>
                      <div className="text-xs text-muted-foreground">kcal</div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No meals logged yet today</p>
                  <p className="text-sm mt-2">Start by logging your first meal or generating a meal plan</p>
                </div>
              )}
            </div>

            <Button
              className="w-full mt-6"
              variant="outline"
              onClick={() => setIsLogMealOpen(true)}
            >
              Log New Meal
            </Button>
          </Card>

          {/* Progress & Insights */}
          <div className="space-y-6">
            <Card className="p-6 shadow-soft">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg gradient-secondary flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-secondary-foreground" />
                </div>
                <h3 className="text-lg font-semibold">Weekly Progress</h3>
              </div>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Weight Goal</span>
                    {weightProgress ? (
                      <span className="font-medium">
                        {weightProgress.isOnTrack ? '✓ On track' : '⚠ Adjust pace'}
                      </span>
                    ) : (
                      <span className="font-medium text-muted-foreground">Not set</span>
                    )}
                  </div>
                  <Progress
                    value={weightProgress?.progressPercentage || 0}
                    className="h-2"
                  />
                  {weightProgress && (
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>{weightProgress.currentWeight.toFixed(1)} kg</span>
                      <span>{weightProgress.weightChange.toFixed(1)} kg lost</span>
                      <span>Goal: {weightProgress.goalWeight.toFixed(1)} kg</span>
                    </div>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-3"
                    onClick={() => setIsLogWeightOpen(true)}
                  >
                    <Scale className="w-4 h-4 mr-2" />
                    Log Weight
                  </Button>
                </div>
                
                {currentWeight && (
                  <div className="bg-muted/30 p-4 rounded-lg">
                    <div className="text-sm text-muted-foreground mb-1">Current Weight</div>
                    <div className="text-2xl font-bold">{currentWeight.toFixed(1)} kg</div>
                    {weightHistory.length > 1 && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {weightHistory[0].weight_kg > weightHistory[1].weight_kg ? '↓' : '↑'}
                        {' '}
                        {Math.abs(weightHistory[0].weight_kg - weightHistory[1].weight_kg).toFixed(1)} kg from last entry
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Streak</span>
                    <span className="font-medium">{streak} days {streak > 0 ? '🔥' : ''}</span>
                  </div>
                  <Progress value={Math.min(100, (streak / 30) * 100)} className="h-2" />
                  {streak > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {streak >= 30 ? 'Amazing! Keep it up!' : `${30 - streak} days to 30-day milestone`}
                    </p>
                  )}
                </div>
              </div>
            </Card>

            <Card className="p-6 shadow-soft gradient-primary">
              <h3 className="text-lg font-semibold text-primary-foreground mb-2">Daily Tip</h3>
              <p className="text-sm text-primary-foreground/90">
                Try to drink a glass of water before each meal. It helps with digestion and can prevent overeating!
              </p>
            </Card>

            <Button
              className="w-full"
              variant="hero"
              size="lg"
              onClick={() => setIsGenerateMealOpen(true)}
            >
              Generate New Meal
            </Button>
          </div>
        </div>

        {/* Week Overview Section */}
        <div className="mt-8">
          <Card className="p-6 shadow-soft">
            {/* Week Navigation Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold">Week Overview</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedWeekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {
                      (() => {
                        const weekEnd = new Date(selectedWeekStart);
                        weekEnd.setDate(weekEnd.getDate() + 6);
                        return weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                      })()
                    }
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handlePreviousWeek}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={handleThisWeek}>
                  This Week
                </Button>
                <Button variant="outline" size="sm" onClick={handleNextWeek}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Week Summary Stats */}
            <div className="grid grid-cols-5 gap-4 mb-6">
              <Card className="p-4 text-center bg-muted/30">
                <div className="text-2xl font-bold">{calculateWeekSummary().daysLogged}/7</div>
                <div className="text-xs text-muted-foreground">Days Logged</div>
              </Card>
              <Card className="p-4 text-center bg-muted/30">
                <div className="text-2xl font-bold">{calculateWeekSummary().avgCalories}</div>
                <div className="text-xs text-muted-foreground">Avg Calories</div>
              </Card>
              <Card className="p-4 text-center bg-muted/30">
                <div className="text-2xl font-bold">{calculateWeekSummary().avgProtein}g</div>
                <div className="text-xs text-muted-foreground">Avg Protein</div>
              </Card>
              <Card className="p-4 text-center bg-muted/30">
                <div className="text-2xl font-bold">{calculateWeekSummary().avgCarbs}g</div>
                <div className="text-xs text-muted-foreground">Avg Carbs</div>
              </Card>
              <Card className="p-4 text-center bg-muted/30">
                <div className="text-2xl font-bold">{calculateWeekSummary().avgFat}g</div>
                <div className="text-xs text-muted-foreground">Avg Fat</div>
              </Card>
            </div>

            {/* Daily Breakdown Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {getWeekDates(selectedWeekStart).map((date, index) => {
                const dayMeals = getDayMeals(date);
                const dayTotals = calculateDayTotals(dayMeals);
                const isToday = date.toDateString() === new Date().toDateString();
                const dateStr = date.toISOString().split('T')[0];

                return (
                  <Card
                    key={index}
                    className={`p-4 ${isToday ? 'ring-2 ring-primary' : ''}`}
                  >
                    <div className="mb-3">
                      <div className="font-semibold flex items-center justify-between">
                        <span>{date.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                        {isToday && <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded">Today</span>}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                    </div>

                    {dayMeals.length > 0 ? (
                      <>
                        <div className="space-y-2 mb-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Calories</span>
                            <span className="font-semibold">{dayTotals.calories}</span>
                          </div>
                          <Progress value={stats ? (dayTotals.calories / stats.caloriesGoal) * 100 : 0} className="h-1" />
                          
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <div className="text-muted-foreground">Protein</div>
                              <div className="font-medium">{dayTotals.protein}g</div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">Carbs</div>
                              <div className="font-medium">{dayTotals.carbs}g</div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">Fat</div>
                              <div className="font-medium">{dayTotals.fat}g</div>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1 mb-3 max-h-24 overflow-y-auto">
                          {dayMeals.map((meal, mealIndex) => (
                            <div key={mealIndex} className="text-xs p-2 bg-muted/30 rounded flex justify-between">
                              <span className="truncate flex-1">{meal.meal_name}</span>
                              <span className="text-muted-foreground ml-2">{meal.calories} kcal</span>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-6 text-muted-foreground text-sm">
                        No meals logged
                      </div>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        setSelectedDayForLog(dateStr);
                        setIsLogMealOpen(true);
                      }}
                    >
                      <Utensils className="w-3 h-3 mr-1" />
                      Log Meal
                    </Button>
                  </Card>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Dialogs */}
      <LogMealDialog
        open={isLogMealOpen}
        onOpenChange={setIsLogMealOpen}
        onSuccess={() => {
          loadDashboardData();
          setSelectedDayForLog("");
        }}
        selectedDate={selectedDayForLog || new Date().toISOString().split('T')[0]}
      />

      <GenerateMealDialog
        open={isGenerateMealOpen}
        onOpenChange={setIsGenerateMealOpen}
        onSuccess={loadDashboardData}
      />

      <LogWeightDialog
        open={isLogWeightOpen}
        onOpenChange={setIsLogWeightOpen}
        onSuccess={loadDashboardData}
      />
    </div>
  );
};

export default Dashboard;
