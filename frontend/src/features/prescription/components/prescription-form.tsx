'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { Feedback } from '@/components/molecules/feedback';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { listMedicines, medicineKeys } from '@/features/medicine/api';
import { createPrescription, prescriptionKeys, updatePrescription } from '../api';
import type { Prescription, PrescriptionInput } from '../types';

type Line = PrescriptionInput['items'][number];
const emptyLine = (): Line => ({ medicineId: '', quantity: 1, dosageInstructions: '' });

const dosageSuggestions = ['1 tablet once a day', '1 tablet twice a day after meals', '1 tablet three times a day', 'Apply to the affected area twice a day', 'As needed for pain, max 3 times a day'];

export function PrescriptionForm({ visitId, draft, onSaved, onCancel }: { visitId: string; draft?: Prescription; onSaved: () => void; onCancel: () => void }) {
  const client = useQueryClient();
  const catalog = useQuery({ queryKey: medicineKeys.list('pharmacy'), queryFn: listMedicines });
  const [items, setItems] = useState<Line[]>(draft ? draft.items.map((item) => ({ medicineId: item.medicineId, quantity: item.quantity, dosageInstructions: item.dosageInstructions })) : [emptyLine()]);
  const [validation, setValidation] = useState('');
  const save = useMutation({
    mutationFn: () => draft ? updatePrescription(draft.id, items) : createPrescription({ visitId, items }),
    onSuccess: () => { void client.invalidateQueries({ queryKey: prescriptionKeys.all }); onSaved(); },
  });
  const medicines = (catalog.data ?? []).filter((medicine) => medicine.isActive);

  function setLine(index: number, patch: Partial<Line>) {
    setItems((current) => current.map((line, position) => position === index ? { ...line, ...patch } : line));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing = items.findIndex((item) => !item.medicineId || !item.dosageInstructions.trim() || !Number.isInteger(item.quantity) || item.quantity < 1);
    if (missing !== -1) { setValidation(`Medicine ${missing + 1}: choose a medicine, enter a whole quantity of at least 1, and add dosage instructions.`); return; }
    if (new Set(items.map((item) => item.medicineId)).size !== items.length) { setValidation('Each medicine can only appear once. Combine the quantities into one line.'); return; }
    setValidation('');
    save.mutate();
  }

  return <form className="space-y-5" onSubmit={submit}>
    {catalog.isError && <Feedback message={catalog.error.message} />}
    {!catalog.isPending && !catalog.isError && medicines.length === 0 && <Feedback message="There are no active medicines in the catalog yet. Ask an administrator to add some." />}
    <div className="space-y-3">{items.map((item, index) => {
      const selected = medicines.find((medicine) => medicine.id === item.medicineId);
      const usedElsewhere = new Set(items.filter((_, position) => position !== index).map((line) => line.medicineId));
      return <fieldset key={index} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <div className="flex items-center justify-between gap-3">
          <legend className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Medicine {index + 1}</legend>
          {items.length > 1 && <Button type="button" size="sm" variant="ghost" aria-label={`Remove medicine ${index + 1}`} onClick={() => setItems((current) => current.filter((_, position) => position !== index))} className="text-slate-500 hover:bg-red-50 hover:text-red-700"><Trash2 className="size-4" /> Remove</Button>}
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_130px]">
          <div className="space-y-2">
            <Label htmlFor={`medicine-${index}`}>Medicine</Label>
            <Select value={item.medicineId || null} onValueChange={(value) => setLine(index, { medicineId: value ?? '' })}>
              <SelectTrigger id={`medicine-${index}`} className="h-11 w-full border-slate-200 bg-white px-3" disabled={catalog.isPending}>
                <span className={`min-w-0 flex-1 truncate text-left ${selected ? 'text-slate-900' : 'text-slate-500'}`}>{catalog.isPending ? 'Loading medicines…' : selected ? `${selected.name}${selected.strength ? ` ${selected.strength}` : ''} · ${selected.unit}` : 'Choose medicine'}</span>
              </SelectTrigger>
              <SelectContent>{medicines.map((medicine) => <SelectItem key={medicine.id} value={medicine.id} disabled={usedElsewhere.has(medicine.id)}>{medicine.name}{medicine.strength ? ` ${medicine.strength}` : ''}{medicine.form ? ` · ${medicine.form}` : ''} · {medicine.unit}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`quantity-${index}`}>Quantity{selected ? ` (${selected.unit})` : ''}</Label>
            <Input id={`quantity-${index}`} type="number" inputMode="numeric" min={1} step={1} value={Number.isNaN(item.quantity) ? '' : item.quantity} onChange={(event) => setLine(index, { quantity: event.target.valueAsNumber })} required className="h-11 border-slate-200 bg-white" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`instructions-${index}`}>How to take it</Label>
          <Textarea id={`instructions-${index}`} value={item.dosageInstructions} maxLength={1000} onChange={(event) => setLine(index, { dosageInstructions: event.target.value })} placeholder="For example: take one tablet twice a day after meals" required rows={2} />
          {!item.dosageInstructions && <div className="flex flex-wrap gap-1.5">{dosageSuggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => setLine(index, { dosageInstructions: suggestion })} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800">{suggestion}</button>)}</div>}
        </div>
      </fieldset>;
    })}</div>
    <Button type="button" variant="outline" onClick={() => setItems((current) => [...current, emptyLine()])} className="w-full border-dashed border-emerald-300 text-emerald-800 hover:bg-emerald-50"><Plus className="size-4" /> Add another medicine</Button>
    {validation && <Feedback message={validation} />}
    {save.isError && <Feedback message={save.error.message} />}
    <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
      <Button type="submit" disabled={save.isPending || catalog.isPending}>{save.isPending ? 'Saving…' : draft ? 'Save changes' : 'Save as draft'}</Button>
    </div>
  </form>;
}
