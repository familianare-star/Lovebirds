import { db } from "./db";
import { categories, activities, partnershipTiers } from "@shared/schema";
import { sql } from "drizzle-orm";

async function seed() {
  console.log("Seeding database...");

  // Check if database already has categories
  const existingCategories = await db.select().from(categories).limit(1);
  const hasCategories = existingCategories.length > 0;
  
  // Check if database already has partnership tiers
  const existingTiers = await db.select().from(partnershipTiers).limit(1);
  const hasTiers = existingTiers.length > 0;

  if (hasCategories && hasTiers) {
    console.log("Database already seeded with all data. Skipping...");
    return;
  }

  console.log("Seeding missing data...");

  // Create categories
  const categoryData = [
    {
      name: "Romantic",
      description: "Sweet and intimate date ideas perfect for romance",
      icon: "Heart",
    },
    {
      name: "Adventurous",
      description: "Exciting and thrilling experiences for the adventurous couple",
      icon: "Mountain",
    },
    {
      name: "Foodie",
      description: "Delicious dining experiences and culinary adventures",
      icon: "UtensilsCrossed",
    },
    {
      name: "Cultural",
      description: "Explore art, history, and cultural experiences together",
      icon: "Palette",
    },
    {
      name: "Relaxing",
      description: "Peaceful and calming activities to unwind together",
      icon: "Sparkles",
    },
    {
      name: "Active",
      description: "Get moving with fun physical activities",
      icon: "Bike",
    },
  ];

  let createdCategories = existingCategories;
  
  if (!hasCategories) {
    createdCategories = await db.insert(categories).values(categoryData).returning();
    console.log(`Created ${createdCategories.length} categories`);
  } else {
    console.log("Categories already exist, fetching...");
    createdCategories = await db.select().from(categories);
  }

  // Create partnership tiers (market-researched pricing)
  if (hasTiers) {
    console.log("Partnership tiers already exist, skipping...");
  } else {
  const partnershipTierData = [
    {
      name: "Starter Partner",
      slug: "starter",
      headline: "Perfect for small businesses getting started",
      description: "Get discovered by couples in your area with a basic listing that showcases your venue or service.",
      priceType: "flat" as const,
      priceAmount: 9900, // $99
      billingPeriod: "month" as const,
      features: [
        "Standard listing placement",
        "Up to 3 photos",
        "Basic business information",
        "Customer reviews",
        "Mobile-optimized listing"
      ],
      badgeLabel: null,
      isFeatured: false,
      isActive: true,
      sortOrder: 0,
    },
    {
      name: "Growth Spotlight",
      slug: "growth-spotlight",
      headline: "Stand out with enhanced visibility",
      description: "Boost your presence with priority placement and advanced features to attract more couples.",
      priceType: "flat" as const,
      priceAmount: 24900, // $249
      billingPeriod: "month" as const,
      features: [
        "Priority search placement",
        "Up to 7 high-quality photos",
        "Featured badge on listing",
        "Analytics dashboard",
        "Social media sharing tools",
        "Email support",
        "Seasonal promotion opportunities"
      ],
      badgeLabel: "MOST POPULAR",
      isFeatured: true,
      isActive: true,
      sortOrder: 1,
    },
    {
      name: "Premium Featured",
      slug: "premium-featured",
      headline: "Maximum exposure with custom solutions",
      description: "Top-tier visibility with dedicated support and custom marketing campaigns tailored to your business.",
      priceType: "custom" as const,
      priceAmount: null,
      billingPeriod: null,
      features: [
        "Top search result placement",
        "Unlimited photos and videos",
        "Exclusive 'Premium Partner' badge",
        "Dedicated account manager",
        "Custom marketing campaigns",
        "Priority customer support",
        "Quarterly business reviews",
        "Featured in email newsletters",
        "Homepage spotlight rotation"
      ],
      badgeLabel: "BEST VALUE",
      isFeatured: false,
      isActive: true,
      sortOrder: 2,
    },
    {
      name: "Revenue Share Partner",
      slug: "revenue-share",
      headline: "Pay only for results with performance-based pricing",
      description: "Zero upfront costs—earn together through a revenue-sharing model that aligns our success with yours.",
      priceType: "rev_share" as const,
      priceAmount: null,
      billingPeriod: null,
      features: [
        "No monthly fees",
        "Standard listing included",
        "10% platform fee on bookings (you keep 90%)",
        "Real-time tracking dashboard",
        "Perfect for seasonal businesses",
        "Easy redemption system",
        "Marketing support included"
      ],
      badgeLabel: null,
      isFeatured: false,
      isActive: true,
      sortOrder: 3,
    },
  ];

    const createdTiers = await db.insert(partnershipTiers).values(partnershipTierData).returning();
    console.log(`Created ${createdTiers.length} partnership tiers`);
  }

  // Create activities
  if (hasCategories) {
    console.log("Activities already exist (categories exist), skipping...");
    console.log("Seeding completed successfully!");
    return;
  }
  const activityData = [
    {
      title: "Sunset Picnic at the Park",
      description: "Pack a basket with your favorite snacks and wine, find a cozy spot in the park, and watch the sunset together. Don't forget a blanket and some good music!",
      categoryId: createdCategories[0].id, // Romantic
      location: "Central Park",
      imageUrl: "https://images.unsplash.com/photo-1506953823976-52e1fdc0149a?w=800&auto=format&fit=crop",
      priceRange: "free",
      timeOfDay: "evening",
      duration: "quick",
    },
    {
      title: "Hot Air Balloon Ride",
      description: "Experience breathtaking views from above as you float peacefully through the sky. This unforgettable adventure offers stunning panoramas and a unique perspective of your city.",
      categoryId: createdCategories[1].id, // Adventurous
      location: "Countryside Valley",
      imageUrl: "https://images.unsplash.com/photo-1498036882173-b41c28a8ba34?w=800&auto=format&fit=crop",
      priceRange: "expensive",
      timeOfDay: "morning",
      duration: "half-day",
    },
    {
      title: "Wine Tasting Tour",
      description: "Spend an afternoon sampling local wines at a nearby vineyard. Learn about the winemaking process while enjoying delicious pairings and beautiful scenery.",
      categoryId: createdCategories[2].id, // Foodie
      location: "Napa Valley Vineyard",
      imageUrl: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&auto=format&fit=crop",
      priceRange: "expensive",
      timeOfDay: "afternoon",
      duration: "half-day",
    },
    {
      title: "Art Museum Date",
      description: "Explore fascinating exhibits together and discuss your favorite pieces. Many museums offer evening hours and special exhibitions perfect for a cultural date night.",
      categoryId: createdCategories[3].id, // Cultural
      location: "Metropolitan Museum of Art",
      imageUrl: "https://images.unsplash.com/photo-1564399579883-451a5d44ec08?w=800&auto=format&fit=crop",
      priceRange: "budget",
      timeOfDay: "afternoon",
      duration: "half-day",
    },
    {
      title: "Couples Spa Day",
      description: "Indulge in massages, facials, and relaxation treatments together. Most spas offer couples packages that include access to saunas, hot tubs, and relaxation lounges.",
      categoryId: createdCategories[4].id, // Relaxing
      location: "Serenity Spa & Wellness",
      imageUrl: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&auto=format&fit=crop",
      priceRange: "expensive",
      timeOfDay: "afternoon",
      duration: "full-day",
    },
    {
      title: "Hiking Adventure",
      description: "Hit the trails together for a refreshing outdoor adventure. Pack some snacks, bring plenty of water, and enjoy nature's beauty while getting some exercise.",
      categoryId: createdCategories[5].id, // Active
      location: "Mountain Trail State Park",
      imageUrl: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&auto=format&fit=crop",
      priceRange: "free",
      timeOfDay: "morning",
      duration: "half-day",
    },
    {
      title: "Cooking Class for Two",
      description: "Learn to prepare a new cuisine together in a fun, hands-on cooking class. You'll create delicious dishes and take home new recipes to recreate at home.",
      categoryId: createdCategories[2].id, // Foodie
      location: "Culinary Institute Downtown",
      imageUrl: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800&auto=format&fit=crop",
      priceRange: "moderate",
      timeOfDay: "evening",
      duration: "quick",
    },
    {
      title: "Stargazing Night",
      description: "Drive to a location away from city lights, bring blankets and hot chocolate, and spend the evening identifying constellations and watching for shooting stars.",
      categoryId: createdCategories[0].id, // Romantic
      location: "Dark Sky Observatory",
      imageUrl: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800&auto=format&fit=crop",
      priceRange: "free",
      timeOfDay: "night",
      duration: "quick",
    },
    {
      title: "Rock Climbing Session",
      description: "Challenge yourselves at an indoor climbing gym or outdoor climbing spot. Work together to conquer routes and support each other through the challenges.",
      categoryId: createdCategories[1].id, // Adventurous
      location: "Summit Climbing Gym",
      imageUrl: "https://images.unsplash.com/photo-1522163182402-834f871fd851?w=800&auto=format&fit=crop",
      priceRange: "budget",
      timeOfDay: "afternoon",
      duration: "quick",
    },
    {
      title: "Live Jazz Night",
      description: "Enjoy smooth jazz at an intimate venue while sipping cocktails. Many jazz clubs offer dinner service, making it a complete evening experience.",
      categoryId: createdCategories[3].id, // Cultural
      location: "Blue Note Jazz Club",
      imageUrl: "https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=800&auto=format&fit=crop",
      priceRange: "moderate",
      timeOfDay: "night",
      duration: "quick",
    },
    {
      title: "Beach Sunset Walk",
      description: "Take a romantic stroll along the beach during golden hour. Feel the sand between your toes and watch the sun dip below the horizon together.",
      categoryId: createdCategories[4].id, // Relaxing
      location: "Sunset Beach",
      imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop",
      priceRange: "free",
      timeOfDay: "evening",
      duration: "quick",
    },
    {
      title: "Kayaking Adventure",
      description: "Paddle through calm waters together, exploring hidden coves and enjoying the peaceful rhythm of the water. Perfect for morning or sunset outings.",
      categoryId: createdCategories[5].id, // Active
      location: "Lake Marina",
      imageUrl: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop",
      priceRange: "budget",
      timeOfDay: "morning",
      duration: "half-day",
    },
  ];

  const createdActivities = await db.insert(activities).values(activityData).returning();
  console.log(`Created ${createdActivities.length} activities`);

  console.log("Seeding completed successfully!");
}

seed()
  .catch((error) => {
    console.error("Error seeding database:", error);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });
