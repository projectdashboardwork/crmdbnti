'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Mail,
  MessageCircle,
  X,
} from 'lucide-react';
import {
  closeDialogAnimated,
  isPointerOutsideElement,
} from '@/lib/dialog-utils';
import {
  classifyFollowUp,
  formatFollowUpDisplay,
} from '@/lib/lead-utils';
import type { Lead } from '@/types/lead';

interface ReminderPreviewModalProps {
  open: boolean;
  leads: Lead[];
  todayKey: string;
  onClose: () => void;
}

type DigestChannel = 'email' | 'whatsapp';

export function ReminderPreviewModal({
  open,
  leads,
  todayKey,
  onClose,
}: ReminderPreviewModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const pressedOutsideRef = useRef(false);
  const [channel, setChannel] = useState<DigestChannel>('email');

  const requestClose = useCallback(async () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      await closeDialogAnimated(dialog);
    }
    onClose();
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      void closeDialogAnimated(dialog);
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      void requestClose();
    };

    const handlePointerDown = (event: PointerEvent) => {
      const card = cardRef.current;
      if (!card) return;
      pressedOutsideRef.current = isPointerOutsideElement(event, card);
    };

    const handlePointerUp = (event: PointerEvent) => {
      const card = cardRef.current;
      if (!card) return;
      if (
        pressedOutsideRef.current &&
        isPointerOutsideElement(event, card)
      ) {
        void requestClose();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [requestClose]);

  const overdueLeads = leads.filter(
    (lead) =>
      classifyFollowUp(lead.nextFollowUp, lead.status, todayKey) === 'overdue'
  );
  const dueTodayLeads = leads.filter(
    (lead) =>
      classifyFollowUp(lead.nextFollowUp, lead.status, todayKey) ===
      'due_today'
  );
  const totalUrgent = overdueLeads.length + dueTodayLeads.length;

  return (
    <dialog
      ref={dialogRef}
      className="lead-modal text-slate-900"
      aria-labelledby="reminder-preview-title"
    >
      <div
        ref={cardRef}
        className="flex max-h-[90svh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h1
              id="reminder-preview-title"
              className="text-lg font-semibold text-slate-900"
            >
              Daily 9:00 AM Digest Preview
            </h1>
            <p className="text-xs text-slate-600">
              Preview of the automated morning summary sent to your sales team.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void requestClose()}
            aria-label="Close reminder preview"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Channel Switcher */}
        <div
          role="tablist"
          aria-label="Digest preview format"
          className="flex border-b border-slate-200 bg-slate-50/70 px-4"
        >
          <button
            type="button"
            id="tab-digest-email"
            role="tab"
            aria-selected={channel === 'email'}
            tabIndex={channel === 'email' ? 0 : -1}
            onClick={() => setChannel('email')}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                setChannel((prev) => (prev === 'email' ? 'whatsapp' : 'email'));
              }
            }}
            className={`simulator-tab inline-flex min-h-10 cursor-pointer items-center gap-1.5 px-3 text-xs font-semibold ${
              channel === 'email'
                ? 'text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Email Digest</span>
          </button>

          <button
            type="button"
            id="tab-digest-whatsapp"
            role="tab"
            aria-selected={channel === 'whatsapp'}
            tabIndex={channel === 'whatsapp' ? 0 : -1}
            onClick={() => setChannel('whatsapp')}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                setChannel((prev) => (prev === 'email' ? 'whatsapp' : 'email'));
              }
            }}
            className={`simulator-tab inline-flex min-h-10 cursor-pointer items-center gap-1.5 px-3 text-xs font-semibold ${
              channel === 'whatsapp'
                ? 'text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>WhatsApp Digest</span>
          </button>
        </div>

        <div
          role="tabpanel"
          aria-labelledby={
            channel === 'email' ? 'tab-digest-email' : 'tab-digest-whatsapp'
          }
          className="flex-1 overflow-y-auto bg-slate-50 p-5"
        >
          {channel === 'email' ? (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="space-y-1 border-b border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
                <p>
                  <span className="font-semibold text-slate-800">From:</span>{' '}
                  PipelinePulse Alerts &lt;digest@pipelinepulse.io&gt;
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Subject:</span>{' '}
                  {totalUrgent > 0
                    ? `Action Needed: ${totalUrgent} CRM follow-ups for today (${overdueLeads.length} overdue)`
                    : 'All Clear: Zero overdue or due-today follow-ups'}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Sent:</span>{' '}
                  Daily at 9:00 AM local time
                </p>
              </div>

              <div className="space-y-4 p-4 text-sm">
                <p className="text-slate-700">
                  Good morning! Here is your pipeline follow-up summary:
                </p>

                {totalUrgent === 0 ? (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>
                      Your queue is completely clear—no overdue or due-today follow-ups.
                    </span>
                  </div>
                ) : null}

                {overdueLeads.length > 0 ? (
                  <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-rose-800 uppercase">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Overdue ({overdueLeads.length})</span>
                    </p>
                    <ul className="mt-2 space-y-2">
                      {overdueLeads.map((lead) => {
                        const dt = formatFollowUpDisplay(lead.nextFollowUp);
                        return (
                          <li
                            key={lead.id}
                            className="flex items-center justify-between gap-2 text-xs text-slate-800"
                          >
                            <span>
                              <strong className="font-semibold">
                                {lead.name}
                              </strong>{' '}
                              ({lead.company} · {lead.source})
                            </span>
                            <span className="shrink-0 font-medium text-rose-700 tabular-nums">
                              {dt.dateLabel}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}

                {dueTodayLeads.length > 0 ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-amber-900 uppercase">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Due Today ({dueTodayLeads.length})</span>
                    </p>
                    <ul className="mt-2 space-y-2">
                      {dueTodayLeads.map((lead) => {
                        const dt = formatFollowUpDisplay(lead.nextFollowUp);
                        return (
                          <li
                            key={lead.id}
                            className="flex items-center justify-between gap-2 text-xs text-slate-800"
                          >
                            <span>
                              <strong className="font-semibold">
                                {lead.name}
                              </strong>{' '}
                              ({lead.company} · {lead.source})
                            </span>
                            <span className="shrink-0 font-medium text-amber-900 tabular-nums">
                              Today · {dt.timeLabel}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-md rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
              <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-800">
                <p className="font-bold text-slate-900">
                  PipelinePulse 9:00 AM Digest
                </p>
                <p className="mt-1 text-slate-600">
                  {totalUrgent} follow-up(s) queued for today:
                </p>
                {overdueLeads.length > 0 ? (
                  <div className="mt-2.5">
                    <p className="font-semibold text-rose-700">
                      OVERDUE ({overdueLeads.length})
                    </p>
                    {overdueLeads.map((lead) => (
                      <p key={lead.id} className="mt-0.5 tabular-nums">
                        • {lead.name} ({lead.source}) — {lead.phone}
                      </p>
                    ))}
                  </div>
                ) : null}
                {dueTodayLeads.length > 0 ? (
                  <div className="mt-2.5">
                    <p className="font-semibold text-amber-800">
                      DUE TODAY ({dueTodayLeads.length})
                    </p>
                    {dueTodayLeads.map((lead) => (
                      <p key={lead.id} className="mt-0.5 tabular-nums">
                        • {lead.name} ({lead.source}) —{' '}
                        {formatFollowUpDisplay(lead.nextFollowUp).timeLabel}
                      </p>
                    ))}
                  </div>
                ) : null}
                {totalUrgent === 0 ? (
                  <p className="mt-2 text-emerald-700">
                    All follow-ups cleared—no action items due today.
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-6 py-3.5">
          <span className="text-xs text-slate-500">
            Simulated 9:00 AM digest using live pipeline data
          </span>
          <button
            type="button"
            onClick={() => void requestClose()}
            className="min-h-9 cursor-pointer rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Close Preview
          </button>
        </div>
      </div>
    </dialog>
  );
}
