'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  closeDialogAnimated,
  isPointerOutsideElement,
} from '@/lib/dialog-utils';
import { fromDateTimeLocalValue } from '@/lib/lead-utils';
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  type LeadCreatePayload,
  type LeadSource,
  type LeadStatus,
} from '@/types/lead';

interface NewLeadDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: LeadCreatePayload) => Promise<boolean>;
}

export function NewLeadDialog({ open, onClose, onCreate }: NewLeadDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const pressedOutsideRef = useRef(false);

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

  return (
    <dialog
      ref={dialogRef}
      className="lead-modal text-slate-900"
      aria-labelledby="new-lead-dialog-title"
    >
      <div
        ref={cardRef}
        className="flex max-h-[90svh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {open ? (
          <NewLeadForm
            onCancel={() => void requestClose()}
            onSubmit={async (payload) => {
              const ok = await onCreate(payload);
              if (ok) {
                await requestClose();
              }
              return ok;
            }}
          />
        ) : null}
      </div>
    </dialog>
  );
}

function NewLeadForm({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (payload: LeadCreatePayload) => Promise<boolean>;
}) {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [source, setSource] = useState<LeadSource>('WhatsApp');
  const [status, setStatus] = useState<LeadStatus>('New');
  const [followUpLocal, setFollowUpLocal] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!name.trim() || !company.trim() || !phone.trim() || !email.trim()) {
      setErrorMessage('Name, company, phone, and email are required.');
      return;
    }

    setIsSubmitting(true);
    const ok = await onSubmit({
      name: name.trim(),
      company: company.trim(),
      role: role.trim() || undefined,
      phone: phone.trim(),
      email: email.trim(),
      source,
      status,
      nextFollowUp: followUpLocal ? fromDateTimeLocalValue(followUpLocal) : null,
      notes: notes.trim(),
    });

    if (!ok) {
      setErrorMessage('Could not save new lead. Please try again.');
    }
    setIsSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h1
            id="new-lead-dialog-title"
            className="text-lg font-semibold text-slate-900"
          >
            Add New Lead
          </h1>
          <p className="text-xs text-slate-500">
            New leads enter as Pending for Google Sheets sync.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close add lead modal"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-lead-name"
            className="text-xs font-semibold text-slate-700"
          >
            Lead Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="new-lead-name"
            name="name"
            type="text"
            required
            autoFocus
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jordan Patel"
            className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20 sm:text-sm"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-lead-company"
            className="text-xs font-semibold text-slate-700"
          >
            Company <span aria-hidden="true">*</span>
          </label>
          <input
            id="new-lead-company"
            name="company"
            type="text"
            required
            autoComplete="organization"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Atlas Freight"
            className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20 sm:text-sm"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-lead-phone"
            className="text-xs font-semibold text-slate-700"
          >
            Phone <span aria-hidden="true">*</span>
          </label>
          <input
            id="new-lead-phone"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 (415) 555-0192"
            className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20 sm:text-sm"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-lead-email"
            className="text-xs font-semibold text-slate-700"
          >
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            id="new-lead-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="jordan@atlasfreight.com"
            className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20 sm:text-sm"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-lead-role"
            className="text-xs font-semibold text-slate-700"
          >
            Role / Title
          </label>
          <input
            id="new-lead-role"
            name="role"
            type="text"
            autoComplete="organization-title"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Head of Operations"
            className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20 sm:text-sm"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-lead-source"
            className="text-xs font-semibold text-slate-700"
          >
            Source
          </label>
          <select
            id="new-lead-source"
            name="source"
            value={source}
            onChange={(e) => setSource(e.target.value as LeadSource)}
            className="min-h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20 sm:text-sm"
          >
            {LEAD_SOURCES.map((sourceOption) => (
              <option key={sourceOption} value={sourceOption}>
                {sourceOption}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-lead-status"
            className="text-xs font-semibold text-slate-700"
          >
            Initial Status
          </label>
          <select
            id="new-lead-status"
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as LeadStatus)}
            className="min-h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20 sm:text-sm"
          >
            {LEAD_STATUSES.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-lead-followup"
            className="text-xs font-semibold text-slate-700"
          >
            Next Follow-Up
          </label>
          <input
            id="new-lead-followup"
            name="nextFollowUp"
            type="datetime-local"
            value={followUpLocal}
            onChange={(e) => setFollowUpLocal(e.target.value)}
            className="min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 tabular-nums focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20 sm:text-sm"
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2">
          <label
            htmlFor="new-lead-notes"
            className="text-xs font-semibold text-slate-700"
          >
            Notes
          </label>
          <textarea
            id="new-lead-notes"
            name="notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Inbound inquiry details or context..."
            className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20 sm:text-sm"
          />
        </div>

        {errorMessage ? (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 sm:col-span-2"
          >
            {errorMessage}
          </p>
        ) : null}
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-10 cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
        >
          {isSubmitting ? 'Creating...' : 'Create Lead'}
        </button>
      </div>
    </form>
  );
}
