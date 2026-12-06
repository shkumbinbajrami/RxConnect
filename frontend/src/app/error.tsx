'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#f7faf8] p-6 text-center">
    <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-amber-600 shadow-sm"><TriangleAlert className="size-7" /></span>
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-600">Your data is safe. Try again, and if it keeps happening, sign out and back in.</p>
    </div>
    <div className="flex flex-wrap justify-center gap-3">
      <button type="button" onClick={() => retry()} className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800">Try again</button>
      <Link href="/" className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Home</Link>
    </div>
  </main>;
}
