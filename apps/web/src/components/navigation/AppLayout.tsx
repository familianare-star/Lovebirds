import { DesktopSidebar } from './DesktopSidebar';
import { MobileNav } from './MobileNav';

export const AppLayout = ({ children }: { children: React.ReactNode }) => (
  <div className="flex gap-6">
    <DesktopSidebar />
    <main className="flex-1 pb-20">
      <div className="min-h-screen rounded-3xl bg-white/70 p-6 shadow-sm dark:bg-brand.dark/40">
        {children}
      </div>
    </main>
    <MobileNav />
  </div>
);
