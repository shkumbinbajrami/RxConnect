'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDeferredValue, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { WorkspacePage } from '@/components/organisms/workspace-page';
import { SectionHeading } from '@/components/molecules/section-heading';
import { Feedback } from '@/components/molecules/feedback';
import { EmptyState } from '@/components/molecules/empty-state';
import { TableSkeleton } from '@/components/molecules/loading-state';
import { PageControls } from '@/components/molecules/page-controls';
import { TableFilters } from '@/components/molecules/table-filters';
import { DateText } from '@/components/atoms/date-text';
import { DataTable } from '@/components/organisms/data-table';
import { StatusBadge, statusOptions } from '@/components/molecules/status-badge';
import { initialChoice, initialParam } from '@/lib/search-param';
import { PatientPrescriptionDrawer } from './patient-prescription-drawer';
import { getPrescription, prescriptionKeys, searchPrescriptions } from '../api';
import type { Prescription } from '../types';
import { medicineSummary } from '../utils';

const patientStatuses = ['ISSUED', 'DRAFT', 'EXPIRED', 'CANCELLED'] as const;

export function PatientPrescriptionsPage() { return <WorkspacePage role="PATIENT" page="Prescriptions">{(user) => <PatientPrescriptionContent userId={user.id} />}</WorkspacePage>; }

function PatientPrescriptionContent({ userId }: { userId: string }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Prescription['status'] | ''>(() => initialChoice('status', patientStatuses));
  const [selectedId, setSelectedId] = useState<string | null>(() => initialParam('open'));
  const deferredSearch = useDeferredValue(search);
  const prescriptions = useQuery({ queryKey: [...prescriptionKeys.list(userId), page, limit, deferredSearch, status], queryFn: () => searchPrescriptions({ page, limit, search: deferredSearch, status }), placeholderData: keepPreviousData });
  const fromPage = prescriptions.data?.items.find((item) => item.id === selectedId);
  // Links like ?open=<id> may point at a prescription that isn't on the current page.
  const direct = useQuery({ queryKey: [...prescriptionKeys.list(userId), 'detail', selectedId], queryFn: () => getPrescription(selectedId!), enabled: Boolean(selectedId) && !prescriptions.isPending && !fromPage });
  const selected = fromPage ?? (selectedId ? direct.data ?? null : null);
  const filtered = Boolean(search || status);

  return <div className="space-y-7">
    <SectionHeading eyebrow="Patient workspace" title="My prescriptions" description="Open a prescription to see your collection code, which pharmacies have your medicines, and what you’ve already collected." />
    <section className="space-y-4">
      <TableFilters
        loading={prescriptions.isFetching && !prescriptions.isPending}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchLabel="Search prescriptions"
        searchPlaceholder="Search by doctor or medicine"
        filterId="patient-prescription-status"
        filterLabel="Filter by prescription status"
        filterValue={status}
        filterOptions={statusOptions(patientStatuses)}
        onFilterChange={(value) => { setStatus(value as Prescription['status'] | ''); setPage(1); }}
      />
      {prescriptions.isPending ? <TableSkeleton label="Loading prescriptions" /> : prescriptions.isError ? <Feedback message={prescriptions.error.message} /> : <>
        {prescriptions.data.items.length === 0
          ? <EmptyState filtered={filtered} title={filtered ? 'No matching prescriptions' : 'No prescriptions yet'} description={filtered ? 'Try another search term or clear the filters.' : 'When your doctor issues a prescription, it will appear here with a code to collect it.'} />
          : <DataTable headers={['Medicines', 'Doctor', 'Valid until', 'Status', '']}>
            {prescriptions.data.items.map((prescription) => <tr key={prescription.id} className="cursor-pointer transition hover:bg-emerald-50/60" onClick={() => setSelectedId(prescription.id)}>
              <td className="max-w-72 px-4 py-4"><button type="button" className="line-clamp-2 text-left font-semibold text-slate-900 hover:text-emerald-800 hover:underline" onClick={(event) => { event.stopPropagation(); setSelectedId(prescription.id); }}>{medicineSummary(prescription.items)}</button></td>
              <td className="px-4 py-4">{prescription.doctor.fullName || 'Doctor'}</td>
              <td className="whitespace-nowrap px-4 py-4"><DateText value={prescription.expiresAt} dateOnly /></td>
              <td className="px-4 py-4"><StatusBadge status={prescription.status} /></td>
              <td className="w-10 px-4 py-4"><ChevronRight className="ml-auto size-4 text-slate-400" aria-hidden="true" /></td>
            </tr>)}
          </DataTable>}
        {prescriptions.data.total > 0 && <PageControls page={prescriptions.data.page} totalPages={prescriptions.data.totalPages} total={prescriptions.data.total} limit={limit} onPageChange={(next) => { setSelectedId(null); setPage(next); }} onLimitChange={(next) => { setSelectedId(null); setLimit(next); setPage(1); }} />}
      </>}
    </section>
    <PatientPrescriptionDrawer prescription={selected} onClose={() => setSelectedId(null)} />
  </div>;
}
