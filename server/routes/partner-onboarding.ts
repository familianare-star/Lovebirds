import { Router } from "express";
import { storage } from "../storage";
import { z } from "zod";
import Stripe from "stripe";
import { Resend } from "resend";
import { isAuthenticated } from "../replitAuth";
import crypto from "crypto";

export const partnerOnboardingRouter = Router();

// Helper function to generate secure random token
function generateOnboardingToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

const contactFormSchema = z.object({
  businessName: z.string().min(1),
  contactName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  businessType: z.string().min(1),
  location: z.string().min(1),
  website: z.string().optional(),
  message: z.string().optional(),
  selectedTier: z.string().optional(),
});

// Contact form for custom/commission-based partnerships
partnerOnboardingRouter.post('/contact', async (req, res) => {
  try {
    const data = contactFormSchema.parse(req.body);
    
    // Store contact request in partner_contacts table
    await storage.createPartnerContact({
      businessName: data.businessName,
      contactName: data.contactName,
      email: data.email,
      businessType: data.businessType,
      location: data.location,
      phone: data.phone || null,
      website: data.website || null,
      message: data.message || null,
      selectedTier: data.selectedTier || null,
    });

    // Send notification email to admin
    const resend = new Resend(process.env.RESEND_API_KEY);
    if (process.env.RESEND_API_KEY) {
      try {
        await resend.emails.send({
          from: 'Lovebirds <noreply@lovebirds.agency>',
          to: 'partners@lovebirds.agency', // Change to your admin email
          subject: `New Partner Contact Request from ${data.businessName}`,
          html: `
            <h2>New Partner Contact Request</h2>
            <p><strong>Business Name:</strong> ${data.businessName}</p>
            <p><strong>Contact Name:</strong> ${data.contactName}</p>
            <p><strong>Email:</strong> ${data.email}</p>
            ${data.phone ? `<p><strong>Phone:</strong> ${data.phone}</p>` : ''}
            <p><strong>Business Type:</strong> ${data.businessType}</p>
            <p><strong>Location:</strong> ${data.location}</p>
            ${data.website ? `<p><strong>Website:</strong> ${data.website}</p>` : ''}
            ${data.selectedTier ? `<p><strong>Selected Tier:</strong> ${data.selectedTier}</p>` : ''}
            ${data.message ? `<p><strong>Message:</strong><br>${data.message}</p>` : ''}
            <p><a href="${process.env.VITE_PUBLIC_URL || 'http://localhost:5000'}/admin">View in Admin Panel</a></p>
          `,
        });
      } catch (emailError) {
        console.error("Failed to send email notification:", emailError);
        // Don't fail the request if email fails
      }
    }

    res.json({ message: "Contact request submitted successfully" });
  } catch (error) {
    console.error("Error processing contact request:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid contact data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to submit contact request" });
  }
});

// STEP 1: Start onboarding - Create session with business info
const startOnboardingSchema = z.object({
  tierId: z.string(),
  businessName: z.string().min(1),
  contactName: z.string().min(1),
  contactEmail: z.string().email(),
  contactPhone: z.string().optional(),
  businessType: z.string().min(1),
  location: z.string().min(1),
  website: z.string().url().optional().or(z.literal("")),
});

partnerOnboardingRouter.post('/start', async (req, res) => {
  try {
    const data = startOnboardingSchema.parse(req.body);
    
    // Verify tier exists
    const tier = await storage.getPartnershipTier(data.tierId);
    if (!tier) {
      return res.status(404).json({ message: "Partnership tier not found" });
    }

    if (tier.priceType !== 'flat' || !tier.priceAmount) {
      return res.status(400).json({ message: "This tier requires custom pricing. Please use the contact form." });
    }

    // Create onboarding session with 24hr expiry
    const token = generateOnboardingToken();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const session = await storage.createOnboardingSession({
      token,
      tierId: data.tierId,
      businessName: data.businessName,
      contactName: data.contactName,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone || null,
      businessType: data.businessType,
      location: data.location,
      website: data.website || null,
      stripeSessionId: null,
      userId: null,
      expiresAt: expiresAt.toISOString(),
    });

    res.json({ 
      token: session.token,
      message: "Onboarding session created" 
    });
  } catch (error) {
    console.error("Error starting onboarding:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to start onboarding" });
  }
});

// STEP 2: Create Stripe checkout using onboarding token
partnerOnboardingRouter.post('/checkout', async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ message: "Onboarding token is required" });
    }

    // Get onboarding session
    const session = await storage.getOnboardingSessionByToken(token);
    if (!session) {
      return res.status(404).json({ message: "Invalid or expired onboarding session" });
    }

    // SECURITY: Check expiry
    if (new Date(session.expiresAt) < new Date()) {
      return res.status(400).json({ message: "Onboarding session has expired" });
    }

    // SECURITY: Only allow checkout from 'pending' status (prevents multiple checkout sessions)
    if (session.status !== 'pending') {
      if (session.status === 'completed') {
        return res.status(400).json({ message: "This session has already been completed" });
      }
      // If checkout_created, return error - they should complete existing checkout
      return res.status(400).json({ message: "Checkout already in progress. Please complete or start a new session." });
    }

    // Get tier
    const tier = await storage.getPartnershipTier(session.tierId);
    if (!tier || tier.priceType !== 'flat' || !tier.priceAmount) {
      return res.status(400).json({ message: "Invalid tier configuration" });
    }

    // Get Stripe instance
    const stripeKey = process.env.STRIPE_SECRET_KEY || process.env.TESTING_STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return res.status(500).json({ message: "Payment processing is not configured" });
    }
    
    const stripe = new Stripe(stripeKey);

    // Create checkout session
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: tier.name,
              description: tier.headline,
            },
            recurring: {
              interval: tier.billingPeriod === 'year' ? 'year' : 'month',
            },
            unit_amount: tier.priceAmount,
          },
          quantity: 1,
        },
      ],
      customer_email: session.contactEmail,
      success_url: `${process.env.VITE_PUBLIC_URL || 'http://localhost:5000'}/partner-setup?token=${token}`,
      cancel_url: `${process.env.VITE_PUBLIC_URL || 'http://localhost:5000'}/partners`,
      metadata: {
        onboardingToken: token,
        tierId: tier.id,
        tierName: tier.name,
        type: 'partner_subscription',
      },
    });

    // Update onboarding session with Stripe session ID
    await storage.updateOnboardingSession(session.id, {
      stripeSessionId: checkoutSession.id,
      status: 'checkout_created',
    } as any);

    res.json({ url: checkoutSession.url });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    res.status(500).json({ message: "Failed to create checkout session" });
  }
});

// STEP 3: Complete partner setup after successful payment
partnerOnboardingRouter.post('/complete', async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ message: "Onboarding token is required" });
    }

    // Get onboarding session
    const onboardingSession = await storage.getOnboardingSessionByToken(token);
    if (!onboardingSession) {
      return res.status(404).json({ message: "Invalid or expired onboarding session" });
    }

    // SECURITY: Check expiry
    if (new Date(onboardingSession.expiresAt) < new Date()) {
      return res.status(400).json({ message: "Onboarding session has expired" });
    }

    // SECURITY: Enforce status transitions - prevent re-completion
    if (onboardingSession.status === 'completed') {
      return res.status(400).json({ message: "This onboarding session has already been completed" });
    }

    if (!onboardingSession.stripeSessionId) {
      return res.status(400).json({ message: "No payment session found. Please complete checkout first." });
    }

    // Get Stripe instance
    const stripeKey = process.env.STRIPE_SECRET_KEY || process.env.TESTING_STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return res.status(500).json({ message: "Payment processing is not configured" });
    }
    
    const stripe = new Stripe(stripeKey);
    
    // SECURITY: Verify payment was completed
    const stripeSession = await stripe.checkout.sessions.retrieve(onboardingSession.stripeSessionId);
    
    if (!stripeSession || stripeSession.payment_status !== 'paid') {
      return res.status(400).json({ message: "Payment not completed" });
    }

    // SECURITY: Verify Stripe session metadata matches onboarding token
    if (stripeSession.metadata?.onboardingToken !== token) {
      return res.status(403).json({ message: "Payment session does not match onboarding session" });
    }

    // SECURITY: Check if Stripe session ID already used (replay protection)
    const existingBusinesses = await storage.getBusinessEntities();
    const stripeSessionAlreadyUsed = existingBusinesses.some(b => 
      b.stripeAccountId === onboardingSession.stripeSessionId
    );
    
    if (stripeSessionAlreadyUsed) {
      return res.status(400).json({ message: "This payment has already been used" });
    }

    // Get or create user account
    let user = await storage.getUserByEmail(onboardingSession.contactEmail);
    
    if (!user) {
      // Auto-create user account with email from onboarding session
      const nameParts = onboardingSession.contactName.split(' ');
      const firstName = nameParts[0] || onboardingSession.contactName;
      const lastName = nameParts.slice(1).join(' ') || '';
      
      user = await storage.upsertUser({
        email: onboardingSession.contactEmail,
        firstName,
        lastName,
        isBusiness: true,
      });
    } else {
      // Link existing user to business
      await storage.updateUser(user.id, { isBusiness: true });
    }

    // Create business entity with Stripe session ID for replay protection
    const businessEntity = await storage.createBusinessEntity({
      businessName: onboardingSession.businessName,
      businessType: onboardingSession.businessType,
      location: onboardingSession.location,
      userId: user.id,
      contactEmail: onboardingSession.contactEmail,
      contactPhone: onboardingSession.contactPhone || null,
      website: onboardingSession.website || null,
      partnershipTierId: onboardingSession.tierId,
      stripeAccountId: onboardingSession.stripeSessionId, // Store for replay protection
      isActive: true,
    });

    // ATOMIC: Mark onboarding session as completed
    await storage.updateOnboardingSession(onboardingSession.id, {
      userId: user.id,
      status: 'completed',
    } as any);

    // Send welcome email
    const resend = new Resend(process.env.RESEND_API_KEY);
    if (process.env.RESEND_API_KEY) {
      try {
        await resend.emails.send({
          from: 'Lovebirds <noreply@lovebirds.agency>',
          to: onboardingSession.contactEmail,
          subject: 'Welcome to Lovebirds Partners!',
          html: `
            <h2>Welcome to Lovebirds Partners!</h2>
            <p>Hi ${onboardingSession.contactName},</p>
            <p>Thank you for joining the Lovebirds partner network. Your account for <strong>${onboardingSession.businessName}</strong> has been successfully created.</p>
            <p>You can now access your partner dashboard to manage your listings, track performance, and connect with couples looking for amazing date night experiences.</p>
            <p><a href="${process.env.VITE_PUBLIC_URL || 'http://localhost:5000'}/partner-dashboard">Go to Partner Dashboard</a></p>
            <p>If you have any questions, feel free to reach out to us at partners@lovebirds.agency.</p>
            <p>Best regards,<br>The Lovebirds Team</p>
          `,
        });
      } catch (emailError) {
        console.error("Failed to send welcome email:", emailError);
      }
    }

    // AUTO-LOGIN: Create authenticated session for the newly created user
    const sessionExpiresAt = Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60); // 7 days to match session cookie TTL
    const sessionUser = {
      claims: {
        sub: user.id,
        email: user.email,
        first_name: user.firstName || onboardingSession.contactName.split(' ')[0],
        last_name: user.lastName || onboardingSession.contactName.split(' ').slice(1).join(' '),
        exp: sessionExpiresAt,
      },
      access_token: crypto.randomBytes(32).toString('hex'),
      refresh_token: crypto.randomBytes(32).toString('hex'), // Required by auth middleware
      expires_at: sessionExpiresAt,
    };

    console.log('[Partner Onboarding] Attempting to create session for user:', user.email);

    // Attempt to create authenticated session
    req.login(sessionUser, (err) => {
      if (err) {
        console.error("[Partner Onboarding] Failed to create authenticated session:", err);
        // Account was created successfully, but session creation failed
        // Return 500 with instructions for manual login
        return res.status(500).json({ 
          message: "Account created successfully, but automatic login failed. Please log in manually to access your dashboard.",
          accountCreated: true,
          requiresManualLogin: true,
        });
      }
      
      console.log('[Partner Onboarding] Session created successfully. Cookie should be set.');
      console.log('[Partner Onboarding] Session ID:', req.sessionID);
      console.log('[Partner Onboarding] User authenticated:', req.isAuthenticated());
      
      // Success: account created and user logged in
      res.json({ 
        message: "Partner setup completed successfully",
        businessEntityId: businessEntity.id,
        userId: user.id,
      });
    });
  } catch (error) {
    console.error("Error completing partner setup:", error);
    res.status(500).json({ message: "Failed to complete partner setup" });
  }
});

// Webhook handler for Stripe events (to create partner account after payment)
partnerOnboardingRouter.post('/webhook', async (req, res) => {
  const stripeKey = process.env.STRIPE_SECRET_KEY || process.env.TESTING_STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return res.status(500).send('Stripe not configured');
  }

  const stripe = new Stripe(stripeKey);
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !webhookSecret) {
    return res.status(400).send('Missing signature or webhook secret');
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the checkout.session.completed event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    
    if (session.metadata?.type === 'partner_subscription') {
      // TODO: Create business entity and partner account
      // This will be implemented in the next step
      console.log('Partner subscription created:', session);
    }
  }

  res.json({ received: true });
});
