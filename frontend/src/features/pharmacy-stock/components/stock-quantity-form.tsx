'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus } from 'lucide-react';
import { Feedback } from '@/components/molecules/feedback';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updateStock, stockKeys } from '../api';

const steps = [1, 10, 50];

export function StockQuantityForm({ pharmacyId, medicineId, quantity, unit, onSaved, onCancel }: {
  pharmacyId: string;
  medicineId: string;
  quantity: number;
  unit: string;
  onSaved: (quantity: number) => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(quantity);
  const save = useMutation({
    mutationFn: (nextQuantity: number) => updateStock(medicineId, nextQuantity),
    onSuccess: (_stock, nextQuantity) => {
      void queryClient.invalidateQueries({ queryKey: stockKeys.list(pharmacyId) });
      onSaved(nextQuantity);
    },
  });
  const valid = Number.isInteger(value) && value >= 0;
  const difference = valid ? value - quantity : 0;

  return <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); if (valid) save.mutate(value); }}>
    <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 text-sm"><span className="text-slate-600">Currently recorded</span><span className="text-lg font-semibold tabular-nums">{quantity} <span className="text-sm font-normal text-slate-500">{unit}</span></span></div>
    <div className="space-y-2">
      <Label htmlFor="stock-quantity">New quantity ({unit})</Label>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="icon-lg" aria-label="Decrease by one" disabled={value <= 0} onClick={() => setValue(Math.max(0, value - 1))}><Minus className="size-4" /></Button>
        <Input id="stock-quantity" type="number" inputMode="numeric" min={0} step={1} value={Number.isNaN(value) ? '' : value} onChange={(event) => setValue(event.target.valueAsNumber)} className="h-11 w-28 text-center text-lg tabular-nums" autoFocus />
        <Button type="button" variant="outline" size="icon-lg" aria-label="Increase by one" onClick={() => setValue((Number.isNaN(value) ? 0 : value) + 1)}><Plus className="size-4" /></Button>
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <span className="self-center text-xs text-slate-500">Received a delivery?</span>
        {steps.map((step) => <button key={step} type="button" onClick={() => setValue((Number.isNaN(value) ? quantity : value) + step)} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50">+{step}</button>)}
        <button type="button" onClick={() => setValue(0)} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-red-300 hover:bg-red-50">Set to 0</button>
      </div>
      {difference !== 0 && <p className="text-sm text-slate-600">{difference > 0 ? `Adding ${difference}` : `Removing ${-difference}`} {unit}.</p>}
      {!valid && <p className="text-sm text-red-700">Enter a whole number of 0 or more.</p>}
    </div>
    {save.isError && <Feedback message={save.error.message} />}
    <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" onClick={onCancel} disabled={save.isPending}>Cancel</Button>
      <Button type="submit" disabled={save.isPending || !valid || difference === 0}>{save.isPending ? 'Saving…' : 'Save quantity'}</Button>
    </div>
  </form>;
}
