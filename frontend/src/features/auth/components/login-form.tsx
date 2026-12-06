'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { AuthShell } from '@/components/organisms/auth-shell';
import { FormField } from '@/components/molecules/form-field';
import { Feedback } from '@/components/molecules/feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';
import { rolePaths } from '@/lib/roles';
import { currentUserKey, getCurrentUser } from '../api';

function friendlyError(message: string) {
  if (/invalid login credentials/i.test(message)) return 'That email and password don’t match. Check them and try again.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email address first — check your inbox for the link.';
  if (/failed to fetch|network/i.test(message)) return 'We couldn’t reach RxConnect. Check your connection and try again.';
  return message;
}

export function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const login = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.session) throw new Error(error?.message ?? 'Unable to sign in.');
      try { return await getCurrentUser(data.session.access_token); }
      catch (error) { await supabase.auth.signOut(); throw error; }
    },
    onSuccess: (user) => {
      queryClient.setQueryData(currentUserKey, user);
      router.replace(rolePaths[user.role]);
    },
  });

  return <AuthShell eyebrow="Welcome back" title="Sign in to RxConnect" description="Continue to your workspace." footer={<>New to RxConnect? <Link href="/register" className="font-semibold text-emerald-700 hover:underline">Create an account</Link></>}>
    <Card className="gap-0 border border-slate-200 bg-white py-0 shadow-lg shadow-slate-200/50 ring-0">
      <CardContent className="p-6 sm:p-8">
        <form className="space-y-5" onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          login.mutate({ email: String(values.get('email')).trim(), password: String(values.get('password')) });
        }}>
          <FormField label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" required autoFocus />
          <FormField label="Password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required />
          {login.isError && <Feedback message={friendlyError(login.error.message)} />}
          <Button type="submit" size="lg" className="w-full" disabled={login.isPending}>
            {login.isPending ? <><LoaderCircle className="size-4 animate-spin" /> Signing in…</> : <>Sign in <ArrowRight className="size-4" /></>}
          </Button>
        </form>
      </CardContent>
    </Card>
  </AuthShell>;
}
