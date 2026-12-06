import type { PrescriptionItem } from './types';

/** "Paracetamol 500 mg, Ibuprofen +2" — lets people recognise a prescription at a glance. */
export function medicineSummary(items: Pick<PrescriptionItem, 'medicineName' | 'strength'>[], visible = 2) {
  if (items.length === 0) return 'No medicines';
  const names = items.slice(0, visible).map((item) => [item.medicineName, item.strength].filter(Boolean).join(' '));
  const extra = items.length - visible;
  return extra > 0 ? `${names.join(', ')} +${extra} more` : names.join(', ');
}
