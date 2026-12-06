import { Pill } from 'lucide-react';
import { DateText } from '@/components/atoms/date-text';
import { StatusBadge } from '@/components/molecules/status-badge';
import type { Prescription } from '../types';

/** The medicines on a prescription, with remaining quantity and dosage instructions. */
export function PrescriptionItems({ prescription }: { prescription: Prescription }) {
  return <section className="space-y-3">
    <h3 className="text-sm font-semibold text-slate-900">Medicines ({prescription.items.length})</h3>
    <ul className="space-y-2">
      {prescription.items.map((item) => {
        const done = item.remaining === 0;
        return <li key={item.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Pill className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <p className="font-semibold text-slate-900">{item.medicineName}{item.strength ? ` ${item.strength}` : ''}</p>
                <p className={`text-sm font-medium tabular-nums ${done ? 'text-slate-500' : 'text-emerald-800'}`}>{done ? 'Fully collected' : `${item.remaining} of ${item.quantity} ${item.unit} left`}</p>
              </div>
              {item.form && <p className="text-xs capitalize text-slate-500">{item.form}</p>}
              <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{item.dosageInstructions}</p>
            </div>
          </div>
        </li>;
      })}
    </ul>
  </section>;
}

export function PrescriptionCard({ prescription, children }: { prescription: Prescription; children?: React.ReactNode }) {
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-slate-50 p-4">
      <div className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
        <div><span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Patient</span><span className="font-medium text-slate-900">{prescription.patient.fullName || 'Patient'}</span></div>
        <div><span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Doctor</span><span className="font-medium text-slate-900">{prescription.doctor.fullName || 'Doctor'}</span></div>
        <div><span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Issued</span><DateText value={prescription.issuedAt || prescription.createdAt} dateOnly /></div>
        <div><span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Valid until</span><DateText value={prescription.expiresAt} dateOnly /></div>
      </div>
      <StatusBadge status={prescription.status} />
    </div>
    <PrescriptionItems prescription={prescription} />
    {children}
  </div>;
}
