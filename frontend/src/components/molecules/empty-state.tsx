import { PackageOpen, SearchX, type LucideIcon } from 'lucide-react';

export function EmptyState({ title, description, action, icon, filtered = false }: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: LucideIcon;
  filtered?: boolean;
}) {
  const Icon = icon ?? (filtered ? SearchX : PackageOpen);
  return <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
    <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><Icon className="size-6" /></span>
    <h2 className="mt-4 text-lg font-semibold text-slate-900">{title}</h2>
    <p className="mt-2 max-w-sm text-sm leading-6 text-slate-600">{description}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>;
}
