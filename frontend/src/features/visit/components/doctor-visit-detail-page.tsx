'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CalendarDays, CircleCheck, ClipboardList, LockKeyhole, Play, Plus, TriangleAlert } from 'lucide-react';
import { DateText } from '@/components/atoms/date-text';
import { DateTimePicker } from '@/components/molecules/date-time-picker';
import { Feedback } from '@/components/molecules/feedback';
import { ConfirmAction } from '@/components/molecules/confirm-action';
import { BlockSkeleton } from '@/components/molecules/loading-state';
import { WorkspacePage } from '@/components/organisms/workspace-page';
import { SidePanel } from '@/components/organisms/side-panel';
import { StatusBadge } from '@/components/molecules/status-badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toaster';
import { DoctorPrescriptionTable } from '@/features/prescription/components/doctor-prescription-table';
import { PrescriptionForm } from '@/features/prescription/components/prescription-form';
import { listVisitPrescriptions, prescriptionKeys } from '@/features/prescription/api';
import { deleteVisit, getVisit, updateVisit, visitAction, visitKeys } from '../api';
import type { Visit } from '../types';

type Transition = 'start' | 'complete' | 'cancel' | 'discontinue';
const transitionMessages: Record<Transition, string> = {
  start: 'Visit started', complete: 'Visit completed', cancel: 'Visit cancelled', discontinue: 'Visit discontinued',
};

function VisitNotes({ visit }: { visit: Visit }) {
  const client = useQueryClient();
  const notify = useToast();
  const editable = visit.status === 'PLANNED' || visit.status === 'IN_PROGRESS';
  const [notes, setNotes] = useState(visit.notes || '');
  const dirty = notes.trim() !== (visit.notes || '').trim();
  const save = useMutation({
    mutationFn: (value: string) => updateVisit(visit.id, { notes: value }),
    onSuccess: () => { notify('Notes saved'); void client.invalidateQueries({ queryKey: visitKeys.all }); },
  });

  return <form className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" onSubmit={(event) => { event.preventDefault(); save.mutate(notes.trim()); }}>
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><ClipboardList className="size-5" /></span>
        <div><h2 className="text-lg font-semibold text-slate-900">Consultation notes</h2><p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500"><LockKeyhole className="size-3.5" /> Only you can see these notes</p></div>
      </div>
      {editable && <span className="shrink-0 text-xs font-medium text-slate-500" aria-live="polite">{save.isPending ? 'Saving…' : dirty ? 'Unsaved changes' : save.isSuccess ? 'All changes saved' : ''}</span>}
    </div>
    <label htmlFor="visit-notes" className="sr-only">Doctor notes</label>
    <Textarea
      id="visit-notes"
      value={notes}
      onChange={(event) => setNotes(event.target.value)}
      maxLength={4000}
      rows={8}
      disabled={!editable}
      className="min-h-44"
      placeholder={editable ? 'Symptoms, discussion, examination, assessment, and next steps…' : 'No notes were recorded for this visit.'}
    />
    {save.isError && <Feedback message={save.error.message} />}
    {editable && <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-slate-400">{notes.length}/4000</span>
      <Button type="submit" disabled={save.isPending || !dirty}>{save.isPending ? 'Saving…' : 'Save notes'}</Button>
    </div>}
  </form>;
}

function VisitSchedule({ visit }: { visit: Visit }) {
  const client = useQueryClient();
  const notify = useToast();
  const save = useMutation({
    mutationFn: (scheduledAt: string | null) => updateVisit(visit.id, { scheduledAt }),
    onSuccess: () => { notify('Appointment updated'); void client.invalidateQueries({ queryKey: visitKeys.all }); },
  });
  return <form key={visit.updatedAt} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={(event) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('scheduledAt') || '');
    save.mutate(value ? new Date(value).toISOString() : null);
  }}>
    <div className="flex items-center gap-2"><CalendarDays className="size-4 text-emerald-700" /><h2 className="font-semibold text-slate-900">Reschedule</h2></div>
    <DateTimePicker name="scheduledAt" label="Appointment time" initialValue={visit.scheduledAt} />
    {save.isError && <Feedback message={save.error.message} />}
    <Button type="submit" variant="outline" disabled={save.isPending} className="w-full">{save.isPending ? 'Saving…' : 'Save appointment'}</Button>
  </form>;
}

function DoctorVisitDetailContent({ userId, visitId }: { userId: string; visitId: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const notify = useToast();
  const visit = useQuery({ queryKey: ['visits', visitId], queryFn: () => getVisit(visitId) });
  const prescriptions = useQuery({ queryKey: [...prescriptionKeys.list(userId), visitId], queryFn: () => listVisitPrescriptions(visitId) });
  const [addingPrescription, setAddingPrescription] = useState(false);
  const [confirming, setConfirming] = useState<'cancel' | 'delete' | 'discontinue' | null>(null);
  const transition = useMutation({
    mutationFn: (action: Transition) => visitAction(visitId, action),
    onSuccess: (_visit, action) => { setConfirming(null); notify(transitionMessages[action]); void client.invalidateQueries({ queryKey: visitKeys.all }); },
  });
  const remove = useMutation({
    mutationFn: () => deleteVisit(visitId),
    onSuccess: () => { setConfirming(null); notify('Visit deleted'); void client.invalidateQueries({ queryKey: visitKeys.all }); router.push('/doctor/visits'); },
  });

  if (visit.isPending) return <div className="space-y-5"><BlockSkeleton className="h-36" label="Loading visit" /><BlockSkeleton className="h-72" /></div>;
  if (visit.isError) return <div className="space-y-4"><Button nativeButton={false} render={<Link href="/doctor/visits" />} variant="ghost"><ArrowLeft className="size-4" /> All visits</Button><Feedback message={visit.error.message} /></div>;

  const current = visit.data;
  const related = prescriptions.data ?? [];
  const drafts = related.filter((item) => item.status === 'DRAFT').length;
  const planned = current.status === 'PLANNED';
  const active = current.status === 'IN_PROGRESS';
  const pending = transition.isPending || remove.isPending;

  return <div className="space-y-6">
    <Button nativeButton={false} render={<Link href="/doctor/visits" />} variant="ghost" className="-ml-2 text-slate-600"><ArrowLeft className="size-4" /> All visits</Button>

    <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3"><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Patient visit</p><StatusBadge status={current.status} /></div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{current.patientName || 'Patient'}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {planned && <Button size="lg" disabled={pending} onClick={() => transition.mutate('start')}><Play className="size-4" /> Start visit</Button>}
          {active && <Button size="lg" disabled={pending} onClick={() => transition.mutate('complete')}><CircleCheck className="size-4" /> Complete visit</Button>}
        </div>
      </div>
      <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-3">
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Scheduled</dt><dd className="mt-1 font-medium text-slate-800"><DateText value={current.scheduledAt} fallback="Not scheduled" /></dd></div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Started</dt><dd className="mt-1 font-medium text-slate-800"><DateText value={current.startedAt} fallback="Not started" /></dd></div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ended</dt><dd className="mt-1 font-medium text-slate-800"><DateText value={current.endedAt} fallback="—" /></dd></div>
      </dl>
      {active && drafts > 0 && <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-700" />
        <p>{drafts === 1 ? 'One prescription is' : `${drafts} prescriptions are`} still a draft. Issue {drafts === 1 ? 'it' : 'them'} below so the patient can collect the medicines.</p>
      </div>}
      {transition.isError && <div className="mt-4"><Feedback message={transition.error.message} /></div>}
    </header>

    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <VisitNotes key={current.id} visit={current} />
      <aside className="space-y-5">
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">What happens next</h2>
          <p className="text-sm text-slate-600">{planned ? 'Start the visit when the patient arrives. You can then write prescriptions.' : active ? 'Write any prescriptions, then complete the visit.' : 'This visit has ended. Notes and prescriptions are kept for reference.'}</p>
          {planned && <div className="space-y-2 pt-1">
            <Button variant="outline" disabled={pending} onClick={() => setConfirming('cancel')} className="w-full">Cancel appointment</Button>
            <Button variant="ghost" disabled={pending} onClick={() => setConfirming('delete')} className="w-full text-red-700 hover:bg-red-50 hover:text-red-800">Delete visit</Button>
          </div>}
          {active && <Button variant="outline" disabled={pending} onClick={() => setConfirming('discontinue')} className="w-full">End without completing</Button>}
        </section>
        {planned && <VisitSchedule visit={current} />}
      </aside>
    </div>

    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-semibold text-slate-900">Prescriptions</h2><p className="mt-0.5 text-sm text-slate-500">Medicines prescribed during this visit.</p></div>
        {active && <Button onClick={() => setAddingPrescription(true)}><Plus className="size-4" /> Write prescription</Button>}
      </div>
      {prescriptions.isPending ? <BlockSkeleton className="h-24" label="Loading prescriptions" /> : prescriptions.isError ? <Feedback message={prescriptions.error.message} /> : related.length ? <DoctorPrescriptionTable prescriptions={related} visitActive={active} /> : <div className="flex items-start gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-5">
        <ClipboardList className="mt-0.5 size-5 shrink-0 text-slate-400" />
        <div>
          <p className="font-medium text-slate-800">No prescriptions yet</p>
          <p className="mt-1 text-sm text-slate-500">{planned ? 'Start the visit to write a prescription.' : active ? 'Write a prescription if the patient needs medicines.' : 'No prescriptions were written during this visit.'}</p>
        </div>
      </div>}
    </section>

    <SidePanel open={addingPrescription && active} onClose={() => setAddingPrescription(false)} title="Write prescription" description={`For ${current.patientName || 'this patient'}. It is saved as a draft until you issue it.`}>
      {addingPrescription && <PrescriptionForm visitId={visitId} onSaved={() => { setAddingPrescription(false); notify('Prescription saved as draft', { description: 'Issue it so the patient can collect the medicines.' }); }} onCancel={() => setAddingPrescription(false)} />}
    </SidePanel>

    <ConfirmAction
      open={confirming !== null}
      title={confirming === 'delete' ? 'Delete this visit?' : confirming === 'cancel' ? 'Cancel this appointment?' : 'End visit without completing?'}
      description={confirming === 'delete' ? 'The visit and its notes will be removed permanently.' : confirming === 'cancel' ? 'The appointment will be marked as cancelled. The patient will see this in their visits.' : 'The consultation will end and be marked as discontinued instead of completed.'}
      actionLabel={confirming === 'delete' ? 'Delete visit' : confirming === 'cancel' ? 'Cancel appointment' : 'End visit'}
      cancelLabel="Go back"
      destructive={confirming === 'delete'}
      pending={pending}
      error={transition.isError ? transition.error.message : remove.isError ? remove.error.message : undefined}
      onConfirm={() => { if (confirming === 'delete') remove.mutate(); else if (confirming) transition.mutate(confirming); }}
      onClose={() => { setConfirming(null); transition.reset(); remove.reset(); }}
    />
  </div>;
}

export function DoctorVisitDetailPage({ visitId }: { visitId: string }) { return <WorkspacePage role="DOCTOR" page="Visits">{(user) => <DoctorVisitDetailContent userId={user.id} visitId={visitId} />}</WorkspacePage>; }
