import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SEO } from "@/components/SEO";
import { Calendar, Clock, ArrowLeft, ArrowRight } from "lucide-react";
import logoUrl from "@assets/generated_images/Lovebirds_heart_logo_transparent_3f490442.png";
import { useLocation } from "wouter";

const blogPosts = [
  {
    id: "top-10-romantic-date-ideas-2025",
    title: "Top 10 Romantic Date Ideas for 2025",
    excerpt: "Discover the most romantic date night ideas to make your next outing unforgettable. From candlelit dinners to stargazing adventures, we've got you covered.",
    date: "2025-01-15",
    readTime: "5 min read",
    category: "Romantic",
    image: "/blog/romantic-dates.jpg",
  },
  {
    id: "budget-friendly-date-nights",
    title: "15 Budget-Friendly Date Nights That Don't Feel Cheap",
    excerpt: "Having a great date doesn't have to break the bank. Explore these creative, affordable date ideas that will impress without the hefty price tag.",
    date: "2025-01-10",
    readTime: "7 min read",
    category: "Budget",
    image: "/blog/budget-dates.jpg",
  },
  {
    id: "adventurous-couples-guide",
    title: "The Adventurous Couple's Guide to Date Nights",
    excerpt: "Step outside your comfort zone with these thrilling date night activities perfect for couples who love adventure and trying new things together.",
    date: "2025-01-05",
    readTime: "6 min read",
    category: "Adventure",
    image: "/blog/adventure-dates.jpg",
  },
  {
    id: "local-hidden-gems",
    title: "Uncovering Local Hidden Gems for Date Night",
    excerpt: "Skip the tourist traps and discover the best-kept secrets in your city. Local spots that will make your date night truly special.",
    date: "2024-12-28",
    readTime: "8 min read",
    category: "Local",
    image: "/blog/local-gems.jpg",
  },
  {
    id: "seasonal-date-ideas-winter",
    title: "Cozy Winter Date Ideas to Keep the Romance Warm",
    excerpt: "Embrace the cold season with these heartwarming winter date ideas. From hot chocolate tastings to ice skating, winter can be the most romantic season.",
    date: "2024-12-20",
    readTime: "5 min read",
    category: "Seasonal",
    image: "/blog/winter-dates.jpg",
  },
  {
    id: "first-date-tips",
    title: "First Date Success: Tips and Activity Ideas",
    excerpt: "Make a great first impression with these expert tips and creative first date ideas that take the pressure off and let personalities shine.",
    date: "2024-12-15",
    readTime: "6 min read",
    category: "Tips",
    image: "/blog/first-date.jpg",
  },
];

export default function Blog() {
  const [, setLocation] = useLocation();

  const schema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "name": "Lovebirds Blog - Date Night Ideas & Tips",
    "description": "Expert advice, creative ideas, and inspiration for planning the perfect date night. From romantic dinners to adventurous activities.",
    "url": typeof window !== "undefined" ? window.location.href : "",
    "blogPost": blogPosts.map(post => ({
      "@type": "BlogPosting",
      "headline": post.title,
      "description": post.excerpt,
      "datePublished": post.date,
      "url": `${typeof window !== "undefined" ? window.location.origin : ""}/blog/${post.id}`,
    })),
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Date Night Ideas Blog - Tips & Inspiration"
        description="Expert advice, creative ideas, and inspiration for planning the perfect date night. From romantic dinners to adventurous activities, discover what makes a great date."
        schema={schema}
      />

      {/* Header */}
      <header className="border-b border-border bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLocation("/")}
                data-testid="button-back-home"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div className="flex items-center gap-2">
                <img src={logoUrl} alt="Lovebirds" className="w-10 h-10" />
                <span className="font-serif text-xl font-semibold">Lovebirds</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary/5 via-background to-accent/5 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-3xl">
            <h1 className="font-serif text-4xl md:text-5xl font-semibold mb-6">
              Date Night Ideas & Tips
            </h1>
            <p className="text-lg text-muted-foreground">
              Expert advice, creative ideas, and inspiration for planning unforgettable dates with your loved one. Discover what makes a great date night.
            </p>
          </div>
        </div>
      </div>

      {/* Blog Posts Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogPosts.map((post) => (
            <Card 
              key={post.id} 
              className="overflow-hidden hover-elevate active-elevate-2 cursor-pointer"
              onClick={() => setLocation(`/blog/${post.id}`)}
              data-testid={`blog-post-${post.id}`}
            >
              <div className="h-48 bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                <span className="text-sm text-muted-foreground">Image coming soon</span>
              </div>
              <div className="p-6">
                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(post.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {post.readTime}
                  </span>
                </div>
                <h2 className="font-serif text-xl font-semibold mb-2 line-clamp-2">
                  {post.title}
                </h2>
                <p className="text-muted-foreground line-clamp-3 mb-4">
                  {post.excerpt}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-primary">{post.category}</span>
                  <Button variant="ghost" size="sm" className="gap-1">
                    Read More
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
          <h2 className="font-serif text-3xl md:text-4xl font-semibold mb-4">
            Ready to plan your perfect date?
          </h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Browse our curated collection of date night activities and start creating unforgettable memories today.
          </p>
          <Button
            onClick={() => setLocation("/")}
            size="lg"
            data-testid="button-browse-activities"
          >
            Browse Date Ideas
          </Button>
        </div>
      </div>
    </div>
  );
}
