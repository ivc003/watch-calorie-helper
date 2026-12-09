import { NavLink, Outlet } from 'react-router';
import {
  CalendarDays,
  CircleUser,
  LineChart,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { cx } from '../components/cx';
import { Banner } from '../components/Banner';
import { storageFailed } from '../lib/storage/safeStorage';
import { useStore } from './store';
import { usePlanBootstrap } from './usePlanBootstrap';

export const TABS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/today', label: 'Today', icon: CalendarDays },
  { to: '/plan', label: 'Plan', icon: UtensilsCrossed },
  { to: '/progress', label: 'Progress', icon: LineChart },
  { to: '/profile', label: 'Profile', icon: CircleUser },
];

export function Shell() {
  const isSample = useStore((s) => s.isSample);
  usePlanBootstrap();
  return (
    <div className="min-h-dvh pb-[calc(env(safe-area-inset-bottom)+5rem)] md:pb-10">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-card focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="glass sticky top-0 z-30 border-b border-separator">
        <div className="mx-auto flex h-14 max-w-[1100px] items-center justify-between gap-4 px-4 md:h-16 md:px-6">
          <div className="flex items-center gap-2">
            <Logo />
            <span className="text-[19px] font-bold tracking-tight">WATCH</span>
            {isSample && (
              <span className="ml-1 rounded-full bg-orange/15 px-2 py-0.5 text-[12px] font-semibold text-orange-text">
                Sample data
              </span>
            )}
          </div>
          <nav aria-label="Main" className="hidden rounded-full bg-fill p-1 md:flex">
            {TABS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cx(
                    'press min-h-9 rounded-full px-5 py-1.5 text-[15px] font-semibold',
                    isActive ? 'bg-card text-text shadow-card' : 'text-text-2 hover:text-text',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {storageFailed && (
        <div className="mx-auto max-w-[1100px] px-4 pt-4 md:px-6">
          <Banner tone="warning">
            Your browser blocked local storage, so changes will only last until you close this tab.
          </Banner>
        </div>
      )}

      <main id="main" className="mx-auto max-w-[1100px] px-4 pt-5 md:px-6 md:pt-8">
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="glass fixed inset-x-0 bottom-0 z-30 border-t border-separator pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cx(
                    'press flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
                    isActive ? 'text-blue-text' : 'text-text-2',
                  )
                }
              >
                <Icon size={24} aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
