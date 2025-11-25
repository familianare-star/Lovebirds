import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requestMysteryPlan, type MysteryPlan } from '../api';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/auth-context';
import { Badge } from '@/components/ui/badge';

const schema = z.object({
  city: z.string().min(2),
  budget: z.coerce.number().min(20),
  hoursAvailable: z.coerce.number().min(1),
  interests: z.string().min(3),
});

export const MysteryPage = () => {
  const { state, login } = useAuth();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { city: 'Austin, TX', budget: 120, hoursAvailable: 4, interests: 'live music, rooftop drinks' },
  });

  const mysteryMutation = useMutation({
    mutationFn: (payload: z.infer<typeof schema>) =>
      requestMysteryPlan({
        ...payload,
        interests: payload.interests.split(',').map(item => item.trim()),
      }),
  });

  if (!state?.authenticated) {
    return (
      <Card className="space-y-4">
        <CardHeader>
          <CardTitle>Sign in for premium mystery dates</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-brand-dark/70">
            Premium members unlock AI-crafted surprise itineraries tailored to their interests.
          </p>
          <Button variant="primary" onClick={login} data-testid="mystery-login">
            Sign in with OpenID
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!state.user.isPremium) {
    return (
      <Card className="space-y-4">
        <CardHeader>
          <CardTitle>Upgrade for the Mystery Date Generator</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-brand-dark/70">
            Premium membership unlocks curated surprise itineraries with AI-powered personalization.
          </p>
          <Button variant="primary" data-testid="upgrade-premium" onClick={() => (window.location.href = '/profile')}>
            See membership options
          </Button>
        </CardContent>
      </Card>
    );
  }

  const onSubmit = (values: z.infer<typeof schema>) => {
    mysteryMutation.mutate(values);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-4xl text-brand-dark dark:text-white">Mystery Date Generator</h1>
        <p className="text-brand-dark/70">Tell us your mood and we’ll plan the entire surprise.</p>
      </div>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="city">City</Label>
          <Input id="city" {...form.register('city')} data-testid="mystery-city" />
        </div>
        <div>
          <Label htmlFor="budget">Budget (USD)</Label>
          <Input id="budget" type="number" {...form.register('budget')} data-testid="mystery-budget" />
        </div>
        <div>
          <Label htmlFor="hoursAvailable">Hours available</Label>
          <Input id="hoursAvailable" type="number" {...form.register('hoursAvailable')} data-testid="mystery-hours" />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="interests">Interests</Label>
          <Textarea id="interests" {...form.register('interests')} data-testid="mystery-interests" />
        </div>
        <Button type="submit" variant="primary" className="md:col-span-2" disabled={mysteryMutation.isPending} data-testid="mystery-generate">
          Generate surprise date
        </Button>
      </form>

      {mysteryMutation.data && <MysteryPlanCard plan={mysteryMutation.data} />}
    </div>
  );
};

const MysteryPlanCard = ({ plan }: { plan: MysteryPlan }) => (
  <Card className="space-y-4">
    <CardHeader>
      <Badge variant="premium">Premium exclusive</Badge>
      <CardTitle className="text-3xl">{plan.title}</CardTitle>
      <p className="text-brand-dark/70">{plan.overview}</p>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="space-y-2">
        {plan.timeline.map(item => (
          <div key={item.time} className="rounded-2xl bg-rose-50/80 p-3 text-sm">
            <p className="font-semibold">{item.time}</p>
            <p>{item.activity}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-brand.dark/90 p-4 text-white">
        <h3 className="font-heading text-xl">Tips</h3>
        <p>{plan.tips}</p>
      </div>
      <p className="text-sm text-brand-dark/70">Surprise factor: {plan.surpriseFactor}</p>
    </CardContent>
  </Card>
);
