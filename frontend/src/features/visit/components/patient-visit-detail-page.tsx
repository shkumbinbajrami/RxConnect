'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ChevronRight, ClipboardList } from 'lucide-react';
import { DateText } from '@/components/atoms/date-text';
import { Feedback } from '@/components/molecules/feedback';
import { BlockSkeleton } from '@/components/molecules/loading-state';
import { WorkspacePage } from '@/components/organisms/workspace-page';
import { DataTable } from '@/components/organisms/data-table';
import { StatusBadge } from '@/components/molecules/status-badge';
import { Button } from '@/components/ui/button';
import { PatientPrescriptionDrawer } from '@/features/prescription/components/patient-prescription-drawer';
import { listVisitPrescriptions, prescriptionKeys } from '@/features/prescription/api';
import { medicineSummary } from '@/features/prescription/utils';
import { getVisit, visitKeys } from '../api';

function PatientVisitContent({ userId, visitId }: { userId: string; visitId: string }) {
  const visit = useQuery({ queryKey: [...visitKeys.list(userId), visitId], queryFn: () => getVisit(visitId) });
  const prescriptions = useQuery({ queryKey: [...prescriptionKeys.list(userId), visitId], queryFn: () => listVisitPrescriptions(visitId) });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const back = <Button nativeButton={false} render={<Link href="/patient/visits" />} variant="ghost" className="-ml-2 text-slate-600"><ArrowLeft className="size-4" /> All visits</Button>;

  if (visit.isPending) return <div className="space-y-5"><BlockSkeleton className="h-36" label="Loading visit" /><BlockSkeleton className="h-48" /></div>;
  if (visit.isError) return <div className="space-y-4">{back}<Feedback message={visit.error.message} /></div>;

  const current = visit.data;
  const visible = prescriptions.data ?? [];
  const selected = visible.find((item) => item.id === selectedId) ?? null;

  return <div className="space-y-6">
    {back}
    <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center gap-3"><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Your visit</p><StatusBadge status={current.status} /></div>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Visit with {current.doctorName || 'your doctor'}</h1>
      <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-3">
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Appointment</dt><dd className="mt-1 font-medium text-slate-800"><DateText value={current.scheduledAt} fallback="Walk-in" /></dd></div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Started</dt><dd className="mt-1 font-medium text-slate-800"><DateText value={current.startedAt} fallback="Not started yet" /></dd></div>
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ended</dt><dd className="mt-1 font-medium text-slate-800"><DateText value={current.endedAt} /></dd></div>
      </dl>
    </header>

    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div><h2 className="text-lg font-semibold text-slate-900">Prescriptions from this visit</h2><p className="mt-0.5 text-sm text-slate-500">Open one to see your collection code and where to collect it.</p></div>
      {prescriptions.isPending ? <BlockSkeleton className="h-24" label="Loading prescriptions" /> : prescriptions.isError ? <Feedback message={prescriptions.error.message} /> : visible.length === 0
        ? <div className="flex items-start gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-5"><ClipboardList className="mt-0.5 size-5 shrink-0 text-slate-400" /><div><p className="font-medium text-slate-800">No prescriptions</p><p className="mt-1 text-sm text-slate-500">If your doctor prescribes medicines during this visit, they will appear here.</p></div></div>
        : <DataTable headers={['Medicines', 'Valid until', 'Status', '']}>
          {visible.map((prescription) => <tr key={prescription.id} className="cursor-pointer transition hover:bg-emerald-50/60" onClick={() => setSelectedId(prescription.id)}>
            <td className="max-w-80 px-4 py-4"><button type="button" className="line-clamp-2 text-left font-semibold text-slate-900 hover:text-emerald-800 hover:underline" onClick={(event) => { event.stopPropagation(); setSelectedId(prescription.id); }}>{medicineSummary(prescription.items)}</button></td>
            <td className="whitespace-nowrap px-4 py-4"><DateText value={prescription.expiresAt} dateOnly /></td>
            <td className="px-4 py-4"><StatusBadge status={prescription.status} /></td>
            <td className="w-10 px-4 py-4"><ChevronRight className="ml-auto size-4 text-slate-400" aria-hidden="true" /></td>
          </tr>)}
        </DataTable>}
    </section>
    <PatientPrescriptionDrawer prescription={selected} onClose={() => setSelectedId(null)} />
  </div>;
}

export function PatientVisitDetailPage({ visitId }: { visitId: string }) { return <WorkspacePage role="PATIENT" page="Visits">{(user) => <PatientVisitContent userId={user.id} visitId={visitId} />}</WorkspacePage>; }
