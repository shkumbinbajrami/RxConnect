import { cn } from 'cn';

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return <textarea
    data-slot="textarea"
    className={cn(
      'block w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-3 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-600',
      className,
    )}
    {...props}
  />;
}
