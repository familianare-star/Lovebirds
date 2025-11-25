import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CATEGORIES } from '@/data/categories';

const filtersSchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  priceRange: z.enum(['$', '$$', '$$$', '$$$$']).optional(),
  city: z.string().optional(),
});

export type FilterValues = z.infer<typeof filtersSchema>;

type Props = {
  onChange: (values: FilterValues) => void;
  defaultValues?: FilterValues;
};

export const ActivityFilters = ({ onChange, defaultValues }: Props) => {
  const { register, watch, setValue } = useForm<FilterValues>({
    resolver: zodResolver(filtersSchema),
    defaultValues,
  });

  const values = watch();

  return (
    <section className="space-y-4 rounded-3xl bg-white p-6 shadow-sm dark:bg-brand.dark/60">
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <Label htmlFor="search">Keyword</Label>
          <Input
            id="search"
            placeholder="Sunset picnic, pottery..."
            {...register('search')}
            onChange={event => {
              setValue('search', event.target.value);
              onChange({ ...values, search: event.target.value });
            }}
            data-testid="filter-search"
          />
        </div>
        <div>
          <Label htmlFor="city">City</Label>
          <Input
            id="city"
            placeholder="Austin, TX"
            {...register('city')}
            onChange={event => {
              setValue('city', event.target.value);
              onChange({ ...values, city: event.target.value });
            }}
            data-testid="filter-city"
          />
        </div>
        <div>
          <Label htmlFor="priceRange">Budget</Label>
          <Select
            id="priceRange"
            {...register('priceRange')}
            onChange={event => {
              setValue('priceRange', event.target.value as FilterValues['priceRange']);
              onChange({ ...values, priceRange: event.target.value as FilterValues['priceRange'] });
            }}
            data-testid="filter-price"
          >
            <option value="">Any</option>
            <option value="$">$ Casual</option>
            <option value="$$">$$ Mid</option>
            <option value="$$$">$$$ Luxe</option>
            <option value="$$$$">$$$$ Ultra</option>
          </Select>
        </div>
      </div>
      <div>
        <Label>Energy</Label>
        <Tabs
          value={values.category ?? ''}
          onValueChange={value => {
            setValue('category', value);
            onChange({ ...values, category: value });
          }}
        >
          <TabsList>
            <TabsTrigger value="">Any</TabsTrigger>
            {CATEGORIES.map(category => (
              <TabsTrigger key={category.slug} value={category.label}>
                <category.icon className="mr-1 h-4 w-4" />
                {category.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button
          variant="ghost"
          data-testid="filter-clear"
          onClick={() => {
            setValue('search', '');
            setValue('category', undefined);
            setValue('priceRange', undefined);
            setValue('city', '');
            onChange({});
          }}
        >
          Clear filters
        </Button>
        <Button
          variant="primary"
          data-testid="filter-apply"
          onClick={() => onChange(values)}
        >
          Apply filters
        </Button>
      </div>
    </section>
  );
};
