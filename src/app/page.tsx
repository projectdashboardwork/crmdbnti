import { Suspense } from 'react';
import { connection } from 'next/server';
import { CrmDashboard } from '@/components/CrmDashboard';
import { getLeads } from '@/lib/db';
import { getLocalDateKey } from '@/lib/lead-utils';
import { getSheetsSettings } from '@/lib/settings';

async function LeadsLoader() {
  await connection();
  const [leads, settings] = await Promise.all([
    getLeads(),
    getSheetsSettings(),
  ]);
  const todayKey = getLocalDateKey(new Date());
  return (
    <CrmDashboard
      initialLeads={leads}
      initialTodayKey={todayKey}
      initialSettings={settings}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div className="min-h-full bg-slate-50">
      <div className="h-20 border-b border-slate-200 bg-white" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="h-16 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <LeadsLoader />
    </Suspense>
  );
}
