const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const dateOnlyFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });

export function DateText({ value, dateOnly = false, fallback = '—' }: { value: string | null | undefined; dateOnly?: boolean; fallback?: string }) {
  if (!value) return <>{fallback}</>;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return <>{fallback}</>;
  return <time dateTime={date.toISOString()}>{(dateOnly ? dateOnlyFormat : dateTime).format(date)}</time>;
}
