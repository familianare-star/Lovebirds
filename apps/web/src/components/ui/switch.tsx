import * as SwitchPrimitives from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

export const Switch = ({ className, ...props }: SwitchPrimitives.SwitchProps) => (
  <SwitchPrimitives.Root
    className={cn(
      'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-rose-200 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 data-[state=checked]:bg-rose-500',
      className,
    )}
    {...props}
  >
    <SwitchPrimitives.Thumb className="pointer-events-none block h-5 w-5 translate-x-0 rounded-full bg-white shadow-lg transition data-[state=checked]:translate-x-5" />
  </SwitchPrimitives.Root>
);
