import { openai } from '../config/clients';
import { env } from '../config/env';

type MysteryDateInput = {
  city: string;
  budget: number;
  hoursAvailable: number;
  interests: string[];
};

export const moderateContent = async (text: string) => {
  if (!text?.trim()) {
    return { flagged: false };
  }
  const response = await openai.moderations.create({
    model: 'omni-moderation-latest',
    input: text,
  });
  const flagged = response.results?.some(result => result.flagged) ?? false;
  return { flagged };
};

export const generateMysteryDatePlan = async (input: MysteryDateInput) => {
  const completion = await openai.chat.completions.create({
    model: env.OPENAI_MODEL,
    temperature: 0.7,
    messages: [
      {
        role: 'system',
        content:
          'You are Lovebirds, an expert romantic concierge. Return JSON with keys title, overview, timeline (array), tips, and surpriseFactor.',
      },
      {
        role: 'user',
        content: `Create a mystery date in ${input.city} for a couple with budget $${input.budget} and ${input.hoursAvailable} hours. Interests: ${input.interests.join(', ')}`,
      },
    ],
    response_format: { type: 'json_object' },
  });

  const message = completion.choices[0]?.message?.content ?? '{}';
  return JSON.parse(message);
};
