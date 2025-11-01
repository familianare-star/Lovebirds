import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Heart, ArrowRight, ArrowLeft, Sparkles, MapPin, DollarSign, Clock, CalendarDays, Compass, Sun, Star } from "lucide-react";
import { Link } from "wouter";
import type { ActivityWithCategory, Category } from "@shared/schema";

type QuizAnswers = {
  budget?: string;
  duration?: string;
  occasion?: string;
  category?: string;
  timeOfDay?: string;
};

type ActivityMatch = {
  activity: ActivityWithCategory;
  score: number;
  matchReasons: string[];
};

const questions = [
  {
    id: "budget",
    question: "What's your budget for this date?",
    icon: DollarSign,
    options: [
      { value: "free", label: "Free", match: "free" as string | undefined },
      { value: "budget", label: "Budget-Friendly", match: "budget" as string | undefined },
      { value: "moderate", label: "Moderate ($50-$100)", match: "moderate" as string | undefined },
      { value: "expensive", label: "Splurge ($100+)", match: "expensive" as string | undefined },
    ],
  },
  {
    id: "duration",
    question: "How much time do you have?",
    icon: Clock,
    options: [
      { value: "quick", label: "Quick (1-2 hours)", match: "quick" as string | undefined },
      { value: "half-day", label: "Half Day (3-5 hours)", match: "half-day" as string | undefined },
      { value: "full-day", label: "Full Day (6+ hours)", match: "full-day" as string | undefined },
      { value: "multi-day", label: "Multi-Day Adventure", match: "multi-day" as string | undefined },
    ],
  },
  {
    id: "timeOfDay",
    question: "What time works best?",
    icon: Sun,
    options: [
      { value: "morning", label: "Morning", match: "morning" as string | undefined },
      { value: "afternoon", label: "Afternoon", match: "afternoon" as string | undefined },
      { value: "evening", label: "Evening", match: "evening" as string | undefined },
      { value: "night", label: "Night", match: "night" as string | undefined },
    ],
  },
  {
    id: "occasion",
    question: "What's the occasion?",
    icon: CalendarDays,
    options: [
      { value: "first-date", label: "First Date", match: undefined as string | undefined },
      { value: "anniversary", label: "Anniversary", match: undefined as string | undefined },
      { value: "regular", label: "Regular Date Night", match: undefined as string | undefined },
      { value: "special", label: "Special Celebration", match: "special" as string | undefined },
    ],
  },
  {
    id: "category",
    question: "What type of experience interests you?",
    icon: Compass,
    dynamicOptions: true,
  },
];

export default function Quiz() {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [showResults, setShowResults] = useState(false);

  const { data: activities = [] } = useQuery<ActivityWithCategory[]>({
    queryKey: ["/api/activities"],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const handleAnswer = (questionId: keyof QuizAnswers, value: string) => {
    setAnswers({ ...answers, [questionId]: value });
  };

  const nextStep = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setShowResults(true);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const restartQuiz = () => {
    setCurrentStep(0);
    setAnswers({});
    setShowResults(false);
  };

  const calculateMatches = (): ActivityMatch[] => {
    return activities
      .map((activity) => {
        let score = 0;
        const matchReasons: string[] = [];

        // Budget match (25 points)
        if (answers.budget && activity.priceRange) {
          if (answers.budget === activity.priceRange) {
            score += 25;
            matchReasons.push("Perfect budget match");
          } else {
            // Partial credit for adjacent price ranges
            const priceOrder = ["free", "budget", "moderate", "expensive"];
            const answerIndex = priceOrder.indexOf(answers.budget);
            const activityIndex = priceOrder.indexOf(activity.priceRange);
            if (Math.abs(answerIndex - activityIndex) === 1) {
              score += 12;
              matchReasons.push("Close budget match");
            }
          }
        }

        // Duration match (20 points)
        if (answers.duration && activity.duration) {
          if (answers.duration === activity.duration) {
            score += 20;
            matchReasons.push("Perfect time fit");
          }
        }

        // Category match (30 points)
        if (answers.category && activity.categoryId) {
          if (answers.category === activity.categoryId) {
            score += 30;
            matchReasons.push(`Perfect ${activity.category?.name.toLowerCase()} match`);
          }
        }

        // Time of day match (15 points)
        if (answers.timeOfDay && activity.timeOfDay) {
          if (answers.timeOfDay === activity.timeOfDay) {
            score += 15;
            matchReasons.push("Perfect timing");
          }
        }

        // Occasion boost (10 points)
        if (answers.occasion === "special" || answers.occasion === "anniversary") {
          if (activity.category?.name === "Romantic") {
            score += 10;
            matchReasons.push("Great for special occasions");
          }
        }

        return { activity, score, matchReasons };
      })
      .filter((match) => match.score > 0)
      .sort((a, b) => b.score - a.score);
  };

  const currentQuestion = questions[currentStep];
  const progress = ((currentStep + 1) / questions.length) * 100;
  const matches = showResults ? calculateMatches() : [];

  // Get category options for the dynamic category question
  const categoryOptions = categories.map(cat => ({
    value: cat.id,
    label: cat.name,
    match: cat.id as string | undefined,
  }));

  if (showResults) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container max-w-4xl mx-auto px-4 py-8">
          <div className="mb-8 text-center">
            <div className="inline-flex items-center gap-2 mb-4">
              <Sparkles className="w-6 h-6 text-primary" />
              <h1 className="font-serif text-3xl font-bold">Your Perfect Date Night Matches</h1>
            </div>
            <p className="text-muted-foreground">
              Based on your preferences, here are your top recommendations
            </p>
          </div>

          {matches.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground mb-4">
                No activities match your preferences yet. Try adjusting your answers or check back later for new activities!
              </p>
              <Button onClick={restartQuiz} data-testid="button-retake-quiz">
                Take Quiz Again
              </Button>
            </Card>
          ) : (
            <div className="space-y-6">
              {matches.slice(0, 10).map((match, index) => (
                <Card key={match.activity.id} className="p-6 hover-elevate" data-testid={`match-result-${index}`}>
                  <div className="flex gap-4">
                    {match.activity.imageUrl && (
                      <img
                        src={match.activity.imageUrl}
                        alt={match.activity.title}
                        className="w-32 h-32 object-cover rounded-md flex-shrink-0"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            {index === 0 && (
                              <Badge 
                                variant="default" 
                                className="bg-gradient-to-r from-yellow-500 to-amber-500 text-white border-0 shadow-md"
                              >
                                <Star className="w-3 h-3 mr-1 fill-white" />
                                Top Match
                              </Badge>
                            )}
                            <Badge 
                              variant="outline"
                              className="bg-gradient-to-r from-rose-500/10 via-purple-500/10 to-blue-500/10 border-2 border-primary/30 font-bold text-primary shadow-sm"
                            >
                              <Heart className="w-3 h-3 mr-1 fill-primary" />
                              {match.score}% Compatible
                            </Badge>
                          </div>
                          <h3 className="font-serif text-xl font-semibold mb-1">
                            {match.activity.title}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Badge variant="secondary" className="text-xs">
                              {match.activity.category?.name}
                            </Badge>
                            {match.activity.location && (
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                <span>{match.activity.location}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                        {match.activity.description}
                      </p>

                      {match.matchReasons.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-3">
                          {match.matchReasons.map((reason, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              ✓ {reason}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <Link href={`/activity/${match.activity.id}`}>
                        <Button size="sm" data-testid={`button-view-details-${index}`}>
                          View Details
                          <ArrowRight className="w-3 h-3 ml-1" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}

              <div className="flex justify-center gap-4 pt-4">
                <Button variant="outline" onClick={restartQuiz} data-testid="button-retake-quiz-bottom">
                  Take Quiz Again
                </Button>
                <Link href="/">
                  <Button variant="default" data-testid="button-browse-all">
                    Browse All Activities
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Determine which options to use for current question
  const currentOptions = currentQuestion.dynamicOptions ? categoryOptions : currentQuestion.options || [];
  const IconComponent = currentQuestion.icon;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-2xl">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 mb-4">
            <Heart className="w-6 h-6 text-primary" />
            <h1 className="font-serif text-3xl font-bold">Date Night Quiz</h1>
          </div>
          <p className="text-muted-foreground">
            Answer a few questions to find your perfect date night activity
          </p>
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
            <span>Question {currentStep + 1} of {questions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" data-testid="quiz-progress" />
        </div>

        <Card className="p-8">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <IconComponent className="w-12 h-12 text-primary" />
            </div>
            <h2 className="font-serif text-2xl font-semibold" data-testid="quiz-question">
              {currentQuestion.question}
            </h2>
          </div>

          <div className="grid gap-3 mb-8">
            {currentOptions.map((option) => {
              const isSelected = answers[currentQuestion.id as keyof QuizAnswers] === option.value;
              return (
                <button
                  key={option.value}
                  onClick={() => handleAnswer(currentQuestion.id as keyof QuizAnswers, option.value)}
                  className={`p-4 rounded-md border-2 text-left transition-all hover-elevate ${
                    isSelected
                      ? "border-primary bg-primary/10"
                      : "border-border bg-card"
                  }`}
                  data-testid={`quiz-option-${option.value}`}
                >
                  <span className="font-medium">{option.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 0}
              data-testid="quiz-button-previous"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>
            <Button
              onClick={nextStep}
              disabled={!answers[currentQuestion.id as keyof QuizAnswers]}
              data-testid="quiz-button-next"
            >
              {currentStep === questions.length - 1 ? "See Results" : "Next"}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </Card>

        <div className="text-center mt-6">
          <Link href="/">
            <Button variant="ghost" size="sm" data-testid="quiz-button-back-home">
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
