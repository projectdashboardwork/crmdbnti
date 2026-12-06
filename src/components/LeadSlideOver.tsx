'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  Check,
  Copy,
  FileSpreadsheet,
  Mail,
  Phone,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  FollowUpBadge,
  SheetsSyncBadge,
  SourceBadge,
} from '@/components/LeadBadges';
import {
  closeDialogAnimated,
  isPointerOutsideElement,
} from '@/lib/dialog-utils';
import {
  formatDuration,
  formatTimestamp,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '@/lib/lead-utils';
import {
  LEAD_STATUSES,
  type Lead,
  type LeadPatchPayload,
  type LeadStatus,
} from '@/types/lead';

interface LeadSlideOverProps {
  lead: Lead | null;
  todayKey: string;
  isSyncing: boolean;
  onClose: () => void;
  onSave: (leadId: string, patch: LeadPatchPayload) => Promise<boolean>;
  onSyncOne: (leadId: string) => Promise<void>;
  onRequestDelete: (lead: Lead) => void;
}

function buildPresetLocalValue(dayOffset: number, hour: number, minute: number) {
  const now = new Date();
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + dayOffset,
    hour,
    minute,
    0,
    0
  );
  return toDateTimeLocalValue(target.toISOString());
}

export function LeadSlideOver({
  lead,
  todayKey,
  isSyncing,
  onClose,
  onSave,
  onSyncOne,
  onRequestDelete,
}: LeadSlideOverProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const discardBtnRef = useRef<HTMLButtonElement>(null);
  const pressedOutsideRef = useRef(false);
  const dirtyRef = useRef(false);
  const [showDiscardGuard, setShowDiscardGuard] = useState(false);

  const requestAnimatedClose = useCallback(
    async (force = false) => {
      if (!force && dirtyRef.current) {
        setShowDiscardGuard(true);
        requestAnimationFrame(() => {
          discardBtnRef.current?.focus();
        });
        return;
      }

      setShowDiscardGuard(false);
      const dialog = dialogRef.current;
      if (dialog?.open) {
        await closeDialogAnimated(dialog);
      }
      onClose();
    },
    [onClose]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (lead && !dialog.open) {
      dialog.showModal();
    } else if (!lead && dialog.open) {
      void closeDialogAnimated(dialog);
    }
  }, [lead]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      void requestAnimatedClose(false);
    };

    const handlePointerDown = (event: PointerEvent) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      pressedOutsideRef.current = isPointerOutsideElement(event, sheet);
    };

    const handlePointerUp = (event: PointerEvent) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      if (
        pressedOutsideRef.current &&
        isPointerOutsideElement(event, sheet)
      ) {
        void requestAnimatedClose(false);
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
  }, [requestAnimatedClose]);

  return (
    <dialog
      ref={dialogRef}
      className="lead-drawer text-slate-900"
      aria-labelledby="drawer-lead-title"
    >
      <div
        ref={sheetRef}
        className="flex h-full w-full flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        {lead ? (
          <LeadSlideOverContent
            key={lead.id}
            lead={lead}
            todayKey={todayKey}
            isSyncing={isSyncing}
            showDiscardGuard={showDiscardGuard}
            discardBtnRef={discardBtnRef}
            onDirtyChange={(dirty) => {
              dirtyRef.current = dirty;
              if (!dirty) {
                setShowDiscardGuard(false);
              }
            }}
            onRequestClose={() => requestAnimatedClose(false)}
            onConfirmDiscard={() => requestAnimatedClose(true)}
            onCancelDiscard={() => setShowDiscardGuard(false)}
            onSave={async (patch) => {
              const ok = await onSave(lead.id, patch);
              if (ok) {
                dirtyRef.current = false;
                await requestAnimatedClose(true);
              }
              return ok;
            }}
            onSyncOne={() => onSyncOne(lead.id)}
            onRequestDelete={() => onRequestDelete(lead)}
          />
        ) : null}
      </div>
    </dialog>
  );
}

interface LeadSlideOverContentProps {
  lead: Lead;
  todayKey: string;
  isSyncing: boolean;
  showDiscardGuard: boolean;
  discardBtnRef: React.RefObject<HTMLButtonElement | null>;
  onDirtyChange: (dirty: boolean) => void;
  onRequestClose: () => void;
  onConfirmDiscard: () => void;
  onCancelDiscard: () => void;
  onSave: (patch: LeadPatchPayload) => Promise<boolean>;
  onSyncOne: () => Promise<void>;
  onRequestDelete: () => void;
}

function LeadSlideOverContent({
  lead,
  todayKey,
  isSyncing,
  showDiscardGuard,
  discardBtnRef,
  onDirtyChange,
  onRequestClose,
  onConfirmDiscard,
  onCancelDiscard,
  onSave,
  onSyncOne,
  onRequestDelete,
}: LeadSlideOverContentProps) {
  const initialFollowUpLocal = toDateTimeLocalValue(lead.nextFollowUp);

  const [status, setStatus] = useState<LeadStatus>(lead.status);
  const [followUpLocal, setFollowUpLocal] =
    useState<string>(initialFollowUpLocal);
  const [notes, setNotes] = useState<string>(lead.notes);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedPhone, setCopiedPhone] = useState(false);

  const isDirty =
    status !== lead.status ||
    followUpLocal !== initialFollowUpLocal ||
    notes !== lead.notes;

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  const callDuration = formatDuration(lead.sourceMetadata.callDurationSeconds);

  async function handleCopyPhone() {
    try {
      await navigator.clipboard.writeText(lead.phone);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);

    const nextFollowUpIso = followUpLocal
      ? fromDateTimeLocalValue(followUpLocal)
      : null;

    if (followUpLocal && !nextFollowUpIso) {
      setErrorMessage('Please enter a valid follow-up date and time.');
      setIsSaving(false);
      return;
    }

    const ok = await onSave({
      status,
      nextFollowUp: nextFollowUpIso,
      notes,
    });

    if (!ok) {
      setErrorMessage('Could not save changes. Please try again.');
    }
    setIsSaving(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex h-full flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <SourceBadge source={lead.source} />
            <SheetsSyncBadge status={lead.sheetsSyncStatus} />
          </div>
          <h1
            id="drawer-lead-title"
            className="mt-2.5 truncate text-xl font-semibold tracking-tight text-slate-900"
          >
            {lead.name}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {lead.role} · {lead.company}
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestClose}
          aria-label="Close lead detail panel"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        {/* Contact Details */}
        <section aria-labelledby="drawer-contact-heading">
          <h2
            id="drawer-contact-heading"
            className="text-xs font-semibold tracking-wider text-slate-500 uppercase"
          >
            Contact Details
          </h2>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 text-sm text-slate-800">
                <Phone
                  className="h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <span className="truncate font-medium tabular-nums">
                  {lead.phone}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyPhone}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                {copiedPhone ? (
                  <>
                    <Check
                      className="h-3 w-3 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex min-w-0 items-center gap-2 text-sm text-slate-700">
              <Mail
                className="h-4 w-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              {lead.email ? (
                <a
                  href={`mailto:${lead.email}`}
                  className="truncate text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {lead.email}
                </a>
              ) : (
                <span className="text-xs text-slate-500">
                  No email on file (WhatsApp Cloud API)
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Source Metadata */}
        <section aria-labelledby="drawer-source-meta-heading">
          <h2
            id="drawer-source-meta-heading"
            className="text-xs font-semibold tracking-wider text-slate-500 uppercase"
          >
            Source Metadata
          </h2>
          <div className="mt-2.5 space-y-3 rounded-xl border border-slate-200 bg-slate-50/75 p-4 text-sm">
            <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Channel Handle
                </dt>
                <dd className="mt-0.5 text-xs font-medium text-slate-800 break-words">
                  {lead.sourceMetadata.channelHandle}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Campaign</dt>
                <dd className="mt-0.5 text-xs font-medium text-slate-800">
                  {lead.sourceMetadata.campaign}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Captured</dt>
                <dd className="mt-0.5 text-xs font-medium text-slate-800 tabular-nums">
                  {formatTimestamp(lead.sourceMetadata.capturedAt)}
                </dd>
              </div>
              {callDuration ? (
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Call Duration
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium text-slate-800 tabular-nums">
                    {callDuration}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="border-t border-slate-200/80 pt-3">
              <p className="text-xs font-medium text-slate-500">
                Inbound Context
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {lead.sourceMetadata.inboundSnippet}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <FileSpreadsheet
                  className="h-4 w-4 text-emerald-700"
                  aria-hidden="true"
                />
                <span className="tabular-nums">
                  {lead.sourceMetadata.sheetRowNumber
                    ? `Sheet Row #${lead.sourceMetadata.sheetRowNumber}`
                    : 'Not yet assigned row'}{' '}
                  · Last synced {formatTimestamp(lead.lastSyncedAt)}
                </span>
              </div>

              {lead.sheetsSyncStatus === 'Pending' ? (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void onSyncOne()}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Sync Now</span>
                </button>
              ) : null}
            </div>
          </div>
        </section>

        {/* Editable Pipeline Controls */}
        <section
          aria-labelledby="drawer-edit-heading"
          className="space-y-4 border-t border-slate-200 pt-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="drawer-edit-heading"
              className="text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              Lead Management
            </h2>
            <FollowUpBadge
              nextFollowUp={
                followUpLocal ? fromDateTimeLocalValue(followUpLocal) : null
              }
              status={status}
              todayKey={todayKey}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="drawer-status"
              className="text-sm font-medium text-slate-800"
            >
              Pipeline Status
            </label>
            <select
              id="drawer-status"
              name="status"
              autoFocus
              value={status}
              onChange={(event) => setStatus(event.target.value as LeadStatus)}
              className="min-h-11 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-medium text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-offset-0 focus:outline-blue-600/20 sm:text-sm"
            >
              {LEAD_STATUSES.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="drawer-followup"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-800"
            >
              <CalendarClock
                className="h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <span>Next Follow-Up Date & Time</span>
            </label>
            <input
              id="drawer-followup"
              name="nextFollowUp"
              type="datetime-local"
              value={followUpLocal}
              onChange={(event) => setFollowUpLocal(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 tabular-nums focus:border-blue-600 focus:outline-2 focus:outline-offset-0 focus:outline-blue-600/20 sm:text-sm"
            />
            <div className="mt-1 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setFollowUpLocal(buildPresetLocalValue(0, 17, 0))
                }
                className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Today 5:00 PM
              </button>
              <button
                type="button"
                onClick={() =>
                  setFollowUpLocal(buildPresetLocalValue(1, 10, 0))
                }
                className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Tomorrow 10:00 AM
              </button>
              <button
                type="button"
                onClick={() =>
                  setFollowUpLocal(buildPresetLocalValue(3, 14, 0))
                }
                className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                In 3 Days
              </button>
              {followUpLocal ? (
                <button
                  type="button"
                  onClick={() => setFollowUpLocal('')}
                  className="cursor-pointer rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="drawer-notes"
              className="text-sm font-medium text-slate-800"
            >
              Notes
            </label>
            <textarea
              id="drawer-notes"
              name="notes"
              rows={4}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Log call takeaways, pricing questions, or next action items..."
              className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-2 focus:outline-offset-0 focus:outline-blue-600/20 sm:text-sm"
            />
          </div>

          {errorMessage ? (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
            >
              {errorMessage}
            </p>
          ) : null}
        </section>
      </div>

      {/* Footer with reserved unsaved-changes confirmation slot */}
      <div className="border-t border-slate-200 bg-slate-50/80 px-6 py-4">
        <div
          id="drawer-discard-warning"
          role="status"
          aria-live="polite"
          className={`mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 ${
            showDiscardGuard ? 'visible' : 'invisible h-0 mb-0 overflow-hidden border-0 p-0'
          }`}
        >
          <span>You have unsaved changes.</span>
          <div className="flex items-center gap-2">
            <button
              ref={discardBtnRef}
              type="button"
              aria-describedby="drawer-discard-warning"
              onClick={onConfirmDiscard}
              className="cursor-pointer rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={onCancelDiscard}
              className="cursor-pointer rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Keep Editing
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <button
              type="button"
              disabled={isSaving}
              onClick={onRequestDelete}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Lead</span>
            </button>

            <span className="text-xs text-slate-500">
              {isDirty
                ? 'Unsaved edits'
                : `Updated ${formatTimestamp(lead.updatedAt)}`}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onRequestClose}
              className="min-h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-10 cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
