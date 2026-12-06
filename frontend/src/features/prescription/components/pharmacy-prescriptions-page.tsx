'use client';

import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, ChevronRight, LoaderCircle, Minus, Plus, Search, Undo2 } from 'lucide-react';
import { WorkspacePage } from '@/components/organisms/workspace-page';
import { SidePanel } from '@/components/organisms/side-panel';
import { SectionHeading } from '@/components/molecules/section-heading';
import { Feedback } from '@/components/molecules/feedback';
import { EmptyState } from '@/components/molecules/empty-state';
import { TableSkeleton } from '@/components/molecules/loading-state';
import { PageControls } from '@/components/molecules/page-controls';
import { TableFilters } from '@/components/molecules/table-filters';
import { DateText } from '@/components/atoms/date-text';
import { DataTable } from '@/components/organisms/data-table';
import { StatusBadge, statusOptions } from '@/components/molecules/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toaster';
import { initialParam } from '@/lib/search-param';
import { PrescriptionCard } from './prescription-card';
import { QrScanner } from './qr-scanner';
import { dispensePrescription, lookupPrescription, prescriptionKeys, reverseDispense, searchPharmacyDispenses } from '../api';
import type { Dispense, Prescription, PrescriptionItem } from '../types';

type Credential = { code: string } | { qrToken: string };

function QuantityStepper({ item, value, onChange }: { item: PrescriptionItem; value: number; onChange: (value: number) => void }) {
  const clamp = (next: number) => Math.max(0, Math.min(item.remaining, Number.isFinite(next) ? Math.floor(next) : 0));
  return <div className="flex items-center gap-1.5">
    <Button type="button" variant="outline" size="icon" aria-label={`Give one less ${item.medicineName}`} disabled={value <= 0} onClick={() => onChange(clamp(value - 1))}><Minus className="size-4" /></Button>
    <Input id={`fill-${item.id}`} aria-label={`Quantity of ${item.medicineName} to give now`} type="number" inputMode="numeric" min={0} max={item.remaining} step={1} value={value} onChange={(event) => onChange(clamp(event.target.valueAsNumber))} className="h-9 w-16 text-center tabular-nums" />
    <Button type="button" variant="outline" size="icon" aria-label={`Give one more ${item.medicineName}`} disabled={value >= item.remaining} onClick={() => onChange(clamp(value + 1))}><Plus className="size-4" /></Button>
    <Button type="button" variant="ghost" size="sm" disabled={value === item.remaining} onClick={() => onChange(item.remaining)}>All</Button>
  </div>;
}

function DispenseForm({ prescription, credential, onDone }: { prescription: Prescription; credential: Credential; onDone: () => void }) {
  const client = useQueryClient();
  const notify = useToast();
  const remaining = prescription.items.filter((item) => item.remaining > 0);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const chosen = remaining.filter((item) => (quantities[item.id] ?? 0) > 0);
  const partial = remaining.some((item) => (quantities[item.id] ?? 0) < item.remaining);
  const save = useMutation({
    mutationFn: () => dispensePrescription(prescription.id, { ...credential, items: chosen.map((item) => ({ prescriptionItemId: item.id, quantity: quantities[item.id] })) }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: prescriptionKeys.all });
      void client.invalidateQueries({ queryKey: ['pharmacy-stock'] });
      notify(partial ? 'Partial fill recorded' : 'Prescription filled', { description: `${chosen.map((item) => `${item.medicineName} × ${quantities[item.id]}`).join(', ')}. Stock updated.` });
      onDone();
    },
  });

  if (remaining.length === 0) return <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Everything on this prescription has already been collected.</p>;

  return <form className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/30 p-4 sm:p-5" onSubmit={(event) => { event.preventDefault(); if (chosen.length) save.mutate(); }}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 className="font-semibold text-slate-900">What are you giving now?</h3><p className="mt-0.5 text-sm text-slate-600">Anything you don’t give stays on the prescription for later.</p></div>
      <Button type="button" variant="outline" size="sm" onClick={() => setQuantities(Object.fromEntries(remaining.map((item) => [item.id, item.remaining])))}>Give everything</Button>
    </div>
    <ul className="divide-y divide-emerald-100 rounded-xl border border-emerald-100 bg-white">
      {remaining.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0"><Label htmlFor={`fill-${item.id}`} className="font-semibold text-slate-900">{item.medicineName}{item.strength ? ` ${item.strength}` : ''}</Label><p className="text-xs text-slate-500">{item.remaining} {item.unit} left to collect</p></div>
        <QuantityStepper item={item} value={quantities[item.id] ?? 0} onChange={(value) => setQuantities((current) => ({ ...current, [item.id]: value }))} />
      </li>)}
    </ul>
    {save.isError && <Feedback message={save.error.message} />}
    <Button type="submit" size="lg" className="w-full" disabled={save.isPending || chosen.length === 0}>
      {save.isPending ? <><LoaderCircle className="size-4 animate-spin" /> Recording…</> : chosen.length === 0 ? 'Choose quantities to dispense' : `Confirm ${partial ? 'partial fill' : 'fill'} (${chosen.reduce((sum, item) => sum + quantities[item.id], 0)} units)`}
    </Button>
  </form>;
}

function HistoryPanel({ dispense, onClose, onReversed }: { dispense: Dispense | null; onClose: () => void; onReversed: () => void }) {
  const client = useQueryClient();
  const notify = useToast();
  const [reason, setReason] = useState('');
  const [reversing, setReversing] = useState(false);
  const reverse = useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => reverseDispense(id, reason), onSuccess: () => { void client.invalidateQueries({ queryKey: ['pharmacy-stock'] }); notify('Fill reversed', { description: 'The medicines are back on the prescription and in your stock.' }); onReversed(); } });
  const totals = dispense ? Object.entries(dispense.items.reduce<Record<string, number>>((sum, item) => ({ ...sum, [item.currency]: (sum[item.currency] ?? 0) + Number(item.unitPrice) * item.quantity }), {})) : [];

  return <SidePanel
    open={Boolean(dispense)}
    onClose={onClose}
    title={dispense ? `Fill for ${dispense.prescription?.visit.patient.fullName || 'patient'}` : ''}
    description={dispense && <DateText value={dispense.dispensedAt} />}
    badge={dispense && <StatusBadge status={dispense.status} />}
  >
    {dispense && <div className="space-y-5">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Medicines given</h3>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {dispense.items.map((item) => <li key={item.id} className="flex justify-between gap-3 px-4 py-3 text-sm"><span>{item.quantity} {item.unit} × {item.unitPrice} {item.currency}</span><span className="font-semibold tabular-nums">{(Number(item.unitPrice) * item.quantity).toFixed(2)} {item.currency}</span></li>)}
          {totals.map(([currency, total]) => <li key={currency} className="flex justify-between gap-3 bg-slate-50 px-4 py-3 text-sm font-semibold"><span>Total</span><span className="tabular-nums">{total.toFixed(2)} {currency}</span></li>)}
        </ul>
      </section>
      {dispense.status === 'REVERSED' && <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600"><p className="font-medium text-slate-800">Reversed <DateText value={dispense.reversedAt} /></p>{dispense.reversalReason && <p className="mt-1">Reason: {dispense.reversalReason}</p>}</div>}
      {dispense.status === 'COMPLETED' && !reversing && <Button variant="outline" className="text-red-700 hover:bg-red-50 hover:text-red-800" onClick={() => setReversing(true)}><Undo2 className="size-4" /> Reverse this fill</Button>}
      {dispense.status === 'COMPLETED' && reversing && <form className="space-y-3 rounded-xl border border-red-200 bg-red-50/60 p-4" onSubmit={(event) => { event.preventDefault(); reverse.mutate({ id: dispense.id, reason: reason.trim() }); }}>
        <div><h3 className="font-semibold text-red-950">Reverse this fill?</h3><p className="mt-0.5 text-sm text-red-900">Use this if the medicines were given by mistake or returned. The quantities go back on the prescription and into your stock.</p></div>
        <div className="space-y-2"><Label htmlFor={`reason-${dispense.id}`}>Reason</Label><Input id={`reason-${dispense.id}`} value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Patient returned the medicine" required className="bg-white" autoFocus /></div>
        {reverse.isError && <Feedback message={reverse.error.message} />}
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => setReversing(false)}>Keep fill</Button><Button type="submit" className="bg-red-600 text-white hover:bg-red-700" disabled={reverse.isPending || !reason.trim()}>{reverse.isPending ? 'Reversing…' : 'Reverse fill'}</Button></div>
      </form>}
    </div>}
  </SidePanel>;
}

function PharmacyPrescriptionContent({ userId }: { userId: string }) {
  const client = useQueryClient();
  const [code, setCode] = useState(() => initialParam('code') ?? '');
  const [credential, setCredential] = useState<Credential | null>(null);
  const [found, setFound] = useState<Prescription | null>(null);
  const [scanning, setScanning] = useState(() => initialParam('scan') !== null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Dispense['status'] | ''>('');
  const deferredSearch = useDeferredValue(search);
  const lookup = useMutation({
    mutationFn: lookupPrescription,
    onSuccess: (prescription, input) => { setFound(prescription); setCredential(input.code ? { code: input.code } : { qrToken: input.qrToken! }); setScanning(false); },
  });
  const history = useQuery({ queryKey: [...prescriptionKeys.pharmacyDispenses(userId), page, limit, deferredSearch, status], queryFn: () => searchPharmacyDispenses({ page, limit, search: deferredSearch, status }), placeholderData: keepPreviousData });
  const selected = history.data?.items.find((item) => item.id === selectedId) ?? null;
  const closeLookup = () => { setFound(null); setCredential(null); };

  // A code passed from the overview (?code=…) is looked up straight away.
  const autoLookup = useRef(code);
  const { mutate } = lookup;
  useEffect(() => {
    if (autoLookup.current) mutate({ code: autoLookup.current.trim() });
    autoLookup.current = '';
  }, [mutate]);

  return <div className="space-y-8">
    <SectionHeading eyebrow="Pharmacy workspace" title="Fill prescriptions" description="Enter the patient’s code or scan their QR code, then record the medicines you give them." />

    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(event) => { event.preventDefault(); closeLookup(); lookup.mutate({ code: code.trim() }); }}>
        <div className="flex-1 space-y-2">
          <Label htmlFor="prescription-code">Prescription code</Label>
          <Input id="prescription-code" value={code} onChange={(event) => { setCode(event.target.value.toUpperCase()); lookup.reset(); }} placeholder="e.g. 3F9A 12C4 7B…" autoComplete="off" spellCheck={false} required className="h-12 font-mono text-lg tracking-wider placeholder:font-sans placeholder:text-base placeholder:tracking-normal" />
        </div>
        <Button type="submit" size="lg" className="h-12" disabled={lookup.isPending || !code.trim()}>{lookup.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />} Find prescription</Button>
        <Button type="button" size="lg" variant="outline" className="h-12" aria-pressed={scanning} onClick={() => setScanning(!scanning)}><Camera className="size-4" /> {scanning ? 'Close scanner' : 'Scan QR'}</Button>
      </form>
      <p className="text-xs text-slate-500">Codes aren’t case-sensitive, and spaces or dashes are ignored.</p>
      {scanning && <QrScanner onScan={(token) => { closeLookup(); lookup.mutate({ qrToken: token }); }} onClose={() => setScanning(false)} />}
      {lookup.isError && <Feedback message={`${lookup.error.message}. Check the code with the patient — it may have expired, been cancelled, or been fully collected.`} />}
    </section>

    <section className="space-y-4">
      <div><h2 className="text-xl font-semibold text-slate-900">Dispensing history</h2><p className="mt-0.5 text-sm text-slate-500">Prescriptions you’ve filled. Open one to see prices or reverse a mistake.</p></div>
      <TableFilters
        loading={history.isFetching && !history.isPending}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); setSelectedId(null); }}
        searchLabel="Search dispensing history"
        searchPlaceholder="Search by patient or medicine"
        filterId="dispense-status"
        filterLabel="Filter by dispense status"
        filterValue={status}
        filterOptions={statusOptions(['COMPLETED', 'REVERSED'])}
        onFilterChange={(value) => { setStatus(value as Dispense['status'] | ''); setPage(1); setSelectedId(null); }}
      />
      {history.isPending ? <TableSkeleton label="Loading history" /> : history.isError ? <Feedback message={history.error.message} /> : <>
        {history.data.items.length === 0
          ? <EmptyState filtered={Boolean(search || status)} title={search || status ? 'No matching fills' : 'Nothing dispensed yet'} description={search || status ? 'Try another search term or clear the filters.' : 'Look up a prescription above to record your first fill.'} />
          : <DataTable headers={['Patient', 'Dispensed', 'Items', 'Status', '']}>
            {history.data.items.map((dispense) => <tr key={dispense.id} className="cursor-pointer transition hover:bg-emerald-50/60" onClick={() => setSelectedId(dispense.id)}>
              <td className="px-4 py-4"><button type="button" className="text-left font-semibold text-slate-900 hover:text-emerald-800 hover:underline" onClick={(event) => { event.stopPropagation(); setSelectedId(dispense.id); }}>{dispense.prescription?.visit.patient.fullName || 'Patient'}</button></td>
              <td className="whitespace-nowrap px-4 py-4"><DateText value={dispense.dispensedAt} /></td>
              <td className="px-4 py-4">{dispense.items.length} medicine{dispense.items.length === 1 ? '' : 's'} · {dispense.items.reduce((sum, item) => sum + item.quantity, 0)} units</td>
              <td className="px-4 py-4"><StatusBadge status={dispense.status} /></td>
              <td className="w-10 px-4 py-4"><ChevronRight className="ml-auto size-4 text-slate-400" aria-hidden="true" /></td>
            </tr>)}
          </DataTable>}
        {history.data.total > 0 && <PageControls page={history.data.page} totalPages={history.data.totalPages} total={history.data.total} limit={limit} onPageChange={(next) => { setSelectedId(null); setPage(next); }} onLimitChange={(next) => { setSelectedId(null); setLimit(next); setPage(1); }} />}
      </>}
    </section>

    <SidePanel
      open={Boolean(found && credential)}
      onClose={closeLookup}
      title={found ? `Prescription for ${found.patient.fullName || 'patient'}` : ''}
      description="Check the medicines, then record what you give the patient."
      width="42rem"
    >
      {found && credential && <PrescriptionCard prescription={found}>
        <DispenseForm key={found.id + JSON.stringify(credential)} prescription={found} credential={credential} onDone={() => { closeLookup(); setCode(''); void client.invalidateQueries({ queryKey: prescriptionKeys.pharmacyDispenses(userId) }); }} />
      </PrescriptionCard>}
    </SidePanel>
    <HistoryPanel key={selected?.id ?? 'none'} dispense={selected} onClose={() => setSelectedId(null)} onReversed={() => { setSelectedId(null); void client.invalidateQueries({ queryKey: prescriptionKeys.pharmacyDispenses(userId) }); }} />
  </div>;
}

export function PharmacyPrescriptionsPage() { return <WorkspacePage role="PHARMACY" page="Prescriptions">{(user) => <PharmacyPrescriptionContent userId={user.id} />}</WorkspacePage>; }
