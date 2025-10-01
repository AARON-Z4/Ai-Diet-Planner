# 🍎 AI Diet Planner

An intelligent nutrition and meal planning application powered by AI, helping users achieve their health goals through personalized meal tracking, weight monitoring, and streak-based motivation.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18.x-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6.svg)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E.svg)

## ✨ Features

### 🤖 AI-Powered Intelligence
- **AI Chatbot**: Get instant nutrition advice, meal suggestions, and health tips
- **Smart Meal Generation**: AI creates personalized meal plans based on your dietary preferences and goals
- **Nutrition Analysis**: Automatic calculation of macros and calories for logged meals

### 📊 Comprehensive Tracking
- **Meal Logging**: Easy-to-use interface for logging meals with detailed nutritional information
- **Weight Tracking**: Monitor your weight progress with visual charts and trend analysis
- **Daily Nutrition**: Track calories, protein, carbs, fats, and water intake
- **Week Overview**: Visual calendar showing your daily nutrition at a glance

### 🔥 Motivation & Gamification
- **Streak System**: Build daily logging streaks with milestone celebrations
- **Progress Tracking**: Visual progress bars for all nutrition goals
- **Milestone Achievements**: Unlock badges for 3-day, 7-day, 30-day streaks and more
- **Weight Goal Progress**: Track progress toward your target weight with actionable insights

### 👤 Personalization
- **User Profiles**: Customize your health goals and dietary preferences
- **Onboarding Flow**: Guided setup to configure your nutrition targets
- **Goal Setting**: Set weight goals (lose, gain, or maintain)
- **Activity Levels**: Adjust calorie targets based on your activity level

## 🚀 Getting Started

### Prerequisites

- Node.js 18.x or higher
- npm or yarn package manager
- Supabase account (for backend services)
- Groq API key (for AI features)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/AARON-Z4/Ai-Diet-Planner.git
   cd Ai-Diet-Planner
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```

   Fill in your credentials in `.env`:
   ```env
   # Supabase Configuration
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

   # AI Configuration
   VITE_GROQ_API_KEY=your_groq_api_key
   ```

4. **Set up Supabase Database**

   Run the SQL migration scripts in your Supabase SQL editor:
   ```bash
   # Apply the initial schema
   supabase/migrations/001_initial_schema.sql
   
   # Apply OAuth user trigger
   supabase/migrations/002_oauth_user_trigger.sql
   ```

   Or use the complete schema file:
   ```bash
   supabase/schema.sql
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

   The application will be available at `http://localhost:5173`

## 📁 Project Structure

```
ai-diet-planner/
├── src/
│   ├── components/         # Reusable UI components
│   │   ├── ui/            # shadcn/ui components
│   │   ├── AIChatbot.tsx  # AI chat interface
│   │   ├── LogMealDialog.tsx
│   │   ├── LogWeightDialog.tsx
│   │   └── GenerateMealDialog.tsx
│   ├── pages/             # Main application pages
│   │   ├── Dashboard.tsx  # Main dashboard
│   │   ├── Login.tsx
│   │   ├── Signup.tsx
│   │   ├── Onboarding.tsx
│   │   └── WeekView.tsx
│   ├── services/          # Business logic & API calls
│   │   ├── ai.service.ts
│   │   ├── meal-logging.service.ts
│   │   ├── weight-tracking.service.ts
│   │   ├── streak.service.ts
│   │   └── dashboard.service.ts
│   ├── hooks/             # Custom React hooks
│   ├── lib/               # Utility functions & config
│   │   ├── supabase.ts    # Supabase client
│   │   └── utils.ts
│   └── App.tsx            # Main app component
├── supabase/              # Database schema & migrations
│   ├── schema.sql
│   └── migrations/
├── public/                # Static assets
└── package.json
```

## 🗄️ Database Schema

The application uses Supabase (PostgreSQL) with the following main tables:

- **user_profiles**: User account information
- **user_health_profiles**: Health metrics and goals
- **user_dietary_preferences**: Diet type, allergies, preferences
- **meal_logs**: User-logged meals with nutritional data
- **weight_logs**: Weight tracking history
- **user_streaks**: Daily logging streaks
- **food_items**: Food database with nutritional information

See [`supabase/schema.sql`](supabase/schema.sql) for the complete schema.

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI library
- **TypeScript** - Type-safe JavaScript
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - Component library
- **Lucide React** - Icon library
- **React Router** - Client-side routing

### Backend
- **Supabase** - Backend as a Service
  - PostgreSQL database
  - Authentication (Email/Google OAuth)
  - Row Level Security (RLS)
  - Real-time subscriptions

### AI Integration
- **Groq API** - Fast AI inference for chatbot and meal generation
- **LLaMA 3** - Language model for nutrition advice

## 🔐 Authentication

The app supports multiple authentication methods:

- **Email/Password**: Traditional email-based authentication
- **Google OAuth**: One-click Google sign-in
- **Protected Routes**: Automatic redirect for unauthenticated users

## 📊 Key Features Deep Dive

### Weight Tracking
- Log weight entries with optional notes
- View current weight and change from last entry
- Track progress toward goal weight
- Historical weight data with date range queries

### Streak System
- Automatic streak calculation based on daily meal logging
- Milestone celebrations (3, 7, 14, 30, 60, 90, 180, 365 days)
- Visual progress bar toward next milestone
- Streak maintenance notifications

### Meal Generation
- AI-powered meal suggestions based on:
  - Dietary preferences (vegetarian, vegan, keto, etc.)
  - Calorie targets
  - Macronutrient goals
  - Cuisine preferences
- One-click meal logging from generated suggestions

### Dashboard
- Real-time nutrition statistics
- Weekly overview with daily totals
- Quick actions (log meal, log weight, generate meal)
- Progress cards for all goals
- Motivational daily tips

## 🎨 UI/UX Features

- **Responsive Design**: Works on desktop, tablet, and mobile
- **Dark Mode Ready**: Uses system color scheme
- **Smooth Animations**: Polished user experience
- **Loading States**: Clear feedback during operations
- **Toast Notifications**: Success/error messages
- **Form Validation**: Client-side validation with helpful errors

## 📝 Environment Variables

Required environment variables (see `.env.example`):

```env
# Supabase
VITE_SUPABASE_URL=         # Your Supabase project URL
VITE_SUPABASE_ANON_KEY=    # Your Supabase anonymous key

# AI Features
VITE_GROQ_API_KEY=         # Your Groq API key for AI features
```

## 🚦 Available Scripts

```bash
# Development
npm run dev              # Start dev server

# Build
npm run build           # Production build
npm run preview         # Preview production build

# Code Quality
npm run lint            # Run ESLint
npm run type-check      # TypeScript type checking
```

## 🔒 Security

- Environment variables for sensitive data
- Row Level Security (RLS) in Supabase
- Secure authentication flows
- API key protection
- Input validation and sanitization

## 📱 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Manual Deployment

```bash
npm run build
# Deploy the dist/ folder to your hosting service
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- [Supabase](https://supabase.com/) - Backend infrastructure
- [Groq](https://groq.com/) - AI inference
- [shadcn/ui](https://ui.shadcn.com/) - UI components
- [Lucide](https://lucide.dev/) - Icons

## 📧 Contact

For questions or support, please open an issue on GitHub.

---

**Built with ❤️ by AARON-Z4**
