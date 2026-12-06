'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { DateText } from '@/components/atoms/date-text';
import { EmptyState } from '@/components/molecules/empty-state';
import { DataTable } from '@/components/organisms/data-table';
import { StatusBadge } from '@/components/molecules/status-badge';
import type { Visit } from '../types';

export function VisitList({ visits, role, filtered = false, emptyAction }: { visits: Visit[]; role: 'DOCTOR' | 'PATIENT'; filtered?: boolean; emptyAction?: React.ReactNode }) {
  const router = useRouter();
  const base = `/${role.toLowerCase()}/visits`;
  if (visits.length === 0) return <EmptyState
    filtered={filtered}
    title={filtered ? 'No matching visits' : 'No visits yet'}
    description={filtered ? 'Try another search term or clear the filters.' : role === 'DOCTOR' ? 'Create a visit when a patient arrives, or schedule one ahead of time.' : 'When your doctor books or starts a visit with you, it will appear here.'}
    action={filtered ? undefined : emptyAction}
  />;
  return <DataTable headers={[role === 'DOCTOR' ? 'Patient' : 'Doctor', 'Date', 'Status', ...(role === 'DOCTOR' ? ['Notes'] : []), '']}>
    {visits.map((visit) => <tr key={visit.id} className="cursor-pointer transition hover:bg-emerald-50/60" onClick={() => router.push(`${base}/${visit.id}`)}>
      <td className="px-4 py-4 font-semibold text-slate-900">
        <Link href={`${base}/${visit.id}`} className="hover:text-emerald-800 hover:underline" onClick={(event) => event.stopPropagation()}>{role === 'DOCTOR' ? visit.patientName || 'Patient' : visit.doctorName || 'Doctor'}</Link>
      </td>
      <td className="whitespace-nowrap px-4 py-4"><DateText value={visit.scheduledAt || visit.startedAt || visit.createdAt} /></td>
      <td className="px-4 py-4"><StatusBadge status={visit.status} /></td>
      {role === 'DOCTOR' && <td className="max-w-56 truncate px-4 py-4 text-slate-500" title={visit.notes || ''}>{visit.notes || '—'}</td>}
      <td className="w-10 px-4 py-4 text-right"><ChevronRight className="ml-auto size-4 text-slate-400" aria-hidden="true" /></td>
    </tr>)}
  </DataTable>;
}
