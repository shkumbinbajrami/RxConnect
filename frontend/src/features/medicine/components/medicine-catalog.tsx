'use client';

import { useDeferredValue, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { EmptyState } from '@/components/molecules/empty-state';
import { ConfirmAction } from '@/components/molecules/confirm-action';
import { Feedback } from '@/components/molecules/feedback';
import { TableSkeleton } from '@/components/molecules/loading-state';
import { PageControls } from '@/components/molecules/page-controls';
import { PriceText } from '@/components/atoms/price-text';
import { DataTable, TableActions } from '@/components/organisms/data-table';
import { SidePanel } from '@/components/organisms/side-panel';
import { WorkspacePage } from '@/components/organisms/workspace-page';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/molecules/status-badge';
import { TableFilters } from '@/components/molecules/table-filters';
import { SectionHeading } from '@/components/molecules/section-heading';
import { useToast } from '@/components/ui/toaster';
import { initialChoice, initialParam } from '@/lib/search-param';
import { deleteMedicine, medicineKeys, searchMedicines } from '../api';
import type { Medicine } from '../types';
import { MedicineForm } from './medicine-form';
import { MedicineIdentity } from './medicine-identity';

function CatalogContent() {
  const queryClient = useQueryClient();
  const notify = useToast();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState<'' | 'true' | 'false'>(() => initialChoice('status', ['true', 'false'] as const));
  const [editing, setEditing] = useState<Medicine | 'new' | null>(() => initialParam('new') !== null ? 'new' : null);
  const [deleting, setDeleting] = useState<Medicine | null>(null);
  const deferredSearch = useDeferredValue(search);
  const { data, error, isPending, isFetching } = useQuery({ queryKey: [...medicineKeys.list('admin'), page, limit, deferredSearch, active], queryFn: () => searchMedicines({ page, limit, search: deferredSearch, ...(active && { isActive: active === 'true' }) }), placeholderData: keepPreviousData });
  const medicines = data?.items ?? [];
  const filtered = Boolean(search || active);
  const remove = useMutation({
    mutationFn: deleteMedicine,
    onSuccess: () => { notify(`${deleting?.name ?? 'Medicine'} deleted`); setDeleting(null); void queryClient.invalidateQueries({ queryKey: medicineKeys.all }); },
  });
  const addButton = <Button type="button" size="lg" onClick={() => setEditing('new')}><Plus className="size-4" /> Add medicine</Button>;

  return <div className="space-y-7">
    <SectionHeading eyebrow="Admin workspace" title="Medicine catalog" description="The shared list of medicines doctors prescribe and pharmacies stock, with one price per unit." action={addButton} />
    <section className="space-y-4">
      <TableFilters
        loading={isFetching && !isPending}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchLabel="Search medicines"
        searchPlaceholder="Search medicines"
        filterId="medicine-status"
        filterLabel="Filter by status"
        filterValue={active}
        filterOptions={[{ value: '', label: 'All statuses' }, { value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]}
        onFilterChange={(value) => { setActive(value as '' | 'true' | 'false'); setPage(1); }}
      />
      {isPending ? <TableSkeleton label="Loading medicines" /> : error ? <Feedback message={error.message} /> : medicines.length === 0
        ? <EmptyState filtered={filtered} title={filtered ? 'No matching medicines' : 'The catalog is empty'} description={filtered ? 'Try another search term or clear the filters.' : 'Add the first medicine so doctors can prescribe it and pharmacies can stock it.'} action={filtered ? undefined : addButton} />
        : <DataTable headers={['Medicine', 'Stock unit', 'Price', 'Status', 'Actions']}>
          {medicines.map((medicine) => <tr key={medicine.id} className="cursor-pointer transition hover:bg-emerald-50/60" onClick={() => setEditing(medicine)}>
            <td className="px-4 py-3"><MedicineIdentity medicine={medicine} /></td>
            <td className="px-4 py-3 capitalize">{medicine.unit}</td>
            <td className="px-4 py-3"><PriceText price={medicine.price} currency={medicine.currency} /></td>
            <td className="px-4 py-3"><StatusBadge status={medicine.isActive ? 'ACTIVE' : 'INACTIVE'} /></td>
            <td className="px-4 py-3" onClick={(event) => event.stopPropagation()}><TableActions>
              <Button type="button" size="sm" variant="outline" onClick={() => setEditing(medicine)}>Edit</Button>
              <Button type="button" size="icon-sm" variant="ghost" className="text-slate-500 hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${medicine.name}`} onClick={() => { remove.reset(); setDeleting(medicine); }}><Trash2 className="size-4" /></Button>
            </TableActions></td>
          </tr>)}
        </DataTable>}
      {data && data.total > 0 && <PageControls page={data.page} totalPages={data.totalPages} total={data.total} limit={limit} onPageChange={setPage} onLimitChange={(next) => { setLimit(next); setPage(1); }} />}
    </section>

    <SidePanel open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add medicine' : editing ? `Edit ${editing.name}` : ''} description="Set the shared price and the unit pharmacies count their stock in." width="38rem">
      {editing && <MedicineForm key={editing === 'new' ? 'new' : editing.id} medicine={editing === 'new' ? null : editing} onSaved={(saved) => { notify(editing === 'new' ? `${saved.name} added to the catalog` : `${saved.name} saved`); setEditing(null); }} onCancel={() => setEditing(null)} />}
    </SidePanel>
    <ConfirmAction
      open={Boolean(deleting)}
      title={`Delete ${deleting?.name ?? 'medicine'}?`}
      description="This removes it from the catalog. If it has been prescribed or stocked before, edit it and mark it inactive instead — that keeps its history."
      actionLabel="Delete medicine"
      destructive
      pending={remove.isPending}
      error={remove.isError ? remove.error.message : undefined}
      onConfirm={() => { if (deleting) remove.mutate(deleting.id); }}
      onClose={() => setDeleting(null)}
    />
  </div>;
}

export function MedicineCatalog() { return <WorkspacePage role="ADMIN" page="Medicines">{() => <CatalogContent />}</WorkspacePage>; }
