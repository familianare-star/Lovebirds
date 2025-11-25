import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import confetti from 'canvas-confetti';
import { submitQuiz, type QuizAnswer, type QuizResult } from '../api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ActivityCard } from '@/features/activities/components/ActivityCard';
import { useMutation } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

const QUESTIONS = [
  { id: 'time', question: 'What time of day feels most romantic?', options: ['Sunrise', 'Afternoon', 'Golden hour', 'Midnight'] },
  { id: 'energy', question: 'Pick tonight’s energy', options: ['High adrenaline', 'Cozy & calm', 'Creative & playful', 'Glam night out'] },
  { id: 'food', question: 'Preferred foodie moment', options: ['Chef’s table', 'Food trucks', 'Homemade picnic', 'Dessert crawl'] },
  { id: 'music', question: 'Soundtrack of the night', options: ['Live acoustic', 'DJ & dancing', 'Lo-fi background', 'Silent for deep talks'] },
  { id: 'outdoor', question: 'Outdoors or indoors?', options: ['Stars over city lights', 'Indoors please', 'Mix of both', 'Surprise me'] },
  { id: 'budget', question: 'Budget vibe', options: ['$ Casual', '$$ Thoughtful', '$$$ Luxe', '$$$$ Ultra-premium'] },
  { id: 'challenge', question: 'Team challenges?', options: ['Absolutely', 'Maybe a little', 'Prefer chill', 'Let’s watch others'] },
  { id: 'learn', question: 'Learning something new tonight?', options: ['Yes teach us!', 'Maybe a quick skill', 'No thanks'] },
  { id: 'crowd', question: 'Ideal crowd size', options: ['Just us', 'Small group', 'Festival energy'] },
  { id: 'surprise', question: 'How spontaneous are you feeling?', options: ['Full surprise', 'Some planning', 'All planned out'] },
] as const;

const formSchema = z.object({
  answers: z.record(z.string().min(1)),
});

export const QuizPage = () => {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { answers: {} },
  });

  const quizMutation = useMutation({
    mutationFn: (payload: QuizAnswer[]) => submitQuiz(payload),
    onSuccess: () => {
      confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
    },
  });

  const onSubmit = form.handleSubmit(values => {
    const answers: QuizAnswer[] = QUESTIONS.map(q => ({
      questionId: q.id,
      answer: values.answers[q.id] ?? '',
    }));
    quizMutation.mutate(answers);
  });

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div>
        <h1 className="font-heading text-4xl text-brand-dark dark:text-white">
          Personalized Date Blueprint
        </h1>
        <p className="text-brand-dark/70">
          Answer 10 playful prompts and we’ll suggest activities tailored to your love language.
        </p>
      </div>
      <div className="space-y-4">
        {QUESTIONS.map(question => (
          <Card key={question.id}>
            <CardHeader>
              <CardTitle className="text-lg">{question.question}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              {question.options.map(option => (
                <label
                  key={option}
                  className="flex cursor-pointer items-center gap-2 rounded-2xl border border-rose-100 px-4 py-3 text-sm hover:border-rose-400"
                >
                  <input
                    type="radio"
                    value={option}
                    {...form.register(`answers.${question.id}` as const, { required: true })}
                    className="accent-rose-500"
                    data-testid={`quiz-${question.id}-${option}`}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
      <Button
        type="submit"
        variant="primary"
        className="w-full md:w-auto"
        disabled={quizMutation.isPending}
        data-testid="quiz-submit"
      >
        Reveal my date plan
      </Button>

      {quizMutation.isPending && <Skeleton className="h-32 w-full" />}

      {quizMutation.data && <QuizResults result={quizMutation.data} />}
    </form>
  );
};

const QuizResults = ({ result }: { result: QuizResult }) => {
  return (
    <section className="space-y-4 rounded-3xl bg-white p-6 shadow-sm dark:bg-brand.dark/60">
      <h2 className="font-heading text-2xl">Your Lovebird persona</h2>
      <div className="flex flex-wrap gap-3">
        {result.categories.map(category => (
          <Badge key={category} className="bg-rose-50 text-rose-500">
            {category}
          </Badge>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {result.recommendations.map(activity => (
          <ActivityCard key={activity.id} activity={activity} />
        ))}
      </div>
    </section>
  );
};
