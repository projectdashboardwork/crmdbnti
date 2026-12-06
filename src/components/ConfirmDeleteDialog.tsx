'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import {
  closeDialogAnimated,
  isPointerOutsideElement,
} from '@/lib/dialog-utils';
import type { Lead } from '@/types/lead';

export type DeleteTarget =
  | { mode: 'single'; lead: Lead }
  | { mode: 'bulk'; ids: string[] };

interface ConfirmDeleteDialogProps {
  target: DeleteTarget | null;
  onCancel: () => void;
  onConfirm: (target: DeleteTarget) => Promise<boolean>;
}

export function ConfirmDeleteDialog({
  target,
  onCancel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const pressedOutsideRef = useRef(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const requestClose = useCallback(async () => {
    if (isDeleting) return;
    setErrorMessage(null);
    const dialog = dialogRef.current;
    if (dialog?.open) {
      await closeDialogAnimated(dialog);
    }
    onCancel();
  }, [isDeleting, onCancel]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (target && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => {
        cancelBtnRef.current?.focus();
      });
    } else if (!target && dialog.open) {
      void closeDialogAnimated(dialog);
    }
  }, [target]);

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

  async function handleConfirm() {
    if (!target || isDeleting) return;
    setIsDeleting(true);
    setErrorMessage(null);

    const ok = await onConfirm(target);
    setIsDeleting(false);

    if (ok) {
      const dialog = dialogRef.current;
      if (dialog?.open) {
        await closeDialogAnimated(dialog);
      }
      onCancel();
    } else {
      setErrorMessage('Could not delete lead(s). Please try again.');
    }
  }

  const title =
    target?.mode === 'single'
      ? `Delete ${target.lead.name}?`
      : target?.mode === 'bulk'
        ? `Delete ${target.ids.length} ${
            target.ids.length === 1 ? 'lead' : 'leads'
          }?`
        : 'Delete lead?';

  const description =
    target?.mode === 'single'
      ? `This permanently removes ${target.lead.name} from your pipeline and local database. This cannot be undone.`
      : target?.mode === 'bulk'
        ? `This permanently removes ${target.ids.length} selected ${
            target.ids.length === 1 ? 'lead' : 'leads'
          } from your pipeline and local database. This cannot be undone.`
        : '';

  return (
    <dialog
      ref={dialogRef}
      className="lead-modal text-slate-900"
      aria-labelledby="confirm-delete-title"
      aria-describedby="confirm-delete-desc"
    >
      <div
        ref={cardRef}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1
                id="confirm-delete-title"
                className="text-base font-semibold text-slate-900"
              >
                {title}
              </h1>
              <p
                id="confirm-delete-desc"
                className="mt-1 text-sm leading-relaxed text-slate-600"
              >
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void requestClose()}
            aria-label="Close delete confirmation"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {errorMessage ? (
          <div className="px-6 pb-3">
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
            >
              {errorMessage}
            </p>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            ref={cancelBtnRef}
            type="button"
            autoFocus
            disabled={isDeleting}
            onClick={() => void requestClose()}
            className="min-h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void handleConfirm()}
            className="min-h-10 cursor-pointer rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-wait disabled:opacity-60"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
