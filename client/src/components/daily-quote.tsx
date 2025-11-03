import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function DailyQuote() {
  const { data: quote, isLoading } = useQuery<{ quote: string }>({
    queryKey: ['/api/daily-quote'],
    staleTime: 1000 * 60 * 60 * 24, // Cache for 24 hours
  });

  if (isLoading) {
    return (
      <Card className="mb-6 p-4 sm:p-6 bg-gradient-to-br from-pink-50/50 to-purple-50/50 dark:from-pink-950/20 dark:to-purple-950/20 border-pink-200/50 dark:border-pink-800/50">
        <div className="flex items-start gap-3">
          <Heart className="w-5 h-5 text-pink-500 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>
      </Card>
    );
  }

  if (!quote) return null;

  return (
    <Card className="mb-6 p-4 sm:p-6 bg-gradient-to-br from-pink-50/50 to-purple-50/50 dark:from-pink-950/20 dark:to-purple-950/20 border-pink-200/50 dark:border-pink-800/50">
      <div className="flex items-start gap-3">
        <Heart className="w-5 h-5 text-pink-500 flex-shrink-0 mt-1" />
        <div className="flex-1">
          <p className="text-sm sm:text-base italic text-foreground/90 leading-relaxed">
            "{quote.quote}"
          </p>
        </div>
      </div>
    </Card>
  );
}
