import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Sparkles, Lock, Unlock, Clock, Calendar, DollarSign, Heart, Trash2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { format, formatDistanceToNow, isPast } from "date-fns";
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
import type { MysteryDate } from "@shared/schema";

interface MysteryDateWithItinerary extends MysteryDate {
  itinerary?: {
    id: string;
    title: string;
    description: string | null;
    stops?: Array<{
      id: string;
      sortOrder: number;
      activity: {
        id: string;
        title: string;
        description: string | null;
        location: string | null;
        imageUrl: string | null;
      };
    }>;
  };
}

const createMysteryDateSchema = z.object({
  priceRange: z.string().min(1, "Please select a budget range"),
  vibe: z.string().min(1, "Please select a vibe"),
  revealDate: z.string().min(1, "Please select a reveal date and time"),
});

type CreateMysteryDateForm = z.infer<typeof createMysteryDateSchema>;

export default function MysteryDatesPage() {
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const form = useForm<CreateMysteryDateForm>({
    resolver: zodResolver(createMysteryDateSchema),
    defaultValues: {
      priceRange: "$50",
      vibe: "romantic",
      revealDate: "",
    },
  });

  const { data: user } = useQuery({
    queryKey: ['/api/auth/user'],
  });

  const { data: mysteryDates = [], isLoading } = useQuery<MysteryDateWithItinerary[]>({
    queryKey: ['/api/mystery-dates'],
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: async (data: CreateMysteryDateForm) => {
      const [datePart, timePart] = data.revealDate.split('T');
      const [year, month, day] = datePart.split('-').map(Number);
      const [hours, minutes] = timePart.split(':').map(Number);
      const localDate = new Date(year, month - 1, day, hours, minutes);
      
      const response = await apiRequest('POST', '/api/mystery-dates', {
        priceRange: data.priceRange,
        vibe: data.vibe,
        revealDate: localDate.toISOString(),
      });

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/mystery-dates'] });
      setIsCreateOpen(false);
      form.reset();
      toast({
        title: "Mystery Date Created!",
        description: "Your AI-powered surprise date is being prepared. Check back when it's revealed!",
      });
    },
    onError: (error: any) => {
      let title = "Creation Failed";
      let description = error.message || "Failed to create mystery date";
      
      if (error.message?.includes("Premium")) {
        title = "Premium Required";
        description = "Mystery dates are a premium feature. Upgrade to unlock AI-powered date planning!";
      }
      
      toast({
        title,
        description,
        variant: "destructive",
      });
    },
  });

  const revealMutation = useMutation({
    mutationFn: async (mysteryDateId: string) => {
      const response = await apiRequest('POST', `/api/mystery-dates/${mysteryDateId}/reveal`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/mystery-dates'] });
      toast({
        title: "Mystery Revealed!",
        description: "Your surprise date is now unlocked. Time to see what's planned!",
      });
    },
    onError: (error: any) => {
      let title = "Reveal Failed";
      let description = error.message || "Failed to reveal mystery date";
      
      if (error.message?.includes("Not enough suitable activities") || 
          error.message?.includes("at least 3 activities")) {
        title = "Not Enough Activities Available";
        description = "We couldn't find enough activities matching your preferences. Try adjusting your budget or choosing a different vibe to see more options.";
      } else if (error.message?.includes("Premium")) {
        title = "Premium Required";
        description = "Mystery dates are a premium feature. Upgrade to unlock AI-powered date planning!";
      }
      
      toast({
        title,
        description,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (mysteryDateId: string) => {
      const response = await apiRequest('DELETE', `/api/mystery-dates/${mysteryDateId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/mystery-dates'] });
      toast({
        title: "Mystery Date Deleted",
        description: "The mystery date has been removed.",
      });
    },
    onError: (error: any) => {
      let title = "Delete Failed";
      let description = error.message || "Failed to delete mystery date";
      
      if (error.message?.includes("Not authorized") || error.message?.includes("permission")) {
        title = "Permission Denied";
        description = "You don't have permission to delete this mystery date.";
      } else if (error.message?.includes("not found")) {
        title = "Not Found";
        description = "This mystery date no longer exists.";
      }
      
      toast({
        title,
        description,
        variant: "destructive",
      });
    },
  });

  const handleCreate = (data: CreateMysteryDateForm) => {
    createMutation.mutate(data);
  };

  const handleReveal = (mysteryDateId: string) => {
    revealMutation.mutate(mysteryDateId);
  };

  const handleDelete = (mysteryDateId: string) => {
    if (window.confirm("Are you sure you want to delete this mystery date?")) {
      deleteMutation.mutate(mysteryDateId);
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      mysteryDates.forEach((mysteryDate) => {
        if (!mysteryDate.isRevealed && new Date(mysteryDate.revealDate) <= now) {
          queryClient.invalidateQueries({ queryKey: ['/api/mystery-dates'] });
        }
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [mysteryDates]);

  const CountdownTimer = ({ revealDate }: { revealDate: string }) => {
    const [timeLeft, setTimeLeft] = useState("");

    useEffect(() => {
      const updateCountdown = () => {
        const distance = formatDistanceToNow(new Date(revealDate), { addSuffix: true });
        setTimeLeft(distance);
      };

      updateCountdown();
      const interval = setInterval(updateCountdown, 1000);
      return () => clearInterval(interval);
    }, [revealDate]);

    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="w-4 h-4" />
        <span data-testid="text-countdown">Reveals {timeLeft}</span>
      </div>
    );
  };

  if (!user) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <Card className="max-w-md mx-auto mt-20" data-testid="card-login-required">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <Sparkles className="h-8 w-8 text-primary" />
              <CardTitle>Mystery Dates</CardTitle>
            </div>
            <CardDescription>
              AI-powered surprise date experiences
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              Sign in to create personalized mystery dates powered by AI.
            </p>
            <Button 
              onClick={() => window.location.href = '/api/login'}
              className="w-full"
              data-testid="button-login-mystery-dates"
            >
              Sign In to Continue
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Sparkles className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Mystery Dates</h1>
            <p className="text-muted-foreground">AI-powered surprise date experiences</p>
          </div>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-mystery-date">
              <Plus className="h-4 w-4 mr-2" />
              Create Mystery Date
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="dialog-create-mystery-date">
            <DialogHeader>
              <DialogTitle>Create Mystery Date</DialogTitle>
              <DialogDescription>
                Let our AI plan a surprise date for you. Set your preferences and choose when to reveal it!
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="priceRange"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Budget Range</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-price-range">
                            <SelectValue placeholder="Select budget" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="$20" data-testid="option-price-20">$20 or less</SelectItem>
                          <SelectItem value="$50" data-testid="option-price-50">$50 or less</SelectItem>
                          <SelectItem value="$100" data-testid="option-price-100">$100 or less</SelectItem>
                          <SelectItem value="$100+" data-testid="option-price-100plus">$100+</SelectItem>
                        </SelectContent>
                      </Select>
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
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-vibe">
                            <SelectValue placeholder="Select vibe" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="romantic" data-testid="option-vibe-romantic">Romantic & Intimate</SelectItem>
                          <SelectItem value="adventurous" data-testid="option-vibe-adventurous">Adventurous & Active</SelectItem>
                          <SelectItem value="relaxing" data-testid="option-vibe-relaxing">Relaxing & Calm</SelectItem>
                          <SelectItem value="fun" data-testid="option-vibe-fun">Fun & Playful</SelectItem>
                          <SelectItem value="cultural" data-testid="option-vibe-cultural">Cultural & Artsy</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="revealDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reveal Date & Time</FormLabel>
                      <FormControl>
                        <input
                          type="datetime-local"
                          {...field}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          data-testid="input-reveal-date"
                        />
                      </FormControl>
                      <FormDescription>
                        Choose when you want the mystery to be revealed
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <DialogFooter>
                  <Button 
                    type="submit"
                    disabled={createMutation.isPending}
                    data-testid="button-submit-mystery-date"
                  >
                    {createMutation.isPending ? "Creating..." : "Create Mystery Date"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {mysteryDates.length === 0 ? (
        <Card data-testid="card-empty-mystery-dates">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Sparkles className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No mystery dates yet</h3>
            <p className="text-muted-foreground text-center mb-6">
              Let AI plan a surprise date experience for you and your partner
            </p>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-first-mystery-date">
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Mystery Date
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {mysteryDates.map((mysteryDate: MysteryDateWithItinerary) => {
            const isRevealed = mysteryDate.isRevealed || isPast(new Date(mysteryDate.revealDate));
            
            return (
              <Card 
                key={mysteryDate.id} 
                className={`${!isRevealed ? 'border-primary/20' : ''} hover-elevate`}
                data-testid={`card-mystery-date-${mysteryDate.id}`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {isRevealed ? (
                          <Unlock className="w-5 h-5 text-green-500" data-testid={`icon-unlocked-${mysteryDate.id}`} />
                        ) : (
                          <Lock className="w-5 h-5 text-primary" data-testid={`icon-locked-${mysteryDate.id}`} />
                        )}
                        <CardTitle className="text-lg" data-testid={`text-card-title-${mysteryDate.id}`}>
                          {isRevealed ? "Mystery Revealed!" : "Locked Mystery Date"}
                        </CardTitle>
                      </div>
                      {isRevealed && mysteryDate.itinerary && (
                        <CardDescription data-testid={`text-mystery-title-${mysteryDate.id}`}>
                          {mysteryDate.itinerary.title}
                        </CardDescription>
                      )}
                    </div>
                    <Badge variant={isRevealed ? "default" : "secondary"} data-testid={`badge-mystery-status-${mysteryDate.id}`}>
                      {isRevealed ? "Revealed" : "Locked"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <DollarSign className="w-4 h-4" />
                    <span data-testid={`text-budget-${mysteryDate.id}`}>Budget: {mysteryDate.priceRange}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <span data-testid={`text-date-${mysteryDate.id}`}>
                      {isRevealed
                        ? `Revealed ${format(new Date(mysteryDate.revealedAt || mysteryDate.revealDate), "MMM d, yyyy")}`
                        : format(new Date(mysteryDate.revealDate), "MMM d, yyyy 'at' h:mm a")
                      }
                    </span>
                  </div>

                  {!isRevealed && <CountdownTimer revealDate={mysteryDate.revealDate} />}

                  {isRevealed && mysteryDate.itinerary?.description && (
                    <p className="text-sm text-muted-foreground pt-2 border-t" data-testid={`text-mystery-description-${mysteryDate.id}`}>
                      {mysteryDate.itinerary.description}
                    </p>
                  )}

                  {!isRevealed && isPast(new Date(mysteryDate.revealDate)) && (
                    <Button
                      onClick={() => handleReveal(mysteryDate.id)}
                      disabled={revealMutation.isPending}
                      className="w-full"
                      data-testid={`button-reveal-${mysteryDate.id}`}
                    >
                      <Unlock className="w-4 h-4 mr-2" />
                      {revealMutation.isPending ? "Revealing..." : "Reveal Now"}
                    </Button>
                  )}

                  {isRevealed && mysteryDate.itinerary && (
                    <Button
                      onClick={() => window.location.href = `/itineraries/${mysteryDate.itineraryId}`}
                      variant="default"
                      className="w-full"
                      data-testid={`button-view-itinerary-${mysteryDate.id}`}
                    >
                      <Heart className="w-4 h-4 mr-2" />
                      View Full Date Plan
                    </Button>
                  )}

                  <Button
                    onClick={() => handleDelete(mysteryDate.id)}
                    disabled={deleteMutation.isPending}
                    variant="ghost"
                    size="sm"
                    className="w-full text-destructive hover:text-destructive"
                    data-testid={`button-delete-${mysteryDate.id}`}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    {deleteMutation.isPending ? "Deleting..." : "Delete Mystery Date"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
