import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Brain, Utensils, CheckCircle2, TrendingUp } from "lucide-react";
import heroImage from "@/assets/hero-nutrition.jpg";

const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background with gradient overlay */}
      <div className="absolute inset-0 gradient-subtle" />
      <div 
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `url(${heroImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      
      <div className="container mx-auto px-4 py-20 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card shadow-soft mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Sparkles className="w-4 h-4 text-accent" />
            <span className="text-sm font-medium">AI-Powered Nutrition Planning</span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-7xl mb-6 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-150">
            Transform Your Health with{" "}
            <span className="font-bold text-primary">
              AI-Powered Nutrition
            </span>
          </h1>

          {/* Subheadline */}
          <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
            AI-driven diet recommendations tailored to your goals, preferences, and lifestyle. 
            Start your journey to better health today.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-in fade-in slide-in-from-bottom-10 duration-700 delay-500">
            <Button
              variant="hero"
              size="lg"
              className="group"
              onClick={() => window.location.href = '/signup'}
            >
              Get Started Free
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => window.location.href = '/login'}
            >
              Sign In
            </Button>
          </div>

          {/* Feature Highlights */}
          <div className="mt-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-in fade-in duration-700 delay-700">
            <div className="bg-card rounded-xl p-6 shadow-soft border border-border hover:shadow-elevated transition-smooth">
              <div className="w-12 h-12 rounded-lg gradient-primary flex items-center justify-center mb-4">
                <Brain className="w-6 h-6 text-primary-foreground" />
              </div>
              <h3 className="font-semibold mb-2">AI-Powered Intelligence</h3>
              <p className="text-sm text-muted-foreground">Advanced algorithms create personalized nutrition plans based on your unique goals and preferences</p>
            </div>
            
            <div className="bg-card rounded-xl p-6 shadow-soft border border-border hover:shadow-elevated transition-smooth">
              <div className="w-12 h-12 rounded-lg gradient-secondary flex items-center justify-center mb-4">
                <Utensils className="w-6 h-6 text-secondary-foreground" />
              </div>
              <h3 className="font-semibold mb-2">Smart Meal Planning</h3>
              <p className="text-sm text-muted-foreground">Generate complete meal plans with nutritional breakdowns tailored to your dietary requirements</p>
            </div>
            
            <div className="bg-card rounded-xl p-6 shadow-soft border border-border hover:shadow-elevated transition-smooth">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mb-4">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold mb-2">Goal Tracking</h3>
              <p className="text-sm text-muted-foreground">Monitor your progress with detailed analytics and insights to stay on track with your health goals</p>
            </div>
            
            <div className="bg-card rounded-xl p-6 shadow-soft border border-border hover:shadow-elevated transition-smooth">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold mb-2">Real-Time Insights</h3>
              <p className="text-sm text-muted-foreground">Get instant feedback and recommendations as you log meals and make progress toward your targets</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
