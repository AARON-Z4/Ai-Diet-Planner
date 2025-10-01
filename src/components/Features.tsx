import { Card } from "@/components/ui/card";
import { Utensils, TrendingUp, Brain, Calendar, Heart, Shield } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "AI-Powered Recommendations",
    description: "Smart algorithms analyze your profile to create personalized meal plans that fit your unique needs.",
    gradient: "gradient-primary"
  },
  {
    icon: Utensils,
    title: "Customized Meal Planning",
    description: "Get daily and weekly meal plans tailored to your dietary preferences, allergies, and goals.",
    gradient: "gradient-secondary"
  },
  {
    icon: TrendingUp,
    title: "Progress Tracking",
    description: "Monitor your journey with detailed analytics, weight tracking, and nutrition insights.",
    gradient: "gradient-primary"
  },
  {
    icon: Calendar,
    title: "Smart Scheduling",
    description: "Automated meal reminders and grocery lists help you stay on track effortlessly.",
    gradient: "gradient-secondary"
  },
  {
    icon: Heart,
    title: "Health Goal Support",
    description: "Whether gaining, losing, or maintaining weight, we adapt to your specific health objectives.",
    gradient: "gradient-primary"
  },
  {
    icon: Shield,
    title: "Safe & Secure",
    description: "Your health data is encrypted and protected with enterprise-grade security.",
    gradient: "gradient-secondary"
  }
];

const Features = () => {
  return (
    <section className="py-24 px-4">
      <div className="container mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-4xl md:text-5xl mb-6">
            Everything You Need for{" "}
            <span className="font-bold text-primary">
              Healthy Living
            </span>
          </h2>
          <p className="text-xl text-muted-foreground">
            Powerful features designed to make nutrition planning simple, effective, and personalized
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card 
                key={index}
                className="p-6 hover:shadow-elevated transition-smooth cursor-pointer group border-border/50 hover:border-primary/20"
              >
                <div className={`w-12 h-12 rounded-lg ${feature.gradient} flex items-center justify-center mb-4 group-hover:shadow-glow transition-smooth`}>
                  <Icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Features;
