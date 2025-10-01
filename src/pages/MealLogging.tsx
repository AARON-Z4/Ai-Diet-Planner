import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Plus, Trash2, Edit, Clock, TrendingUp, Utensils, Loader2 } from 'lucide-react';
import {
  getMealLogsByDate,
  getDailyTotals,
  createMealLog,
  updateMealLog,
  deleteMealLog,
  getFrequentMeals,
  type MealLog,
} from '@/services/meal-logging.service';
import { getActiveMealPlan } from '@/services/meal-plans.service';

export default function MealLogging() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [mealLogs, setMealLogs] = useState<MealLog[]>([]);
  const [dailyTotals, setDailyTotals] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0, meals: 0 });
  const [frequentMeals, setFrequentMeals] = useState<Array<{
    meal_name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    count: number;
  }>>([]);
  const [activeMealPlan, setActiveMealPlan] = useState<{ daily_calories?: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<MealLog | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    meal_type: 'breakfast',
    meal_name: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    notes: '',
  });

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, selectedDate]);

  const loadData = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const [logs, totals, frequent, plan] = await Promise.all([
        getMealLogsByDate(user.id, selectedDate),
        getDailyTotals(user.id, selectedDate),
        getFrequentMeals(user.id, 5),
        getActiveMealPlan(user.id),
      ]);

      setMealLogs(logs);
      setDailyTotals(totals);
      setFrequentMeals(frequent);
      setActiveMealPlan(plan);
    } catch (error) {
      console.error('Error loading meal logs:', error);
      toast({
        title: 'Error',
        description: 'Failed to load meal logs',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const mealData = {
        user_id: user.id,
        date: selectedDate,
        meal_type: formData.meal_type as 'breakfast' | 'lunch' | 'dinner' | 'snack',
        meal_name: formData.meal_name,
        calories: parseFloat(formData.calories) || 0,
        protein: parseFloat(formData.protein) || 0,
        carbs: parseFloat(formData.carbs) || 0,
        fat: parseFloat(formData.fat) || 0,
        notes: formData.notes,
      };

      if (editingLog) {
        await updateMealLog(editingLog.id, mealData);
        toast({ title: 'Success', description: 'Meal updated successfully' });
      } else {
        await createMealLog(mealData);
        toast({ title: 'Success', description: 'Meal logged successfully' });
      }

      setIsDialogOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving meal:', error);
      toast({
        title: 'Error',
        description: 'Failed to save meal',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (logId: string) => {
    try {
      await deleteMealLog(logId);
      toast({ title: 'Success', description: 'Meal deleted successfully' });
      loadData();
    } catch (error) {
      console.error('Error deleting meal:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete meal',
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (log: MealLog) => {
    setEditingLog(log);
    setFormData({
      meal_type: log.meal_type,
      meal_name: log.meal_name,
      calories: log.calories.toString(),
      protein: log.protein.toString(),
      carbs: log.carbs.toString(),
      fat: log.fat.toString(),
      notes: log.notes || '',
    });
    setIsDialogOpen(true);
  };

  const handleQuickAdd = (meal: { meal_name: string; calories: number; protein: number; carbs: number; fat: number }) => {
    setFormData({
      meal_type: 'snack',
      meal_name: meal.meal_name,
      calories: meal.calories.toString(),
      protein: meal.protein.toString(),
      carbs: meal.carbs.toString(),
      fat: meal.fat.toString(),
      notes: '',
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingLog(null);
    setFormData({
      meal_type: 'breakfast',
      meal_name: '',
      calories: '',
      protein: '',
      carbs: '',
      fat: '',
      notes: '',
    });
  };

  const getMealTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      breakfast: '🍳',
      lunch: '🍱',
      dinner: '🍽️',
      snack: '🍎',
    };
    return icons[type] || '🍴';
  };

  const targetCalories = activeMealPlan?.daily_calories || 2000;
  const calorieProgress = (dailyTotals.calories / targetCalories) * 100;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Meal Logging</h1>
            <p className="text-muted-foreground">Track your daily nutrition</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Log Meal
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{editingLog ? 'Edit Meal' : 'Log New Meal'}</DialogTitle>
                <DialogDescription>
                  {editingLog ? 'Update meal details' : 'Add a new meal to your daily log'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Meal Type</Label>
                  <Select
                    value={formData.meal_type}
                    onValueChange={(value) => setFormData({ ...formData, meal_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="breakfast">Breakfast</SelectItem>
                      <SelectItem value="lunch">Lunch</SelectItem>
                      <SelectItem value="dinner">Dinner</SelectItem>
                      <SelectItem value="snack">Snack</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Meal Name</Label>
                  <Input
                    value={formData.meal_name}
                    onChange={(e) => setFormData({ ...formData, meal_name: e.target.value })}
                    placeholder="e.g., Grilled Chicken Salad"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Calories</Label>
                    <Input
                      type="number"
                      value={formData.calories}
                      onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div>
                    <Label>Protein (g)</Label>
                    <Input
                      type="number"
                      value={formData.protein}
                      onChange={(e) => setFormData({ ...formData, protein: e.target.value })}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div>
                    <Label>Carbs (g)</Label>
                    <Input
                      type="number"
                      value={formData.carbs}
                      onChange={(e) => setFormData({ ...formData, carbs: e.target.value })}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div>
                    <Label>Fat (g)</Label>
                    <Input
                      type="number"
                      value={formData.fat}
                      onChange={(e) => setFormData({ ...formData, fat: e.target.value })}
                      placeholder="0"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label>Notes (Optional)</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Any additional notes..."
                    rows={3}
                  />
                </div>

                <Button type="submit" className="w-full">
                  {editingLog ? 'Update Meal' : 'Log Meal'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Date Selector */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="max-w-xs"
              />
              <Button
                variant="outline"
                onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
              >
                Today
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Daily Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Summary</CardTitle>
            <CardDescription>
              {new Date(selectedDate).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Calorie Progress */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Calories</span>
                  <span className="font-semibold">
                    {dailyTotals.calories} / {targetCalories} kcal
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${
                      calorieProgress > 100 ? 'bg-red-500' : 'bg-primary'
                    }`}
                    style={{ width: `${Math.min(calorieProgress, 100)}%` }}
                  />
                </div>
              </div>

              {/* Macros */}
              <div className="grid grid-cols-3 gap-4 pt-4">
                <div className="text-center">
                  <p className="text-2xl font-bold">{dailyTotals.protein}g</p>
                  <p className="text-sm text-muted-foreground">Protein</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{dailyTotals.carbs}g</p>
                  <p className="text-sm text-muted-foreground">Carbs</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{dailyTotals.fat}g</p>
                  <p className="text-sm text-muted-foreground">Fat</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="today" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="today">Today's Meals</TabsTrigger>
            <TabsTrigger value="frequent">Frequent Meals</TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="space-y-4">
            {mealLogs.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  <Utensils className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No meals logged for this date</p>
                  <p className="text-sm mt-2">Click "Log Meal" to add your first meal</p>
                </CardContent>
              </Card>
            ) : (
              mealLogs.map((log) => (
                <Card key={log.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="text-4xl">{getMealTypeIcon(log.meal_type)}</div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">{log.meal_name}</h3>
                            <span className="text-xs bg-muted px-2 py-1 rounded">
                              {log.meal_type}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-4 mt-3 text-sm">
                            <div>
                              <p className="text-muted-foreground">Calories</p>
                              <p className="font-semibold">{log.calories}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Protein</p>
                              <p className="font-semibold">{log.protein}g</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Carbs</p>
                              <p className="font-semibold">{log.carbs}g</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Fat</p>
                              <p className="font-semibold">{log.fat}g</p>
                            </div>
                          </div>
                          {log.notes && (
                            <p className="text-sm text-muted-foreground mt-2">{log.notes}</p>
                          )}
                          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {new Date(log.created_at).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(log)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(log.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="frequent" className="space-y-4">
            {frequentMeals.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No frequent meals yet</p>
                  <p className="text-sm mt-2">Log meals regularly to see your most common meals</p>
                </CardContent>
              </Card>
            ) : (
              frequentMeals.map((meal, idx) => (
                <Card key={idx}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{meal.meal_name}</h3>
                          <span className="text-xs bg-muted px-2 py-1 rounded">
                            Logged {meal.count}x
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-4 mt-3 text-sm">
                          <div>
                            <p className="text-muted-foreground">Calories</p>
                            <p className="font-semibold">{meal.calories}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Protein</p>
                            <p className="font-semibold">{meal.protein}g</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Carbs</p>
                            <p className="font-semibold">{meal.carbs}g</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Fat</p>
                            <p className="font-semibold">{meal.fat}g</p>
                          </div>
                        </div>
                      </div>
                      <Button variant="outline" onClick={() => handleQuickAdd(meal)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Quick Add
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}