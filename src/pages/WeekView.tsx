import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Calendar, ChevronLeft, ChevronRight, TrendingUp, Utensils, Apple, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { getMealLogsByDateRange } from '@/services/meal-logging.service';
import { getDashboardStats } from '@/services/dashboard.service';
import LogMealDialog from '@/components/LogMealDialog';
import GenerateMealDialog from '@/components/GenerateMealDialog';

interface DayData {
  date: string;
  dateObj: Date;
  meals: any[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}

const WeekView = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [weekData, setWeekData] = useState<DayData[]>([]);
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(getWeekStart(new Date()));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [isLogMealOpen, setIsLogMealOpen] = useState(false);
  const [isGenerateMealOpen, setIsGenerateMealOpen] = useState(false);
  const [dailyGoals, setDailyGoals] = useState({
    calories: 2000,
    protein: 150,
    carbs: 250,
    fat: 67,
  });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadWeekData();
  }, [user, navigate, currentWeekStart]);

  function getWeekStart(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday as start
    return new Date(d.setDate(diff));
  }

  const loadWeekData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Get goals from dashboard stats
      const stats = await getDashboardStats(user.id);
      setDailyGoals({
        calories: stats.caloriesGoal,
        protein: stats.proteinGoal,
        carbs: stats.carbsGoal,
        fat: stats.fatsGoal,
      });

      // Calculate week range
      const weekStart = new Date(currentWeekStart);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const startDateStr = weekStart.toISOString().split('T')[0];
      const endDateStr = weekEnd.toISOString().split('T')[0];

      // Get all meals for the week
      const meals = await getMealLogsByDateRange(user.id, startDateStr, endDateStr);

      // Organize meals by day
      const weekDays: DayData[] = [];
      for (let i = 0; i < 7; i++) {
        const dayDate = new Date(weekStart);
        dayDate.setDate(dayDate.getDate() + i);
        const dayStr = dayDate.toISOString().split('T')[0];

        const dayMeals = meals.filter(meal => meal.date === dayStr);
        
        const dayData: DayData = {
          date: dayStr,
          dateObj: dayDate,
          meals: dayMeals,
          totalCalories: dayMeals.reduce((sum, m) => sum + (m.calories || 0), 0),
          totalProtein: dayMeals.reduce((sum, m) => sum + (m.protein || 0), 0),
          totalCarbs: dayMeals.reduce((sum, m) => sum + (m.carbs || 0), 0),
          totalFat: dayMeals.reduce((sum, m) => sum + (m.fat || 0), 0),
        };

        weekDays.push(dayData);
      }

      setWeekData(weekDays);
    } catch (error) {
      console.error('Error loading week data:', error);
      toast({
        variant: 'destructive',
        title: 'Error loading week data',
        description: 'There was a problem loading your weekly data.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePreviousWeek = () => {
    const newWeekStart = new Date(currentWeekStart);
    newWeekStart.setDate(newWeekStart.getDate() - 7);
    setCurrentWeekStart(newWeekStart);
  };

  const handleNextWeek = () => {
    const newWeekStart = new Date(currentWeekStart);
    newWeekStart.setDate(newWeekStart.getDate() + 7);
    setCurrentWeekStart(newWeekStart);
  };

  const handleThisWeek = () => {
    setCurrentWeekStart(getWeekStart(new Date()));
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const handleDayClick = (date: string) => {
    setSelectedDay(date);
    setIsLogMealOpen(true);
  };

  const formatDateRange = () => {
    const start = currentWeekStart;
    const end = new Date(start);
    end.setDate(end.getDate() + 6);

    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}, ${end.getFullYear()}`;
  };

  const getWeekAverages = () => {
    const totalCalories = weekData.reduce((sum, day) => sum + day.totalCalories, 0);
    const totalProtein = weekData.reduce((sum, day) => sum + day.totalProtein, 0);
    const totalCarbs = weekData.reduce((sum, day) => sum + day.totalCarbs, 0);
    const totalFat = weekData.reduce((sum, day) => sum + day.totalFat, 0);
    const daysWithMeals = weekData.filter(day => day.meals.length > 0).length;

    return {
      avgCalories: daysWithMeals > 0 ? Math.round(totalCalories / daysWithMeals) : 0,
      avgProtein: daysWithMeals > 0 ? Math.round(totalProtein / daysWithMeals) : 0,
      avgCarbs: daysWithMeals > 0 ? Math.round(totalCarbs / daysWithMeals) : 0,
      avgFat: daysWithMeals > 0 ? Math.round(totalFat / daysWithMeals) : 0,
      daysWithMeals,
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const weekAverages = getWeekAverages();
  const isCurrentWeek = formatDateRange().includes(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));

  return (
    <div className="min-h-screen gradient-subtle">
      {/* Header */}
      <header className="bg-card border-b shadow-soft">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
              <Apple className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Weekly Overview</h1>
              <p className="text-sm text-muted-foreground">Track your nutrition progress</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
            <Button variant="outline" onClick={handleSignOut}>
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Week Navigation */}
        <Card className="p-6 mb-6 shadow-soft">
          <div className="flex items-center justify-between">
            <Button variant="outline" size="icon" onClick={handlePreviousWeek}>
              <ChevronLeft className="w-5 h-5" />
            </Button>
            
            <div className="flex items-center gap-4">
              <Calendar className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-semibold">{formatDateRange()}</h2>
              {!isCurrentWeek && (
                <Button variant="outline" size="sm" onClick={handleThisWeek}>
                  This Week
                </Button>
              )}
            </div>

            <Button variant="outline" size="icon" onClick={handleNextWeek}>
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </Card>

        {/* Week Summary Stats */}
        <Card className="p-6 mb-6 shadow-soft">
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold">Week Summary</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{weekAverages.daysWithMeals}/7</div>
              <div className="text-sm text-muted-foreground">Days Logged</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{weekAverages.avgCalories}</div>
              <div className="text-sm text-muted-foreground">Avg Calories</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{weekAverages.avgProtein}g</div>
              <div className="text-sm text-muted-foreground">Avg Protein</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{weekAverages.avgCarbs}g</div>
              <div className="text-sm text-muted-foreground">Avg Carbs</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{weekAverages.avgFat}g</div>
              <div className="text-sm text-muted-foreground">Avg Fat</div>
            </div>
          </div>
        </Card>

        {/* Daily Breakdown */}
        <div className="grid gap-4">
          {weekData.map((day) => {
            const isToday = day.date === new Date().toISOString().split('T')[0];
            const calorieProgress = (day.totalCalories / dailyGoals.calories) * 100;
            
            return (
              <Card 
                key={day.date} 
                className={`p-6 shadow-soft transition-all hover:shadow-lg ${isToday ? 'ring-2 ring-primary' : ''}`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                      isToday ? 'gradient-primary' : 'bg-muted'
                    }`}>
                      <span className="text-lg font-bold text-primary-foreground">
                        {day.dateObj.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-semibold">
                        {day.dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
                        {isToday && <span className="ml-2 text-primary text-sm">(Today)</span>}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {day.meals.length} meal{day.meals.length !== 1 ? 's' : ''} logged
                      </p>
                    </div>
                  </div>

                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleDayClick(day.date)}
                  >
                    <Utensils className="w-4 h-4 mr-2" />
                    Log Meal
                  </Button>
                </div>

                {day.meals.length > 0 ? (
                  <>
                    {/* Nutrition Summary */}
                    <div className="grid grid-cols-4 gap-4 mb-4">
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Calories</div>
                        <div className="font-semibold">{day.totalCalories}</div>
                        <Progress value={calorieProgress} className="h-1 mt-1" />
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Protein</div>
                        <div className="font-semibold">{day.totalProtein}g</div>
                        <Progress value={(day.totalProtein / dailyGoals.protein) * 100} className="h-1 mt-1" />
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Carbs</div>
                        <div className="font-semibold">{day.totalCarbs}g</div>
                        <Progress value={(day.totalCarbs / dailyGoals.carbs) * 100} className="h-1 mt-1" />
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Fat</div>
                        <div className="font-semibold">{day.totalFat}g</div>
                        <Progress value={(day.totalFat / dailyGoals.fat) * 100} className="h-1 mt-1" />
                      </div>
                    </div>

                    {/* Meals List */}
                    <div className="space-y-2">
                      {day.meals.map((meal, idx) => (
                        <div 
                          key={idx}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                        >
                          <div className="flex items-center gap-3">
                            <div className="text-xs font-medium text-muted-foreground uppercase">
                              {meal.meal_type}
                            </div>
                            <div className="font-medium">{meal.meal_name}</div>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {meal.calories} kcal
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No meals logged for this day</p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* Dialogs */}
      <LogMealDialog
        open={isLogMealOpen}
        onOpenChange={setIsLogMealOpen}
        onSuccess={loadWeekData}
        selectedDate={selectedDay || undefined}
      />

      <GenerateMealDialog
        open={isGenerateMealOpen}
        onOpenChange={setIsGenerateMealOpen}
        onSuccess={loadWeekData}
      />
    </div>
  );
};

export default WeekView;