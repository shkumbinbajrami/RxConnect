'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ArrowRight, CalendarClock, CalendarDays, ClipboardCheck, ClipboardList, FilePen, PackageCheck, PackageX, Pill, Plus, QrCode, ScanLine, Search, ShieldCheck, Stethoscope, UserRound, type LucideIcon } from 'lucide-react';
import { WorkspacePage } from '@/components/organisms/workspace-page';
import { DateText } from '@/components/atoms/date-text';
import { ProfileDetail } from '@/components/molecules/profile-detail';
import { StatusBadge } from '@/components/molecules/status-badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toaster';
import type { Role } from '@/lib/roles';
import { initialParam } from '@/lib/search-param';
import type { CurrentUser } from '@/features/auth/types';
import { displayName, profileCompletion, profileOf, roleNames } from '@/features/auth/display-name';
import { searchVisits, visitKeys } from '@/features/visit/api';
import { searchPrescriptions, searchPharmacyDispenses, prescriptionKeys } from '@/features/prescription/api';
import { PatientPrescriptionDrawer } from '@/features/prescription/components/patient-prescription-drawer';
import { medicineSummary } from '@/features/prescription/utils';
import { searchStock, stockKeys } from '@/features/pharmacy-stock/api';
import { searchMedicines, medicineKeys } from '@/features/medicine/api';
import { ProfileForm } from './profile-form';
import { ChangePasswordForm } from './change-password-form';

const labels: Record<string, string> = {
  fullName: 'Full name', specialty: 'Specialty', licenseNumber: 'License number',
  workplace: 'Workplace', pharmacyName: 'Pharmacy name', address: 'Address',
  phone: 'Phone', dateOfBirth: 'Date of birth',
};

const whyComplete: Record<Exclude<Role, 'ADMIN'>, string> = {
  DOCTOR: 'Patients and pharmacies see your name on visits and prescriptions.',
  PATIENT: 'Your doctor and pharmacy use your name to recognise your prescriptions.',
  PHARMACY: 'Patients see your pharmacy name and address when looking for their medicines.',
};

function displayProfileValue(key: string, value: string | null) {
  if (key !== 'dateOfBirth' || !value) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

function StatTile({ label, query, href, icon: Icon, tone = 'emerald', hint }: {
  label: string;
  query: UseQueryResult<{ total: number }>;
  href: string;
  icon: LucideIcon;
  tone?: 'emerald' | 'sky' | 'amber' | 'red';
  hint?: string;
}) {
  const toneClass = { emerald: 'bg-emerald-50 text-emerald-700', sky: 'bg-sky-50 text-sky-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-700' }[tone];
  return <Link href={href} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-200">
    <div className="flex items-start justify-between gap-3">
      <span className={`flex size-10 items-center justify-center rounded-xl ${toneClass}`}><Icon className="size-5" /></span>
      <ArrowRight className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-700" />
    </div>
    <div className="mt-5 text-3xl font-semibold tabular-nums tracking-tight text-slate-950">
      {query.isPending ? <Skeleton className="h-9 w-12" /> : query.isError ? '—' : query.data.total}
    </div>
    <p className="mt-1 text-sm font-medium text-slate-700">{label}</p>
    {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
  </Link>;
}

function Panel({ title, description, action, children }: { title: string; description?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div><h2 className="font-semibold text-slate-900">{title}</h2>{description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}</div>
      {action}
    </div>
    <div className="p-2">{children}</div>
  </section>;
}

function ListSkeleton() {
  return <div className="space-y-2 p-3">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-12 w-full" />)}</div>;
}

function ListEmpty({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-slate-500"><Icon className="size-6 text-slate-300" />{text}</div>;
}

function ProfileNudge({ user }: { user: CurrentUser }) {
  const { filled, total, complete } = profileCompletion(user);
  if (complete || user.role === 'ADMIN') return null;
  return <div className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800"><UserRound className="size-5" /></span>
      <div>
        <p className="font-semibold text-amber-950">Finish setting up your profile ({filled} of {total} details)</p>
        <p className="mt-0.5 text-sm text-amber-900/80">{whyComplete[user.role]}</p>
      </div>
    </div>
    <Button nativeButton={false} render={<Link href={`/${user.role.toLowerCase()}/profile?edit=1`} />} variant="outline" className="shrink-0 border-amber-300 bg-white">Complete profile <ArrowRight className="size-4" /></Button>
  </div>;
}

/* ------------------------------------------------------------------ */
/* Role overviews                                                      */
/* ------------------------------------------------------------------ */

function DoctorOverview({ user }: { user: CurrentUser }) {
  const key = visitKeys.list(user.id);
  const inProgress = useQuery({ queryKey: [...key, 'overview', 'IN_PROGRESS'], queryFn: () => searchVisits({ page: 1, limit: 5, status: 'IN_PROGRESS' }) });
  const planned = useQuery({ queryKey: [...key, 'overview', 'PLANNED'], queryFn: () => searchVisits({ page: 1, limit: 5, status: 'PLANNED' }) });
  const drafts = useQuery({ queryKey: [...prescriptionKeys.list(user.id), 'overview', 'DRAFT'], queryFn: () => searchPrescriptions({ page: 1, limit: 1, status: 'DRAFT' }) });
  const upNext = [...(inProgress.data?.items ?? []), ...(planned.data?.items ?? [])].slice(0, 6);

  return <>
    <div className="grid gap-4 sm:grid-cols-3">
      <StatTile label="Visits in progress" hint="Consultations you have started" query={inProgress} href="/doctor/visits?status=IN_PROGRESS" icon={Stethoscope} tone="sky" />
      <StatTile label="Scheduled visits" hint="Upcoming appointments" query={planned} href="/doctor/visits?status=PLANNED" icon={CalendarClock} />
      <StatTile label="Draft prescriptions" hint="Not yet issued to patients" query={drafts} href="/doctor/prescriptions?status=DRAFT" icon={FilePen} tone="amber" />
    </div>
    <Panel title="Up next" description="Visits in progress first, then your scheduled appointments." action={<Button nativeButton={false} render={<Link href="/doctor/visits" />} variant="ghost" size="sm">All visits <ArrowRight className="size-4" /></Button>}>
      {inProgress.isPending || planned.isPending ? <ListSkeleton /> : upNext.length === 0
        ? <ListEmpty icon={CalendarDays} text="Nothing scheduled. Create a visit when a patient arrives or to book an appointment." />
        : <ul className="divide-y divide-slate-100">{upNext.map((visit) => <li key={visit.id}>
          <Link href={`/doctor/visits/${visit.id}`} className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 hover:bg-slate-50">
            <span className="min-w-0"><span className="block truncate font-medium text-slate-900">{visit.patientName || 'Patient'}</span><span className="block text-xs text-slate-500"><DateText value={visit.scheduledAt || visit.startedAt || visit.createdAt} /></span></span>
            <StatusBadge status={visit.status} />
          </Link>
        </li>)}</ul>}
    </Panel>
  </>;
}

function PatientOverview({ user }: { user: CurrentUser }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const active = useQuery({ queryKey: [...prescriptionKeys.list(user.id), 'overview', 'ISSUED'], queryFn: () => searchPrescriptions({ page: 1, limit: 4, status: 'ISSUED' }) });
  const upcoming = useQuery({ queryKey: [...visitKeys.list(user.id), 'overview', 'PLANNED'], queryFn: () => searchVisits({ page: 1, limit: 1, status: 'PLANNED' }) });
  const allVisits = useQuery({ queryKey: [...visitKeys.list(user.id), 'overview', 'all'], queryFn: () => searchVisits({ page: 1, limit: 1 }) });
  const readyToCollect = (active.data?.items ?? []).filter(
    (prescription) => prescription.expiresAt && new Date(prescription.expiresAt) > new Date(),
  );
  const selected = readyToCollect.find((prescription) => prescription.id === selectedId) ?? null;

  return <>
    <div className="grid gap-4 sm:grid-cols-3">
      <StatTile label="Active prescriptions" hint="Ready to collect at a pharmacy" query={active} href="/patient/prescriptions?status=ISSUED" icon={ClipboardCheck} />
      <StatTile label="Upcoming visits" hint="Scheduled with your doctor" query={upcoming} href="/patient/visits?status=PLANNED" icon={CalendarClock} tone="sky" />
      <StatTile label="All visits" hint="Your visit history" query={allVisits} href="/patient/visits" icon={CalendarDays} tone="amber" />
    </div>
    <Panel title="Ready to collect" description="Show the code or QR at any pharmacy to collect your medicines." action={<Button nativeButton={false} render={<Link href="/patient/prescriptions" />} variant="ghost" size="sm">All prescriptions <ArrowRight className="size-4" /></Button>}>
      {active.isPending ? <ListSkeleton /> : active.isError || readyToCollect.length === 0
        ? <ListEmpty icon={ClipboardList} text="You have no prescriptions ready to collect right now." />
        : <ul className="divide-y divide-slate-100">{readyToCollect.map((prescription) => <li key={prescription.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-3">
          <span className="min-w-0">
            <span className="block truncate font-medium text-slate-900">{medicineSummary(prescription.items)}</span>
            <span className="block text-xs text-slate-500">From {prescription.doctor.fullName || 'your doctor'} · expires <DateText value={prescription.expiresAt} dateOnly /></span>
          </span>
          <Button type="button" size="sm" onClick={() => setSelectedId(prescription.id)}><QrCode className="size-4" /> Show code</Button>
        </li>)}</ul>}
    </Panel>
    <PatientPrescriptionDrawer prescription={selected} onClose={() => setSelectedId(null)} />
  </>;
}

function PharmacyOverview({ user }: { user: CurrentUser }) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const empty = useQuery({ queryKey: [...stockKeys.list(user.id), 'overview', 'empty'], queryFn: () => searchStock({ page: 1, limit: 1, inStock: false }) });
  const stocked = useQuery({ queryKey: [...stockKeys.list(user.id), 'overview', 'stocked'], queryFn: () => searchStock({ page: 1, limit: 1, inStock: true }) });
  const fills = useQuery({ queryKey: [...prescriptionKeys.pharmacyDispenses(user.id), 'overview'], queryFn: () => searchPharmacyDispenses({ page: 1, limit: 1, status: 'COMPLETED' }) });

  return <>
    <section className="rounded-2xl bg-[#102b27] p-6 text-white shadow-sm sm:p-7">
      <div className="flex items-center gap-2 text-emerald-200"><ScanLine className="size-5" /><p className="text-sm font-semibold">Fill a prescription</p></div>
      <p className="mt-2 text-sm text-emerald-50/75">Enter the code the patient shows you, or open the scanner to read their QR code.</p>
      <form className="mt-5 flex flex-col gap-3 sm:flex-row" onSubmit={(event) => { event.preventDefault(); if (code.trim()) router.push(`/pharmacy/prescriptions?code=${encodeURIComponent(code.trim())}`); }}>
        <Input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="Prescription code" aria-label="Prescription code" autoComplete="off" className="h-11 flex-1 border-white/20 bg-white/10 font-mono tracking-wider text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-emerald-100/50" />
        <Button type="submit" size="lg" disabled={!code.trim()} className="bg-white text-emerald-900 hover:bg-emerald-50"><Search className="size-4" /> Find</Button>
        <Button nativeButton={false} render={<Link href="/pharmacy/prescriptions?scan=1" />} size="lg" variant="outline" className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"><QrCode className="size-4" /> Scan QR</Button>
      </form>
    </section>
    <div className="grid gap-4 sm:grid-cols-3">
      <StatTile label="Out of stock" hint="Patients can’t collect these here" query={empty} href="/pharmacy/stock?inStock=false" icon={PackageX} tone="red" />
      <StatTile label="In stock" hint="Medicines available now" query={stocked} href="/pharmacy/stock?inStock=true" icon={PackageCheck} />
      <StatTile label="Prescriptions filled" hint="Completed dispenses" query={fills} href="/pharmacy/prescriptions" icon={ClipboardCheck} tone="sky" />
    </div>
  </>;
}

function AdminOverview() {
  const total = useQuery({ queryKey: [...medicineKeys.list('admin'), 'overview', 'all'], queryFn: () => searchMedicines({ page: 1, limit: 1 }) });
  const active = useQuery({ queryKey: [...medicineKeys.list('admin'), 'overview', 'active'], queryFn: () => searchMedicines({ page: 1, limit: 1, isActive: true }) });
  const inactive = useQuery({ queryKey: [...medicineKeys.list('admin'), 'overview', 'inactive'], queryFn: () => searchMedicines({ page: 1, limit: 1, isActive: false }) });
  return <div className="grid gap-4 sm:grid-cols-3">
    <StatTile label="Medicines in catalog" query={total} href="/admin/medicines" icon={Pill} />
    <StatTile label="Active" hint="Doctors can prescribe these" query={active} href="/admin/medicines?status=true" icon={PackageCheck} tone="sky" />
    <StatTile label="Inactive" hint="Hidden from doctors and pharmacies" query={inactive} href="/admin/medicines?status=false" icon={PackageX} tone="amber" />
  </div>;
}

const primaryAction: Partial<Record<Role, { label: string; href: string; icon: LucideIcon }>> = {
  DOCTOR: { label: 'New visit', href: '/doctor/visits?new=1', icon: Plus },
  PHARMACY: { label: 'Manage stock', href: '/pharmacy/stock', icon: PackageCheck },
  ADMIN: { label: 'Add medicine', href: '/admin/medicines?new=1', icon: Plus },
};

const subtitles: Record<Role, string> = {
  DOCTOR: 'Here’s what needs your attention today.',
  PATIENT: 'Your prescriptions and visits, all in one place.',
  PHARMACY: 'Look up a prescription or keep your stock up to date.',
  ADMIN: 'Manage the shared medicine catalog used by doctors and pharmacies.',
};

function Overview({ user }: { user: CurrentUser }) {
  const action = primaryAction[user.role];
  const firstName = displayName(user);
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm text-slate-500">{new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{greeting()}{firstName.includes('@') ? '' : `, ${firstName}`}</h1>
        <p className="mt-2 text-slate-600">{subtitles[user.role]}</p>
      </div>
      {action && <Button nativeButton={false} render={<Link href={action.href} />} size="lg"><action.icon className="size-4" /> {action.label}</Button>}
    </div>
    <ProfileNudge user={user} />
    {user.role === 'DOCTOR' && <DoctorOverview user={user} />}
    {user.role === 'PATIENT' && <PatientOverview user={user} />}
    {user.role === 'PHARMACY' && <PharmacyOverview user={user} />}
    {user.role === 'ADMIN' && <AdminOverview />}
  </div>;
}

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

function ProfilePage({ user }: { user: CurrentUser }) {
  const role = user.role;
  const notify = useToast();
  const [editing, setEditing] = useState(() => user.role !== 'ADMIN' && initialParam('edit') !== null);
  const profile = profileOf(user);
  const fields = profile ? Object.entries(profile).filter(([key]) => key !== 'userId') : [];
  const { filled, total, complete } = profileCompletion(user);

  return <div className="space-y-8">
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Profile &amp; settings</h1>
      <p className="mt-2 text-slate-600">View and update the details connected to your account.</p>
    </div>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
      <Card className="border border-slate-200 bg-white shadow-sm ring-0">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg">{roleNames[role]} details</CardTitle>
            {role !== 'ADMIN' && !editing && <Button type="button" size="sm" variant={complete ? 'outline' : 'default'} onClick={() => setEditing(true)}>{complete ? 'Edit details' : 'Complete profile'}</Button>}
          </div>
          <CardDescription>{editing ? 'Add or update your details below.' : role === 'ADMIN' ? 'Administrator accounts don’t have extra profile details.' : whyComplete[role]}</CardDescription>
          {role !== 'ADMIN' && total > 0 && <div className="pt-3">
            <div className="flex justify-between text-xs font-medium text-slate-500"><span>Profile completeness</span><span>{filled} of {total}</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${Math.round(filled / total * 100)}%` }} /></div>
          </div>}
        </CardHeader>
        <CardContent>
          {role !== 'ADMIN' && editing
            ? <ProfileForm role={role} profile={profile} onSaved={() => { setEditing(false); notify('Profile saved'); }} onCancel={() => setEditing(false)} />
            : fields.length
              ? <dl className="grid gap-3 sm:grid-cols-2">{fields.map(([key, value]) => <ProfileDetail key={key} label={labels[key] ?? key} value={displayProfileValue(key, value)} />)}</dl>
              : <div className="rounded-xl bg-slate-50 p-6 text-sm text-slate-600">Your administrator account is ready to use.</div>}
        </CardContent>
      </Card>
      <div className="space-y-5">
        <Card className="border border-slate-200 bg-white shadow-sm ring-0">
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><ShieldCheck className="size-5 text-emerald-700" /> Account</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Email</p><p className="mt-1 break-all font-medium text-slate-900">{user.email}</p></div>
            <div><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Account type</p><p className="mt-1 font-medium text-slate-900">{roleNames[role]}</p></div>
            {user.verified
              ? <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/20"><ShieldCheck className="size-3.5" /> Verified account</span>
              : <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 ring-1 ring-inset ring-amber-600/25">Verification pending</span>}
          </CardContent>
        </Card>
        <Card className="border border-slate-200 bg-white shadow-sm ring-0">
          <CardHeader><CardTitle className="text-lg">Change password</CardTitle><CardDescription>Update the password you use to sign in.</CardDescription></CardHeader>
          <CardContent><ChangePasswordForm /></CardContent>
        </Card>
      </div>
    </div>
  </div>;
}

export function RoleHome({ role, page = 'overview' }: { role: Role; page?: 'overview' | 'profile' }) {
  return <WorkspacePage role={role} page={page === 'profile' ? 'Profile' : 'Overview'}>
    {(user) => page === 'profile' ? <ProfilePage user={user} /> : <Overview user={user} />}
  </WorkspacePage>;
}
