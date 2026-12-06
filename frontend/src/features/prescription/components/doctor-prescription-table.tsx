'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Info, Pencil, Send, Trash2 } from 'lucide-react';
import { DateText } from '@/components/atoms/date-text';
import { EmptyState } from '@/components/molecules/empty-state';
import { Feedback } from '@/components/molecules/feedback';
import { DataTable, TableActions } from '@/components/organisms/data-table';
import { SidePanel } from '@/components/organisms/side-panel';
import { StatusBadge } from '@/components/molecules/status-badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toaster';
import { cancelPrescription, deletePrescription, issuePrescription, prescriptionKeys } from '../api';
import type { Prescription } from '../types';
import { medicineSummary } from '../utils';
import { PrescriptionForm } from './prescription-form';
import { PrescriptionExpiryForm } from './prescription-expiry-form';
import { PrescriptionItems } from './prescription-card';

type PanelMode = 'view' | 'edit' | 'issue' | 'delete' | 'cancel';
const doneMessages = { issue: 'Prescription issued', cancel: 'Prescription cancelled', delete: 'Draft deleted' } as const;

/**
 * Lists a doctor's prescriptions. Inside a visit (`visitActive` known), drafts can be edited and issued.
 * In the cross-visit list (`showVisit`), people are sent to the visit for those steps.
 */
export function DoctorPrescriptionTable({ prescriptions, showVisit = false, visitActive = false, filtered = false }: {
  prescriptions: Prescription[];
  showVisit?: boolean;
  visitActive?: boolean;
  filtered?: boolean;
}) {
  const client = useQueryClient();
  const notify = useToast();
  const [selected, setSelected] = useState<Prescription | null>(null);
  const [mode, setMode] = useState<PanelMode>('view');
  const action = useMutation({
    mutationFn: async (input: { kind: 'issue' | 'cancel' | 'delete'; id: string; expiresAt?: string }) =>
      input.kind === 'issue' ? issuePrescription(input.id, input.expiresAt!) : input.kind === 'cancel' ? cancelPrescription(input.id) : deletePrescription(input.id),
    onSuccess: (_result, input) => {
      setSelected(null);
      setMode('view');
      notify(doneMessages[input.kind], input.kind === 'issue' ? { description: 'The patient can now collect the medicines with their code.' } : undefined);
      void client.invalidateQueries({ queryKey: prescriptionKeys.all });
    },
  });
  const open = (prescription: Prescription, nextMode: PanelMode) => { action.reset(); setSelected(prescription); setMode(nextMode); };
  const close = () => { setSelected(null); setMode('view'); };
  const canChangeDraft = (prescription: Prescription) => !showVisit && visitActive && prescription.status === 'DRAFT';

  if (prescriptions.length === 0) return <EmptyState
    filtered={filtered}
    title={filtered ? 'No matching prescriptions' : 'No prescriptions yet'}
    description={filtered ? 'Try another search term or clear the filters.' : 'Open a visit that is in progress to write a prescription.'}
    action={filtered ? undefined : <Button nativeButton={false} render={<Link href="/doctor/visits" />} variant="outline">Go to visits <ArrowRight className="size-4" /></Button>}
  />;

  return <>
    <DataTable headers={[...(showVisit ? ['Patient'] : []), 'Medicines', 'Created', 'Expires', 'Status', 'Actions']}>
      {prescriptions.map((prescription) => <tr key={prescription.id} className="cursor-pointer transition hover:bg-emerald-50/60" onClick={() => open(prescription, 'view')}>
        {showVisit && <td className="px-4 py-4 font-semibold text-slate-900">{prescription.patient.fullName || 'Patient'}</td>}
        <td className="max-w-72 px-4 py-4"><span className="line-clamp-2 font-medium text-slate-800">{medicineSummary(prescription.items)}</span></td>
        <td className="whitespace-nowrap px-4 py-4"><DateText value={prescription.createdAt} dateOnly /></td>
        <td className="whitespace-nowrap px-4 py-4"><DateText value={prescription.expiresAt} dateOnly fallback="Not issued" /></td>
        <td className="px-4 py-4"><StatusBadge status={prescription.status} /></td>
        <td className="px-4 py-4" onClick={(event) => event.stopPropagation()}>
          <TableActions>
            {canChangeDraft(prescription) && <Button size="sm" onClick={() => open(prescription, 'issue')}><Send className="size-3.5" /> Issue</Button>}
            <Button size="sm" variant="outline" onClick={() => open(prescription, 'view')}>View</Button>
          </TableActions>
        </td>
      </tr>)}
    </DataTable>

    <SidePanel
      open={Boolean(selected)}
      onClose={close}
      title={selected ? `Prescription for ${selected.patient.fullName || 'patient'}` : ''}
      description={mode === 'edit' ? 'Update the medicines in this draft.' : mode === 'issue' ? 'Choose how long the prescription stays valid.' : 'Medicines and instructions.'}
      badge={selected && <StatusBadge status={selected.status} />}
      footer={selected && mode === 'view' && <div className="flex flex-wrap justify-end gap-2">
        {!showVisit && selected.status === 'DRAFT' && <Button variant="ghost" className="mr-auto text-red-700 hover:bg-red-50 hover:text-red-800" onClick={() => setMode('delete')}><Trash2 className="size-4" /> Delete draft</Button>}
        {canChangeDraft(selected) && <>
          <Button variant="outline" onClick={() => setMode('edit')}><Pencil className="size-4" /> Edit</Button>
          <Button onClick={() => setMode('issue')}><Send className="size-4" /> Issue prescription</Button>
        </>}
        {selected.status === 'ISSUED' && <Button variant="outline" className="text-red-700 hover:bg-red-50 hover:text-red-800" onClick={() => setMode('cancel')}>Cancel prescription</Button>}
        {showVisit && <Button nativeButton={false} render={<Link href={`/doctor/visits/${selected.visitId}`} />} variant="outline" onClick={close}>Open visit <ArrowRight className="size-4" /></Button>}
      </div>}
    >
      {selected && <div className="space-y-6">
        {mode !== 'edit' && <>
          <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div><span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Created</span><DateText value={selected.createdAt} /></div>
            <div><span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Expires</span><DateText value={selected.expiresAt} dateOnly fallback="Set when issued" /></div>
          </div>
          <PrescriptionItems prescription={selected} />
        </>}
        {showVisit && selected.status === 'DRAFT' && mode === 'view' && <p className="flex items-start gap-2 rounded-xl bg-sky-50 p-4 text-sm text-sky-900"><Info className="mt-0.5 size-4 shrink-0" /> To edit or issue this draft, open its visit while the visit is in progress.</p>}
        {mode === 'edit' && <PrescriptionForm key={selected.id} visitId={selected.visitId} draft={selected} onSaved={() => { close(); notify('Draft updated'); }} onCancel={() => setMode('view')} />}
        {mode === 'issue' && <PrescriptionExpiryForm pending={action.isPending} onIssue={(expiresAt) => action.mutate({ kind: 'issue', id: selected.id, expiresAt })} onCancel={() => setMode('view')} />}
        {mode === 'cancel' && <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm">
          <p className="font-semibold text-red-950">Cancel this prescription?</p>
          <p className="text-red-900">The patient’s code will stop working, and no more medicines can be dispensed from it. This can’t be undone.</p>
          <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => setMode('view')}>Keep prescription</Button><Button type="button" className="bg-red-600 text-white hover:bg-red-700" disabled={action.isPending} onClick={() => action.mutate({ kind: 'cancel', id: selected.id })}>{action.isPending ? 'Cancelling…' : 'Cancel prescription'}</Button></div>
        </div>}
        {mode === 'delete' && <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm">
          <p className="font-semibold text-red-950">Delete this draft?</p>
          <p className="text-red-900">The draft will be removed. You can write a new prescription while the visit is in progress.</p>
          <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => setMode('view')}>Keep draft</Button><Button type="button" className="bg-red-600 text-white hover:bg-red-700" disabled={action.isPending} onClick={() => action.mutate({ kind: 'delete', id: selected.id })}>{action.isPending ? 'Deleting…' : 'Delete draft'}</Button></div>
        </div>}
        {action.isError && <Feedback message={action.error.message} />}
      </div>}
    </SidePanel>
  </>;
}
