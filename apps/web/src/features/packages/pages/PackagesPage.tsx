import { useQuery, useMutation } from '@tanstack/react-query';
import { fetchPackages, createPackageCheckout } from '../api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';

export const PackagesPage = () => {
  const toast = useToast();
  const packagesQuery = useQuery({
    queryKey: ['packages'],
    queryFn: fetchPackages,
  });

  const checkoutMutation = useMutation({
    mutationFn: createPackageCheckout,
    onSuccess: response => {
      if (response.url) {
        window.location.href = response.url;
      } else {
        toast.push({ title: 'Checkout created', description: 'Session ready in Stripe Dashboard.' });
      }
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-4xl text-brand-dark dark:text-white">
          Curated date packages
        </h1>
        <p className="text-brand-dark/70">Instant experiences bundled for every vibe.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {packagesQuery.data?.map(pkg => {
          const price = Number(pkg.price ?? 0).toFixed(2);
          return (
            <Card key={pkg.id} className="flex flex-col">
              <img src={pkg.imageUrl} alt={pkg.title} className="h-48 w-full rounded-3xl object-cover" />
              <CardHeader>
                <Badge variant="premium">{pkg.status === 'active' ? 'Available' : 'Paused'}</Badge>
                <CardTitle className="text-2xl">{pkg.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between">
                <p className="text-sm text-brand-dark/70">{pkg.description}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-2xl font-bold text-rose-500">${price}</span>
                  <Button
                    data-testid={`package-${pkg.id}`}
                    disabled={checkoutMutation.isPending}
                    onClick={() => checkoutMutation.mutate(pkg.id)}
                  >
                    Purchase
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
