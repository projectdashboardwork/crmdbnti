'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Clock,
  Send,
  X,
} from 'lucide-react';
import { FollowUpBadge, SourceBadge } from '@/components/LeadBadges';
import {
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '@/lib/lead-utils';
import type { Lead } from '@/types/lead';

interface NotificationCenterPopoverProps {
  open: boolean;
  urgentLeads: Lead[];
  todayKey: string;
  busyIds: Record<string, boolean>;
  followUpPromptLead: Lead | null;
  onClose: () => void;
  onMarkFollowedUp: (lead: Lead) => Promise<void>;
  onSnoozeOneDay: (lead: Lead) => Promise<void>;
  onScheduleNextFollowUp: (leadId: string, nextIso: string) => Promise<void>;
  onDismissFollowUpPrompt: () => void;
  onOpenLead: (lead: Lead) => void;
  onOpenReminderPreview: () => void;
}

function presetLocalDateTime(daysAhead: number, hour: number, minute: number) {
  const now = new Date();
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysAhead,
    hour,
    minute,
    0,
    0
  );
  return toDateTimeLocalValue(target.toISOString());
}

export function NotificationCenterPopover({
  open,
  urgentLeads,
  todayKey,
  busyIds,
  followUpPromptLead,
  onClose,
  onMarkFollowedUp,
  onSnoozeOneDay,
  onScheduleNextFollowUp,
  onDismissFollowUpPrompt,
  onOpenLead,
  onOpenReminderPreview,
}: NotificationCenterPopoverProps) {
  const popoverRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    const supportsPopover = typeof el.showPopover === 'function';
    if (open) {
      if (supportsPopover && !el.matches(':popover-open')) {
        el.showPopover();
      } else if (!supportsPopover && !el.open) {
        el.show();
      }
    } else {
      if (supportsPopover && el.matches(':popover-open')) {
        el.hidePopover();
      } else if (!supportsPopover && el.open) {
        el.close();
      }
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  return (
    <dialog
      ref={popoverRef}
      id="notification-center"
      popover="manual"
      aria-labelledby="notification-center-title"
      className="notification-popover text-slate-900"
    >
      <div className="flex max-h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-700">
              <Bell className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="notification-center-title"
                  className="text-base font-semibold text-slate-900"
                >
                  Follow-Up Queue
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                  {urgentLeads.length}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Overdue and due-today leads needing outreach.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification center"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Next Follow-Up Date Prompt after Mark Followed Up */}
        {followUpPromptLead ? (
          <NextFollowUpPrompt
            key={followUpPromptLead.id}
            lead={followUpPromptLead}
            onSave={onScheduleNextFollowUp}
            onDismiss={onDismissFollowUpPrompt}
          />
        ) : null}

        {/* Queue List */}
        <div className="flex-1 overflow-y-auto p-4">
          {urgentLeads.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-5 py-10 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-sm font-semibold text-slate-900">
                All caught up!
              </p>
              <p className="mt-1 text-xs text-slate-600">
                No overdue or due-today follow-ups remain in your queue.
              </p>
            </div>
          ) : (
            <ul className="space-y-3" aria-label="Overdue and due today leads">
              {urgentLeads.map((lead) => {
                const isBusy = Boolean(busyIds[lead.id]);
                return (
                  <li
                    key={lead.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenLead(lead)}
                            className="cursor-pointer truncate text-left text-sm font-semibold text-slate-900 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                          >
                            {lead.name}
                          </button>
                          <SourceBadge source={lead.source} />
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {lead.company} ·{' '}
                          <span className="tabular-nums">{lead.phone}</span>
                        </p>
                      </div>

                      <div className="shrink-0">
                        <FollowUpBadge
                          nextFollowUp={lead.nextFollowUp}
                          status={lead.status}
                          todayKey={todayKey}
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void onMarkFollowedUp(lead)}
                        className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
                      >
                        <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark Followed Up</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void onSnoozeOneDay(lead)}
                        className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
                      >
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Snooze +1 Day</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer with Automated Reminder Preview trigger */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <span className="text-xs text-slate-500">
            Daily 9:00 AM digest enabled
          </span>
          <button
            type="button"
            onClick={onOpenReminderPreview}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Send className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
            <span>Send Test Reminder</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}

function NextFollowUpPrompt({
  lead,
  onSave,
  onDismiss,
}: {
  lead: Lead;
  onSave: (leadId: string, nextIso: string) => Promise<void>;
  onDismiss: () => void;
}) {
  const [dateValue, setDateValue] = useState(() =>
    presetLocalDateTime(2, 10, 0)
  );
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const iso = fromDateTimeLocalValue(dateValue);
    if (!iso) return;
    setIsSaving(true);
    await onSave(lead.id, iso);
    setIsSaving(false);
  }

  return (
    <form
      onSubmit={handleSave}
      className="border-b border-emerald-200 bg-emerald-50/70 px-5 py-3.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <CalendarClock
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div>
            <p className="text-xs font-semibold text-emerald-950">
              Logged follow-up for {lead.name}
            </p>
            <p className="text-[11px] text-emerald-800">
              Schedule the next follow-up date or dismiss to keep unscheduled.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss follow-up schedule prompt"
          className="cursor-pointer rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDateValue(presetLocalDateTime(2, 10, 0))}
          className="cursor-pointer rounded border border-emerald-200 bg-white px-2 py-1 text-[11px] font-medium text-emerald-900 hover:bg-emerald-100/70"
        >
          In 2 Days
        </button>
        <button
          type="button"
          onClick={() => setDateValue(presetLocalDateTime(7, 10, 0))}
          className="cursor-pointer rounded border border-emerald-200 bg-white px-2 py-1 text-[11px] font-medium text-emerald-900 hover:bg-emerald-100/70"
        >
          Next Week
        </button>
      </div>

      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label htmlFor="prompt-next-followup" className="sr-only">
          Next follow-up date and time
        </label>
        <input
          id="prompt-next-followup"
          type="datetime-local"
          value={dateValue}
          onChange={(e) => setDateValue(e.target.value)}
          className="min-h-9 flex-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs text-slate-900 tabular-nums focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20"
        />
        <button
          type="submit"
          disabled={isSaving || !dateValue}
          className="min-h-9 cursor-pointer rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {isSaving ? 'Saving...' : 'Schedule Next'}
        </button>
      </div>
    </form>
  );
}
