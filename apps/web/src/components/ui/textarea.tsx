import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'min-h-[120px] w-full rounded-2xl border border-rose-100 bg-white px-4 py-3 text-sm text-brand-dark shadow-sm transition focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-100',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
