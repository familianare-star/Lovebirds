import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().url(),
  SESSION_SECRET: z.string().min(16),
  OPENAI_API_KEY: z.string().min(10),
  STRIPE_SECRET_KEY: z.string().min(10),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PREMIUM_PRICE_ID: z.string().optional(),
  STRIPE_PARTNER_APPLICATION_FEE_BPS: z.coerce.number().optional(),
  GOOGLE_CLIENT_ID: z.string().min(5),
  GOOGLE_CLIENT_SECRET: z.string().min(5),
  OIDC_ISSUER: z.string().url(),
  OIDC_AUTHORIZATION_URL: z.string().url(),
  OIDC_TOKEN_URL: z.string().url(),
  OIDC_USERINFO_URL: z.string().url(),
  OIDC_CALLBACK_URL: z.string().url(),
  RESEND_API_KEY: z.string().min(5),
  GOOGLE_PLACES_API_KEY: z.string().min(5),
  NOMINATIM_BASE_URL: z.string().url().default('https://nominatim.openstreetmap.org'),
  GCS_BUCKET: z.string().min(3),
  GCS_KEYFILE: z.string().optional(),
  APP_BASE_URL: z.string().url(),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
});

export const env = envSchema.parse(process.env);
