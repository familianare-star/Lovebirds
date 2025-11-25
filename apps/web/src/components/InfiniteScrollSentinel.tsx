import { useEffect, useRef } from 'react';

type Props = {
  onVisible: () => void;
  disabled?: boolean;
};

export const InfiniteScrollSentinel = ({ onVisible, disabled }: Props) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (disabled) return;
    const observer = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting) {
        onVisible();
      }
    });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [onVisible, disabled]);

  return <div ref={ref} className="h-10 w-full" />;
};
