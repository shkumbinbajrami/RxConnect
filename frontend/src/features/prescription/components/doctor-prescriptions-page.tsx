'use client';

import { useDeferredValue, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Feedback } from '@/components/molecules/feedback';
import { TableSkeleton } from '@/components/molecules/loading-state';
import { PageControls } from '@/components/molecules/page-controls';
import { SectionHeading } from '@/components/molecules/section-heading';
import { statusOptions } from '@/components/molecules/status-badge';
import { WorkspacePage } from '@/components/organisms/workspace-page';
import { TableFilters } from '@/components/molecules/table-filters';
import { initialChoice } from '@/lib/search-param';
import { prescriptionKeys, searchPrescriptions } from '../api';
import { prescriptionStatuses, type Prescription } from '../types';
import { DoctorPrescriptionTable } from './doctor-prescription-table';

function DoctorPrescriptionsContent({ userId }: { userId: string }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Prescription['status'] | ''>(() => initialChoice('status', prescriptionStatuses));
  const deferredSearch = useDeferredValue(search);
  const prescriptions = useQuery({ queryKey: [...prescriptionKeys.list(userId), page, limit, deferredSearch, status], queryFn: () => searchPrescriptions({ page, limit, search: deferredSearch, status }), placeholderData: keepPreviousData });

  return <div className="space-y-7">
    <SectionHeading eyebrow="Doctor workspace" title="Prescriptions" description="Every prescription you’ve written, across all visits. To write a new one, open a visit that is in progress." />
    <section className="space-y-4">
      <TableFilters
        loading={prescriptions.isFetching && !prescriptions.isPending}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchLabel="Search prescriptions"
        searchPlaceholder="Search by patient or medicine"
        filterId="prescription-status"
        filterLabel="Filter by prescription status"
        filterValue={status}
        filterOptions={statusOptions(prescriptionStatuses)}
        onFilterChange={(value) => { setStatus(value as Prescription['status'] | ''); setPage(1); }}
      />
      {prescriptions.isPending ? <TableSkeleton label="Loading prescriptions" /> : prescriptions.isError ? <Feedback message={prescriptions.error.message} /> : <>
        <DoctorPrescriptionTable prescriptions={prescriptions.data.items} showVisit filtered={Boolean(search || status)} />
        {prescriptions.data.total > 0 && <PageControls page={prescriptions.data.page} totalPages={prescriptions.data.totalPages} total={prescriptions.data.total} limit={limit} onPageChange={setPage} onLimitChange={(next) => { setLimit(next); setPage(1); }} />}
      </>}
    </section>
  </div>;
}

export function DoctorPrescriptionsPage() { return <WorkspacePage role="DOCTOR" page="Prescriptions">{(user) => <DoctorPrescriptionsContent userId={user.id} />}</WorkspacePage>; }
