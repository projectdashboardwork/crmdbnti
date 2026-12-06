import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  RefreshCw,
} from 'lucide-react';
import {
  classifyFollowUp,
  formatFollowUpDisplay,
} from '@/lib/lead-utils';
import type {
  LeadSource,
  LeadStatus,
  SheetsSyncStatus,
} from '@/types/lead';

const SOURCE_CONFIG: Record<
  LeadSource,
  {
    icon: typeof MessageCircle;
    badgeClass: string;
  }
> = {
  WhatsApp: {
    icon: MessageCircle,
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  },
  LinkedIn: {
    icon: BriefcaseBusiness,
    badgeClass:
      'bg-sky-50 text-sky-800 border-sky-200/80',
  },
  'Phone Call': {
    icon: Phone,
    badgeClass:
      'bg-indigo-50 text-indigo-800 border-indigo-200/80',
  },
};

export function SourceBadge({ source }: { source: LeadSource }) {
  const config = SOURCE_CONFIG[source];
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${config.badgeClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{source}</span>
    </span>
  );
}

export const STATUS_SELECT_CLASS: Record<LeadStatus, string> = {
  New: 'border-slate-200 bg-slate-50 text-slate-800',
  Contacted: 'border-blue-200 bg-blue-50 text-blue-800',
  'Follow-Up Needed': 'border-amber-200 bg-amber-50 text-amber-900',
  Qualified: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  Won: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Lost: 'border-slate-200 bg-slate-100 text-slate-600',
};

export function FollowUpBadge({
  nextFollowUp,
  status,
  todayKey,
}: {
  nextFollowUp: string | null;
  status: LeadStatus;
  todayKey: string;
}) {
  const urgency = classifyFollowUp(nextFollowUp, status, todayKey);
  const { dateLabel, timeLabel } = formatFollowUpDisplay(nextFollowUp);

  if (urgency === 'closed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <span>Closed ({status})</span>
      </span>
    );
  }

  if (urgency === 'unscheduled') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Not scheduled</span>
      </span>
    );
  }

  if (urgency === 'overdue') {
    return (
      <div className="inline-flex flex-col items-end gap-0.5 md:items-start">
        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
          <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Overdue</span>
        </span>
        <span className="text-xs font-medium text-rose-700 tabular-nums">
          {dateLabel} · {timeLabel}
        </span>
      </div>
    );
  }

  if (urgency === 'due_today') {
    return (
      <div className="inline-flex flex-col items-end gap-0.5 md:items-start">
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Due Today</span>
        </span>
        <span className="text-xs font-medium text-amber-900 tabular-nums">
          Today · {timeLabel}
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-end gap-0.5 md:items-start">
      <span className="text-xs font-medium text-slate-700 tabular-nums">
        {dateLabel}
      </span>
      {timeLabel ? (
        <span className="text-[11px] text-slate-500 tabular-nums">
          {timeLabel}
        </span>
      ) : null}
    </div>
  );
}

export function SheetsSyncBadge({
  status,
  isSyncing = false,
}: {
  status: SheetsSyncStatus;
  isSyncing?: boolean;
}) {
  if (isSyncing) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800">
        <RefreshCw className="h-3 w-3 shrink-0 animate-spin" aria-hidden="true" />
        <span>Syncing...</span>
      </span>
    );
  }

  if (status === 'Synced') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Synced</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
      <RefreshCw className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Pending</span>
    </span>
  );
}
