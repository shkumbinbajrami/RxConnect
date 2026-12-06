export function SectionHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="flex flex-wrap items-end justify-between gap-5">
    <div className="max-w-2xl">
      <p className="sr-only">{eyebrow}</p>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
      <p className="mt-2 text-slate-600">{description}</p>
    </div>
    {action}
  </div>;
}
