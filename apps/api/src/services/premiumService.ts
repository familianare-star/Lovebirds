import { z } from 'zod';
import { stripe } from '../config/clients';
import { env } from '../config/env';

const checkoutSchema = z.object({
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});

export class PremiumService {
  async createCheckoutSession(user: Express.User, payload: unknown) {
    if (!env.STRIPE_PREMIUM_PRICE_ID) {
      throw new Error('Premium price not configured');
    }
    const data = checkoutSchema.parse(payload);
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: user.email,
      metadata: { userId: String(user.id) },
      line_items: [
        {
          price: env.STRIPE_PREMIUM_PRICE_ID,
          quantity: 1,
        },
      ],
      success_url: data.successUrl,
      cancel_url: data.cancelUrl,
    });
    return { sessionId: session.id, url: session.url };
  }
}
