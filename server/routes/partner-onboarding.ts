import { Router } from "express";
import { storage } from "../storage";
import { z } from "zod";
import Stripe from "stripe";
import { Resend } from "resend";
import { isAuthenticated } from "../replitAuth";

export const partnerOnboardingRouter = Router();

const contactFormSchema = z.object({
  businessName: z.string().min(1),
  contactName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  message: z.string().optional(),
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
      businessType: 'Partner Inquiry',
      location: 'Not specified',
      phone: data.phone || null,
      message: data.message || null,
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

// Create Stripe checkout session for partnership purchase
partnerOnboardingRouter.post('/checkout', isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const { tierId } = req.body;
    
    if (!tierId) {
      return res.status(400).json({ message: "Partnership tier ID is required" });
    }

    const tiers = await storage.getPartnershipTiers();
    const tier = tiers.find(t => t.id === tierId);
    
    if (!tier) {
      return res.status(404).json({ message: "Partnership tier not found" });
    }

    if (tier.priceType !== 'flat' || !tier.priceAmount) {
      return res.status(400).json({ message: "This tier requires custom pricing. Please use the contact form." });
    }

    // Get Stripe instance
    const stripeKey = process.env.STRIPE_SECRET_KEY || process.env.TESTING_STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return res.status(500).json({ message: "Payment processing is not configured" });
    }
    
    const stripe = new Stripe(stripeKey);

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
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
      customer_email: user.email,
      success_url: `${process.env.VITE_PUBLIC_URL || 'http://localhost:5000'}/partner-setup?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.VITE_PUBLIC_URL || 'http://localhost:5000'}/partners`,
      metadata: {
        tierId: tier.id,
        tierName: tier.name,
        type: 'partner_subscription',
        userId: user.id,
        userEmail: user.email,
      },
      subscription_data: {
        metadata: {
          tierId: tier.id,
          tierName: tier.name,
          userId: user.id,
          userEmail: user.email,
        },
      },
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    res.status(500).json({ message: "Failed to create checkout session" });
  }
});

// Complete partner setup after successful payment
const completeSetupSchema = z.object({
  sessionId: z.string(),
  businessName: z.string().min(1),
  contactName: z.string().min(1),
  contactEmail: z.string().email(),
  contactPhone: z.string().optional(),
  businessType: z.string().min(1),
  location: z.string().min(1),
  website: z.string().url().optional().or(z.literal("")),
});

partnerOnboardingRouter.post('/complete-setup', isAuthenticated, async (req, res) => {
  try {
    console.log('[Partner Setup] Request received:', {
      hasUser: !!req.user,
      hasSession: !!req.session,
      sessionID: req.sessionID,
      cookies: req.headers.cookie ? 'present' : 'missing'
    });
    
    const user = req.user as any;
    const data = completeSetupSchema.parse(req.body);
    
    // Get Stripe instance
    const stripeKey = process.env.STRIPE_SECRET_KEY || process.env.TESTING_STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return res.status(500).json({ message: "Payment processing is not configured" });
    }
    
    const stripe = new Stripe(stripeKey);
    
    // Verify the session
    const session = await stripe.checkout.sessions.retrieve(data.sessionId);
    
    if (!session || session.payment_status !== 'paid') {
      return res.status(400).json({ message: "Invalid or unpaid session" });
    }
    
    // SECURITY: Verify session belongs to the authenticated user
    const sessionUserId = session.metadata?.userId;
    const sessionUserEmail = session.metadata?.userEmail;
    
    if (!sessionUserId || !sessionUserEmail) {
      return res.status(400).json({ message: "Session missing user information" });
    }
    
    if (sessionUserId !== user.id || sessionUserEmail !== user.email) {
      return res.status(403).json({ message: "Session does not belong to this user" });
    }
    
    // Get tier from session metadata
    const tierId = session.metadata?.tierId;
    if (!tierId) {
      return res.status(400).json({ message: "Session missing tier information" });
    }
    
    // SECURITY: Check if this session has already been used (replay protection)
    const existingBusinesses = await storage.getBusinessEntities();
    const sessionAlreadyUsed = existingBusinesses.some(b => 
      b.stripeAccountId === session.id || 
      (b.contactEmail === data.contactEmail && b.businessName === data.businessName)
    );
    
    if (sessionAlreadyUsed) {
      return res.status(400).json({ message: "This payment session has already been used" });
    }
    
    // Create business entity with session tracking to prevent replay
    const businessEntity = await storage.createBusinessEntity({
      businessName: data.businessName,
      businessType: data.businessType,
      location: data.location,
      userId: user.id,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone || null,
      website: data.website || null,
      partnershipTierId: tierId,
      stripeAccountId: session.id, // Store session ID to prevent replay
      isActive: true,
    });
    
    // Update user to mark as business
    await storage.updateUser(user.id, { isBusiness: true });
    
    // Send welcome email
    const resend = new Resend(process.env.RESEND_API_KEY);
    if (process.env.RESEND_API_KEY) {
      try {
        await resend.emails.send({
          from: 'Lovebirds <noreply@lovebirds.agency>',
          to: data.contactEmail,
          subject: 'Welcome to Lovebirds Partners!',
          html: `
            <h2>Welcome to Lovebirds Partners!</h2>
            <p>Hi ${data.contactName},</p>
            <p>Thank you for joining the Lovebirds partner network. Your account for <strong>${data.businessName}</strong> has been successfully created.</p>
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
    
    res.json({ 
      message: "Partner setup completed successfully",
      businessEntityId: businessEntity.id,
    });
  } catch (error) {
    console.error("Error completing partner setup:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid setup data", errors: error.errors });
    }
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
