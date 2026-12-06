'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PackageCheck, PackagePlus, PackageX, Pill, Trash2 } from 'lucide-react';
import { PriceText } from '@/components/atoms/price-text';
import { ConfirmAction } from '@/components/molecules/confirm-action';
import { EmptyState } from '@/components/molecules/empty-state';
import { Feedback } from '@/components/molecules/feedback';
import { TableSkeleton } from '@/components/molecules/loading-state';
import { PageControls } from '@/components/molecules/page-controls';
import { DataTable, TableActions } from '@/components/organisms/data-table';
import { SidePanel } from '@/components/organisms/side-panel';
import { WorkspacePage } from '@/components/organisms/workspace-page';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/molecules/status-badge';
import { TableFilters } from '@/components/molecules/table-filters';
import { SectionHeading } from '@/components/molecules/section-heading';
import { useToast } from '@/components/ui/toaster';
import { MedicineIdentity } from '@/features/medicine/components/medicine-identity';
import { listMedicines, medicineKeys } from '@/features/medicine/api';
import type { CurrentUser } from '@/features/auth/types';
import { initialChoice } from '@/lib/search-param';
import { deleteStock, listStock, searchStock, stockKeys } from '../api';
import type { PharmacyStock } from '../types';
import { AddStockForm } from './add-stock-form';
import { StockQuantityForm } from './stock-quantity-form';

function Stat({ label, value, icon: Icon, tone }: { label: string; value: number | string; icon: typeof Pill; tone: string }) {
  return <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <span className={`flex size-11 items-center justify-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
    <div><p className="text-2xl font-semibold tabular-nums text-slate-950">{value}</p><p className="text-sm text-slate-600">{label}</p></div>
  </div>;
}

function StockContent({ user }: { user: CurrentUser }) {
  const queryClient = useQueryClient();
  const notify = useToast();
  const stock = useQuery({ queryKey: stockKeys.list(user.id), queryFn: listStock });
  const catalog = useQuery({ queryKey: medicineKeys.list('pharmacy'), queryFn: listMedicines });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [inStock, setInStock] = useState<'' | 'true' | 'false'>(() => initialChoice('inStock', ['true', 'false'] as const));
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<PharmacyStock | null>(null);
  const [deleting, setDeleting] = useState<PharmacyStock | null>(null);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const stockPage = useQuery({ queryKey: [...stockKeys.list(user.id), 'page', page, limit, deferredSearch, inStock], queryFn: () => searchStock({ page, limit, search: deferredSearch, ...(inStock && { inStock: inStock === 'true' }) }), placeholderData: keepPreviousData });
  const remove = useMutation({
    mutationFn: deleteStock,
    onSuccess: () => { notify(`${deleting?.medicine.name ?? 'Medicine'} removed from stock`); setDeleting(null); void queryClient.invalidateQueries({ queryKey: stockKeys.list(user.id) }); },
  });
  const rows = useMemo(() => stock.data ?? [], [stock.data]);
  const available = useMemo(() => (catalog.data ?? []).filter((medicine) => medicine.isActive && !rows.some((row) => row.medicineId === medicine.id)), [catalog.data, rows]);
  const outOfStock = rows.filter((row) => row.quantity === 0).length;
  const items = stockPage.data?.items ?? [];
  const filtered = Boolean(search || inStock);

  return <div className="space-y-7">
    <SectionHeading eyebrow="Pharmacy workspace" title="Stock" description="Keep quantities up to date so patients can see which medicines you have." action={<Button type="button" size="lg" onClick={() => setAdding(true)}><PackagePlus className="size-4" /> Add medicine</Button>} />
    <div className="grid gap-4 sm:grid-cols-3">
      <Stat label="Medicines stocked" value={stock.isPending ? '—' : rows.length} icon={PackageCheck} tone="bg-emerald-50 text-emerald-700" />
      <Stat label="Out of stock" value={stock.isPending ? '—' : outOfStock} icon={PackageX} tone={outOfStock ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-500'} />
      <Stat label="Catalog medicines not stocked" value={catalog.isPending || stock.isPending ? '—' : available.length} icon={Pill} tone="bg-sky-50 text-sky-700" />
    </div>

    <section className="space-y-4">
      <TableFilters
        loading={stockPage.isFetching && !stockPage.isPending}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchLabel="Search stock"
        searchPlaceholder="Search by medicine name"
        filterId="stock-availability"
        filterLabel="Filter by availability"
        filterValue={inStock}
        filterOptions={[{ value: '', label: 'All stock' }, { value: 'true', label: 'In stock' }, { value: 'false', label: 'Out of stock' }]}
        onFilterChange={(value) => { setInStock(value as '' | 'true' | 'false'); setPage(1); }}
      />
      {stockPage.isPending ? <TableSkeleton label="Loading stock" /> : stockPage.error ? <Feedback message={stockPage.error.message} /> : items.length === 0
        ? <EmptyState filtered={filtered} title={filtered ? 'No matching medicines' : 'Your stock is empty'} description={filtered ? 'Try another search term or clear the filters.' : 'Add the medicines you have on hand so patients can find them here.'} action={filtered ? undefined : <Button onClick={() => setAdding(true)}><PackagePlus className="size-4" /> Add medicine</Button>} />
        : <DataTable headers={['Medicine', 'Quantity', 'Unit price', 'Status', 'Actions']}>
          {items.map((row) => <tr key={row.medicineId} className="transition hover:bg-slate-50/70">
            <td className="px-4 py-3"><MedicineIdentity medicine={row.medicine} /></td>
            <td className="whitespace-nowrap px-4 py-3"><span className={`font-semibold tabular-nums ${row.quantity === 0 ? 'text-red-700' : 'text-slate-900'}`}>{row.quantity}</span> <span className="text-slate-500">{row.medicine.unit}</span></td>
            <td className="px-4 py-3"><PriceText price={row.medicine.price} currency={row.medicine.currency} /></td>
            <td className="px-4 py-3"><StatusBadge status={row.quantity > 0 ? 'AVAILABLE' : 'OUT_OF_STOCK'} /></td>
            <td className="px-4 py-3"><TableActions>
              <Button size="sm" variant={row.quantity === 0 ? 'default' : 'outline'} onClick={() => setEditing(row)}>Update quantity</Button>
              <Button size="icon-sm" variant="ghost" className="text-slate-500 hover:bg-red-50 hover:text-red-700" aria-label={`Remove ${row.medicine.name} from stock`} onClick={() => { remove.reset(); setDeleting(row); }}><Trash2 className="size-4" /></Button>
            </TableActions></td>
          </tr>)}
        </DataTable>}
      {stockPage.data && stockPage.data.total > 0 && <PageControls page={stockPage.data.page} totalPages={stockPage.data.totalPages} total={stockPage.data.total} limit={limit} onPageChange={setPage} onLimitChange={(next) => { setLimit(next); setPage(1); }} />}
    </section>

    <SidePanel open={adding} onClose={() => setAdding(false)} title="Add medicine to stock" description="Choose a catalog medicine and enter how many you have." width="34rem">
      {adding && (catalog.isPending || stock.isPending ? <TableSkeleton rows={2} /> : catalog.error ? <Feedback message={catalog.error.message} /> : <AddStockForm pharmacyId={user.id} medicines={available} onSaved={(medicine, quantity) => { setAdding(false); notify(`${medicine.name} added to stock`, { description: `${quantity} ${medicine.unit} on hand.` }); }} onCancel={() => setAdding(false)} />)}
    </SidePanel>
    <SidePanel open={Boolean(editing)} onClose={() => setEditing(null)} title={editing ? `Update ${editing.medicine.name}` : ''} description={editing ? [editing.medicine.strength, editing.medicine.form].filter(Boolean).join(' · ') || undefined : undefined} width="30rem">
      {editing && <StockQuantityForm key={editing.medicineId} pharmacyId={user.id} medicineId={editing.medicineId} quantity={editing.quantity} unit={editing.medicine.unit} onSaved={(quantity) => { notify(`${editing.medicine.name} updated`, { description: `${quantity} ${editing.medicine.unit} on hand.` }); setEditing(null); }} onCancel={() => setEditing(null)} />}
    </SidePanel>
    <ConfirmAction
      open={Boolean(deleting)}
      title={`Remove ${deleting?.medicine.name ?? 'medicine'} from stock?`}
      description="Patients will no longer see this medicine at your pharmacy. If you’ve just run out, set the quantity to 0 instead."
      actionLabel="Remove"
      destructive
      pending={remove.isPending}
      error={remove.isError ? remove.error.message : undefined}
      onConfirm={() => { if (deleting) remove.mutate(deleting.medicineId); }}
      onClose={() => setDeleting(null)}
    />
  </div>;
}

export function PharmacyStockPage() { return <WorkspacePage role="PHARMACY" page="Stock">{(user) => <StockContent user={user} />}</WorkspacePage>; }
