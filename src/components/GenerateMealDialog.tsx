import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Sparkles, Wand2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { getActiveMealPlan } from '@/services/meal-plans.service';
import { 
  generateSingleMeal, 
  generateQuickMealSuggestions,
  saveMealToDatabase,
  type GeneratedMeal 
} from '@/services/meal-generator.service';

interface GenerateMealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function GenerateMealDialog({ open, onOpenChange, onSuccess }: GenerateMealDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [activePlan, setActivePlan] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<GeneratedMeal[]>([]);
  const [selectedSuggestion, setSelectedSuggestion] = useState<GeneratedMeal | null>(null);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    mealType: 'breakfast',
    targetCalories: '500',
    targetProtein: '30',
    targetCarbs: '50',
    targetFat: '15',
    dietType: '',
    restrictions: '',
    preferences: '',
  });

  useEffect(() => {
    if (open && user) {
      loadActivePlan();
    }
  }, [open, user]);

  const loadActivePlan = async () => {
    if (!user) return;
    
    try {
      const plan = await getActiveMealPlan(user.id);
      setActivePlan(plan);
      
      if (plan) {
        // Auto-fill based on meal type distribution
        const distribution = getMealDistribution(formData.mealType);
        setFormData(prev => ({
          ...prev,
          targetCalories: Math.round(plan.daily_calorie_target * distribution).toString(),
          targetProtein: Math.round(plan.daily_protein_target_g * distribution).toString(),
          targetCarbs: Math.round(plan.daily_carbs_target_g * distribution).toString(),
          targetFat: Math.round(plan.daily_fat_target_g * distribution).toString(),
        }));
      }
    } catch (error) {
      console.error('Error loading active plan:', error);
    }
  };

  const getMealDistribution = (mealType: string): number => {
    const distributions: Record<string, number> = {
      breakfast: 0.25,
      lunch: 0.35,
      dinner: 0.30,
      snack: 0.10,
    };
    return distributions[mealType] || 0.25;
  };

  const handleGenerateMeal = async () => {
    if (!user) {
      toast({
        title: 'Not logged in',
        description: 'Please log in to continue',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    try {
      const generatedMeal = await generateSingleMeal({
        userId: user.id,
        planId: activePlan?.id || '',
        date: formData.date,
        mealType: formData.mealType as any,
        targetCalories: parseInt(formData.targetCalories),
        targetProtein: parseInt(formData.targetProtein),
        targetCarbs: parseInt(formData.targetCarbs),
        targetFat: parseInt(formData.targetFat),
        dietType: formData.dietType,
        restrictions: formData.restrictions ? formData.restrictions.split(',').map(r => r.trim()) : [],
        preferences: formData.preferences,
      });

      // Only save to database if there's an active plan
      if (activePlan) {
        await saveMealToDatabase(
          {
            userId: user.id,
            planId: activePlan.id,
            date: formData.date,
            mealType: formData.mealType as any,
            targetCalories: parseInt(formData.targetCalories),
            targetProtein: parseInt(formData.targetProtein),
            targetCarbs: parseInt(formData.targetCarbs),
            targetFat: parseInt(formData.targetFat),
          },
          generatedMeal
        );

        toast({
          title: 'Meal Generated & Saved!',
          description: `${generatedMeal.name} has been added to your meal plan`
        });
        
        onOpenChange(false);
        onSuccess();
      } else {
        // Show the generated meal as a suggestion
        setSuggestions([generatedMeal]);
        
        toast({
          title: 'Meal Generated!',
          description: 'Review your meal below. Create a meal plan to save it.',
          duration: 5000,
        });
      }
    } catch (error) {
      console.error('Error generating meal:', error);
      toast({
        title: 'Generation Failed',
        description: 'Failed to generate meal. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGetSuggestions = async () => {
    setIsLoadingSuggestions(true);
    setSuggestions([]);
    setSelectedSuggestion(null);

    try {
      const mealSuggestions = await generateQuickMealSuggestions(
        formData.mealType,
        parseInt(formData.targetCalories),
        formData.dietType,
        formData.restrictions ? formData.restrictions.split(',').map(r => r.trim()) : []
      );

      setSuggestions(mealSuggestions);
      
      if (mealSuggestions.length > 0) {
        toast({ 
          title: 'Suggestions Ready', 
          description: `Found ${mealSuggestions.length} meal options for you` 
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to get suggestions',
        variant: 'destructive',
      });
    } finally {
      setIsLoadingSuggestions(false);
    }
  };

  const handleSelectSuggestion = async (suggestion: GeneratedMeal) => {
    if (!user || !activePlan) return;

    setSelectedSuggestion(suggestion);
    setIsGenerating(true);

    try {
      await saveMealToDatabase(
        {
          userId: user.id,
          planId: activePlan.id,
          date: formData.date,
          mealType: formData.mealType as any,
          targetCalories: suggestion.calories,
          targetProtein: suggestion.protein,
          targetCarbs: suggestion.carbs,
          targetFat: suggestion.fat,
        },
        suggestion
      );

      toast({ 
        title: 'Meal Added!', 
        description: `${suggestion.name} has been added to your meal plan` 
      });
      
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add meal',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
      setSelectedSuggestion(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Generate New Meal with AI</DialogTitle>
          <DialogDescription>
            Create a personalized meal based on your nutritional goals and preferences
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Configuration Section */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="meal-type">Meal Type</Label>
                <Select
                  value={formData.mealType}
                  onValueChange={(value) => {
                    setFormData({ ...formData, mealType: value });
                    if (activePlan) {
                      const distribution = getMealDistribution(value);
                      setFormData(prev => ({
                        ...prev,
                        mealType: value,
                        targetCalories: Math.round(activePlan.daily_calorie_target * distribution).toString(),
                        targetProtein: Math.round(activePlan.daily_protein_target_g * distribution).toString(),
                        targetCarbs: Math.round(activePlan.daily_carbs_target_g * distribution).toString(),
                        targetFat: Math.round(activePlan.daily_fat_target_g * distribution).toString(),
                      }));
                    }
                  }}
                >
                  <SelectTrigger id="meal-type">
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
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="calories">Calories</Label>
                <Input
                  id="calories"
                  type="number"
                  value={formData.targetCalories}
                  onChange={(e) => setFormData({ ...formData, targetCalories: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="protein">Protein (g)</Label>
                <Input
                  id="protein"
                  type="number"
                  value={formData.targetProtein}
                  onChange={(e) => setFormData({ ...formData, targetProtein: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="carbs">Carbs (g)</Label>
                <Input
                  id="carbs"
                  type="number"
                  value={formData.targetCarbs}
                  onChange={(e) => setFormData({ ...formData, targetCarbs: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fat">Fat (g)</Label>
                <Input
                  id="fat"
                  type="number"
                  value={formData.targetFat}
                  onChange={(e) => setFormData({ ...formData, targetFat: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="diet-type">Diet Type (Optional)</Label>
              <Input
                id="diet-type"
                placeholder="E.g., Vegetarian, Keto, Paleo"
                value={formData.dietType}
                onChange={(e) => setFormData({ ...formData, dietType: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="restrictions">Dietary Restrictions (Optional)</Label>
              <Input
                id="restrictions"
                placeholder="E.g., Gluten-free, Dairy-free, Nut allergy"
                value={formData.restrictions}
                onChange={(e) => setFormData({ ...formData, restrictions: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="preferences">Preferences (Optional)</Label>
              <Textarea
                id="preferences"
                placeholder="Any specific ingredients or cooking methods you prefer"
                value={formData.preferences}
                onChange={(e) => setFormData({ ...formData, preferences: e.target.value })}
                rows={2}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={handleGetSuggestions}
              variant="outline"
              className="flex-1"
              disabled={isLoadingSuggestions}
            >
              {isLoadingSuggestions ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Getting Suggestions...
                </>
              ) : (
                <>
                  <Wand2 className="mr-2 h-4 w-4" />
                  Get Suggestions
                </>
              )}
            </Button>

            <Button
              onClick={handleGenerateMeal}
              className="flex-1"
              disabled={isGenerating}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Meal
                </>
              )}
            </Button>
          </div>

          {!activePlan && (
            <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg text-sm text-blue-800 dark:text-blue-200">
              <p className="font-medium">💡 No active meal plan</p>
              <p className="text-xs mt-1">You can still generate meals to see suggestions! Create a meal plan from the dashboard to save generated meals.</p>
            </div>
          )}

          {/* Suggestions Display */}
          {suggestions.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-semibold">Meal Suggestions:</h4>
              {suggestions.map((suggestion, index) => (
                <div
                  key={index}
                  className="p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => handleSelectSuggestion(suggestion)}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h5 className="font-medium">{suggestion.name}</h5>
                    <span className="text-sm text-primary font-semibold">{suggestion.calories} kcal</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">{suggestion.description}</p>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>Protein: {suggestion.protein}g</span>
                    <span>Carbs: {suggestion.carbs}g</span>
                    <span>Fat: {suggestion.fat}g</span>
                  </div>
                  {suggestion.recipe && (
                    <p className="text-xs text-muted-foreground mt-2 italic">{suggestion.recipe.substring(0, 100)}...</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}