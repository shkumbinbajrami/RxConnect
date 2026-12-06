'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { WifiOff } from 'lucide-react';
import { BrandMark } from '@/components/atoms/brand-mark';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AuthError } from '@/features/auth/api';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import type { CurrentUser } from '@/features/auth/types';
import { rolePaths, type Role } from '@/lib/roles';
import { supabase } from '@/lib/supabase';
import { DashboardShell, type WorkspacePageName } from './dashboard-shell';

function WorkspaceSkeleton() {
  return <div role="status" aria-label="Loading your workspace" className="min-h-screen bg-[#f5f8f6] lg:grid lg:grid-cols-[260px_1fr]">
    <div className="hidden border-r border-slate-200 bg-white px-6 py-6 lg:block">
      <BrandMark />
      <div className="mt-12 space-y-3">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-9 w-full" />)}</div>
    </div>
    <div>
      <div className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8"><Skeleton className="h-5 w-32" /><Skeleton className="size-9 rounded-full" /></div>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-8">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-96 max-w-full" />
        <div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-28 rounded-2xl" />)}</div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
    <span className="sr-only">Loading your workspace…</span>
  </div>;
}

export function WorkspacePage({ role, page, children }: {
  role: Role;
  page: WorkspacePageName;
  children: (user: CurrentUser) => React.ReactNode;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user, error, isPending, refetch, isRefetching } = useCurrentUser();
  const signedOut = error instanceof AuthError && (error.status === 401 || error.status === 403);

  useEffect(() => {
    if (user && user.role !== role) router.replace(rolePaths[user.role]);
    if (signedOut) router.replace('/login');
  }, [user, signedOut, role, router]);

  async function logout() {
    await supabase.auth.signOut();
    queryClient.clear();
    router.replace('/login');
  }

  if (isPending || (user && user.role !== role) || signedOut) return <WorkspaceSkeleton />;
  if (error || !user) return <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f5f8f6] p-6 text-center">
    <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-slate-500 shadow-sm"><WifiOff className="size-6" /></span>
    <h1 className="text-xl font-semibold">We couldn’t load your workspace</h1>
    <p className="max-w-sm text-sm text-slate-600">This is usually a connection problem. Check your internet connection and try again.</p>
    <Button size="lg" disabled={isRefetching} onClick={() => void refetch()}>{isRefetching ? 'Trying again…' : 'Try again'}</Button>
  </main>;

  return <DashboardShell user={user} page={page} onLogout={() => void logout()}>{children(user)}</DashboardShell>;
}
