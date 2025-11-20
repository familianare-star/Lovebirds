export interface CityConfig {
  name: string;
  state: string;
  latitude: number;
  longitude: number;
}

export interface CategoryQueryMapping {
  categoryId: string;
  categoryName: string;
  searchQueries: string[]; // Multiple queries to get diverse results
  placeTypes?: string[]; // Google Places types to filter by
}

// Top 50 US cities by population with coordinates
export const TOP_50_US_CITIES: CityConfig[] = [
  { name: "New York", state: "NY", latitude: 40.7128, longitude: -74.0060 },
  { name: "Los Angeles", state: "CA", latitude: 34.0522, longitude: -118.2437 },
  { name: "Chicago", state: "IL", latitude: 41.8781, longitude: -87.6298 },
  { name: "Houston", state: "TX", latitude: 29.7604, longitude: -95.3698 },
  { name: "Phoenix", state: "AZ", latitude: 33.4484, longitude: -112.0740 },
  { name: "Philadelphia", state: "PA", latitude: 39.9526, longitude: -75.1652 },
  { name: "San Antonio", state: "TX", latitude: 29.4241, longitude: -98.4936 },
  { name: "San Diego", state: "CA", latitude: 32.7157, longitude: -117.1611 },
  { name: "Dallas", state: "TX", latitude: 32.7767, longitude: -96.7970 },
  { name: "San Jose", state: "CA", latitude: 37.3382, longitude: -121.8863 },
  { name: "Austin", state: "TX", latitude: 30.2672, longitude: -97.7431 },
  { name: "Jacksonville", state: "FL", latitude: 30.3322, longitude: -81.6557 },
  { name: "Fort Worth", state: "TX", latitude: 32.7555, longitude: -97.3308 },
  { name: "Columbus", state: "OH", latitude: 39.9612, longitude: -82.9988 },
  { name: "Charlotte", state: "NC", latitude: 35.2271, longitude: -80.8431 },
  { name: "San Francisco", state: "CA", latitude: 37.7749, longitude: -122.4194 },
  { name: "Indianapolis", state: "IN", latitude: 39.7684, longitude: -86.1581 },
  { name: "Seattle", state: "WA", latitude: 47.6062, longitude: -122.3321 },
  { name: "Denver", state: "CO", latitude: 39.7392, longitude: -104.9903 },
  { name: "Washington", state: "DC", latitude: 38.9072, longitude: -77.0369 },
  { name: "Boston", state: "MA", latitude: 42.3601, longitude: -71.0589 },
  { name: "El Paso", state: "TX", latitude: 31.7619, longitude: -106.4850 },
  { name: "Nashville", state: "TN", latitude: 36.1627, longitude: -86.7816 },
  { name: "Detroit", state: "MI", latitude: 42.3314, longitude: -83.0458 },
  { name: "Oklahoma City", state: "OK", latitude: 35.4676, longitude: -97.5164 },
  { name: "Portland", state: "OR", latitude: 45.5152, longitude: -122.6784 },
  { name: "Las Vegas", state: "NV", latitude: 36.1699, longitude: -115.1398 },
  { name: "Memphis", state: "TN", latitude: 35.1495, longitude: -90.0490 },
  { name: "Louisville", state: "KY", latitude: 38.2527, longitude: -85.7585 },
  { name: "Baltimore", state: "MD", latitude: 39.2904, longitude: -76.6122 },
  { name: "Milwaukee", state: "WI", latitude: 43.0389, longitude: -87.9065 },
  { name: "Albuquerque", state: "NM", latitude: 35.0844, longitude: -106.6504 },
  { name: "Tucson", state: "AZ", latitude: 32.2226, longitude: -110.9747 },
  { name: "Fresno", state: "CA", latitude: 36.7378, longitude: -119.7871 },
  { name: "Sacramento", state: "CA", latitude: 38.5816, longitude: -121.4944 },
  { name: "Mesa", state: "AZ", latitude: 33.4152, longitude: -111.8315 },
  { name: "Kansas City", state: "MO", latitude: 39.0997, longitude: -94.5786 },
  { name: "Atlanta", state: "GA", latitude: 33.7490, longitude: -84.3880 },
  { name: "Long Beach", state: "CA", latitude: 33.7701, longitude: -118.1937 },
  { name: "Omaha", state: "NE", latitude: 41.2565, longitude: -95.9345 },
  { name: "Raleigh", state: "NC", latitude: 35.7796, longitude: -78.6382 },
  { name: "Colorado Springs", state: "CO", latitude: 38.8339, longitude: -104.8214 },
  { name: "Miami", state: "FL", latitude: 25.7617, longitude: -80.1918 },
  { name: "Virginia Beach", state: "VA", latitude: 36.8529, longitude: -75.9780 },
  { name: "Oakland", state: "CA", latitude: 37.8044, longitude: -122.2712 },
  { name: "Minneapolis", state: "MN", latitude: 44.9778, longitude: -93.2650 },
  { name: "Tulsa", state: "OK", latitude: 36.1540, longitude: -95.9928 },
  { name: "Tampa", state: "FL", latitude: 27.9506, longitude: -82.4572 },
  { name: "Arlington", state: "TX", latitude: 32.7357, longitude: -97.1081 },
  { name: "New Orleans", state: "LA", latitude: 29.9511, longitude: -90.0715 },
];

// Map categories to Google Places search strategies
export function getCategoryQueryMappings(categories: { id: string; name: string }[]): CategoryQueryMapping[] {
  const mappings: Record<string, CategoryQueryMapping> = {};

  categories.forEach(cat => {
    switch (cat.name) {
      case "Active":
        mappings[cat.id] = {
          categoryId: cat.id,
          categoryName: cat.name,
          searchQueries: [
            "rock climbing gym date",
            "mini golf couples",
            "bowling alley date night",
            "trampoline park couples",
            "ice skating rink romantic",
            "bike rental couples",
            "kayak rental date",
            "dance studio couples class",
            "tennis court date",
            "hiking trail couples"
          ],
          placeTypes: ["sports_complex", "gym", "park"]
        };
        break;

      case "Adventurous":
        mappings[cat.id] = {
          categoryId: cat.id,
          categoryName: cat.name,
          searchQueries: [
            "escape room couples",
            "zip line adventure date",
            "go kart racing couples",
            "axe throwing date night",
            "indoor skydiving couples",
            "trampoline park date",
            "arcade bar couples",
            "paintball couples",
            "ghost tour romantic",
            "helicopter tour date"
          ],
          placeTypes: ["amusement_park", "tourist_attraction"]
        };
        break;

      case "Cultural":
        mappings[cat.id] = {
          categoryId: cat.id,
          categoryName: cat.name,
          searchQueries: [
            "art museum couples",
            "history museum date",
            "botanical garden romantic",
            "theater tickets couples",
            "symphony orchestra date",
            "art gallery walk",
            "cultural center couples",
            "opera house date night",
            "planetarium couples",
            "architecture tour romantic"
          ],
          placeTypes: ["museum", "art_gallery", "tourist_attraction", "library"]
        };
        break;

      case "Foodie":
        mappings[cat.id] = {
          categoryId: cat.id,
          categoryName: cat.name,
          searchQueries: [
            "fine dining romantic restaurant",
            "wine tasting couples",
            "cooking class date night",
            "food tour couples",
            "brewery tour date",
            "rooftop restaurant romantic",
            "sushi restaurant date",
            "steakhouse couples",
            "italian restaurant romantic",
            "dessert cafe date"
          ],
          placeTypes: ["restaurant", "bar", "cafe"]
        };
        break;

      case "Relaxing":
        mappings[cat.id] = {
          categoryId: cat.id,
          categoryName: cat.name,
          searchQueries: [
            "spa couples massage",
            "hot springs romantic",
            "yoga studio couples class",
            "meditation center date",
            "park picnic romantic",
            "botanical garden peaceful",
            "tea house couples",
            "bookstore cafe date",
            "lakeside walk romantic",
            "sunset spot couples"
          ],
          placeTypes: ["spa", "park", "cafe"]
        };
        break;

      case "Romantic":
        mappings[cat.id] = {
          categoryId: cat.id,
          categoryName: cat.name,
          searchQueries: [
            "romantic restaurant couples",
            "sunset viewpoint romantic",
            "rose garden date",
            "rooftop bar romantic",
            "jazz club intimate date",
            "champagne bar couples",
            "gondola ride romantic",
            "sunset cruise couples",
            "waterfront restaurant romantic",
            "couples photography spot"
          ],
          placeTypes: ["restaurant", "bar", "tourist_attraction", "park"]
        };
        break;
    }
  });

  return Object.values(mappings);
}
