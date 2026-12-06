'use client';

import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Check, Copy, History, MapPin, Store } from 'lucide-react';
import { DateText } from '@/components/atoms/date-text';
import { Feedback } from '@/components/molecules/feedback';
import { StatusBadge } from '@/components/molecules/status-badge';
import { SidePanel } from '@/components/organisms/side-panel';
import { Skeleton } from '@/components/ui/skeleton';
import { PrescriptionItems } from './prescription-card';
import { getPrescriptionAccess, listFills, listPharmacyOptions, prescriptionKeys } from '../api';
import type { Prescription } from '../types';

type Tab = 'medicines' | 'pharmacies' | 'history';

function CollectionCode({ prescription }: { prescription: Prescription }) {
  const [copied, setCopied] = useState(false);
  const access = useQuery({ queryKey: prescriptionKeys.access(prescription.id), queryFn: () => getPrescriptionAccess(prescription.id) });
  if (access.isPending) return <Skeleton className="h-64 w-full rounded-2xl" />;
  if (access.isError) return <Feedback message={access.error.message} />;
  const copy = async () => {
    try { await navigator.clipboard.writeText(access.data.code); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* clipboard not available */ }
  };
  return <div className="flex flex-col items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center sm:flex-row sm:items-center sm:text-left">
    <Image unoptimized width={176} height={176} alt="QR code for collecting this prescription" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(access.data.qrSvg)}`} className="size-44 shrink-0 rounded-xl bg-white p-2 shadow-sm" />
    <div className="min-w-0 space-y-3">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Collection code</p>
      <p className="font-mono text-2xl font-bold tracking-wider text-slate-950" aria-label={`Code ${access.data.code.split('').join(' ')}`}>{access.data.code.match(/.{1,4}/g)?.join(' ')}</p>
      <button type="button" onClick={() => void copy()} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-sm font-medium text-emerald-800 hover:bg-emerald-50">
        {copied ? <><Check className="size-4" /> Copied</> : <><Copy className="size-4" /> Copy code</>}
      </button>
      <p className="text-sm text-slate-600">Show the QR or tell the pharmacist this code. Valid until <DateText value={access.data.expiresAt} dateOnly />.</p>
    </div>
  </div>;
}

function PharmacyOptions({ prescription }: { prescription: Prescription }) {
  const options = useQuery({ queryKey: prescriptionKeys.pharmacies(prescription.id), queryFn: () => listPharmacyOptions(prescription.id) });
  if (options.isPending) return <div className="space-y-3">{[0, 1].map((item) => <Skeleton key={item} className="h-24 w-full rounded-xl" />)}</div>;
  if (options.isError) return <Feedback message={options.error.message} />;
  if (options.data.length === 0) return <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-600">No pharmacy currently has your remaining medicines in stock. Check again later or ask your local pharmacy.</p>;
  const sorted = [...options.data].sort((a, b) => Number(b.canFillAll) - Number(a.canFillAll) || b.availableItemCount - a.availableItemCount);
  return <ul className="space-y-3">{sorted.map((option) => <li key={option.pharmacyId} className="rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Store className="size-4" /></span>
        <div><p className="font-semibold text-slate-900">{option.pharmacyName || 'Pharmacy'}</p>{option.address && <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500"><MapPin className="size-3.5" /> {option.address}</p>}</div>
      </div>
      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${option.canFillAll ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>{option.canFillAll ? 'Has everything' : `Has ${option.availableItemCount} of ${prescription.items.filter((item) => item.remaining > 0).length}`}</span>
    </div>
    <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm">{option.medicines.map((item) => {
      const enough = item.available >= item.remaining;
      return <li key={item.prescriptionItemId} className="flex justify-between gap-3"><span className="text-slate-700">{prescription.items.find((line) => line.id === item.prescriptionItemId)?.medicineName}</span><span className={enough ? 'text-emerald-700' : 'text-amber-700'}>{enough ? 'In stock' : `${item.available} of ${item.remaining} available`}</span></li>;
    })}</ul>
  </li>)}</ul>;
}

function FillHistory({ prescription }: { prescription: Prescription }) {
  const fills = useQuery({ queryKey: prescriptionKeys.fills(prescription.id), queryFn: () => listFills(prescription.id) });
  if (fills.isPending) return <Skeleton className="h-20 w-full rounded-xl" />;
  if (fills.isError) return <Feedback message={fills.error.message} />;
  if (fills.data.length === 0) return <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-600">Nothing has been collected from this prescription yet.</p>;
  return <ol className="space-y-2">{fills.data.map((fill) => <li key={fill.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-slate-900">{fill.pharmacy?.pharmacyName || 'Pharmacy'}</strong><StatusBadge status={fill.status} /></div>
    <p className="mt-0.5 text-xs text-slate-500"><DateText value={fill.dispensedAt} /></p>
    <p className="mt-2 text-slate-700">{fill.items.map((item) => `${prescription.items.find((line) => line.id === item.prescriptionItemId)?.medicineName ?? 'Medicine'} × ${item.quantity}`).join(', ')}</p>
  </li>)}</ol>;
}

function PatientPrescriptionDetails({ prescription }: { prescription: Prescription }) {
  const [tab, setTab] = useState<Tab>('medicines');
  const active = prescription.status === 'ISSUED';
  const tabs: { id: Tab; label: string; icon?: typeof Store }[] = [
    { id: 'medicines', label: 'Medicines' },
    ...(active ? [{ id: 'pharmacies' as const, label: 'Where to collect', icon: Store }] : []),
    { id: 'history', label: 'Collected', icon: History },
  ];
  return <div className="space-y-5">
    {active ? <CollectionCode prescription={prescription} /> : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{prescription.status === 'EXPIRED' ? 'This prescription has expired and can no longer be collected. Contact your doctor if you still need these medicines.' : prescription.status === 'CANCELLED' ? 'Your doctor cancelled this prescription. It can no longer be collected.' : 'Your doctor is still preparing this prescription. You’ll get a collection code once it’s issued.'}</p>}
    <div role="tablist" aria-label="Prescription details" className="flex gap-1 rounded-xl bg-slate-100 p-1">
      {tabs.map((item) => <button key={item.id} role="tab" type="button" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${tab === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>{item.label}</button>)}
    </div>
    <div role="tabpanel">
      {tab === 'medicines' && <PrescriptionItems prescription={prescription} />}
      {tab === 'pharmacies' && active && <PharmacyOptions prescription={prescription} />}
      {tab === 'history' && <FillHistory prescription={prescription} />}
    </div>
  </div>;
}

export function PatientPrescriptionDrawer({ prescription, onClose }: { prescription: Prescription | null; onClose: () => void }) {
  return <SidePanel
    open={Boolean(prescription)}
    onClose={onClose}
    title={prescription ? `From ${prescription.doctor.fullName || 'your doctor'}` : ''}
    description={prescription && <>Issued <DateText value={prescription.issuedAt || prescription.createdAt} dateOnly /></>}
    badge={prescription && <StatusBadge status={prescription.status} />}
    width="42rem"
  >
    {prescription && <PatientPrescriptionDetails key={prescription.id} prescription={prescription} />}
  </SidePanel>;
}
