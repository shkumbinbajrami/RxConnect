import { Skeleton } from '@/components/ui/skeleton';

/** Placeholder rows shown while a list loads, shaped like the table it replaces. */
export function TableSkeleton({ rows = 5, label = 'Loading…' }: { rows?: number; label?: string }) {
  return <div role="status" aria-label={label} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
    <div className="border-b border-slate-200 bg-slate-50 px-4 py-3"><Skeleton className="h-3 w-40" /></div>
    <div className="divide-y divide-slate-100">
      {Array.from({ length: rows }, (_, index) => <div key={index} className="flex items-center gap-4 px-4 py-4">
        <Skeleton className="h-4 w-1/4" />
        <Skeleton className="hidden h-4 w-1/5 sm:block" />
        <Skeleton className="hidden h-4 w-1/6 md:block" />
        <Skeleton className="ml-auto h-6 w-20 rounded-full" />
      </div>)}
    </div>
    <span className="sr-only">{label}</span>
  </div>;
}

export function BlockSkeleton({ className = 'h-40', label = 'Loading…' }: { className?: string; label?: string }) {
  return <div role="status" aria-label={label}><Skeleton className={`w-full rounded-2xl ${className}`} /><span className="sr-only">{label}</span></div>;
}
