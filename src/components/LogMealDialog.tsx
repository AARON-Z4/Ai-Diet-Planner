import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createMealLog } from '@/services/meal-logging.service';
import { quickLogMealWithAI, estimateNutritionFromDescription } from '@/services/enhanced-meal-logging.service';
import { useAuth } from '@/hooks/useAuth';

interface LogMealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  selectedDate?: string;
}

export default function LogMealDialog({ open, onOpenChange, onSuccess, selectedDate }: LogMealDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isEstimating, setIsEstimating] = useState(false);

  const [formData, setFormData] = useState({
    mealType: 'breakfast',
    mealName: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    notes: '',
  });

  const resetForm = () => {
    setFormData({
      mealType: 'breakfast',
      mealName: '',
      calories: '',
      protein: '',
      carbs: '',
      fat: '',
      notes: '',
    });
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsLoading(true);
    try {
      await createMealLog({
        user_id: user.id,
        date: selectedDate || new Date().toISOString().split('T')[0],
        meal_type: formData.mealType as any,
        meal_name: formData.mealName,
        calories: parseFloat(formData.calories) || 0,
        protein: parseFloat(formData.protein) || 0,
        carbs: parseFloat(formData.carbs) || 0,
        fat: parseFloat(formData.fat) || 0,
        notes: formData.notes,
      });

      toast({ title: 'Success', description: 'Meal logged successfully' });
      resetForm();
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error('Error logging meal:', error);
      toast({
        title: 'Error',
        description: 'Failed to log meal',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsLoading(true);
    try {
      await quickLogMealWithAI({
        userId: user.id,
        date: selectedDate || new Date().toISOString().split('T')[0],
        mealType: formData.mealType as any,
        mealName: formData.mealName,
        estimatedCalories: formData.calories ? parseFloat(formData.calories) : undefined,
      });

      toast({ 
        title: 'Success', 
        description: 'Meal logged with AI-estimated nutrition' 
      });
      resetForm();
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error('Error quick logging meal:', error);
      toast({
        title: 'Error',
        description: 'Failed to log meal',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEstimateNutrition = async () => {
    if (!formData.mealName) {
      toast({
        title: 'Enter meal description',
        description: 'Please describe your meal first',
        variant: 'destructive',
      });
      return;
    }

    setIsEstimating(true);
    try {
      const estimate = await estimateNutritionFromDescription(formData.mealName);
      
      setFormData(prev => ({
        ...prev,
        calories: estimate.calories.toString(),
        protein: estimate.protein.toString(),
        carbs: estimate.carbs.toString(),
        fat: estimate.fat.toString(),
        notes: `AI-estimated (${estimate.confidence} confidence)`,
      }));

      toast({ 
        title: 'Nutrition Estimated', 
        description: `Values estimated with ${estimate.confidence} confidence` 
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to estimate nutrition',
        variant: 'destructive',
      });
    } finally {
      setIsEstimating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Log New Meal</DialogTitle>
          <DialogDescription>
            Record what you ate today. Use Quick Log for AI-assisted nutrition estimation.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="quick" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="quick">Quick Log (AI)</TabsTrigger>
            <TabsTrigger value="manual">Manual Entry</TabsTrigger>
          </TabsList>

          <TabsContent value="quick" className="space-y-4 mt-4">
            <form onSubmit={handleQuickLogSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="quick-meal-type">Meal Type</Label>
                <Select
                  value={formData.mealType}
                  onValueChange={(value) => setFormData({ ...formData, mealType: value })}
                >
                  <SelectTrigger id="quick-meal-type">
                    <SelectValue placeholder="Select meal type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="breakfast">Breakfast</SelectItem>
                    <SelectItem value="lunch">Lunch</SelectItem>
                    <SelectItem value="dinner">Dinner</SelectItem>
                    <SelectItem value="snack">Snack</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quick-meal-name">What did you eat?</Label>
                <Textarea
                  id="quick-meal-name"
                  placeholder="E.g., Grilled chicken breast with brown rice and steamed broccoli"
                  value={formData.mealName}
                  onChange={(e) => setFormData({ ...formData, mealName: e.target.value })}
                  required
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  Describe your meal and AI will estimate the nutrition automatically
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quick-calories">Estimated Calories (Optional)</Label>
                <Input
                  id="quick-calories"
                  type="number"
                  placeholder="Leave empty for AI estimation"
                  value={formData.calories}
                  onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Logging Meal...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Quick Log with AI
                  </>
                )}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="manual" className="space-y-4 mt-4">
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="manual-meal-type">Meal Type</Label>
                <Select
                  value={formData.mealType}
                  onValueChange={(value) => setFormData({ ...formData, mealType: value })}
                >
                  <SelectTrigger id="manual-meal-type">
                    <SelectValue placeholder="Select meal type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="breakfast">Breakfast</SelectItem>
                    <SelectItem value="lunch">Lunch</SelectItem>
                    <SelectItem value="dinner">Dinner</SelectItem>
                    <SelectItem value="snack">Snack</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="manual-meal-name">Meal Name</Label>
                <Input
                  id="manual-meal-name"
                  placeholder="E.g., Grilled Chicken Salad"
                  value={formData.mealName}
                  onChange={(e) => setFormData({ ...formData, mealName: e.target.value })}
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleEstimateNutrition}
                  disabled={isEstimating || !formData.mealName}
                  className="w-full"
                >
                  {isEstimating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Estimating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Estimate Nutrition with AI
                    </>
                  )}
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="manual-calories">Calories</Label>
                  <Input
                    id="manual-calories"
                    type="number"
                    placeholder="0"
                    value={formData.calories}
                    onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="manual-protein">Protein (g)</Label>
                  <Input
                    id="manual-protein"
                    type="number"
                    placeholder="0"
                    value={formData.protein}
                    onChange={(e) => setFormData({ ...formData, protein: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="manual-carbs">Carbs (g)</Label>
                  <Input
                    id="manual-carbs"
                    type="number"
                    placeholder="0"
                    value={formData.carbs}
                    onChange={(e) => setFormData({ ...formData, carbs: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="manual-fat">Fat (g)</Label>
                  <Input
                    id="manual-fat"
                    type="number"
                    placeholder="0"
                    value={formData.fat}
                    onChange={(e) => setFormData({ ...formData, fat: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="manual-notes">Notes (Optional)</Label>
                <Textarea
                  id="manual-notes"
                  placeholder="Additional notes about your meal"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Logging Meal...
                  </>
                ) : (
                  'Log Meal'
                )}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}