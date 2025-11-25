import { NAV_LINKS } from './navLinks';
import { Link, useRoute } from 'wouter';
import { cn } from '@/lib/utils';
import { useTheme } from '@/providers/theme-provider';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/features/auth/auth-context';
import type { ComponentType } from 'react';

export const DesktopSidebar = () => {
  const { theme, toggle } = useTheme();
  const { state, login, logout } = useAuth();

  return (
    <aside className="hidden w-64 flex-col justify-between rounded-3xl bg-white p-6 shadow-xl dark:bg-brand.dark/80 lg:flex">
      <div className="space-y-8">
        <div>
          <p className="text-xs uppercase tracking-wide text-rose-400">Lovebirds</p>
          <h2 className="font-heading text-2xl text-brand-dark dark:text-white">Date OS</h2>
        </div>
        <nav className="space-y-2">
          {NAV_LINKS.map(link => (
            <NavLink key={link.href} href={link.href} label={link.label} icon={link.icon} />
          ))}
        </nav>
      </div>
      <div className="space-y-4">
        <div className="flex items-center justify-between text-sm text-brand-dark/70">
          <span>Dark mode</span>
          <Switch checked={theme === 'dark'} onCheckedChange={toggle} data-testid="theme-toggle" />
        </div>
        {state?.authenticated ? (
          <button
            className="w-full rounded-2xl bg-rose-50 py-3 text-sm font-semibold text-rose-500"
            onClick={() => logout()}
            data-testid="sidebar-logout"
          >
            Log out
          </button>
        ) : (
          <button
            className="w-full rounded-2xl bg-rose-500 py-3 text-sm font-semibold text-white"
            onClick={login}
            data-testid="sidebar-login"
          >
            Sign in
          </button>
        )}
      </div>
    </aside>
  );
};

const NavLink = ({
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
    <Link
      href={href}
      className={cn(
        'flex items-center gap-3 rounded-2xl px-4 py-3 font-semibold transition',
        isActive
          ? 'bg-rose-100 text-rose-600'
          : 'text-brand-dark/70 hover:bg-rose-50 hover:text-rose-500',
      )}
      data-testid={`nav-${label.toLowerCase()}`}
    >
      <Icon className="h-5 w-5" />
      {label}
    </Link>
  );
};
