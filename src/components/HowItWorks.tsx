import { Card } from "@/components/ui/card";
import { UserCircle, Target, Utensils, TrendingUp } from "lucide-react";

const steps = [
  {
    number: "01",
    icon: UserCircle,
    title: "Create Your Profile",
    description: "Tell us about yourself - your age, weight, height, activity level, and dietary preferences."
  },
  {
    number: "02",
    icon: Target,
    title: "Set Your Goals",
    description: "Define what you want to achieve: weight loss, weight gain, muscle building, or healthy maintenance."
  },
  {
    number: "03",
    icon: Utensils,
    title: "Get Your Meal Plan",
    description: "Receive AI-generated, personalized meal plans with balanced nutrition and portion sizes."
  },
  {
    number: "04",
    icon: TrendingUp,
    title: "Track & Improve",
    description: "Log your meals, monitor progress, and watch as your plan adapts to your journey."
  }
];

const HowItWorks = () => {
  return (
    <section className="py-24 px-4 gradient-subtle">
      <div className="container mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-4xl md:text-5xl mb-6">
            How It Works
          </h2>
          <p className="text-xl text-muted-foreground">
            Four simple steps to transform your nutrition and achieve your health goals
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          {/* Connection lines - hidden on mobile */}
          <div className="hidden lg:block absolute top-20 left-0 right-0 h-0.5 bg-gradient-to-r from-primary via-secondary to-accent opacity-20" style={{ width: 'calc(100% - 8rem)', left: '4rem' }} />
          
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <Card 
                key={index}
                className="relative p-6 text-center shadow-soft hover:shadow-elevated transition-smooth border-border/50"
              >
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full gradient-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-soft">
                  {index + 1}
                </div>
                
                <div className="w-16 h-16 rounded-full gradient-subtle flex items-center justify-center mx-auto mb-4 mt-4">
                  <Icon className="w-8 h-8 text-primary" />
                </div>
                
                <div className="text-6xl font-bold text-muted/20 mb-2">{step.number}</div>
                <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
