import { NAV_LINKS } from './navLinks';
import { Link, useRoute } from 'wouter';
import { cn } from '@/lib/utils';
import type { ComponentType } from 'react';

export const MobileNav = () => {
  return (
    <nav className="fixed bottom-4 left-1/2 z-50 w-[90%] -translate-x-1/2 rounded-full border border-rose-100 bg-white/95 p-3 shadow-2xl backdrop-blur lg:hidden">
      <ul className="flex items-center justify-between">
        {NAV_LINKS.map(link => (
          <NavButton key={link.href} {...link} />
        ))}
      </ul>
    </nav>
  );
};

const NavButton = ({
  href,
  label,
  icon: Icon,
}: {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}) => {
  const [isActive] = useRoute(href === '/' ? '/' : `${href}/:optional?`);
  return (
    <li>
      <Link
        href={href}
        className={cn(
          'flex flex-col items-center text-xs font-semibold',
          isActive ? 'text-rose-500' : 'text-brand-dark/60',
        )}
        data-testid={`bottom-nav-${label.toLowerCase()}`}
      >
        <Icon className="h-5 w-5" />
        {label}
      </Link>
    </li>
  );
};
