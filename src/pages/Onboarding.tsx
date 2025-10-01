import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowRight, ArrowLeft, Target, User, Utensils, Loader2, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { completeOnboarding, type OnboardingData } from "@/services/onboarding.service";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

const Onboarding = () => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    // Step 1: Goals
    goal: "",
    // Step 2: Profile
    age: "",
    gender: "",
    weight: "",
    height: "",
    activityLevel: "",
    // Step 3: Preferences
    dietType: "",
    allergies: [] as string[],
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!user) {
      navigate("/login");
    }
  }, [user, navigate]);

  const handleNext = async () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      // Save onboarding data to Supabase
      await handleComplete();
    }
  };

  const handleComplete = async () => {
    if (!user) {
      setError("You must be logged in to complete onboarding");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Map form data to service format
      const onboardingData: OnboardingData = {
        goal: formData.goal as OnboardingData['goal'],
        age: parseInt(formData.age),
        gender: formData.gender as OnboardingData['gender'],
        weight: parseFloat(formData.weight),
        height: parseFloat(formData.height),
        activityLevel: formData.activityLevel as OnboardingData['activityLevel'],
        dietType: formData.dietType as OnboardingData['dietType'],
        allergies: formData.allergies,
      };

      await completeOnboarding(user.id, onboardingData);

      toast({
        title: "Profile Complete!",
        description: "Your personalized nutrition plan is being prepared.",
      });

      // Navigate to dashboard
      navigate("/dashboard");
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to save your profile. Please try again.";
      setError(errorMessage);
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const isStepValid = () => {
    switch (step) {
      case 1:
        return formData.goal !== "";
      case 2:
        return formData.age && formData.gender && formData.weight && formData.height && formData.activityLevel;
      case 3:
        return formData.dietType !== "";
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen gradient-subtle flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl">
        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Step {step} of 3</span>
            <span className="text-sm text-muted-foreground">
              {step === 1 && "Your Goals"}
              {step === 2 && "Your Profile"}
              {step === 3 && "Your Preferences"}
            </span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full gradient-primary transition-all duration-500"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>

        <Card className="p-8 shadow-elevated">
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {/* Step 1: Goals */}
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right duration-500">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-lg gradient-primary flex items-center justify-center">
                  <Target className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">What's Your Goal?</h2>
                  <p className="text-muted-foreground">Help us understand what you want to achieve</p>
                </div>
              </div>

              <RadioGroup value={formData.goal} onValueChange={(value) => setFormData({ ...formData, goal: value })}>
                <div className="space-y-3">
                  {[
                    { value: "lose_weight", label: "Lose Weight", desc: "Reduce body fat and reach a healthier weight" },
                    { value: "gain_weight", label: "Gain Weight", desc: "Build muscle and increase body mass healthily" },
                    { value: "maintain_weight", label: "Maintain Weight", desc: "Keep your current weight with balanced nutrition" },
                    { value: "improve_health", label: "Improve Health", desc: "Focus on overall wellness and nutrition quality" },
                  ].map((option) => (
                    <div key={option.value} className="flex items-start space-x-3 p-4 rounded-lg border-2 border-border hover:border-primary/50 transition-smooth cursor-pointer" onClick={() => setFormData({ ...formData, goal: option.value })}>
                      <RadioGroupItem value={option.value} id={option.value} />
                      <div className="flex-1">
                        <Label htmlFor={option.value} className="font-medium cursor-pointer">{option.label}</Label>
                        <p className="text-sm text-muted-foreground mt-1">{option.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            </div>
          )}

          {/* Step 2: Profile */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right duration-500">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-lg gradient-secondary flex items-center justify-center">
                  <User className="w-6 h-6 text-secondary-foreground" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Your Profile</h2>
                  <p className="text-muted-foreground">Tell us about yourself</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="age">Age</Label>
                  <Input 
                    id="age" 
                    type="number" 
                    placeholder="25"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    className="mt-2"
                  />
                </div>
                
                <div>
                  <Label>Gender</Label>
                  <RadioGroup value={formData.gender} onValueChange={(value) => setFormData({ ...formData, gender: value })} className="flex gap-4 mt-2">
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="male" id="male" />
                      <Label htmlFor="male">Male</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="female" id="female" />
                      <Label htmlFor="female">Female</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="other" id="other" />
                      <Label htmlFor="other">Other</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div>
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input 
                    id="weight" 
                    type="number" 
                    placeholder="70"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="height">Height (cm)</Label>
                  <Input 
                    id="height" 
                    type="number" 
                    placeholder="170"
                    value={formData.height}
                    onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                    className="mt-2"
                  />
                </div>
              </div>

              <div>
                <Label>Activity Level</Label>
                <RadioGroup value={formData.activityLevel} onValueChange={(value) => setFormData({ ...formData, activityLevel: value })} className="mt-2 space-y-2">
                  {[
                    { value: "sedentary", label: "Sedentary", desc: "Little or no exercise" },
                    { value: "light", label: "Lightly Active", desc: "Exercise 1-3 days/week" },
                    { value: "moderate", label: "Moderately Active", desc: "Exercise 3-5 days/week" },
                    { value: "active", label: "Very Active", desc: "Exercise 6-7 days/week" },
                  ].map((option) => (
                    <div key={option.value} className="flex items-start space-x-3 p-3 rounded-lg border border-border hover:border-primary/50 transition-smooth cursor-pointer" onClick={() => setFormData({ ...formData, activityLevel: option.value })}>
                      <RadioGroupItem value={option.value} id={option.value} className="mt-1" />
                      <div>
                        <Label htmlFor={option.value} className="font-medium cursor-pointer">{option.label}</Label>
                        <p className="text-xs text-muted-foreground">{option.desc}</p>
                      </div>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            </div>
          )}

          {/* Step 3: Preferences */}
          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right duration-500">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-lg gradient-primary flex items-center justify-center">
                  <Utensils className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Dietary Preferences</h2>
                  <p className="text-muted-foreground">Customize your meal recommendations</p>
                </div>
              </div>

              <div>
                <Label>Diet Type</Label>
                <RadioGroup value={formData.dietType} onValueChange={(value) => setFormData({ ...formData, dietType: value })} className="mt-2 space-y-2">
                  {[
                    { value: "balanced", label: "Balanced", desc: "Well-rounded nutrition" },
                    { value: "vegetarian", label: "Vegetarian", desc: "No meat or fish" },
                    { value: "vegan", label: "Vegan", desc: "No animal products" },
                    { value: "keto", label: "Keto", desc: "Low-carb, high-fat" },
                    { value: "paleo", label: "Paleo", desc: "Whole foods focused" },
                  ].map((option) => (
                    <div key={option.value} className="flex items-start space-x-3 p-3 rounded-lg border border-border hover:border-primary/50 transition-smooth cursor-pointer" onClick={() => setFormData({ ...formData, dietType: option.value })}>
                      <RadioGroupItem value={option.value} id={option.value} className="mt-1" />
                      <div>
                        <Label htmlFor={option.value} className="font-medium cursor-pointer">{option.label}</Label>
                        <p className="text-xs text-muted-foreground">{option.desc}</p>
                      </div>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <div>
                <Label className="mb-3 block">Allergies & Restrictions (optional)</Label>
                <div className="space-y-2">
                  {["Dairy", "Eggs", "Nuts", "Gluten", "Soy", "Shellfish"].map((allergy) => (
                    <div key={allergy} className="flex items-center space-x-2">
                      <Checkbox 
                        id={allergy}
                        checked={formData.allergies.includes(allergy)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setFormData({ ...formData, allergies: [...formData.allergies, allergy] });
                          } else {
                            setFormData({ ...formData, allergies: formData.allergies.filter(a => a !== allergy) });
                          }
                        }}
                      />
                      <Label htmlFor={allergy} className="cursor-pointer">{allergy}</Label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8 pt-6 border-t">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={step === 1}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Button
              variant={step === 3 ? "hero" : "default"}
              onClick={handleNext}
              disabled={!isStepValid() || loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving Profile...
                </>
              ) : (
                <>
                  {step === 3 ? "Complete Setup" : "Continue"}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Onboarding;
