import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, RefreshCw, Heart, MapPin, DollarSign, Clock } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import type { Activity } from "@shared/schema";

interface SurpriseDateResult {
  title: string;
  description: string;
  activities: Array<{
    activityId: string;
    reason: string;
    activity: Activity;
  }>;
}

const generateDateSchema = z.object({
  priceRange: z.string().min(1, "Please select a budget range"),
  vibe: z.string().min(1, "Please select a vibe"),
  location: z.string().optional(),
});

type GenerateDateForm = z.infer<typeof generateDateSchema>;

export default function SurpriseDatePage() {
  const { toast } = useToast();
  const [datePlan, setDatePlan] = useState<SurpriseDateResult | null>(null);

  const form = useForm<GenerateDateForm>({
    resolver: zodResolver(generateDateSchema),
    defaultValues: {
      priceRange: "$50 or less",
      vibe: "romantic",
      location: "",
    },
  });

  const generateMutation = useMutation({
    mutationFn: async (data: GenerateDateForm) => {
      const response = await apiRequest('POST', '/api/surprise-date/generate', {
        priceRange: data.priceRange,
        vibe: data.vibe,
        location: data.location || undefined,
      });

      return response.json() as Promise<SurpriseDateResult>;
    },
    onSuccess: (data) => {
      setDatePlan(data);
      toast({
        title: "Date Plan Generated!",
        description: "Your surprise date is ready. Scroll down to see the details!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate date plan. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleGenerate = (data: GenerateDateForm) => {
    generateMutation.mutate(data);
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Sparkles className="w-8 h-8 text-primary" />
          <h1 className="font-serif text-4xl font-bold">Surprise Date Generator</h1>
        </div>
        <p className="text-muted-foreground">
          Let AI create the perfect date experience just for you
        </p>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-primary" />
            Your Perfect Date Preferences
          </CardTitle>
          <CardDescription>
            Tell us what you're looking for and we'll create a magical date plan
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleGenerate)} className="space-y-6">
              <FormField
                control={form.control}
                name="priceRange"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Budget Range</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-price-range">
                          <SelectValue placeholder="Select budget" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="$20 or less">$20 or less</SelectItem>
                        <SelectItem value="$50 or less">$50 or less</SelectItem>
                        <SelectItem value="$100 or less">$100 or less</SelectItem>
                        <SelectItem value="$100+">$100+</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      How much would you like to spend on this date?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vibe"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date Vibe</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-vibe">
                          <SelectValue placeholder="Select vibe" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="romantic">Romantic</SelectItem>
                        <SelectItem value="adventurous">Adventurous</SelectItem>
                        <SelectItem value="relaxed">Relaxed</SelectItem>
                        <SelectItem value="cultural">Cultural</SelectItem>
                        <SelectItem value="fun">Fun & Playful</SelectItem>
                        <SelectItem value="elegant">Elegant</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      What kind of experience are you looking for?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="e.g., Downtown, Beach area, etc."
                        data-testid="input-location"
                      />
                    </FormControl>
                    <FormDescription>
                      Prefer activities in a specific area?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full" 
                disabled={generateMutation.isPending}
                data-testid="button-generate-date"
              >
                {generateMutation.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Creating Your Perfect Date...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Surprise Date
                  </>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {datePlan && (
        <div className="space-y-6">
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl">{datePlan.title}</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => form.handleSubmit(handleGenerate)()}
                  disabled={generateMutation.isPending}
                  data-testid="button-regenerate"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Regenerate
                </Button>
              </div>
              <CardDescription className="text-base">
                {datePlan.description}
              </CardDescription>
            </CardHeader>
          </Card>

          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold">Your Date Activities</h2>
            {datePlan.activities.map((item, index) => (
              <Card key={item.activityId} data-testid={`activity-card-${index}`}>
                <CardContent className="p-6">
                  <div className="flex gap-4">
                    <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-xl font-semibold text-primary">{index + 1}</span>
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div>
                          <h3 className="font-serif text-xl font-semibold mb-1">
                            {item.activity.title}
                          </h3>
                          <p className="text-sm text-muted-foreground italic">
                            {item.reason}
                          </p>
                        </div>
                        {item.activity.imageUrl && (
                          <img
                            src={item.activity.imageUrl}
                            alt={item.activity.title}
                            className="w-24 h-24 rounded-lg object-cover"
                          />
                        )}
                      </div>

                      <p className="text-sm mb-4 line-clamp-2">
                        {item.activity.description}
                      </p>

                      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                        {item.activity.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>{item.activity.location}</span>
                          </div>
                        )}
                        {item.activity.priceRange && (
                          <div className="flex items-center gap-1">
                            <DollarSign className="w-4 h-4" />
                            <span>{item.activity.priceRange}</span>
                          </div>
                        )}
                        {item.activity.duration && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>{item.activity.duration}</span>
                          </div>
                        )}
                      </div>

                      {item.activity.isPaid && (
                        <div className="mt-3">
                          <Badge variant="secondary">Premium Activity</Badge>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="text-center text-sm text-muted-foreground mt-8">
            <p>
              Not quite right? Adjust your preferences and generate a new plan!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
