import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Gift as GiftIcon, ShoppingBag, Sparkles } from "lucide-react";
import type { Gift } from "@shared/schema";

export default function Gifts() {
  const { data: gifts = [], isLoading } = useQuery<Gift[]>({
    queryKey: ['/api/gifts'],
  });

  const categories = Array.from(new Set(gifts.map(g => g.category)));
  const featuredGifts = gifts.filter(g => g.featured);
  const regularGifts = gifts.filter(g => !g.featured);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Loading gifts...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="container mx-auto px-4 py-12 max-w-7xl">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 mb-4">
            <GiftIcon className="w-8 h-8 text-primary" />
            <h1 className="text-4xl font-bold">Romantic Gifts</h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Would you like to enhance your date night with a special gift? Check out our curated selection of romantic gifts or explore our affiliate partners for more options.
          </p>
        </div>

        {featuredGifts.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-2xl font-semibold">Featured Gifts</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredGifts.map((gift) => (
                <GiftCard key={gift.id} gift={gift} featured />
              ))}
            </div>
          </div>
        )}

        {categories.map((category) => {
          const categoryGifts = regularGifts.filter(g => g.category === category);
          if (categoryGifts.length === 0) return null;

          return (
            <div key={category} className="mb-12">
              <h2 className="text-2xl font-semibold mb-6">{category}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categoryGifts.map((gift) => (
                  <GiftCard key={gift.id} gift={gift} />
                ))}
              </div>
            </div>
          );
        })}

        {gifts.length === 0 && (
          <Card className="text-center p-12">
            <CardContent>
              <GiftIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Gifts Available Yet</h3>
              <p className="text-muted-foreground">Check back soon for our curated collection of romantic gifts</p>
            </CardContent>
          </Card>
        )}

        <div className="mt-16 p-8 bg-card rounded-lg border">
          <div className="flex items-start gap-4">
            <ShoppingBag className="w-6 h-6 text-primary mt-1" />
            <div>
              <h3 className="text-lg font-semibold mb-2">Explore More Gift Options</h3>
              <p className="text-muted-foreground mb-4">
                Looking for something specific? Browse our affiliate partners for an extensive selection of romantic gifts, from personalized items to luxury experiences.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button variant="outline" asChild>
                  <a href="https://www.amazon.com/s?k=romantic+gifts" target="_blank" rel="noopener noreferrer" data-testid="link-amazon-gifts">
                    Amazon Gifts <ExternalLink className="w-4 h-4 ml-2" />
                  </a>
                </Button>
                <Button variant="outline" asChild>
                  <a href="https://www.etsy.com/search?q=romantic+gifts" target="_blank" rel="noopener noreferrer" data-testid="link-etsy-gifts">
                    Etsy Handmade <ExternalLink className="w-4 h-4 ml-2" />
                  </a>
                </Button>
                <Button variant="outline" asChild>
                  <a href="https://www.uncommongoods.com/gifts/for-her" target="_blank" rel="noopener noreferrer" data-testid="link-uncommon-gifts">
                    Uncommon Goods <ExternalLink className="w-4 h-4 ml-2" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function GiftCard({ gift, featured = false }: { gift: Gift; featured?: boolean }) {
  return (
    <Card className={featured ? "border-primary" : ""} data-testid={`card-gift-${gift.id}`}>
      {gift.imageUrl && (
        <div className="aspect-square overflow-hidden rounded-t-lg">
          <img
            src={gift.imageUrl}
            alt={gift.name}
            className="w-full h-full object-cover hover:scale-105 transition-transform"
          />
        </div>
      )}
      <CardHeader>
        <div className="flex justify-between items-start">
          <CardTitle className="text-xl">{gift.name}</CardTitle>
          {featured && <Badge variant="default">Featured</Badge>}
        </div>
        <CardDescription>{gift.category}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">{gift.description}</p>
        {gift.price != null && gift.price > 0 && (
          <p className="text-2xl font-bold text-primary">${(gift.price / 100).toFixed(2)}</p>
        )}
      </CardContent>
      <CardFooter>
        {gift.affiliateLink ? (
          <Button asChild className="w-full" data-testid={`button-buy-gift-${gift.id}`}>
            <a href={gift.affiliateLink} target="_blank" rel="noopener noreferrer">
              Shop Now <ExternalLink className="w-4 h-4 ml-2" />
            </a>
          </Button>
        ) : (
          <Button className="w-full" disabled>
            Coming Soon
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
