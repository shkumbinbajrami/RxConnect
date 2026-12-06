import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';
import { BrandMark } from '@/components/atoms/brand-mark';

export default function NotFound() {
  return <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#f7faf8] p-6 text-center">
    <BrandMark />
    <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-sm"><Compass className="size-7" /></span>
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-950">We couldn’t find that page</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-600">The link may be out of date, or the page may have moved.</p>
    </div>
    <div className="flex flex-wrap justify-center gap-3">
      <Link href="/login" className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800">Go to my workspace</Link>
      <Link href="/" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"><ArrowLeft className="size-4" /> Home</Link>
    </div>
  </main>;
}
