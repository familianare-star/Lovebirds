import { z } from 'zod';
import { PackagesRepository } from '../repositories/packagesRepository';
import { stripe } from '../config/clients';
import { env } from '../config/env';

const checkoutSchema = z.object({
  packageId: z.number().int().positive(),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});

export class PackageService {
  constructor(private readonly repository: PackagesRepository) {}

  async listActive() {
    return this.repository.findActive();
  }

  async createCheckoutSession(userId: number, payload: unknown) {
    const data = checkoutSchema.parse(payload);
    const pkg = await this.repository.findById(data.packageId);
    if (!pkg || pkg.status !== 'active') {
      throw new Error('Package unavailable');
    }
    if (!pkg.stripePriceId) {
      throw new Error('Package missing Stripe price');
    }
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: undefined,
      metadata: {
        userId: String(userId),
        packageId: String(pkg.id),
      },
      line_items: [
        {
          price: pkg.stripePriceId,
          quantity: 1,
        },
      ],
      success_url: data.successUrl,
      cancel_url: data.cancelUrl,
    });
    return { sessionId: session.id, url: session.url };
  }
}
