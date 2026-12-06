'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { FormField } from '@/components/molecules/form-field';
import { OTHER_VALUE, PresetSelectField } from '@/components/molecules/preset-select-field';
import { Feedback } from '@/components/molecules/feedback';
import { Button } from '@/components/ui/button';
import { createMedicine, medicineKeys, updateMedicine } from '../api';
import type { Medicine, MedicineInput } from '../types';

const formOptions = [
  { value: 'tablets', label: 'Tablets' }, { value: 'capsules', label: 'Capsules' },
  { value: 'syrup', label: 'Syrup' }, { value: 'injection', label: 'Injection' },
  { value: 'cream', label: 'Cream' }, { value: 'ointment', label: 'Ointment' },
  { value: 'drops', label: 'Drops' }, { value: 'inhaler', label: 'Inhaler' },
];
const unitOptions = [
  { value: 'box', label: 'Box' }, { value: 'pack', label: 'Pack' },
  { value: 'bottle', label: 'Bottle' }, { value: 'tube', label: 'Tube' },
  { value: 'vial', label: 'Vial' }, { value: 'sachet', label: 'Sachet' },
  { value: 'piece', label: 'Piece' },
];
const currencyOptions = [
  { value: 'EUR', label: 'EUR — Euro' }, { value: 'ALL', label: 'ALL — Albanian lek' },
  { value: 'USD', label: 'USD — US dollar' },
];

function initialChoice(value: string | null | undefined, options: { value: string }[], optional = false) {
  if (!value) return optional ? '__none' : '';
  return options.find((option) => option.value.toLowerCase() === value.toLowerCase())?.value ?? OTHER_VALUE;
}

export function MedicineForm({ medicine, onSaved, onCancel }: {
  medicine: Medicine | null;
  onSaved: (medicine: Medicine) => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const [formChoice, setFormChoice] = useState(() => initialChoice(medicine?.form, formOptions, true));
  const [unitChoice, setUnitChoice] = useState(() => initialChoice(medicine?.unit, unitOptions));
  const [currencyChoice, setCurrencyChoice] = useState(() => initialChoice(medicine?.currency, currencyOptions));
  const [otherForm, setOtherForm] = useState(medicine?.form ?? '');
  const [otherUnit, setOtherUnit] = useState(medicine?.unit ?? '');
  const [otherCurrency, setOtherCurrency] = useState(medicine?.currency ?? '');
  const [selectionError, setSelectionError] = useState('');
  const save = useMutation({
    mutationFn: (input: MedicineInput) => medicine ? updateMedicine(medicine.id, input) : createMedicine(input),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: medicineKeys.all });
      onSaved(saved);
    },
  });

  return <form className="space-y-6" onSubmit={(event) => {
      event.preventDefault();
      const form = formChoice === OTHER_VALUE ? otherForm.trim() : formChoice === '__none' ? '' : formChoice;
      const unit = unitChoice === OTHER_VALUE ? otherUnit.trim() : unitChoice;
      const currency = (currencyChoice === OTHER_VALUE ? otherCurrency.trim() : currencyChoice).toUpperCase();
      if (!unit || !/^[A-Z]{3}$/.test(currency)) { setSelectionError('Choose a stock unit and a valid three-letter currency.'); return; }
      setSelectionError('');
      const values = new FormData(event.currentTarget);
      save.mutate({
        name: String(values.get('name')).trim(),
        strength: String(values.get('strength')).trim(),
        form,
        unit,
        price: String(values.get('price')),
        currency,
        isActive: medicine ? values.has('isActive') : true,
      });
    }}>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Medicine name" name="name" defaultValue={medicine?.name ?? ''} maxLength={160} placeholder="e.g. Paracetamol" required autoFocus />
        <FormField label="Strength" name="strength" defaultValue={medicine?.strength ?? ''} maxLength={80} placeholder="e.g. 500 mg" />
        <PresetSelectField id="medicine-form" label="Form" value={formChoice} onChange={setFormChoice} options={formOptions} placeholder="Choose a form" customValue={otherForm} onCustomChange={setOtherForm} customPlaceholder="Enter another form" customMaxLength={80} optional />
        <PresetSelectField id="medicine-unit" label="Stock unit" value={unitChoice} onChange={setUnitChoice} options={unitOptions} placeholder="Choose a stock unit" customValue={otherUnit} onCustomChange={setOtherUnit} customPlaceholder="Enter another unit" customMaxLength={40} hint="Quantity in pharmacy stock is counted in this unit." />
        <FormField label="Price per unit" name="price" type="number" min="0" max="99999999.99" step="0.01" defaultValue={medicine?.price ?? ''} placeholder="0.00" required />
        <PresetSelectField id="medicine-currency" label="Currency" value={currencyChoice} onChange={setCurrencyChoice} options={currencyOptions} placeholder="Choose a currency" customValue={otherCurrency} onCustomChange={setOtherCurrency} customPlaceholder="Enter three-letter code" customMaxLength={3} hint="Shared price currency for every pharmacy." />
      </div>
      {medicine && <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm"><input name="isActive" type="checkbox" defaultChecked={medicine.isActive} className="mt-0.5 size-4 accent-emerald-700" /><span><span className="block font-medium text-slate-900">Active</span><span className="text-slate-600">Doctors can prescribe it and pharmacies can stock it. Untick to retire a medicine without losing its history.</span></span></label>}
      {save.isError && <Feedback message={save.error.message} />}
      {selectionError && <Feedback message={selectionError} />}
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={onCancel} disabled={save.isPending}>Cancel</Button><Button type="submit" disabled={save.isPending}>{save.isPending && <LoaderCircle className="size-4 animate-spin" />}{medicine ? 'Save changes' : 'Add medicine'}</Button></div>
    </form>;
}
