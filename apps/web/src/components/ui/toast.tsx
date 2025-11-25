import * as ToastPrimitives from '@radix-ui/react-toast';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const ToastProvider = ToastPrimitives.Provider;
export const ToastViewport = ({ className, ...props }: ToastPrimitives.ToastViewportProps) => (
  <ToastPrimitives.Viewport
    className={cn(
      'fixed bottom-0 right-0 z-50 flex max-h-screen w-full max-w-sm flex-col gap-3 p-6',
      className,
    )}
    {...props}
  />
);

const toastVariants = cva(
  'group pointer-events-auto relative flex w-full items-start gap-3 rounded-3xl bg-white p-4 shadow-xl ring-1 ring-rose-100 dark:bg-brand.dark/90',
  {
    variants: {
      variant: {
        default: '',
        success: 'border border-emerald-200',
        destructive: 'border border-red-200',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface ToastProps
  extends ToastPrimitives.ToastProps,
    VariantProps<typeof toastVariants> {}

export const Toast = ({ className, variant, ...props }: ToastProps) => (
  <ToastPrimitives.Root className={cn(toastVariants({ variant }), className)} {...props} />
);

export const ToastTitle = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <ToastPrimitives.Title
    className={cn('text-sm font-semibold text-brand-dark dark:text-white', className)}
    {...props}
  />
);

export const ToastDescription = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <ToastPrimitives.Description
    className={cn('text-sm text-brand-dark/80 dark:text-white/70', className)}
    {...props}
  />
);

export const ToastClose = () => (
  <ToastPrimitives.Close className="absolute right-3 top-3 text-rose-200 hover:text-rose-400">
    <X className="h-4 w-4" />
  </ToastPrimitives.Close>
);
