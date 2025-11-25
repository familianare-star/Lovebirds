import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CATEGORIES } from '@/data/categories';
import { Link } from 'wouter';

export const LandingPage = () => {
  return (
    <div className="space-y-12">
      <section className="grid gap-6 rounded-3xl bg-romance-gradient p-8 shadow-glow md:grid-cols-2">
        <div className="space-y-4">
          <Badge className="w-fit bg-white text-rose-500">Premium matchmaking • GPT-4o-mini</Badge>
          <h1 className="font-heading text-5xl text-brand-dark">
            Date nights crafted for modern romantics
          </h1>
          <p className="text-brand-dark/70">
            Lovebirds helps you discover curated experiences, AI-powered mystery dates, and partner
            perks in 50+ US cities.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="primary" data-testid="cta-discover">
              <Link href="/discover">Browse activities</Link>
            </Button>
            <Button asChild variant="ghost" data-testid="cta-mystery">
              <Link href="/mystery">Mystery generator</Link>
            </Button>
          </div>
        </div>
        <div className="rounded-3xl bg-white/70 p-6 backdrop-blur">
          <p className="text-sm uppercase tracking-wide text-rose-400">Lovebirds perks</p>
          <ul className="mt-4 space-y-3 text-brand-dark">
            <li>• Premium-only activities & verified partners</li>
            <li>• Stripe-powered premium subscription & packages</li>
            <li>• Google Places ingestion + OpenStreetMap maps</li>
            <li>• Gamified streaks, points, and confetti moments</li>
          </ul>
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="font-heading text-3xl">Choose your vibe</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {CATEGORIES.map(category => (
            <Link
              key={category.slug}
              href={`/discover?category=${category.label}`}
              className="group rounded-3xl border border-rose-100 bg-white p-6 shadow-sm transition hover:-translate-y-1"
              data-testid={`category-${category.slug}`}
            >
              <category.icon className="h-6 w-6 text-rose-400" />
              <p className="mt-4 font-heading text-xl text-brand-dark">{category.label}</p>
              <p className="text-sm text-brand-dark/60">Tap to explore curated experiences.</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
