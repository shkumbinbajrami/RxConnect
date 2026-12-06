'use client';

import { useState } from 'react';
import { DatePickerField } from '@/components/molecules/date-picker-field';
import { Button } from '@/components/ui/button';

function inDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const presets = [{ label: '1 week', days: 7 }, { label: '2 weeks', days: 14 }, { label: '1 month', days: 30 }, { label: '3 months', days: 90 }];

export function PrescriptionExpiryForm({ pending, onIssue, onCancel }: { pending: boolean; onIssue: (expiresAt: string) => void; onCancel: () => void }) {
  const [date, setDate] = useState(() => inDays(30));
  return <form className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4" onSubmit={(event) => { event.preventDefault(); if (date) onIssue(new Date(`${date}T23:59:59.999`).toISOString()); }}>
    <div>
      <h3 className="font-semibold text-slate-900">Issue prescription</h3>
      <p className="mt-1 text-sm text-slate-600">Once issued, the patient gets a code and QR to collect the medicines. Drafts can’t be collected.</p>
    </div>
    <div className="space-y-2">
      <p className="text-sm font-medium text-slate-800">Valid for</p>
      <div className="flex flex-wrap gap-2">{presets.map((preset) => {
        const value = inDays(preset.days);
        return <button key={preset.days} type="button" aria-pressed={date === value} onClick={() => setDate(value)} className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${date === value ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'}`}>{preset.label}</button>;
      })}</div>
    </div>
    <DatePickerField id="prescription-expiry" label="Or pick an expiry date" value={date} onChange={setDate} minDate={new Date()} hint="Valid until the end of the selected day." />
    <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={!date || pending}>{pending ? 'Issuing…' : 'Issue prescription'}</Button>
      <Button type="button" variant="outline" onClick={onCancel}>Back</Button>
    </div>
  </form>;
}
