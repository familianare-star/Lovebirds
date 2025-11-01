import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, Flame, Star, Target, Clock, CheckCircle2, Award, Lock } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";

export default function RewardsPage() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const { data: points } = useQuery<any>({
    queryKey: ['/api/points'],
    enabled: isAuthenticated,
  });

  const { data: streak } = useQuery<any>({
    queryKey: ['/api/streaks'],
    enabled: isAuthenticated,
  });

  const { data: userBadges = [] } = useQuery<any[]>({
    queryKey: ['/api/badges/user'],
    enabled: isAuthenticated,
  });

  const { data: allBadges = [] } = useQuery<any[]>({
    queryKey: ['/api/badges'],
    enabled: isAuthenticated,
  });

  const { data: challenges = [] } = useQuery<any[]>({
    queryKey: ['/api/challenges'],
    enabled: isAuthenticated,
  });

  const { data: userChallenges = [] } = useQuery<any[]>({
    queryKey: ['/api/challenges/user'],
    enabled: isAuthenticated,
  });

  const { data: transactions = [] } = useQuery<any[]>({
    queryKey: ['/api/points/transactions'],
    enabled: isAuthenticated,
  });

  const joinChallenge = async (challengeId: string) => {
    try {
      await apiRequest('POST', `/api/challenges/${challengeId}/join`);
      queryClient.invalidateQueries({ queryKey: ['/api/challenges/user'] });
      toast({
        title: "Challenge joined!",
        description: "Start completing dates to make progress.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to join challenge",
        variant: "destructive",
      });
    }
  };

  const earnedBadgeIds = new Set(userBadges.map((ub: any) => ub.badgeId));
  const availableChallengeIds = new Set(userChallenges.map((uc: any) => uc.challengeId));

  // Show login prompt if not authenticated
  if (!authLoading && !isAuthenticated) {
    return (
      <div className="container mx-auto p-6 max-w-3xl">
        <Card className="mt-12">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-primary/10 p-4 rounded-full">
                <Lock className="h-12 w-12 text-primary" />
              </div>
            </div>
            <CardTitle className="text-2xl">Log In to View Rewards</CardTitle>
            <CardDescription className="text-base mt-2">
              Track your achievements, earn badges, and complete challenges by logging in to your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 items-center pb-8">
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Join Lovebirds to unlock the full experience: gamification, personalized recommendations, and exclusive rewards for completing dates!
            </p>
            <Link href="/">
              <Button size="lg" data-testid="button-go-home">
                Go to Home & Log In
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="flex items-center gap-3 mb-8">
        <Trophy className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Rewards</h1>
          <p className="text-muted-foreground">Track your achievements and earn rewards</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3 mb-8">
        <Card data-testid="card-points">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Points</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-points-available">{points?.availablePoints || 0}</div>
            <p className="text-xs text-muted-foreground">
              {points?.lifetimeEarned || 0} total earned
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-streak">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
            <Flame className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-streak-current">{streak?.currentStreak || 0}</div>
            <p className="text-xs text-muted-foreground">
              Best: {streak?.longestStreak || 0} weeks
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-badges">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Badges Earned</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-badges-count">{userBadges.length}</div>
            <p className="text-xs text-muted-foreground">
              {allBadges.length - userBadges.length} to unlock
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="challenges" className="space-y-6">
        <TabsList>
          <TabsTrigger value="challenges" data-testid="tab-challenges">Challenges</TabsTrigger>
          <TabsTrigger value="badges" data-testid="tab-badges">Badges</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="challenges" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Active Challenges</CardTitle>
              <CardDescription>Complete weekly challenges to earn bonus points</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {challenges.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8" data-testid="text-no-challenges">
                  No active challenges right now. Check back soon!
                </p>
              ) : (
                challenges.map((challenge: any) => {
                  const userChallenge = userChallenges.find((uc: any) => uc.challengeId === challenge.id);
                  const isJoined = availableChallengeIds.has(challenge.id);
                  const progress = userChallenge?.progress || 0;
                  const progressPercent = (progress / challenge.target) * 100;

                  return (
                    <Card key={challenge.id} data-testid={`card-challenge-${challenge.id}`}>
                      <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <CardTitle className="text-lg" data-testid={`text-challenge-title-${challenge.id}`}>{challenge.title}</CardTitle>
                              <Badge variant="outline" data-testid={`badge-challenge-points-${challenge.id}`}>
                                +{challenge.rewardPoints} pts
                              </Badge>
                            </div>
                            <CardDescription data-testid={`text-challenge-description-${challenge.id}`}>{challenge.description}</CardDescription>
                          </div>
                          {!isJoined && (
                            <Button 
                              size="sm" 
                              onClick={() => joinChallenge(challenge.id)}
                              data-testid={`button-join-challenge-${challenge.id}`}
                            >
                              Join
                            </Button>
                          )}
                        </div>
                      </CardHeader>
                      {isJoined && (
                        <CardContent className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Progress</span>
                            <span className="font-medium" data-testid={`text-challenge-progress-${challenge.id}`}>
                              {progress} / {challenge.target}
                            </span>
                          </div>
                          <Progress value={progressPercent} data-testid={`progress-challenge-${challenge.id}`} />
                          {userChallenge?.isCompleted && (
                            <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400" data-testid={`text-challenge-completed-${challenge.id}`}>
                              <CheckCircle2 className="h-4 w-4" />
                              Completed!
                            </div>
                          )}
                        </CardContent>
                      )}
                    </Card>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="badges" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Achievement Badges</CardTitle>
              <CardDescription>Unlock badges by reaching milestones</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {allBadges.map((badge: any) => {
                  const earned = earnedBadgeIds.has(badge.id);
                  const userBadge = userBadges.find((ub: any) => ub.badgeId === badge.id);

                  return (
                    <Card 
                      key={badge.id} 
                      className={earned ? "border-primary" : "opacity-60"}
                      data-testid={`card-badge-${badge.id}`}
                    >
                      <CardHeader>
                        <div className="flex items-start gap-3">
                          <div className="text-3xl" data-testid={`text-badge-icon-${badge.id}`}>{badge.icon}</div>
                          <div className="flex-1">
                            <CardTitle className="text-base" data-testid={`text-badge-name-${badge.id}`}>{badge.name}</CardTitle>
                            <CardDescription className="text-xs" data-testid={`text-badge-description-${badge.id}`}>{badge.description}</CardDescription>
                            {earned && userBadge && (
                              <p className="text-xs text-muted-foreground mt-2" data-testid={`text-badge-earned-${badge.id}`}>
                                Earned {format(new Date(userBadge.earnedAt), "MMM d, yyyy")}
                              </p>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Points History</CardTitle>
              <CardDescription>Your recent points transactions</CardDescription>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8" data-testid="text-no-transactions">
                  No transactions yet. Complete dates to earn points!
                </p>
              ) : (
                <div className="space-y-3">
                  {transactions.map((transaction: any) => (
                    <div 
                      key={transaction.id} 
                      className="flex items-center justify-between p-3 rounded-lg border"
                      data-testid={`row-transaction-${transaction.id}`}
                    >
                      <div className="flex-1">
                        <p className="text-sm font-medium" data-testid={`text-transaction-reason-${transaction.id}`}>
                          {transaction.reason.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                        </p>
                        <p className="text-xs text-muted-foreground" data-testid={`text-transaction-date-${transaction.id}`}>
                          {format(new Date(transaction.createdAt), "MMM d, yyyy 'at' h:mm a")}
                        </p>
                      </div>
                      <div 
                        className={`text-lg font-bold ${transaction.amount > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}
                        data-testid={`text-transaction-amount-${transaction.id}`}
                      >
                        {transaction.amount > 0 ? '+' : ''}{transaction.amount}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
