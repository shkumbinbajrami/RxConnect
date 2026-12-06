'use client';

import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AuthShell } from '@/components/organisms/auth-shell';
import { FormField } from '@/components/molecules/form-field';
import { Feedback } from '@/components/molecules/feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';
import { currentUserKey } from '../api';

export function PasswordSetupForm({ onComplete }: { onComplete: () => void }) {
  const queryClient = useQueryClient();
  const setup = useMutation({
    mutationFn: async (password: string) => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await supabase.auth.signOut();
      queryClient.removeQueries({ queryKey: currentUserKey });
    },
    onSuccess: () => { window.history.replaceState(null, '', '/login'); onComplete(); },
  });
  return <AuthShell eyebrow="One last step" title="Set your password" description="You’ve been invited to RxConnect. Choose a password to finish setting up your account." footer={<Link href="/login" className="font-semibold text-emerald-700 hover:underline">Back to sign in</Link>}>
    <Card className="border border-slate-200 bg-white py-0 shadow-lg shadow-slate-200/50 ring-0"><CardContent className="p-6 sm:p-8"><form className="space-y-5" onSubmit={(event) => { event.preventDefault(); setup.mutate(String(new FormData(event.currentTarget).get('password'))); }}>
      <FormField label="New password" name="password" type="password" autoComplete="new-password" minLength={8} required hint="At least 8 characters." autoFocus />
      {setup.isError && <Feedback message={setup.error.message} />}
      <Button type="submit" size="lg" className="w-full" disabled={setup.isPending}>{setup.isPending ? 'Saving…' : 'Save password and continue'}</Button>
    </form></CardContent></Card>
  </AuthShell>;
}
