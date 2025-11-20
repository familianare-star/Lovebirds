import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Lightbulb, Check } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertSuggestionSchema } from "@shared/schema";
import type { Suggestion } from "@shared/schema";
import { SocialFooter } from "@/components/social-footer";
import { SEO } from "@/components/SEO";
import { useRecaptcha } from "@/hooks/useRecaptcha";
import { FetchPlacesPhotoButton } from "@/components/FetchPlacesPhotoButton";

export default function Suggest() {
  const { toast } = useToast();
  const { executeRecaptcha } = useRecaptcha();
  const [showSuccess, setShowSuccess] = useState(false);

  const form = useForm({
    resolver: zodResolver(insertSuggestionSchema.extend({
      userId: insertSuggestionSchema.shape.userId.optional(),
    })),
    defaultValues: {
      title: "",
      description: "",
      location: "",
      website: "",
      category: "",
      imageUrl: "",
    },
  });

  const { data: suggestions = [] } = useQuery<Suggestion[]>({
    queryKey: ['/api/suggestions'],
  });

  const submitMutation = useMutation({
    mutationFn: async (data: any) => {
      const recaptchaToken = await executeRecaptcha('submit_suggestion');
      return await apiRequest("POST", "/api/suggestions", { ...data, recaptchaToken });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/suggestions'] });
      setShowSuccess(true);
      form.reset();
      setTimeout(() => setShowSuccess(false), 3000);
      toast({
        title: "Suggestion Submitted!",
        description: "Thank you for sharing your idea with us!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit suggestion. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    submitMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="Suggest a Date Night Activity"
        description="Know a great date spot in your city? Share it with us! Help other couples discover amazing date night experiences by suggesting your favorite places and activities."
      />
      <main className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-foreground mb-2 flex items-center gap-2">
            <Lightbulb className="w-8 h-8 text-primary" />
            Suggest an Activity
          </h1>
          <p className="text-muted-foreground">
            Know a great date spot in your city? Share it with us!
          </p>
        </div>

        {/* Success Message */}
        {showSuccess && (
          <Card className="mb-6 border-primary/50 bg-primary/5">
            <CardContent className="flex items-center gap-3 py-4">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
                <Check className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-primary">Suggestion received!</p>
                <p className="text-sm text-muted-foreground">We'll review your idea soon.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Suggestion Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Share Your Idea</CardTitle>
            <CardDescription>
              Tell us about a romantic spot, fun activity, or unique experience you think couples would love
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Activity Name *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Sunset Picnic at Central Park"
                          {...field}
                          data-testid="input-suggestion-title"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description *</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe what makes this activity special..."
                          className="min-h-32"
                          {...field}
                          data-testid="input-suggestion-description"
                        />
                      </FormControl>
                      <FormDescription>
                        What makes this a great date idea? Include any tips or details.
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
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Downtown Seattle, WA"
                          {...field}
                          value={field.value || ""}
                          data-testid="input-suggestion-location"
                        />
                      </FormControl>
                      <FormDescription>
                        City or specific location (optional)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website</FormLabel>
                      <FormControl>
                        <Input
                          type="url"
                          placeholder="https://www.example.com"
                          {...field}
                          value={field.value || ""}
                          data-testid="input-suggestion-website"
                        />
                      </FormControl>
                      <FormDescription>
                        Business website or social media page (optional)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Romantic, Adventurous, Foodie"
                          {...field}
                          value={field.value || ""}
                          data-testid="input-suggestion-category"
                        />
                      </FormControl>
                      <FormDescription>
                        What type of activity is this? (optional)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium">Photo (optional)</label>
                    {form.watch("title") && form.watch("location") && !form.watch("imageUrl") && (
                      <FetchPlacesPhotoButton
                        businessName={form.watch("title")}
                        address={form.watch("location")}
                        onPhotoSelected={(photoUrl) => {
                          form.setValue("imageUrl", photoUrl);
                          toast({
                            title: "Photo Added!",
                            description: "Real business photo fetched successfully",
                          });
                        }}
                        size="sm"
                        variant="outline"
                        usePublicEndpoint={true}
                        data-testid="button-fetch-google-photo"
                      />
                    )}
                  </div>
                  {form.watch("imageUrl") && (
                    <div className="relative">
                      <img
                        src={form.watch("imageUrl")}
                        alt="Activity preview"
                        className="w-full h-48 object-cover rounded-md"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => form.setValue("imageUrl", "")}
                        className="absolute top-2 right-2"
                        data-testid="button-remove-photo"
                      >
                        Remove
                      </Button>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Add a photo of the business or location to help us identify it
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={submitMutation.isPending}
                  data-testid="button-submit-suggestion"
                >
                  {submitMutation.isPending ? "Submitting..." : "Submit Suggestion"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Your Previous Suggestions */}
        {suggestions.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Your Suggestions</CardTitle>
              <CardDescription>
                Ideas you've shared with us
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {suggestions.map((suggestion) => (
                <div
                  key={suggestion.id}
                  className="border-l-4 border-primary/30 pl-4 py-2"
                  data-testid={`suggestion-${suggestion.id}`}
                >
                  <h3 className="font-medium">{suggestion.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{suggestion.description}</p>
                  {suggestion.location && (
                    <p className="text-sm text-muted-foreground mt-1">📍 {suggestion.location}</p>
                  )}
                  {suggestion.website && (
                    <p className="text-sm text-muted-foreground mt-1">
                      🔗 <a href={suggestion.website} target="_blank" rel="noopener noreferrer" className="hover:underline">{suggestion.website}</a>
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-2 capitalize">
                    Status: {suggestion.status}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </main>

      <SocialFooter />
    </div>
  );
}
