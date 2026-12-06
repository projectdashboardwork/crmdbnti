import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { DashboardMetrics } from '@/types/lead';

interface KpiCardsProps {
  metrics: DashboardMetrics;
  urgentOnly: boolean;
  onToggleUrgentOnly: () => void;
}

export function KpiCards({
  metrics,
  urgentOnly,
  onToggleUrgentOnly,
}: KpiCardsProps) {
  const hasOverdue = metrics.overdueCount > 0;
  const hasDueToday = metrics.dueTodayCount > 0;

  const urgentContainerClasses = hasOverdue
    ? 'border-rose-200 bg-rose-50/50'
    : hasDueToday
      ? 'border-amber-200 bg-amber-50/50'
      : 'border-slate-200 bg-white';

  return (
    <section aria-label="Pipeline metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total Leads */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-600">
              Total Leads
            </span>
            <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {metrics.totalLeads}
          </p>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            {metrics.activePipelineCount} active in pipeline ·{' '}
            {metrics.totalLeads - metrics.activePipelineCount} closed
          </p>
        </article>

        {/* Follow-Ups Due Today / Overdue */}
        <article
          className={`rounded-xl border p-5 transition-colors ${urgentContainerClasses}`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-800">
              Follow-Ups Due / Overdue
            </span>
            {hasOverdue ? (
              <AlertTriangle
                className="h-4 w-4 text-rose-600"
                aria-hidden="true"
              />
            ) : (
              <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
            )}
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <p className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {metrics.urgentFollowUpsCount}
            </p>
            <button
              type="button"
              onClick={onToggleUrgentOnly}
              aria-pressed={urgentOnly}
              className={`cursor-pointer rounded-md border px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                urgentOnly
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300/80 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {urgentOnly ? 'Showing Urgent' : 'Filter Urgent'}
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-100/80 px-2 py-0.5 text-xs font-semibold text-rose-800 tabular-nums">
              {metrics.overdueCount} Overdue
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100/80 px-2 py-0.5 text-xs font-semibold text-amber-900 tabular-nums">
              {metrics.dueTodayCount} Due Today
            </span>
          </div>
        </article>

        {/* Leads Synced to Google Sheets */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-600">
              Synced to Google Sheets
            </span>
            <FileSpreadsheet
              className="h-4 w-4 text-emerald-600"
              aria-hidden="true"
            />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <p className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {metrics.syncedCount}
            </p>
            <span className="text-sm font-medium text-slate-500 tabular-nums">
              / {metrics.totalLeads}
            </span>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
            {metrics.pendingSyncCount === 0 ? (
              <>
                <CheckCircle2
                  className="h-3.5 w-3.5 text-emerald-600"
                  aria-hidden="true"
                />
                <span>100% synced with sheet</span>
              </>
            ) : (
              <span>
                {metrics.pendingSyncCount}{' '}
                {metrics.pendingSyncCount === 1 ? 'row' : 'rows'} pending sync
              </span>
            )}
          </p>
        </article>

        {/* Conversion Rate (Won / Total) */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-600">
              Conversion Rate
            </span>
            <TrendingUp
              className="h-4 w-4 text-blue-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2.5 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {metrics.conversionRate.toFixed(1)}%
          </p>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            {metrics.wonCount} Won of {metrics.totalLeads} total leads
          </p>
        </article>
      </div>
    </section>
  );
}
