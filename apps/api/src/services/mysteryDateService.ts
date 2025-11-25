import { z } from 'zod';
import { generateMysteryDatePlan } from '../integrations/ai';

const mysteryDateSchema = z.object({
  city: z.string().min(2),
  budget: z.coerce.number().positive(),
  hoursAvailable: z.coerce.number().positive(),
  interests: z.array(z.string()).default([]),
});

export class MysteryDateService {
  async generate(user: Express.User, payload: unknown) {
    if (!user.isPremium) {
      throw new Error('Premium membership required');
    }
    const data = mysteryDateSchema.parse(payload);
    return generateMysteryDatePlan({
      city: data.city,
      budget: data.budget,
      hoursAvailable: data.hoursAvailable,
      interests: data.interests,
    });
  }
}
