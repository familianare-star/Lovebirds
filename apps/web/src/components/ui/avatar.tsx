import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { cn } from '@/lib/utils';

export const Avatar = ({ className, ...props }: AvatarPrimitive.AvatarProps) => (
  <AvatarPrimitive.Root
    className={cn('relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full', className)}
    {...props}
  />
);

export const AvatarImage = ({
  className,
  ...props
}: AvatarPrimitive.AvatarImageProps & { alt: string }) => (
  <AvatarPrimitive.Image className={cn('h-full w-full object-cover', className)} {...props} />
);

export const AvatarFallback = ({
  className,
  ...props
}: AvatarPrimitive.AvatarFallbackProps & { children: React.ReactNode }) => (
  <AvatarPrimitive.Fallback
    className={cn(
      'flex h-full w-full items-center justify-center rounded-full bg-rose-100 text-sm font-semibold text-rose-700',
      className,
    )}
    {...props}
  />
);
