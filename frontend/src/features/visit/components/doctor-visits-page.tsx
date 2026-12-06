'use client';

import { useDeferredValue, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { WorkspacePage } from '@/components/organisms/workspace-page';
import { SidePanel } from '@/components/organisms/side-panel';
import { SectionHeading } from '@/components/molecules/section-heading';
import { Feedback } from '@/components/molecules/feedback';
import { TableSkeleton } from '@/components/molecules/loading-state';
import { PageControls } from '@/components/molecules/page-controls';
import { statusOptions } from '@/components/molecules/status-badge';
import { TableFilters } from '@/components/molecules/table-filters';
import { Button } from '@/components/ui/button';
import { initialChoice, initialParam } from '@/lib/search-param';
import { searchVisits, visitKeys } from '../api';
import { visitStatuses, type VisitStatus } from '../types';
import { VisitForm } from './visit-form';
import { VisitList } from './visit-list';

function DoctorVisitsContent({ userId }: { userId: string }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<VisitStatus | ''>(() => initialChoice('status', visitStatuses));
  const [addingVisit, setAddingVisit] = useState(() => initialParam('new') !== null);
  const deferredSearch = useDeferredValue(search);
  const visits = useQuery({ queryKey: [...visitKeys.list(userId), page, limit, deferredSearch, status], queryFn: () => searchVisits({ page, limit, search: deferredSearch, status }), placeholderData: keepPreviousData });
  const newVisitButton = <Button size="lg" onClick={() => setAddingVisit(true)}><Plus className="size-4" /> New visit</Button>;

  return <div className="space-y-7">
    <SectionHeading eyebrow="Doctor workspace" title="Visits" description="Start a consultation, schedule an appointment, and keep your notes in one place." action={newVisitButton} />
    <section className="space-y-4">
      <TableFilters
        loading={visits.isFetching && !visits.isPending}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchLabel="Search visits"
        searchPlaceholder="Search by patient or notes"
        filterId="visit-status"
        filterLabel="Filter by visit status"
        filterValue={status}
        filterOptions={statusOptions(visitStatuses)}
        onFilterChange={(value) => { setStatus(value as VisitStatus | ''); setPage(1); }}
      />
      {visits.isPending ? <TableSkeleton label="Loading visits" /> : visits.isError ? <Feedback message={visits.error.message} /> : <>
        <VisitList visits={visits.data.items} role="DOCTOR" filtered={Boolean(search || status)} emptyAction={newVisitButton} />
        {visits.data.total > 0 && <PageControls page={visits.data.page} totalPages={visits.data.totalPages} total={visits.data.total} limit={limit} onPageChange={setPage} onLimitChange={(next) => { setLimit(next); setPage(1); }} />}
      </>}
    </section>
    <SidePanel open={addingVisit} onClose={() => setAddingVisit(false)} title="New visit" description="Find the patient, then schedule an appointment or start the visit now." width="36rem">
      {addingVisit && <VisitForm onCancel={() => setAddingVisit(false)} />}
    </SidePanel>
  </div>;
}

export function DoctorVisitsPage() { return <WorkspacePage role="DOCTOR" page="Visits">{(user) => <DoctorVisitsContent userId={user.id} />}</WorkspacePage>; }
