/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * AI Service for chatbot and meal generation
 * Uses Groq's free API with llama-3.3-70b-versatile model
 * Get your free API key from: https://console.groq.com/keys
 * See available models: https://console.groq.com/docs/models
 */

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.3-70b-versatile';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface GroqResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

/**
 * Send a chat message to the AI
 */
export const sendChatMessage = async (
  userMessage: string,
  conversationHistory: ChatMessage[] = []
): Promise<string> => {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY not configured. Get your free key from https://console.groq.com/keys');
  }

  const systemPrompt: ChatMessage = {
    role: 'system',
    content: `You are a helpful nutrition and diet assistant. You provide accurate, evidence-based information about:
- Nutrition facts and meal planning
- Healthy eating habits
- Calorie and macro calculations
- Meal suggestions and recipes
- Dietary restrictions and allergies
- Weight management tips

Keep responses concise, practical, and encouraging. If asked about medical conditions, always recommend consulting a healthcare professional.`
  };

  const messages: ChatMessage[] = [
    systemPrompt,
    ...conversationHistory,
    { role: 'user', content: userMessage }
  ];

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to get AI response');
    }

    const data: GroqResponse = await response.json();
    return data.choices[0]?.message?.content || 'Sorry, I could not generate a response.';
  } catch (error: any) {
    console.error('AI Chat Error:', error);
    throw new Error(error.message || 'Failed to communicate with AI service');
  }
};

/**
 * Generate a personalized meal plan using AI
 */
export const generateAIMealPlan = async (
  userGoals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    dietType?: string;
    allergies?: string[];
    preferences?: string;
  },
  durationDays: number = 7
): Promise<any> => {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY not configured. Get your free key from https://console.groq.com/keys');
  }

  const prompt = `Generate a ${durationDays}-day meal plan with the following requirements:

DAILY TARGETS:
- Calories: ${userGoals.calories} kcal
- Protein: ${userGoals.protein}g
- Carbs: ${userGoals.carbs}g
- Fat: ${userGoals.fat}g

${userGoals.dietType ? `DIET TYPE: ${userGoals.dietType}` : ''}
${userGoals.allergies?.length ? `ALLERGIES: ${userGoals.allergies.join(', ')}` : ''}
${userGoals.preferences ? `PREFERENCES: ${userGoals.preferences}` : ''}

For each day, provide:
1. Breakfast, Lunch, Dinner, and 2 Snacks
2. Each meal should have: name, calories, protein, carbs, fat, and brief recipe

Return ONLY valid JSON in this exact format (no markdown, no extra text):
{
  "plan_name": "AI Generated Plan",
  "days": [
    {
      "day": 1,
      "meals": [
        {
          "type": "breakfast",
          "name": "Meal Name",
          "calories": 400,
          "protein": 30,
          "carbs": 45,
          "fat": 12,
          "recipe": "Brief cooking instructions"
        }
      ]
    }
  ]
}`;

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: 'system',
            content: 'You are a nutrition expert. Generate detailed meal plans in valid JSON format only. No markdown formatting.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to generate meal plan');
    }

    const data: GroqResponse = await response.json();
    const content = data.choices[0]?.message?.content || '';
    
    // Extract JSON from response (in case of markdown formatting)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from AI');
    }

    const mealPlan = JSON.parse(jsonMatch[0]);
    return mealPlan;
  } catch (error: any) {
    console.error('AI Meal Generation Error:', error);
    throw new Error(error.message || 'Failed to generate meal plan');
  }
};

/**
 * Get meal suggestions based on user query
 */
export const getMealSuggestions = async (
  query: string,
  dietaryRestrictions?: string[]
): Promise<string> => {
  const restrictionsText = dietaryRestrictions?.length 
    ? `\nDietary restrictions: ${dietaryRestrictions.join(', ')}`
    : '';

  const prompt = `Suggest 3-5 meal ideas for: "${query}"${restrictionsText}
  
For each meal, provide:
- Name
- Brief description
- Approximate calories
- Key nutrients

Keep it concise and practical.`;

  return sendChatMessage(prompt);
};

/**
 * Analyze a meal and provide nutritional insights
 */
export const analyzeMeal = async (
  mealName: string,
  ingredients?: string[]
): Promise<string> => {
  const ingredientsText = ingredients?.length
    ? `\nIngredients: ${ingredients.join(', ')}`
    : '';

  const prompt = `Analyze this meal: "${mealName}"${ingredientsText}

Provide:
1. Estimated calories
2. Macronutrients (protein, carbs, fat)
3. Health benefits
4. Potential concerns
5. Suggestions for improvement`;

  return sendChatMessage(prompt);
};