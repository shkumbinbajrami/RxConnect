'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowRight, CircleCheck, HeartPulse, LoaderCircle, Pill, Stethoscope, type LucideIcon } from 'lucide-react';
import { AuthShell } from '@/components/organisms/auth-shell';
import { FormField } from '@/components/molecules/form-field';
import { Feedback } from '@/components/molecules/feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { registerAccount } from '../api';
import type { Role } from '@/lib/roles';

type PublicRole = Exclude<Role, 'ADMIN'>;

const roleChoices: { value: PublicRole; label: string; description: string; icon: LucideIcon }[] = [
  { value: 'PATIENT', label: 'Patient', description: 'See your prescriptions and collect them at a pharmacy', icon: HeartPulse },
  { value: 'DOCTOR', label: 'Doctor', description: 'Run visits and write digital prescriptions', icon: Stethoscope },
  { value: 'PHARMACY', label: 'Pharmacy', description: 'Fill prescriptions and manage your stock', icon: Pill },
];

export function RegisterForm() {
  const [role, setRole] = useState<PublicRole>('PATIENT');
  const register = useMutation({ mutationFn: registerAccount });

  return <AuthShell eyebrow="Join RxConnect" title="Create your account" description="Pick how you’ll use RxConnect. You can add your details after signing in." footer={<>Already have an account? <Link href="/login" className="font-semibold text-emerald-700 hover:underline">Sign in</Link></>}>
    <Card className="gap-0 border border-slate-200 bg-white py-0 shadow-lg shadow-slate-200/50 ring-0">
      <CardContent className="p-6 sm:p-8">
        {register.isSuccess ? <div role="status" className="space-y-4 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CircleCheck className="size-6" /></span>
          <h2 className="text-xl font-semibold">Your account is ready</h2>
          <p className="text-sm text-slate-600">Sign in to open your {roleChoices.find((choice) => choice.value === role)?.label.toLowerCase()} workspace.</p>
          <Button nativeButton={false} render={<Link href="/login" />} size="lg" className="w-full">Go to sign in <ArrowRight className="size-4" /></Button>
        </div> : <form className="space-y-5" onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          register.mutate({ email: String(values.get('email')).trim(), password: String(values.get('password')), role });
        }}>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium text-slate-900">I’m joining as</legend>
            <div className="grid gap-2">{roleChoices.map(({ value, label, description, icon: Icon }) => {
              const checked = role === value;
              return <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition has-focus-visible:ring-3 has-focus-visible:ring-emerald-200 ${checked ? 'border-emerald-600 bg-emerald-50/70' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}>
                <input type="radio" name="role" value={value} checked={checked} onChange={() => setRole(value)} className="sr-only" />
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${checked ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'}`}><Icon className="size-5" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-900">{label}</span><span className="block text-xs text-slate-500">{description}</span></span>
                <span className={`size-4 shrink-0 rounded-full border-2 ${checked ? 'border-emerald-700 bg-emerald-700 shadow-[inset_0_0_0_2px_white]' : 'border-slate-300'}`} aria-hidden="true" />
              </label>;
            })}</div>
          </fieldset>
          <FormField label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          <FormField label="Password" name="password" type="password" autoComplete="new-password" placeholder="Create a password" minLength={8} required hint="At least 8 characters." />
          {register.isError && <Feedback message={register.error.message} />}
          <Button type="submit" size="lg" className="w-full" disabled={register.isPending}>
            {register.isPending ? <><LoaderCircle className="size-4 animate-spin" /> Creating account…</> : <>Create account <ArrowRight className="size-4" /></>}
          </Button>
        </form>}
      </CardContent>
    </Card>
  </AuthShell>;
}
