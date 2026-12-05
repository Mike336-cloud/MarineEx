'use client';

import { MARITIME_DISCLAIMER } from '@marinex/shared';
import { useQuery } from '@tanstack/react-query';
import { Anchor, Bell, LogOut, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { ReactNode, useState } from 'react';
import { getDashboardPathForRole, useAuth } from '@/hooks/use-auth';
import { apiFetch } from '@/lib/api-client';
import { Button } from '../ui/primitives';

export function DemoBanner() {
  if (process.env.NEXT_PUBLIC_SHOW_DEMO_BANNER !== 'true') {
    return null;
  }
  return (
    <div className="bg-amber-900 px-4 py-1.5 text-center text-xs text-amber-50">
      <strong>Local Demo Environment:</strong> All seeded Mombasa organisations, people, and
      technical cases are fictional demonstration records.
    </div>
  );
}

export function SiteNavbar() {
  const { user, isAuthenticated, logout, isLoggingOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadQuery = useQuery<{ unreadCount: number }>({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => apiFetch<{ unreadCount: number }>('/notifications/unread-count'),
    enabled: isAuthenticated,
    staleTime: 20_000,
    retry: false,
  });

  const unread = unreadQuery.data?.unreadCount ?? 0;

  return (
    <header className="sticky top-0 z-30 border-b border-navy-800 bg-navy-900 text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <Anchor className="h-6 w-6 text-sky-300" />
          <span className="text-base sm:text-lg">Marinex Hub</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-slate-200 md:flex" aria-label="Primary">
          <Link href="/opportunities" className="hover:text-white">
            Opportunities
          </Link>
          <Link href="/talent" className="hover:text-white">
            Talent
          </Link>
          <Link href="/training" className="hover:text-white">
            Training
          </Link>
          <Link href="/technical-services" className="hover:text-white">
            Technical Services
          </Link>
          <Link href="/knowledge-hub" className="hover:text-white">
            Knowledge Hub
          </Link>
          <Link href="/pricing" className="hover:text-white">
            Pricing
          </Link>
          <Link href="/about" className="hover:text-white">
            About
          </Link>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && user ? (
            <>
              <Link
                href={`${getDashboardPathForRole(user.role)}/notifications`}
                className="relative rounded-lg p-2 text-slate-200 hover:bg-navy-800 hover:text-white"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unread > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-400 px-1 text-[10px] font-bold text-navy-950">
                    {unread}
                  </span>
                ) : null}
              </Link>
              <Link
                href={getDashboardPathForRole(user.role)}
                className="rounded-lg bg-ocean-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-ocean-500"
              >
                Dashboard
              </Link>
              <Button
                variant="ghost"
                size="sm"
                className="text-slate-200 hover:bg-navy-800 hover:text-white"
                onClick={logout}
                disabled={isLoggingOut}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-slate-200 hover:text-white">
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-ocean-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-ocean-500"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-slate-200 hover:bg-navy-800 md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-navy-800 bg-navy-950 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm">
            <Link href="/opportunities" onClick={() => setMobileOpen(false)}>
              Opportunities
            </Link>
            <Link href="/talent" onClick={() => setMobileOpen(false)}>
              Talent Directory
            </Link>
            <Link href="/training" onClick={() => setMobileOpen(false)}>
              Training Opportunities
            </Link>
            <Link href="/technical-services" onClick={() => setMobileOpen(false)}>
              Technical Services
            </Link>
            <Link href="/knowledge-hub" onClick={() => setMobileOpen(false)}>
              Machinery Knowledge Hub
            </Link>
            <Link href="/pricing" onClick={() => setMobileOpen(false)}>
              Pricing
            </Link>
            <Link href="/about" onClick={() => setMobileOpen(false)}>
              About
            </Link>
            <hr className="border-navy-800" />
            {isAuthenticated && user ? (
              <>
                <Link
                  href={getDashboardPathForRole(user.role)}
                  className="font-semibold text-sky-300"
                  onClick={() => setMobileOpen(false)}
                >
                  Open Dashboard ({user.fullName})
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="text-left text-red-300"
                >
                  Sign out
                </button>
              </>
            ) : (
              <div className="flex gap-3 pt-1">
                <Link
                  href="/login"
                  className="rounded-lg border border-navy-700 px-3 py-1.5"
                  onClick={() => setMobileOpen(false)}
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-ocean-600 px-3 py-1.5 font-medium"
                  onClick={() => setMobileOpen(false)}
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-surface-border bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <Anchor className="h-4 w-4 text-ocean-600" />
            <span>Maritime Talent &amp; Technical Services Hub</span>
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-slate-600">
            <Link href="/about" className="hover:text-navy-900">
              About Platform
            </Link>
            <Link href="/knowledge-hub" className="hover:text-navy-900">
              Machinery Knowledge Hub
            </Link>
            <Link href="/pricing" className="hover:text-navy-900">
              Pricing
            </Link>
            <Link href="/privacy" className="hover:text-navy-900">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-navy-900">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {MARITIME_DISCLAIMER}
        </p>
      </div>
    </footer>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <SiteNavbar />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

