'use client';

import { useDeferredValue, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { PageControls } from '@/components/molecules/page-controls';
import { TableFilters } from '@/components/molecules/table-filters';
import { TableSkeleton } from '@/components/molecules/loading-state';
import { statusOptions } from '@/components/molecules/status-badge';
import { WorkspacePage } from '@/components/organisms/workspace-page';
import { SectionHeading } from '@/components/molecules/section-heading';
import { Feedback } from '@/components/molecules/feedback';
import { initialChoice } from '@/lib/search-param';
import { searchVisits, visitKeys } from '../api';
import { visitStatuses, type VisitStatus } from '../types';
import { VisitList } from './visit-list';

export function PatientVisitsPage() { return <WorkspacePage role="PATIENT" page="Visits">{(user) => <PatientVisitsContent userId={user.id} />}</WorkspacePage>; }

function PatientVisitsContent({ userId }: { userId: string }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<VisitStatus | ''>(() => initialChoice('status', visitStatuses));
  const deferredSearch = useDeferredValue(search);
  const visits = useQuery({ queryKey: [...visitKeys.list(userId), page, limit, deferredSearch, status], queryFn: () => searchVisits({ page, limit, search: deferredSearch, status }), placeholderData: keepPreviousData });

  return <div className="space-y-7">
    <SectionHeading eyebrow="Patient workspace" title="My visits" description="Your upcoming appointments and past visits with your doctors." />
    <section className="space-y-4">
      <TableFilters
        loading={visits.isFetching && !visits.isPending}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchLabel="Search visits"
        searchPlaceholder="Search by doctor"
        filterId="patient-visit-status"
        filterLabel="Filter by visit status"
        filterValue={status}
        filterOptions={statusOptions(visitStatuses)}
        onFilterChange={(value) => { setStatus(value as VisitStatus | ''); setPage(1); }}
      />
      {visits.isPending ? <TableSkeleton label="Loading visits" /> : visits.isError ? <Feedback message={visits.error.message} /> : <>
        <VisitList visits={visits.data.items} role="PATIENT" filtered={Boolean(search || status)} />
        {visits.data.total > 0 && <PageControls page={visits.data.page} totalPages={visits.data.totalPages} total={visits.data.total} limit={limit} onPageChange={setPage} onLimitChange={(next) => { setLimit(next); setPage(1); }} />}
      </>}
    </section>
  </div>;
}
