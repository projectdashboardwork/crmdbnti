import {
  AlertTriangle,
  BellRing,
  ChevronDown,
  ChevronUp,
  Clock,
} from 'lucide-react';

interface FollowUpAlertBarProps {
  overdueCount: number;
  dueTodayCount: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onViewQueue: () => void;
}

export function FollowUpAlertBar({
  overdueCount,
  dueTodayCount,
  collapsed,
  onToggleCollapse,
  onViewQueue,
}: FollowUpAlertBarProps) {
  const totalUrgent = overdueCount + dueTodayCount;
  if (totalUrgent === 0) return null;

  const hasOverdue = overdueCount > 0;
  const leadWord = totalUrgent === 1 ? 'lead needs' : 'leads need';

  if (collapsed) {
    return (
      <div
        role="region"
        aria-label="Follow-up alert summary"
        className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2 text-xs ${
          hasOverdue
            ? 'border-rose-200 bg-rose-50/70 text-rose-900'
            : 'border-amber-200 bg-amber-50/70 text-amber-950'
        }`}
      >
        <div className="flex items-center gap-2 font-medium tabular-nums">
          {hasOverdue ? (
            <AlertTriangle
              className="h-3.5 w-3.5 shrink-0 text-rose-600"
              aria-hidden="true"
            />
          ) : (
            <Clock
              className="h-3.5 w-3.5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
          )}
          <span>
            {totalUrgent} {leadWord} follow-up today ({overdueCount} overdue ·{' '}
            {dueTodayCount} due today)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onViewQueue}
            className="cursor-pointer rounded-md bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-2xs ring-1 ring-slate-200 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            View Queue
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={false}
            aria-label="Expand follow-up alert banner"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-600 hover:bg-white/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Urgent follow-up alerts"
      className={`flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
        hasOverdue
          ? 'border-rose-200 bg-rose-50/80 text-rose-950'
          : 'border-amber-200 bg-amber-50/80 text-amber-950'
      }`}
    >
      <div className="flex items-start gap-3 sm:items-center">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-white ${
            hasOverdue
              ? 'border-rose-200 text-rose-600'
              : 'border-amber-200 text-amber-600'
          }`}
        >
          <BellRing className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold tabular-nums">
              {totalUrgent} {leadWord} follow-up today
            </p>
            {overdueCount > 0 ? (
              <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800 tabular-nums">
                {overdueCount} Overdue
              </span>
            ) : null}
            {dueTodayCount > 0 ? (
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 tabular-nums">
                {dueTodayCount} Due Today
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-slate-700">
            Review overdue and same-day callbacks in the Follow-Up Queue to log outreach or snooze.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onViewQueue}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <span>View Queue</span>
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={true}
          aria-label="Collapse follow-up alert banner"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-300/70 bg-white/80 text-slate-600 transition-colors hover:bg-white hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <ChevronUp className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
