import Stripe from 'stripe';
import { OpenAI } from 'openai';
import { Resend } from 'resend';
import { Storage } from '@google-cloud/storage';
import { Client as GoogleMapsClient } from '@googlemaps/google-maps-services-js';
import { env } from './env';

export const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});

export const openai = new OpenAI({
  apiKey: env.OPENAI_API_KEY,
});

export const resend = new Resend(env.RESEND_API_KEY);

export const storage = new Storage(
  env.GCS_KEYFILE
    ? {
        keyFilename: env.GCS_KEYFILE,
      }
    : undefined,
);

export const mapsClient = new GoogleMapsClient({});
