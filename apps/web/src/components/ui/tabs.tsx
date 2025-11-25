import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

export const Tabs = TabsPrimitive.Root;

export const TabsList = ({ className, ...props }: TabsPrimitive.TabsListProps) => (
  <TabsPrimitive.List
    className={cn(
      'inline-flex w-full items-center justify-start gap-2 rounded-full bg-rose-50 p-1 dark:bg-rose-950/40',
      className,
    )}
    {...props}
  />
);

export const TabsTrigger = ({ className, ...props }: TabsPrimitive.TabsTriggerProps) => (
  <TabsPrimitive.Trigger
    className={cn(
      'inline-flex flex-1 items-center justify-center rounded-full px-4 py-2 text-sm font-semibold text-brand-dark transition hover:text-rose-600 data-[state=active]:bg-white data-[state=active]:text-rose-600 dark:data-[state=active]:bg-brand.dark dark:data-[state=active]:text-white',
      className,
    )}
    {...props}
  />
);

export const TabsContent = ({ className, ...props }: TabsPrimitive.TabsContentProps) => (
  <TabsPrimitive.Content
    className={cn('mt-4 rounded-3xl bg-white p-4 shadow-sm dark:bg-brand.dark/80', className)}
    {...props}
  />
);
