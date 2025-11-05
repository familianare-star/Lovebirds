import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Trophy, Target, Plus, TrendingUp, Calendar, CheckCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";

const goalSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  type: z.enum(['revenue', 'bookings', 'customers', 'reviews']),
  targetValue: z.coerce.number().min(1),
  deadline: z.string(),
});

type GoalFormData = z.infer<typeof goalSchema>;

interface Milestone {
  id: string;
  name: string;
  description: string;
  requirement: string;
  rewardDescription?: string;
  isAchieved: boolean;
  achievedAt?: string;
}

interface Goal {
  id: string;
  title: string;
  description?: string;
  type: string;
  targetValue: number;
  currentValue: number;
  deadline: string;
  isCompleted: boolean;
}

function MilestoneCard({ milestone }: { milestone: Milestone }) {
  return (
    <Card className={milestone.isAchieved ? 'border-green-500 bg-green-50 dark:bg-green-950/20' : ''} data-testid={`card-milestone-${milestone.id}`}>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              {milestone.isAchieved ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <Trophy className="h-5 w-5 text-muted-foreground" />
              )}
              <CardTitle className="text-base">{milestone.name}</CardTitle>
            </div>
            <CardDescription className="mt-1">{milestone.description}</CardDescription>
          </div>
          {milestone.isAchieved && (
            <Badge variant="default" className="bg-green-500">Achieved</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="text-sm">
          <span className="font-medium">Requirement:</span> {milestone.requirement}
        </div>
        {milestone.rewardDescription && (
          <div className="text-sm text-muted-foreground">
            <span className="font-medium">Reward:</span> {milestone.rewardDescription}
          </div>
        )}
        {milestone.achievedAt && (
          <div className="text-xs text-muted-foreground">
            Achieved on {format(new Date(milestone.achievedAt), 'MMM dd, yyyy')}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function GoalCard({ goal }: { goal: Goal }) {
  const progress = goal.targetValue > 0 ? (goal.currentValue / goal.targetValue) * 100 : 0;
  const daysLeft = Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'revenue': return '$';
      case 'bookings': return '#';
      case 'customers': return 'Users';
      case 'reviews': return 'Stars';
      default: return '#';
    }
  };

  return (
    <Card className={goal.isCompleted ? 'border-green-500' : ''} data-testid={`card-goal-${goal.id}`}>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">{goal.title}</CardTitle>
            </div>
            {goal.description && (
              <CardDescription className="mt-1">{goal.description}</CardDescription>
            )}
          </div>
          {goal.isCompleted && (
            <Badge variant="default" className="bg-green-500">Completed</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-medium">{progress.toFixed(1)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
          <div className="flex items-center justify-between text-sm">
            <span>
              {goal.currentValue.toLocaleString()} / {goal.targetValue.toLocaleString()}
            </span>
            <Badge variant="secondary">{goal.type}</Badge>
          </div>
        </div>
        
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>
            {daysLeft > 0 ? `${daysLeft} days left` : 'Deadline passed'}
          </span>
          <span>•</span>
          <span>{format(new Date(goal.deadline), 'MMM dd, yyyy')}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function GoalForm({ onSuccess }: { onSuccess: () => void }) {
  const { toast } = useToast();
  
  const form = useForm<GoalFormData>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: '',
      description: '',
      type: 'revenue',
      targetValue: 1000,
      deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    }
  });

  const createMutation = useMutation({
    mutationFn: async (data: GoalFormData) => {
      return apiRequest('POST', '/api/partner/goals', {
        ...data,
        deadline: new Date(data.deadline),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/partner/goals'] });
      toast({
        title: "Goal created",
        description: "Your goal has been created successfully.",
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create goal",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: GoalFormData) => {
    createMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Goal Title</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Reach 100 bookings this quarter" {...field} data-testid="input-goal-title" />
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
              <FormLabel>Description (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="Add more details about your goal" {...field} data-testid="input-goal-description" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Goal Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger data-testid="select-goal-type">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="revenue">Revenue</SelectItem>
                  <SelectItem value="bookings">Bookings</SelectItem>
                  <SelectItem value="customers">Customers</SelectItem>
                  <SelectItem value="reviews">Reviews</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="targetValue"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Target Value</FormLabel>
              <FormControl>
                <Input type="number" min="1" {...field} data-testid="input-target-value" />
              </FormControl>
              <FormDescription>The target you want to achieve</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="deadline"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Deadline</FormLabel>
              <FormControl>
                <Input type="date" {...field} data-testid="input-deadline" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-goal">
            {createMutation.isPending ? "Creating..." : "Create Goal"}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

export default function PartnerMilestones() {
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: milestones, isLoading: milestonesLoading } = useQuery<Milestone[]>({
    queryKey: ['/api/partner/milestones'],
  });

  const { data: achievedMilestones, isLoading: achievedLoading } = useQuery<Milestone[]>({
    queryKey: ['/api/partner/milestones/achieved'],
  });

  const { data: goals, isLoading: goalsLoading } = useQuery<Goal[]>({
    queryKey: ['/api/partner/goals'],
  });

  const { data: activeGoals, isLoading: activeGoalsLoading } = useQuery<Goal[]>({
    queryKey: ['/api/partner/goals/active'],
  });

  const achievedCount = achievedMilestones?.length || 0;
  const totalMilestones = milestones?.length || 0;
  const activeGoalsCount = activeGoals?.length || 0;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Milestones & Goals</h1>
          <p className="text-muted-foreground">Track your achievements and set business objectives</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Achievements</CardTitle>
            <Trophy className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-achievements">{achievedCount} / {totalMilestones}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Milestones unlocked
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Goals</CardTitle>
            <Target className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-active-goals">{activeGoalsCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              In progress
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-success-rate">
              {totalMilestones > 0 ? ((achievedCount / totalMilestones) * 100).toFixed(0) : 0}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Completion rate
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Your Goals</h2>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-goal">
                <Plus className="mr-2 h-4 w-4" />
                Create Goal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Goal</DialogTitle>
                <DialogDescription>
                  Set a measurable target for your business growth
                </DialogDescription>
              </DialogHeader>
              <GoalForm onSuccess={() => setDialogOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>

        {goalsLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[...Array(2)].map((_, i) => (
              <Skeleton key={i} className="h-[200px]" />
            ))}
          </div>
        ) : goals && goals.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {goals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} />
            ))}
          </div>
        ) : (
          <Card className="p-12">
            <div className="text-center space-y-4">
              <Target className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="text-xl font-semibold">No goals yet</h3>
              <p className="text-muted-foreground">Create your first goal to track your business progress</p>
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Your First Goal
              </Button>
            </div>
          </Card>
        )}

        <div>
          <h2 className="text-xl font-semibold mb-4">Milestones</h2>
          {milestonesLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-[150px]" />
              ))}
            </div>
          ) : milestones && milestones.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {milestones.map((milestone) => (
                <MilestoneCard key={milestone.id} milestone={milestone} />
              ))}
            </div>
          ) : (
            <Card className="p-12">
              <div className="text-center space-y-4">
                <Trophy className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="text-xl font-semibold">No milestones available</h3>
                <p className="text-muted-foreground">Milestones will appear as you grow your business</p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
