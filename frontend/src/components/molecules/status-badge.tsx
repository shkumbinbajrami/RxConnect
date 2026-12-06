import { Badge } from '@/components/ui/badge';

type Tone = 'green' | 'blue' | 'amber' | 'slate' | 'red';

const tones: Record<Tone, { badge: string; dot: string }> = {
  green: { badge: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20', dot: 'bg-emerald-500' },
  blue: { badge: 'bg-sky-50 text-sky-800 ring-sky-600/20', dot: 'bg-sky-500' },
  amber: { badge: 'bg-amber-50 text-amber-900 ring-amber-600/25', dot: 'bg-amber-500' },
  slate: { badge: 'bg-slate-100 text-slate-700 ring-slate-500/15', dot: 'bg-slate-400' },
  red: { badge: 'bg-red-50 text-red-800 ring-red-600/20', dot: 'bg-red-500' },
};

const statusTones: Record<string, Tone> = {
  ACTIVE: 'green', AVAILABLE: 'green', ISSUED: 'green', COMPLETED: 'green',
  IN_PROGRESS: 'blue', PLANNED: 'blue',
  DRAFT: 'amber', EXPIRED: 'amber',
  CANCELLED: 'slate', DISCONTINUED: 'slate', REVERSED: 'slate', INACTIVE: 'slate',
  OUT_OF_STOCK: 'red',
};

/** Friendlier wording for the people reading the status, keyed by the API value. */
const statusLabels: Record<string, string> = {
  PLANNED: 'Scheduled',
  IN_PROGRESS: 'In progress',
  ISSUED: 'Active',
  OUT_OF_STOCK: 'Out of stock',
};

export function statusLabel(status: string) {
  const key = status.toUpperCase();
  return statusLabels[key] ?? key.toLowerCase().replaceAll('_', ' ').replace(/^\w/, (letter) => letter.toUpperCase());
}

/** Builds filter options ("All statuses" + each status with a readable label). */
export function statusOptions(statuses: readonly string[], allLabel = 'All statuses') {
  return [{ value: '', label: allLabel }, ...statuses.map((value) => ({ value, label: statusLabel(value) }))];
}

export function StatusBadge({ status }: { status: string }) {
  const tone = tones[statusTones[status.toUpperCase()] ?? 'slate'];
  return <Badge variant="secondary" className={`h-6 gap-1.5 px-2.5 ring-1 ring-inset ${tone.badge}`}>
    <span className={`size-1.5 rounded-full ${tone.dot}`} aria-hidden="true" />
    {statusLabel(status)}
  </Badge>;
}
