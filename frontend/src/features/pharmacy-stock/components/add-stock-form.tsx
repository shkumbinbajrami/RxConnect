'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { FormField } from '@/components/molecules/form-field';
import { Feedback } from '@/components/molecules/feedback';
import { PriceText } from '@/components/atoms/price-text';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import type { Medicine } from '@/features/medicine/types';
import { addStock, stockKeys } from '../api';

export function AddStockForm({ pharmacyId, medicines, onSaved, onCancel }: {
  pharmacyId: string;
  medicines: Medicine[];
  onSaved: (medicine: Medicine, quantity: number) => void;
  onCancel: () => void;
}) {
  const [medicineId, setMedicineId] = useState('');
  const queryClient = useQueryClient();
  const selected = medicines.find((medicine) => medicine.id === medicineId);
  const add = useMutation({
    mutationFn: addStock,
    onSuccess: (_stock, input) => {
      void queryClient.invalidateQueries({ queryKey: stockKeys.list(pharmacyId) });
      if (selected) onSaved(selected, input.quantity);
    },
  });

  if (medicines.length === 0) return <div className="space-y-4">
    <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-600">Every active catalog medicine is already in your stock. If you need a medicine that isn’t listed, ask an administrator to add it to the catalog.</p>
    <Button type="button" variant="outline" onClick={onCancel}>Close</Button>
  </div>;

  return <form className="space-y-5" onSubmit={(event) => {
    event.preventDefault();
    if (!medicineId) return;
    add.mutate({ medicineId, quantity: Number(new FormData(event.currentTarget).get('quantity')) });
  }}>
    <div className="space-y-2">
      <Label htmlFor="stock-medicine">Medicine</Label>
      <Select value={medicineId} onValueChange={(value) => setMedicineId(value ?? '')}>
        <SelectTrigger id="stock-medicine" className="h-11 w-full bg-white">
          <span className={`flex-1 truncate text-left ${!selected ? 'text-slate-500' : ''}`}>{selected ? `${selected.name}${selected.strength ? ` ${selected.strength}` : ''}` : 'Choose a medicine'}</span>
        </SelectTrigger>
        <SelectContent>{medicines.map((medicine) => <SelectItem key={medicine.id} value={medicine.id}>{medicine.name}{medicine.strength ? ` ${medicine.strength}` : ''}{medicine.form ? ` · ${medicine.form}` : ''} — per {medicine.unit}</SelectItem>)}</SelectContent>
      </Select>
      <p className="text-xs text-slate-500">Only active catalog medicines that aren’t in your stock yet are listed.</p>
    </div>
    {selected && <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
      <div><span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Counted per</span><span className="font-medium capitalize">{selected.unit}</span></div>
      <div><span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Catalog price</span><PriceText price={selected.price} currency={selected.currency} /></div>
    </div>}
    <div className="max-w-56"><FormField label={selected ? `Quantity on hand (${selected.unit})` : 'Quantity on hand'} name="quantity" type="number" inputMode="numeric" min="0" step="1" defaultValue="0" required hint="How many you have right now." /></div>
    {add.isError && <Feedback message={add.error.message} />}
    <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" onClick={onCancel} disabled={add.isPending}>Cancel</Button>
      <Button type="submit" disabled={!medicineId || add.isPending}>{add.isPending && <LoaderCircle className="size-4 animate-spin" />} Add to stock</Button>
    </div>
  </form>;
}
