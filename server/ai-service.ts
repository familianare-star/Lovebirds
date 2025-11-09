import OpenAI from 'openai';
import { z } from 'zod';

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

const mysteryDateItinerarySchema = z.object({
  title: z.string().min(5).max(80),
  description: z.string().min(50).max(400),
  stops: z.array(z.object({
    activityId: z.string(),
    notes: z.string().optional(),
    sortOrder: z.number(),
  })).min(3).max(5),
});

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export async function chatCompletion(messages: ChatMessage[], temperature = 0.7): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      temperature,
      max_tokens: 800,
    });

    return response.choices[0]?.message?.content || 'Sorry, I could not generate a response.';
  } catch (error) {
    console.error('AI chat completion error:', error);
    throw new Error('Failed to generate AI response');
  }
}

export async function moderateContent(content: string): Promise<{
  isAppropriate: boolean;
  reason?: string;
  suggestions?: string;
  error?: boolean;
}> {
  try {
    const prompt = `You are a content moderator for a date night planning app called Lovebirds. 
Review the following user-submitted date idea for appropriateness:

"${content}"

Determine if this content is:
1. Appropriate for all audiences
2. A genuine date idea (not spam, advertisements, or gibberish)
3. Respectful and positive

Respond in JSON format:
{
  "isAppropriate": true/false,
  "reason": "brief explanation if inappropriate",
  "suggestions": "if inappropriate, suggest how to improve it"
}`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const result = JSON.parse(response.choices[0]?.message?.content || '{}');
    return result;
  } catch (error) {
    console.error('AI content moderation error:', error);
    throw new Error('Content moderation service unavailable');
  }
}

export async function generateDateIdeas(preferences: {
  interests?: string[];
  budget?: string;
  timeOfDay?: string;
  location?: string;
}): Promise<string[]> {
  try {
    const prompt = `Generate 3 creative and unique date night ideas based on these preferences:
- Interests: ${preferences.interests?.join(', ') || 'any'}
- Budget: ${preferences.budget || 'flexible'}
- Time of day: ${preferences.timeOfDay || 'any'}
- Location: ${preferences.location || 'any'}

Make each idea specific, romantic, and actionable. Format as a JSON array of strings.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.9,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content || '{"ideas": []}';
    const result = JSON.parse(content);
    return result.ideas || [];
  } catch (error) {
    console.error('AI date ideas generation error:', error);
    return [];
  }
}

export async function enhanceActivityDescription(title: string, currentDescription: string): Promise<string> {
  try {
    const prompt = `Improve this date activity description to be more engaging and romantic:

Title: ${title}
Current Description: ${currentDescription}

Make it:
- More vivid and descriptive
- Highlight the romantic aspects
- Include practical tips
- Keep it under 200 words
- Maintain an enthusiastic but not over-the-top tone

Return only the improved description text.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 300,
    });

    return response.choices[0]?.message?.content || currentDescription;
  } catch (error) {
    console.error('AI description enhancement error:', error);
    return currentDescription;
  }
}

export async function generateAnalyticsInsights(data: {
  totalUsers: number;
  totalActivities: number;
  topCategories: string[];
  userGrowth: number;
}): Promise<string[]> {
  try {
    const prompt = `As a business analytics AI, analyze this Lovebirds app data and provide 3-4 actionable insights:

- Total Users: ${data.totalUsers}
- Total Activities: ${data.totalActivities}
- Top Categories: ${data.topCategories.join(', ')}
- User Growth: ${data.userGrowth}% this month

Focus on:
1. Growth opportunities
2. User engagement patterns
3. Content recommendations
4. Marketing suggestions

Return insights as a JSON array of strings, each insight being concise (1-2 sentences).`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content || '{"insights": []}';
    const result = JSON.parse(content);
    return result.insights || [];
  } catch (error) {
    console.error('AI analytics insights error:', error);
    return [];
  }
}

export async function chatbotAssistant(
  userMessage: string,
  activities: any[]
): Promise<{ response: string; recommendedActivityIds?: string[] }> {
  try {
    const activitiesSummary = activities.map(a => ({
      id: a.id,
      title: a.title,
      description: a.description.substring(0, 100),
      category: a.category.name,
      location: a.location,
      priceRange: a.priceRange,
      timeOfDay: a.timeOfDay,
      duration: a.duration
    }));

    const systemPrompt = `You are a friendly AI date planning assistant for Lovebirds, a romantic date night discovery app.

Your role:
- Help users find perfect date activities based on their preferences
- Be warm, enthusiastic, and romantic but not overly cheesy
- Ask clarifying questions when needed (budget, location, interests, time)
- Recommend 2-3 specific activities from the available options
- Keep responses concise (2-3 sentences max)

CRITICAL LOCATION RULE:
- When the user mentions a location (city, state, region), ONLY recommend activities from that specific location
- Match the "location" field in activities to the user's stated location
- For example: If user says "Cincinnati" or "Ohio", only recommend activities where location contains "Ohio" or "Cincinnati"
- If user says "Texas", only recommend activities where location contains "TX" or "Texas"
- DO NOT recommend activities from other states or cities when user specifies a location

Available activities:
${JSON.stringify(activitiesSummary, null, 2)}

When recommending activities, return activity IDs in your response like this: [ACTIVITIES: id1, id2, id3]
Only include IDs of activities that match the user's location preference!`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage }
      ],
      temperature: 0.8,
      max_tokens: 500,
    });

    const aiResponse = response.choices[0]?.message?.content || 'Sorry, I could not generate a response.';
    
    const activityIdMatch = aiResponse.match(/\[ACTIVITIES:\s*([^\]]+)\]/);
    let recommendedActivityIds: string[] | undefined;
    let cleanResponse = aiResponse;

    if (activityIdMatch) {
      recommendedActivityIds = activityIdMatch[1].split(',').map(id => id.trim());
      cleanResponse = aiResponse.replace(/\[ACTIVITIES:\s*[^\]]+\]/, '').trim();
    }

    return {
      response: cleanResponse,
      recommendedActivityIds
    };
  } catch (error) {
    console.error('Chatbot assistant error:', error);
    throw new Error('Failed to generate chatbot response');
  }
}

export async function generateMysteryDateItinerary(
  preferences: {
    priceRange: string;
    vibe: string;
  },
  availableActivities: any[],
  maxRetries = 2
): Promise<{
  title: string;
  description: string;
  stops: { activityId: string; notes?: string; sortOrder: number }[];
}> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const activitiesInfo = availableActivities.map(a => ({
        id: a.id,
        title: a.title,
        description: a.description.substring(0, 150),
        location: a.location,
        priceRange: a.priceRange,
        duration: a.duration,
      }));

      const prompt = `Create a romantic surprise date itinerary based on these preferences:
- Budget: ${preferences.priceRange}
- Vibe: ${preferences.vibe}

Available activities to choose from:
${JSON.stringify(activitiesInfo, null, 2)}

Create a cohesive 3-5 stop date itinerary that flows naturally (e.g., dinner → dessert → activity → nightcap).
Pick activities that match the vibe and budget.

Respond in JSON format:
{
  "title": "Creative romantic title for this date (e.g., 'Sunset Romance Adventure')",
  "description": "2-3 sentence overview of the date experience",
  "stops": [
    {
      "activityId": "actual activity ID from the list",
      "notes": "Brief note about why this fits the sequence (optional)",
      "sortOrder": 0
    }
  ]
}

IMPORTANT: Only use activityId values from the provided list. Create 3-5 stops in logical sequence.`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.9,
        response_format: { type: 'json_object' },
        max_tokens: 1000,
      });

      const content = response.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(content);

      const validated = mysteryDateItinerarySchema.parse(parsed);

      return {
        title: validated.title,
        description: validated.description,
        stops: validated.stops.map((stop, index) => ({
          activityId: stop.activityId,
          notes: stop.notes,
          sortOrder: index,
        })),
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`Mystery date generation attempt ${attempt + 1} failed:`, error);
      
      if (attempt < maxRetries) {
        console.log(`Retrying... (${attempt + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  throw lastError || new Error('Failed to generate mystery date itinerary after retries');
}
