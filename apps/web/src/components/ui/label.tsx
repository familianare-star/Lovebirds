import { cn } from '@/lib/utils';
import { forwardRef } from 'react';

export const Label = forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn('text-sm font-medium text-brand-dark/70 dark:text-white/80', className)}
      {...props}
    />
  ),
);
Label.displayName = 'Label';
