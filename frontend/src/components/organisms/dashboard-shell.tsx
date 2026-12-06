'use client';

import Link from 'next/link';
import { CalendarDays, ChevronDown, ClipboardList, LayoutDashboard, LogOut, Menu, Package, Pill, UserRound, X, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BrandMark } from '@/components/atoms/brand-mark';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { displayName, initials, roleNames } from '@/features/auth/display-name';
import type { CurrentUser } from '@/features/auth/types';
import type { Role } from '@/lib/roles';

export type WorkspacePageName = 'Overview' | 'Profile' | 'Medicines' | 'Stock' | 'Visits' | 'Prescriptions';

type NavItem = { page: WorkspacePageName; label: string; path: string; icon: LucideIcon };

const navigation: Record<Role, NavItem[]> = {
  ADMIN: [
    { page: 'Overview', label: 'Overview', path: '', icon: LayoutDashboard },
    { page: 'Medicines', label: 'Medicine catalog', path: '/medicines', icon: Pill },
  ],
  DOCTOR: [
    { page: 'Overview', label: 'Overview', path: '', icon: LayoutDashboard },
    { page: 'Visits', label: 'Visits', path: '/visits', icon: CalendarDays },
    { page: 'Prescriptions', label: 'Prescriptions', path: '/prescriptions', icon: ClipboardList },
  ],
  PHARMACY: [
    { page: 'Overview', label: 'Overview', path: '', icon: LayoutDashboard },
    { page: 'Prescriptions', label: 'Fill prescriptions', path: '/prescriptions', icon: ClipboardList },
    { page: 'Stock', label: 'Stock', path: '/stock', icon: Package },
  ],
  PATIENT: [
    { page: 'Overview', label: 'Overview', path: '', icon: LayoutDashboard },
    { page: 'Prescriptions', label: 'My prescriptions', path: '/prescriptions', icon: ClipboardList },
    { page: 'Visits', label: 'My visits', path: '/visits', icon: CalendarDays },
  ],
};

function Avatar({ user, className = 'size-9 text-xs' }: { user: CurrentUser; className?: string }) {
  return <span className={`flex shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800 ${className}`}>{initials(user)}</span>;
}

export function DashboardShell({ user, page, onLogout, children }: {
  user: CurrentUser; page: WorkspacePageName; onLogout: () => void; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const base = `/${user.role.toLowerCase()}`;
  const items = navigation[user.role];
  const name = displayName(user);
  const current = items.find((item) => item.page === page)?.label ?? page;

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  return <div className="min-h-screen bg-[#f5f8f6] text-slate-900 lg:grid lg:grid-cols-[260px_1fr]">
    <a href="#main-content" className="sr-only z-[60] rounded-lg bg-white px-4 py-2 text-sm font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
    {open && <button type="button" className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)} />}

    <aside id="workspace-navigation" className={`${open ? 'visible translate-x-0' : 'invisible -translate-x-full'} fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white px-4 py-6 shadow-xl transition-transform lg:visible lg:sticky lg:top-0 lg:h-screen lg:w-auto lg:translate-x-0 lg:shadow-none`}>
      <div className="flex items-center justify-between px-2">
        <Link href={base} aria-label="RxConnect overview"><BrandMark /></Link>
        <button type="button" className="flex size-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}><X className="size-5" /></button>
      </div>

      <p className="mt-10 px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">{roleNames[user.role]} workspace</p>
      <nav className="mt-3 space-y-1" aria-label="Primary navigation" onClick={(event) => { if ((event.target as HTMLElement).closest('a')) setOpen(false); }}>
        {items.map(({ page: itemPage, label, path, icon: Icon }) => {
          const active = page === itemPage;
          return <Link
            key={itemPage}
            href={`${base}${path}`}
            aria-current={active ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            <Icon className={`size-[18px] ${active ? 'text-emerald-700' : 'text-slate-400'}`} /> {label}
          </Link>;
        })}
      </nav>

      <div className="mt-auto space-y-1 border-t border-slate-100 pt-4">
        <Link href={`${base}/profile`} onClick={() => setOpen(false)} aria-current={page === 'Profile' ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-2 py-2 transition ${page === 'Profile' ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}>
          <Avatar user={user} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-slate-900">{name}</span>
            <span className="block truncate text-xs text-slate-500">Profile &amp; settings</span>
          </span>
        </Link>
        <button type="button" onClick={onLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900">
          <LogOut className="size-[18px] text-slate-400" /> Sign out
        </button>
      </div>
    </aside>

    <div className="min-w-0">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-8">
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(!open)} aria-label="Open menu" aria-expanded={open} aria-controls="workspace-navigation"><Menu className="size-5" /></Button>
          <Link href={base} className="lg:hidden" aria-label="RxConnect overview"><BrandMark compact /></Link>
          <p className="hidden text-sm font-semibold text-slate-900 lg:block">{page === 'Profile' ? 'Profile & settings' : current}</p>
        </div>
        <Popover open={accountOpen} onOpenChange={setAccountOpen}>
          <PopoverTrigger render={<Button type="button" variant="ghost" className="h-11 gap-2.5 rounded-xl px-2 hover:bg-slate-50" aria-label="Open account menu" />}>
            <Avatar user={user} className="size-8 text-xs" />
            <span className="hidden max-w-48 text-left sm:block">
              <span className="block truncate text-sm font-semibold leading-tight text-slate-900">{name}</span>
              <span className="block text-xs leading-tight text-slate-500">{roleNames[user.role]}</span>
            </span>
            <ChevronDown className="hidden size-4 text-slate-500 sm:block" />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
            <div className="flex items-center gap-3 border-b border-slate-100 px-2 pb-3 pt-1">
              <Avatar user={user} />
              <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{name}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
            </div>
            <Link href={`${base}/profile`} onClick={() => setAccountOpen(false)} className="mt-1 flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"><UserRound className="size-4" /> Profile and password</Link>
            <button type="button" onClick={() => { setAccountOpen(false); onLogout(); }} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"><LogOut className="size-4" /> Sign out</button>
          </PopoverContent>
        </Popover>
      </header>
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">{children}</main>
    </div>
  </div>;
}
