'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleCheck, LoaderCircle, Search } from 'lucide-react';
import { FormField } from '@/components/molecules/form-field';
import { DateTimePicker } from '@/components/molecules/date-time-picker';
import { Feedback } from '@/components/molecules/feedback';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toaster';
import { createVisit, findPatient, visitKeys } from '../api';
import type { PatientSearch } from '../types';

export function VisitForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const notify = useToast();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [patient, setPatient] = useState<PatientSearch | null>(null);
  const [lookupError, setLookupError] = useState('');
  const lookup = useMutation({
    mutationFn: findPatient,
    onSuccess: (result) => { setPatient(result); setLookupError(result ? '' : 'No verified patient found with that email. Check the spelling or ask the patient to register first.'); },
  });
  const save = useMutation({
    mutationFn: createVisit,
    onSuccess: (visit) => {
      void queryClient.invalidateQueries({ queryKey: visitKeys.all });
      notify(visit.status === 'IN_PROGRESS' ? 'Visit started' : 'Visit scheduled', { description: `With ${patient?.fullName || patient?.email || 'the patient'}.` });
      router.push(`/doctor/visits/${visit.id}`);
    },
  });

  return <div className="space-y-6">
    <section className="space-y-3">
      <div className="flex items-center gap-2"><span className="flex size-6 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">1</span><h3 className="font-semibold text-slate-900">Find the patient</h3></div>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); if (email.trim()) lookup.mutate(email.trim()); }}>
        <div className="min-w-56 flex-1">
          <FormField label="Patient email" name="patientEmail" type="email" autoComplete="off" value={email} onChange={(event) => { setEmail(event.target.value); setPatient(null); setLookupError(''); }} placeholder="patient@example.com" hint="Use the exact email the patient registered with." autoFocus />
        </div>
        <Button type="submit" variant="outline" className="mb-6 h-11" disabled={!email.trim() || lookup.isPending}>
          {lookup.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />} Find
        </Button>
      </form>
      {lookup.isError && <Feedback message={lookup.error.message} />}
      {lookupError && <Feedback message={lookupError} />}
      {patient && <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
        <CircleCheck className="size-5 shrink-0 text-emerald-700" />
        <div className="min-w-0 text-sm"><p className="font-semibold text-emerald-950">{patient.fullName || 'Name not provided'}</p><p className="truncate text-emerald-900/75">{patient.email}</p></div>
      </div>}
    </section>

    <form className={`space-y-5 transition ${patient ? '' : 'pointer-events-none opacity-50'}`} onSubmit={(event) => {
      event.preventDefault();
      if (!patient) { setLookupError('Find a patient first.'); return; }
      const values = new FormData(event.currentTarget);
      const scheduledAt = String(values.get('scheduledAt') || '');
      save.mutate({ patientId: patient.id, ...(scheduledAt && { scheduledAt: new Date(scheduledAt).toISOString() }), notes: String(values.get('notes') || '').trim() });
    }}>
      <div className="flex items-center gap-2"><span className="flex size-6 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">2</span><h3 className="font-semibold text-slate-900">Schedule or start now</h3></div>
      <DateTimePicker label="Appointment (optional)" name="scheduledAt" hint="Pick a date to schedule it. Leave it empty to start the visit right away." />
      <div className="space-y-2">
        <Label htmlFor="new-visit-notes">Notes <span className="font-normal text-slate-500">(optional, only you can see these)</span></Label>
        <Textarea id="new-visit-notes" name="notes" maxLength={4000} rows={3} placeholder="Reason for visit, symptoms…" disabled={!patient} />
      </div>
      {save.isError && <Feedback message={save.error.message} />}
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={!patient || save.isPending}>{save.isPending ? 'Saving…' : 'Create visit'}</Button>
      </div>
    </form>
  </div>;
}
