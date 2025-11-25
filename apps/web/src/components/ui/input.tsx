import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        'h-11 w-full rounded-2xl border border-rose-100 bg-white px-4 text-sm text-brand-dark shadow-sm transition focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-100',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
