'use client';

import { UserRole } from '@marinex/shared';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import { getDashboardPathForRole, useAuth } from '@/hooks/use-auth';
import { LoadingState } from '../ui/primitives';
import { DemoBanner, SiteFooter, SiteNavbar } from './site-shell';

export interface NavItem {
  href: string;
  label: string;
}

export function DashboardShell({
  allowedRoles,
  title,
  navItems,
  children,
}: {
  allowedRoles: UserRole[];
  title: string;
  navItems: NavItem[];
  children: ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      } else if (!allowedRoles.includes(user.role)) {
        router.replace(getDashboardPathForRole(user.role));
      }
    }
  }, [isLoading, user, allowedRoles, router, pathname]);

  if (isLoading || !user || !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen flex-col">
        <DemoBanner />
        <SiteNavbar />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
          <LoadingState label="Verifying authenticated session..." />
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <SiteNavbar />
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-60">
          <div className="rounded-xl border border-surface-border bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {title}
            </p>
            <p className="mt-1 truncate text-sm font-medium text-navy-900">{user.fullName}</p>
            <nav className="mt-4 flex flex-row flex-wrap gap-1 lg:flex-col" aria-label={title}>
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-ocean-50 text-ocean-600'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-navy-900'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <SiteFooter />
    </div>
  );
}

