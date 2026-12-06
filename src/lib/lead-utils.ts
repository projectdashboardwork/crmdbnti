import type {
  DashboardMetrics,
  FollowUpUrgency,
  Lead,
  LeadStatus,
} from '@/types/lead';

export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isClosedStatus(status: LeadStatus): boolean {
  return status === 'Won' || status === 'Lost';
}

export function classifyFollowUp(
  nextFollowUp: string | null,
  status: LeadStatus,
  todayKey: string = getLocalDateKey(new Date())
): FollowUpUrgency {
  if (isClosedStatus(status)) {
    return 'closed';
  }
  if (!nextFollowUp) {
    return 'unscheduled';
  }

  const parsed = new Date(nextFollowUp);
  if (Number.isNaN(parsed.getTime())) {
    return 'unscheduled';
  }

  const targetKey = getLocalDateKey(parsed);
  if (targetKey < todayKey) return 'overdue';
  if (targetKey === todayKey) return 'due_today';
  return 'upcoming';
}

export function getDashboardMetrics(
  leads: Lead[],
  todayKey: string = getLocalDateKey(new Date())
): DashboardMetrics {
  let overdueCount = 0;
  let dueTodayCount = 0;
  let syncedCount = 0;
  let wonCount = 0;
  let activePipelineCount = 0;

  for (const lead of leads) {
    if (!isClosedStatus(lead.status)) {
      activePipelineCount += 1;
    }
    if (lead.status === 'Won') {
      wonCount += 1;
    }
    if (lead.sheetsSyncStatus === 'Synced') {
      syncedCount += 1;
    }

    const urgency = classifyFollowUp(lead.nextFollowUp, lead.status, todayKey);
    if (urgency === 'overdue') overdueCount += 1;
    if (urgency === 'due_today') dueTodayCount += 1;
  }

  const totalLeads = leads.length;
  const urgentFollowUpsCount = overdueCount + dueTodayCount;
  const pendingSyncCount = totalLeads - syncedCount;
  const conversionRate = totalLeads > 0 ? (wonCount / totalLeads) * 100 : 0;

  return {
    totalLeads,
    activePipelineCount,
    overdueCount,
    dueTodayCount,
    urgentFollowUpsCount,
    syncedCount,
    pendingSyncCount,
    wonCount,
    conversionRate,
  };
}

export function toDateTimeLocalValue(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function fromDateTimeLocalValue(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(trimmed);
  if (!match) {
    const fallback = new Date(trimmed);
    return Number.isNaN(fallback.getTime()) ? null : fallback.toISOString();
  }

  const [, y, m, d, h, min] = match;
  const localDate = new Date(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(h),
    Number(min),
    0,
    0
  );
  return Number.isNaN(localDate.getTime()) ? null : localDate.toISOString();
}

export function formatFollowUpDisplay(iso: string | null): {
  dateLabel: string;
  timeLabel: string;
} {
  if (!iso) {
    return { dateLabel: 'Not scheduled', timeLabel: '' };
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { dateLabel: 'Invalid date', timeLabel: '' };
  }

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);

  const timeLabel = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

  return { dateLabel, timeLabel };
}

export function formatTimestamp(iso: string | null): string {
  if (!iso) return 'Never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatDuration(seconds?: number): string | null {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
