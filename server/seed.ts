import { db } from "./db";
import { categories, activities, partnershipTiers, prospectBusinesses } from "@shared/schema";
import { sql } from "drizzle-orm";

async function seed() {
  console.log("Seeding database...");

  // Check if database already has categories
  const existingCategories = await db.select().from(categories).limit(1);
  const hasCategories = existingCategories.length > 0;
  
  // Check if database already has partnership tiers
  const existingTiers = await db.select().from(partnershipTiers).limit(1);
  const hasTiers = existingTiers.length > 0;

  // Check if prospect businesses exist
  const existingProspects = await db.select().from(prospectBusinesses).limit(1);
  const hasProspects = existingProspects.length > 0;

  // Check if prospect activities exist
  const existingProspectActivities = await db.select().from(activities).where(sql`prospect_business_id IS NOT NULL`).limit(1);
  const hasProspectActivities = existingProspectActivities.length > 0;

  if (hasCategories && hasTiers && hasProspects && hasProspectActivities) {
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

  // Create Cincinnati prospect businesses for outreach (skip if already exist)
  let createdProspects;
  if (hasProspects) {
    console.log("Prospect businesses already exist, fetching...");
    createdProspects = await db.select().from(prospectBusinesses);
  } else {

  // Prospect businesses data - Real Cincinnati businesses for partnership outreach
  const prospectBusinessData = [
    // ROMANTIC CATEGORY (10 businesses)
    {
      businessName: "Primavista",
      categoryId: createdCategories[0].id,
      address: "810 Matson Place, East Price Hill, Cincinnati, OH",
      contactEmail: "info@primavistacincinnati.com",
      contactPhone: "(513) 251-6467",
      website: "https://www.primavistacincinnati.com",
      sourceUrl: "https://www.opentable.com",
      notes: "Italian fine dining with stunning panoramic views. OpenTable award winner."
    },
    {
      businessName: "Boca",
      categoryId: createdCategories[0].id,
      address: "114 E. Sixth St., Downtown Cincinnati, OH",
      contactEmail: "reservations@boca-restaurant.com",
      contactPhone: "(513) 542-2022",
      website: "https://www.boca-restaurant.com",
      sourceUrl: "https://www.opentable.com",
      notes: "Featured on OpenTable's Top 100 Most Romantic Restaurants 2025."
    },
    {
      businessName: "Carlo & Johnny",
      categoryId: createdCategories[0].id,
      address: "9769 Montgomery Road, Montgomery, OH",
      contactEmail: "info@carloandjo.com",
      contactPhone: "(513) 936-8600",
      website: "https://www.carloandjo.com",
      sourceUrl: "https://www.jeffruby.com",
      notes: "Jeff Ruby's upscale steakhouse in historic mansion."
    },
    {
      businessName: "Sotto",
      categoryId: createdCategories[0].id,
      address: "118 E. Sixth St., Downtown Cincinnati, OH",
      contactEmail: "reservations@sottocincinnati.com",
      contactPhone: "(513) 977-6886",
      website: "https://www.sottocincinnati.com",
      sourceUrl: "https://www.opentable.com",
      notes: "Cozy basement trattoria with Tuscan vibes and housemade pastas."
    },
    {
      businessName: "Nicola's Ristorante",
      categoryId: createdCategories[0].id,
      address: "1420 Sycamore St., Over-the-Rhine, Cincinnati, OH",
      contactEmail: "info@nicolascincinnati.com",
      contactPhone: "(513) 721-6200",
      website: "https://www.nicolascincinnati.com",
      sourceUrl: "https://www.cincinnatimagazine.com",
      notes: "Nearly 30 years of fine Italian dining with 5-course Chef's Grand Tasting."
    },
    {
      businessName: "1931 at Hilton Netherland Plaza",
      categoryId: createdCategories[0].id,
      address: "35 W. Fifth St., Downtown Cincinnati, OH",
      contactEmail: "dining@netherlandplaza.com",
      contactPhone: "(513) 421-9100",
      website: "https://www.hilton.com/en/hotels/cvgnphf-hilton-cincinnati-netherland-plaza",
      sourceUrl: "https://www.visitcincy.com",
      notes: "Stunning Art Deco setting with contemporary American cuisine."
    },
    {
      businessName: "Alfio's Buon Cibo",
      categoryId: createdCategories[0].id,
      address: "3500 Edwards Road, Hyde Park, Cincinnati, OH",
      contactEmail: "info@alfiosbuoncibo.com",
      contactPhone: "(513) 561-5105",
      website: "https://www.alfiosbuoncibo.com",
      sourceUrl: "https://www.opentable.com",
      notes: "High-end Italian cuisine, steakhouse alternative. 350+ wine bottles."
    },
    {
      businessName: "The Precinct",
      categoryId: createdCategories[0].id,
      address: "311 Delta Ave., Columbia-Tusculum, Cincinnati, OH",
      contactEmail: "info@jeffruby.com",
      contactPhone: "(513) 321-5454",
      website: "https://www.jeffruby.com/the-precinct",
      sourceUrl: "https://www.opentable.com",
      notes: "Classic upscale steakhouse, Cincinnati institution for special occasions."
    },
    {
      businessName: "18 at the Radisson",
      categoryId: createdCategories[0].id,
      address: "668 W. Fifth St., Covington, KY",
      contactEmail: "dining@radissoncovington.com",
      contactPhone: "(859) 291-4300",
      website: "https://www.radissonhotels.com/en-us/hotels/radisson-covington",
      sourceUrl: "https://www.citybeat.com",
      notes: "Cincinnati's only revolving steakhouse with 360-degree views."
    },
    {
      businessName: "MRBL",
      categoryId: createdCategories[0].id,
      address: "119 Fairfield Ave., 4th Floor, Bellevue, KY",
      contactEmail: "info@mrblrestaurant.com",
      contactPhone: "(859) 360-1175",
      website: "https://www.mrblrestaurant.com",
      sourceUrl: "https://www.citybeat.com",
      notes: "Upscale steakhouse with stunning Cincinnati skyline views and sushi."
    },
    // ADVENTUROUS CATEGORY (10 businesses)
    {
      businessName: "Ozone Zipline Adventures",
      categoryId: createdCategories[1].id,
      address: "YMCA Camp Kern, Warren County, OH",
      contactEmail: "info@ozonezipline.com",
      contactPhone: "(513) 932-3756",
      website: "https://www.ozonezipline.com",
      sourceUrl: "https://www.visitcincy.com",
      notes: "Midwest's largest zipline adventure park. 2-3 hour guided forest canopy tours."
    },
    {
      businessName: "RockQuest Climbing Center",
      categoryId: createdCategories[1].id,
      address: "11335 Chester Road, Sharonville, OH",
      contactEmail: "info@rockquest.com",
      contactPhone: "(513) 769-5625",
      website: "https://www.rockquest.com",
      sourceUrl: "https://www.tripadvisor.com",
      notes: "Indoor climbing facility with walls for all skill levels."
    },
    {
      businessName: "Cincinnati Nature Center",
      categoryId: createdCategories[1].id,
      address: "4949 Tealtown Road, Milford, OH",
      contactEmail: "info@cincynature.org",
      contactPhone: "(513) 831-1711",
      website: "https://www.cincynature.org",
      sourceUrl: "https://www.cincynature.org",
      notes: "1,800 acres with 14+ miles of hiking trails and old-growth forest."
    },
    {
      businessName: "Morgan's Canoe",
      categoryId: createdCategories[1].id,
      address: "5701 Lick Road, Morrow, OH",
      contactEmail: "info@morganscanoe.com",
      contactPhone: "(513) 932-7658",
      website: "https://www.morganscanoe.com",
      sourceUrl: "https://www.visitcincy.com",
      notes: "River excursions on Little Miami, Great Miami, and Whitewater Rivers."
    },
    {
      businessName: "EarthJoy TREE Adventures",
      categoryId: createdCategories[1].id,
      address: "Southern Ohio (1 hour from Cincinnati)",
      contactEmail: "info@earthjoytree.com",
      contactPhone: "(740) 357-1085",
      website: "https://www.earthjoytree.com",
      sourceUrl: "https://www.lonelyplanet.com",
      notes: "Guided tree climbing through forest canopy with overnight treehouse stays."
    },
    {
      businessName: "Kanga Klimb at Cincinnati Zoo",
      categoryId: createdCategories[1].id,
      address: "3400 Vine St., Avondale, Cincinnati, OH",
      contactEmail: "info@cincinnatizoo.org",
      contactPhone: "(513) 281-4700",
      website: "https://cincinnatizoo.org",
      sourceUrl: "https://www.visitcincy.com",
      notes: "Aerial adventure course overlooking zoo's kangaroo and penguin habitats."
    },
    {
      businessName: "Great Parks of Hamilton County - Winton Woods",
      categoryId: createdCategories[1].id,
      address: "10245 Winton Road, Springfield Township, OH",
      contactEmail: "info@greatparks.org",
      contactPhone: "(513) 521-7275",
      website: "https://www.greatparks.org/parks/winton-woods",
      sourceUrl: "https://www.greatparks.org",
      notes: "Home to Kids Outdoor Adventure Expo: archery, rafting, tomahawk throwing, rock walls."
    },
    {
      businessName: "Kings Island",
      categoryId: createdCategories[1].id,
      address: "6300 Kings Island Drive, Mason, OH",
      contactEmail: "info@visitkingsisland.com",
      contactPhone: "(513) 754-5700",
      website: "https://www.visitkingsisland.com",
      sourceUrl: "https://www.visitkingsisland.com",
      notes: "100+ attractions, 14 roller coasters, water park. Major theme park adventure."
    },
    {
      businessName: "The Garage OTR - Segway Tours",
      categoryId: createdCategories[1].id,
      address: "1231 Vine St., Over-the-Rhine, Cincinnati, OH",
      contactEmail: "info@thegarageotr.com",
      contactPhone: "(513) 777-9830",
      website: "https://www.thegarageotr.com",
      sourceUrl: "https://www.cincinnatiexperience.com",
      notes: "Urban Segway adventures through Eden Park, downtown, and riverfront with historical narration."
    },
    {
      businessName: "Miami Whitewater Forest",
      categoryId: createdCategories[1].id,
      address: "9001 Mt. Hope Road, Harrison, OH",
      contactEmail: "info@greatparks.org",
      contactPhone: "(513) 367-4774",
      website: "https://www.greatparks.org/parks/miami-whitewater-forest",
      sourceUrl: "https://www.greatparks.org",
      notes: "Outdoor lover's dream with diverse activities including disc golf, trails, and lake."
    },
    // FOODIE CATEGORY (10 businesses)
    {
      businessName: "Wildweed",
      categoryId: createdCategories[2].id,
      address: "1301 Walnut St., Over-the-Rhine, Cincinnati, OH",
      contactEmail: "info@wildweed-restaurant.com",
      contactPhone: "(513) 421-7423",
      website: "https://www.wildweed-restaurant.com",
      sourceUrl: "https://www.bonappetit.com",
      notes: "Bon Appétit & Esquire's Best New Restaurants 2024. Seasonal foraged ingredients, house-made pastas."
    },
    {
      businessName: "The Aperture",
      categoryId: createdCategories[2].id,
      address: "Paramount Building, Walnut Hills, Cincinnati, OH",
      contactEmail: "info@theaperturecinci.com",
      contactPhone: "(513) 381-4447",
      website: "https://www.theaperturecinci.com",
      sourceUrl: "https://www.nytimes.com",
      notes: "NY Times 2024 Best Restaurants in America. Mediterranean & Levant-inspired shareable plates."
    },
    {
      businessName: "Young Buck Deli",
      categoryId: createdCategories[2].id,
      address: "1332 Vine St., Over-the-Rhine, Cincinnati, OH",
      contactEmail: "info@youngbuckdeli.com",
      contactPhone: "(513) 618-3066",
      website: "https://www.crownrestaurantgroup.com/young-buck",
      sourceUrl: "https://www.wcpo.com",
      notes: "Top Chef alums Brian & Caitlin Young. House-made focaccia, hot Italian beef, mortadella."
    },
    {
      businessName: "Opal Rooftop",
      categoryId: createdCategories[2].id,
      address: "Republic Bank Building, 7th Floor, Covington, KY",
      contactEmail: "info@opalrooftop.com",
      contactPhone: "(859) 905-0725",
      website: "https://www.opalrooftop.com",
      sourceUrl: "https://www.wcpo.com",
      notes: "360-degree panorama with 88-inch Grillworks Infierno grill. Koji Dry Aged Duck Breast."
    },
    {
      businessName: "Jeff Ruby's Steakhouse",
      categoryId: createdCategories[2].id,
      address: "700 Walnut St., Downtown Cincinnati, OH",
      contactEmail: "info@jeffruby.com",
      contactPhone: "(513) 784-1200",
      website: "https://www.jeffruby.com/jeff-rubys-steakhouse",
      sourceUrl: "https://www.opentable.com",
      notes: "OpenTable Top 100 2024. Prime cuts, crab bisque, Oysters Rockefeller, Ruby Vuitton cake."
    },
    {
      businessName: "Pepp & Dolores",
      categoryId: createdCategories[2].id,
      address: "1501 Vine St., Over-the-Rhine, Cincinnati, OH",
      contactEmail: "info@peppdolores.com",
      contactPhone: "(513) 421-7377",
      website: "https://www.peppdolores.com",
      sourceUrl: "https://www.opentable.com",
      notes: "OpenTable Top 100. Casual Italian with housemade pastas & family recipes."
    },
    {
      businessName: "Trophy Pizza",
      categoryId: createdCategories[2].id,
      address: "11345 Commons Drive, Evendale, OH",
      contactEmail: "info@trophypizza.com",
      contactPhone: "(513) 826-9300",
      website: "https://www.trophypizza.com",
      sourceUrl: "https://www.citybeat.com",
      notes: "NYC-style walk-up pizza. 20-inch pies and Sicilian 'grandma' style."
    },
    {
      businessName: "Taglio",
      categoryId: createdCategories[2].id,
      address: "3900 Eastern Ave., Columbia-Tusculum, Cincinnati, OH",
      contactEmail: "info@tagliopizza.com",
      contactPhone: "(513) 871-7000",
      website: "https://www.tagliopizza.com",
      sourceUrl: "https://www.citybeat.com",
      notes: "Detroit-style pizza with buttery crunchy crust. Pepperoni & hot honey signature."
    },
    {
      businessName: "Mazunte",
      categoryId: createdCategories[2].id,
      address: "3825 Edwards Road, Hyde Park, Cincinnati, OH",
      contactEmail: "info@mazuntecincinnati.com",
      contactPhone: "(513) 871-4567",
      website: "https://www.mazuntecincinnati.com",
      sourceUrl: "https://www.citybeat.com",
      notes: "Authentic Mexican with fresh tortillas made by Oaxacan staff. On-site mercado."
    },
    {
      businessName: "Sacred Beast",
      categoryId: createdCategories[2].id,
      address: "3559 Columbia Parkway, Columbia-Tusculum, Cincinnati, OH",
      contactEmail: "info@sacredbeastcincinnati.com",
      contactPhone: "(513) 871-5353",
      website: "https://www.sacredbeastcincinnati.com",
      sourceUrl: "https://www.citybeat.com",
      notes: "Simple Food, Taken Seriously by former Boca exec chef Jeremy Lieb."
    },
    // CULTURAL CATEGORY (10 businesses)
    {
      businessName: "Cincinnati Art Museum",
      categoryId: createdCategories[3].id,
      address: "953 Eden Park Drive, Cincinnati, OH",
      contactEmail: "info@cincinnatiartmuseum.org",
      contactPhone: "(513) 721-2787",
      website: "https://www.cincinnatiartmuseum.org",
      sourceUrl: "https://www.cincinnatiartmuseum.org",
      notes: "67,000+ works spanning 6,000 years. FREE admission and parking. Founded 1881."
    },
    {
      businessName: "Contemporary Arts Center",
      categoryId: createdCategories[3].id,
      address: "44 E. Sixth St., Downtown Cincinnati, OH",
      contactEmail: "info@contemporaryartscenter.org",
      contactPhone: "(513) 345-8400",
      website: "https://www.contemporaryartscenter.org",
      sourceUrl: "https://www.contemporaryartscenter.org",
      notes: "Zaha Hadid-designed building. 7 floors, 80,000 sq ft. Interactive Creativity Center."
    },
    {
      businessName: "Cincinnati Museum Center at Union Terminal",
      categoryId: createdCategories[3].id,
      address: "1301 Western Ave., Cincinnati, OH",
      contactEmail: "info@cincymuseum.org",
      contactPhone: "(513) 287-7000",
      website: "https://www.cincymuseum.org",
      sourceUrl: "https://www.cincymuseum.org",
      notes: "3 museums: History, Natural History & Science, Children's Museum. OMNIMAX theater."
    },
    {
      businessName: "Taft Museum of Art",
      categoryId: createdCategories[3].id,
      address: "316 Pike St., Downtown Cincinnati, OH",
      contactEmail: "info@taftmuseum.org",
      contactPhone: "(513) 241-0343",
      website: "https://www.taftmuseum.org",
      sourceUrl: "https://www.taftmuseum.org",
      notes: "700 works in 200-year-old National Historic Landmark. European masters, Chinese porcelains."
    },
    {
      businessName: "National Underground Railroad Freedom Center",
      categoryId: createdCategories[3].id,
      address: "50 E. Freedom Way, Downtown Cincinnati, OH",
      contactEmail: "info@freedomcenter.org",
      contactPhone: "(513) 333-7500",
      website: "https://www.freedomcenter.org",
      sourceUrl: "https://www.freedomcenter.org",
      notes: "Explores freedom struggles. Curved architecture symbolizing river journey."
    },
    {
      businessName: "American Sign Museum",
      categoryId: createdCategories[3].id,
      address: "1330 Monmouth Ave., Camp Washington, Cincinnati, OH",
      contactEmail: "info@americansignmuseum.org",
      contactPhone: "(513) 541-6366",
      website: "https://www.americansignmuseum.org",
      sourceUrl: "https://www.americansignmuseum.org",
      notes: "Vintage signs from late 1800s-1970s. Unique neon collection."
    },
    {
      businessName: "Cincinnati Music Hall",
      categoryId: createdCategories[3].id,
      address: "1241 Elm St., Over-the-Rhine, Cincinnati, OH",
      contactEmail: "info@cincinnatimusichal l.com",
      contactPhone: "(513) 744-3344",
      website: "https://www.cincinnatimusicall.com",
      sourceUrl: "https://www.visitcincy.com",
      notes: "National Historic Landmark. Opera, symphony, ballet. $135M renovation completed."
    },
    {
      businessName: "Aronoff Center for the Arts",
      categoryId: createdCategories[3].id,
      address: "650 Walnut St., Downtown Cincinnati, OH",
      contactEmail: "info@cincinnatiarts.org",
      contactPhone: "(513) 621-2787",
      website: "https://www.cincinnatiarts.org",
      sourceUrl: "https://www.cincinnatiarts.org",
      notes: "Off-Broadway shows, world premieres, touring productions. Designed by Cesar Pelli."
    },
    {
      businessName: "Cincinnati Opera",
      categoryId: createdCategories[3].id,
      address: "1241 Elm St., Cincinnati, OH",
      contactEmail: "info@cincinnatiopera.org",
      contactPhone: "(513) 241-2742",
      website: "https://www.cincinnatiopera.org",
      sourceUrl: "https://www.cincinnatiopera.org",
      notes: "2nd-oldest opera company in America (after NYC). June-July season."
    },
    {
      businessName: "Playhouse in the Park",
      categoryId: createdCategories[3].id,
      address: "962 Mt. Adams Circle, Eden Park, Cincinnati, OH",
      contactEmail: "info@cincyplay.com",
      contactPhone: "(513) 421-3888",
      website: "https://www.cincyplay.com",
      sourceUrl: "https://www.cincyplay.com",
      notes: "Regional theater productions. First regional theater with African-American artistic director (1973)."
    },
    // RELAXING CATEGORY (10 businesses)
    {
      businessName: "Woodhouse Spa Cincinnati",
      categoryId: createdCategories[4].id,
      address: "9675 Cincinnati-Columbus Road, West Chester, OH",
      contactEmail: "info@woodhousespas.com",
      contactPhone: "(513) 779-9663",
      website: "https://www.woodhousespas.com/spas/cincinnati",
      sourceUrl: "https://www.tripadvisor.com",
      notes: "Award-winning Best Day Spa & Massage. Quiet Room with tea/mimosas. Couples massages."
    },
    {
      businessName: "Spavia Day Spa",
      categoryId: createdCategories[4].id,
      address: "Rookwood Commons, Cincinnati, OH",
      contactEmail: "info@spavia.com/rookwood",
      contactPhone: "(513) 871-7100",
      website: "https://www.spavia.com/rookwood",
      sourceUrl: "https://wanderlog.com",
      notes: "Beautiful atmosphere, therapeutic skincare and massages. Private changing rooms with robes."
    },
    {
      businessName: "The Spa at 21c",
      categoryId: createdCategories[4].id,
      address: "609 Walnut St., Downtown Cincinnati, OH",
      contactEmail: "spa@21chotels.com",
      contactPhone: "(513) 578-6600",
      website: "https://21cmuseumhotels.com/cincinnati/spa",
      sourceUrl: "https://21cmuseumhotels.com",
      notes: "Luxury full-service spa. Swedish/deep tissue, hydrotherapy, CBD wellness. Free valet."
    },
    {
      businessName: "Inner Peace Organic Spa",
      categoryId: createdCategories[4].id,
      address: "428 Race St., Downtown Cincinnati, OH",
      contactEmail: "info@innerpeaceorganicspa.com",
      contactPhone: "(513) 721-7500",
      website: "https://www.innerpeaceorganicspa.com",
      sourceUrl: "https://wanderlog.com",
      notes: "Holistic treatments including reiki, hypnotherapy, scalp massage. Licensed therapists."
    },
    {
      businessName: "Smale Riverfront Park",
      categoryId: createdCategories[4].id,
      address: "166 W. Mehring Way, Downtown Cincinnati, OH",
      contactEmail: "parks@cincinnatiparks.com",
      contactPhone: "(513) 352-4080",
      website: "https://www.cincinnatiparks.com/central-riverfront/smale-riverfront-park",
      sourceUrl: "https://www.cincinnatiparks.com",
      notes: "45 acres along Ohio River. Gardens, fountains, swings overlooking water. FREE."
    },
    {
      businessName: "Eden Park",
      categoryId: createdCategories[4].id,
      address: "950 Eden Park Drive, Cincinnati, OH",
      contactEmail: "parks@cincinnatiparks.com",
      contactPhone: "(513) 352-4080",
      website: "https://www.cincinnatiparks.com/central/eden-park",
      sourceUrl: "https://www.cincinnatiparks.com",
      notes: "Rolling hills, scenic walking paths, lakes, gazebos, fountains. Art Museum access."
    },
    {
      businessName: "Krohn Conservatory",
      categoryId: createdCategories[4].id,
      address: "1501 Eden Park Drive, Cincinnati, OH",
      contactEmail: "krohn@cincinnatiparks.com",
      contactPhone: "(513) 421-4086",
      website: "https://www.cincinnatiparks.com/central/krohn-conservatory",
      sourceUrl: "https://www.cincinnatiparks.com",
      notes: "3,500+ plant species from around the world. Art Deco greenhouse. Seasonal shows."
    },
    {
      businessName: "Ault Park",
      categoryId: createdCategories[4].id,
      address: "3600 Observatory Ave., Mount Lookout, Cincinnati, OH",
      contactEmail: "parks@cincinnatiparks.com",
      contactPhone: "(513) 352-4080",
      website: "https://www.cincinnatiparks.com/east/ault-park",
      sourceUrl: "https://www.cincinnatiparks.com",
      notes: "223.949 acres. Formal Italian Renaissance gardens, panoramic views, peaceful walking paths."
    },
    {
      businessName: "Spring Grove Cemetery & Arboretum",
      categoryId: createdCategories[4].id,
      address: "4521 Spring Grove Ave., Cincinnati, OH",
      contactEmail: "info@springgrove.org",
      contactPhone: "(513) 681-7526",
      website: "https://www.springgrove.org",
      sourceUrl: "https://www.springgrove.org",
      notes: "733 acres. Second-largest cemetery in US. National Historic Landmark with beautiful landscapes."
    },
    {
      businessName: "Washington Park",
      categoryId: createdCategories[4].id,
      address: "1230 Elm St., Over-the-Rhine, Cincinnati, OH",
      contactEmail: "parks@cincinnatiparks.com",
      contactPhone: "(513) 352-4080",
      website: "https://www.cincinnatiparks.com/central/washington-park",
      sourceUrl: "https://www.cincinnatiparks.com",
      notes: "6 acres in OTR. Interactive fountains, performance pavilion, dog park, seasonal events."
    },
    // ACTIVE CATEGORY (10 businesses)
    {
      businessName: "Blue Ash Recreation Center",
      categoryId: createdCategories[5].id,
      address: "4343 Cooper Road, Blue Ash, OH",
      contactEmail: "recreation@blueash.com",
      contactPhone: "(513) 745-8550",
      website: "https://www.blueash.com/departments/parks_and_recreation",
      sourceUrl: "https://www.blueash.com",
      notes: "Adult leagues: softball, soccer, ultimate frisbee, racquetball, volleyball, table tennis."
    },
    {
      businessName: "Cincinnati Sports Leagues (CSL)",
      categoryId: createdCategories[5].id,
      address: "Multiple locations across Cincinnati",
      contactEmail: "info@gocsl.com",
      contactPhone: "(513) 587-4CSL",
      website: "https://gocsl.com",
      sourceUrl: "https://gocsl.com",
      notes: "Coed leagues ages 21-36+: flag football, sand volleyball, pickleball, kickball, bowling."
    },
    {
      businessName: "Little Miami Scenic Trail",
      categoryId: createdCategories[5].id,
      address: "Multiple access points, Greater Cincinnati area",
      contactEmail: "info@miamivalleytrails.org",
      contactPhone: "(937) 562-6440",
      website: "https://www.miamivalleytrails.org",
      sourceUrl: "https://www.lonelyplanet.com",
      notes: "78-mile paved trail. Family-friendly biking, walking, running. Bike rentals in Loveland."
    },
    {
      businessName: "Cincinnati Riverwalk",
      categoryId: createdCategories[5].id,
      address: "Smale Riverfront Park to Sawyer Point, Cincinnati, OH",
      contactEmail: "parks@cincinnatiparks.com",
      contactPhone: "(513) 352-4080",
      website: "https://www.cincinnatiparks.com",
      sourceUrl: "https://www.cincinnatiexperience.com",
      notes: "4-4.5 mile paved trail. Sawyer Point has 24 pickleball courts (18 dedicated, FREE)."
    },
    {
      businessName: "Sawyer Point Park",
      categoryId: createdCategories[5].id,
      address: "705 E. Pete Rose Way, Cincinnati, OH",
      contactEmail: "parks@cincinnatiparks.com",
      contactPhone: "(513) 352-4080",
      website: "https://www.cincinnatiparks.com/central-riverfront/sawyer-point-park",
      sourceUrl: "https://www.cincinnatiparks.com",
      notes: "22 acres riverfront. 24 pickleball courts (FREE to use), sand volleyball, biking, events."
    },
    {
      businessName: "Loveland Bike Trail",
      categoryId: createdCategories[5].id,
      address: "Downtown Loveland, OH (multiple access points)",
      contactEmail: "chamber@lovelandoh.com",
      contactPhone: "(513) 683-1544",
      website: "https://www.lovelandoh.gov",
      sourceUrl: "https://www.lonelyplanet.com",
      notes: "Epic paved trail following old rail lines. Bike rentals available downtown."
    },
    {
      businessName: "Ohio-to-Erie Trail (Route 1)",
      categoryId: createdCategories[5].id,
      address: "Starts at Smale Riverfront Park, Downtown Cincinnati",
      contactEmail: "info@ohiotoerietrail.org",
      contactPhone: "(614) 447-1006",
      website: "https://www.ohiotoerietrail.org",
      sourceUrl: "https://www.lonelyplanet.com",
      notes: "326-mile trail Cincinnati to Cleveland. Easy 5-mile scenic ride to Eli's BBQ. Mostly paved."
    },
    {
      businessName: "Newport Aquarium",
      categoryId: createdCategories[5].id,
      address: "1 Levee Way, Newport, KY",
      contactEmail: "info@newportaquarium.com",
      contactPhone: "(859) 261-7444",
      website: "https://www.newportaquarium.com",
      sourceUrl: "https://www.tripadvisor.com",
      notes: "Walk through underwater tunnels with sharks and rays. Interactive exhibits. Active exploration."
    },
    {
      businessName: "Cincinnati Disc Golf Courses",
      categoryId: createdCategories[5].id,
      address: "Multiple Great Parks locations",
      contactEmail: "info@greatparks.org",
      contactPhone: "(513) 521-7275",
      website: "https://www.greatparks.org/activities/disc-golf",
      sourceUrl: "https://www.greatparks.org",
      notes: "Multiple FREE disc golf courses throughout Great Parks system. All skill levels."
    },
    {
      businessName: "Lunken Airport Playfield",
      categoryId: createdCategories[5].id,
      address: "4750 Playfield Lane, Cincinnati, OH",
      contactEmail: "parks@cincinnatiparks.com",
      contactPhone: "(513) 321-4721",
      website: "https://www.cincinnatiparks.com/east/lunken-airport-playfield",
      sourceUrl: "https://www.cincinnatiparks.com",
      notes: "5-mile paved fitness loop. Sports fields, dog parks, scenic Ohio River views."
    },
  ];

    createdProspects = await db.insert(prospectBusinesses).values(prospectBusinessData).returning();
    console.log(`Created ${createdProspects.length} prospect businesses for outreach`);
  }

  // Create activities linked to Cincinnati prospect businesses (only if they don't exist)
  if (hasProspectActivities) {
    console.log("Prospect activities already exist, skipping...");
  } else {
    console.log("Creating prospect activities with varied images...");
    
    // Category-specific images for variety
    const categoryImages = {
    romantic: [
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1551218808-94e220e084d2?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1530554764233-e79e16c91d08?w=800&auto=format&fit=crop",
    ],
    adventurous: [
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=800&auto=format&fit=crop",
    ],
    foodie: [
      "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop",
    ],
    cultural: [
      "https://images.unsplash.com/photo-1518998053901-5348d3961a04?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1564399579883-451a5d44ec08?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1499781350541-7783f6c6a0c8?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?w=800&auto=format&fit=crop",
    ],
    relaxing: [
      "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1552084117-56a987666449?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1600334089648-b0d9d3028eb2?w=800&auto=format&fit=crop",
    ],
    active: [
      "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1483721310020-03333e577078?w=800&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?w=800&auto=format&fit=crop",
    ],
  };

  const activityData = createdProspects.map((prospect, index) => {
    // Determine category and select varied image
    let imageCategory: keyof typeof categoryImages;
    let imageIndex: number;
    
    if (index < 10) {
      imageCategory = 'romantic';
      imageIndex = index % 5;
    } else if (index < 20) {
      imageCategory = 'adventurous';
      imageIndex = (index - 10) % 5;
    } else if (index < 30) {
      imageCategory = 'foodie';
      imageIndex = (index - 20) % 5;
    } else if (index < 40) {
      imageCategory = 'cultural';
      imageIndex = (index - 30) % 5;
    } else if (index < 50) {
      imageCategory = 'relaxing';
      imageIndex = (index - 40) % 5;
    } else {
      imageCategory = 'active';
      imageIndex = (index - 50) % 5;
    }

    return {
      title: prospect.businessName,
      description: prospect.notes || `Experience the best of Cincinnati at ${prospect.businessName}. Contact them to learn more about this must-do activity.`,
      categoryId: prospect.categoryId!,
      location: prospect.address || "Cincinnati, OH",
      prospectBusinessId: prospect.id,
      imageUrl: categoryImages[imageCategory][imageIndex],
      priceRange: index < 10 ? "expensive" : index < 20 ? "moderate" : index < 40 ? "budget" : "free",
      timeOfDay: index % 3 === 0 ? "evening" : index % 3 === 1 ? "afternoon" : "morning",
      duration: index % 2 === 0 ? "quick" : "half-day",
      status: "approved",
    };
  });


    const createdActivities = await db.insert(activities).values(activityData).returning();
    console.log(`Created ${createdActivities.length} activities with varied images`);
  }

  console.log("Seeding completed successfully!");
}

// Export the seed function so it can be called from API endpoints
export { seed };

// Only run seed if this file is executed directly (not imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  seed()
    .catch((error) => {
      console.error("Error seeding database:", error);
      process.exit(1);
    })
    .finally(() => {
      process.exit(0);
    });
}
