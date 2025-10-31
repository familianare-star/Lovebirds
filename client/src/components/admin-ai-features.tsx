import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Wand2, Shield } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

interface AIInsightsProps {
  className?: string;
}

export function AIInsights({ className }: AIInsightsProps) {
  const [insights, setInsights] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const generateInsights = async () => {
    setIsLoading(true);
    try {
      const response = await apiRequest('POST', '/api/admin/ai/insights', {});
      const data = await response.json();
      setInsights(data.insights || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate AI insights",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          AI Business Insights
        </CardTitle>
        <Button
          onClick={generateInsights}
          disabled={isLoading}
          size="sm"
          data-testid="button-generate-insights"
        >
          {isLoading ? "Generating..." : "Generate Insights"}
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : insights.length > 0 ? (
          <div className="space-y-3">
            {insights.map((insight, idx) => (
              <div
                key={idx}
                className="p-3 bg-muted rounded-md"
                data-testid={`insight-${idx}`}
              >
                <p className="text-sm">{insight}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            Click Generate Insights to get AI-powered business recommendations
          </p>
        )}
      </CardContent>
    </Card>
  );
}

interface ContentModeratorProps {
  content: string;
  onModerate?: (result: { isAppropriate: boolean; reason?: string; suggestions?: string }) => void;
}

export function ContentModerator({ content, onModerate }: ContentModeratorProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ isAppropriate: boolean; reason?: string; suggestions?: string } | null>(null);
  const [error, setError] = useState(false);
  const { toast } = useToast();

  const moderate = async () => {
    setIsLoading(true);
    setError(false);
    setResult(null);
    try {
      const response = await apiRequest('POST', '/api/admin/ai/moderate', { content });
      const data = await response.json();
      setResult(data);
      if (onModerate) {
        onModerate(data);
      }
    } catch (error: any) {
      setError(true);
      const errorMessage = error?.message || "AI moderation service unavailable";
      toast({
        title: "Moderation Failed",
        description: errorMessage.includes('503') 
          ? "AI moderation service is unavailable. Please manually review this content."
          : "Failed to moderate content. Please manually review this content.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <Button
        onClick={moderate}
        disabled={isLoading}
        size="sm"
        variant="outline"
        data-testid="button-moderate-content"
      >
        <Shield className="w-4 h-4 mr-2" />
        {isLoading ? "Checking..." : "AI Check"}
      </Button>
      {error && (
        <div className="text-sm">
          <Badge variant="destructive" data-testid="badge-moderation-error">
            ⚠ Manual Review Required
          </Badge>
          <p className="text-muted-foreground mt-1 text-xs">
            AI check failed. Review this suggestion manually.
          </p>
        </div>
      )}
      {result && !error && (
        <div className="text-sm">
          <Badge variant={result.isAppropriate ? "default" : "destructive"} data-testid="badge-moderation-result">
            {result.isAppropriate ? "✓ Appropriate" : "✗ Flagged"}
          </Badge>
          {result.reason && (
            <p className="text-muted-foreground mt-1">{result.reason}</p>
          )}
          {result.suggestions && (
            <p className="text-muted-foreground mt-1 italic">💡 {result.suggestions}</p>
          )}
        </div>
      )}
    </div>
  );
}

interface DescriptionEnhancerProps {
  title: string;
  description: string;
  onEnhanced?: (enhanced: string) => void;
}

export function DescriptionEnhancer({ title, description, onEnhanced }: DescriptionEnhancerProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const enhance = async () => {
    setIsLoading(true);
    try {
      const response = await apiRequest('POST', '/api/admin/ai/enhance-description', { title, description });
      const data = await response.json();
      if (onEnhanced) {
        onEnhanced(data.enhanced);
      }
      toast({
        title: "Success",
        description: "Description enhanced with AI",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to enhance description",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      onClick={enhance}
      disabled={isLoading || !title || !description}
      size="sm"
      variant="outline"
      type="button"
      data-testid="button-enhance-description"
    >
      <Wand2 className="w-4 h-4 mr-2" />
      {isLoading ? "Enhancing..." : "AI Enhance"}
    </Button>
  );
}
