import { z } from 'zod';

const envSchema = z.object({
  VITE_API_URL: z.string().default('http://localhost:4000/api'),
  VITE_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
});

export const env = envSchema.parse(import.meta.env);
