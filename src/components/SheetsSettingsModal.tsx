'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  FlaskConical,
  Loader2,
  RotateCcw,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  closeDialogAnimated,
  isPointerOutsideElement,
} from '@/lib/dialog-utils';
import type { SheetsSyncSettings } from '@/types/lead';

interface SheetsSettingsModalProps {
  open: boolean;
  settings: SheetsSyncSettings;
  onClose: () => void;
  onSave: (next: Omit<SheetsSyncSettings, 'updatedAt'>) => Promise<boolean>;
  onResetDemoData: () => Promise<boolean>;
}

const APPS_SCRIPT_SNIPPET = `const HEADERS = [
  'ID', 'Created At', 'Name', 'Source', 'Phone',
  'Email', 'Status', 'Follow-Up Date', 'Notes'
];

function ensureHeaders(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
  }
}

function toRow(lead) {
  return [
    lead.id || '',
    lead.createdAt || '',
    lead.name || '',
    lead.source || '',
    lead.phone || '',
    lead.email || '',
    lead.status || 'New',
    lead.followUpDate || '',
    lead.notes || ''
  ];
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = data.action || 'upsert';

    if (action === 'test') {
      return jsonOut({ ok: true, message: 'Connected to Google Sheet' });
    }

    ensureHeaders(sheet);

    if (action === 'upsert') {
      const lead = data.lead || data;
      const row = toRow(lead);
      const lastRow = Math.max(sheet.getLastRow(), 1);
      const ids = sheet.getRange(1, 1, lastRow, 1).getValues().flat();
      const idx = ids.indexOf(lead.id);
      if (idx >= 1) {
        sheet.getRange(idx + 1, 1, 1, row.length).setValues([row]);
      } else {
        sheet.appendRow(row);
      }
      return jsonOut({ ok: true, action: 'upsert', id: lead.id });
    }

    if (action === 'delete') {
      const lastRow = Math.max(sheet.getLastRow(), 1);
      const ids = sheet.getRange(1, 1, lastRow, 1).getValues().flat();
      const idx = ids.indexOf(data.id);
      if (idx >= 1) {
        sheet.deleteRow(idx + 1);
      }
      return jsonOut({ ok: true, action: 'delete', id: data.id });
    }

    if (action === 'bulk_delete') {
      const idSet = new Set(Array.isArray(data.ids) ? data.ids : []);
      const lastRow = Math.max(sheet.getLastRow(), 1);
      const ids = sheet.getRange(1, 1, lastRow, 1).getValues().flat();
      for (let i = ids.length - 1; i >= 1; i--) {
        if (idSet.has(ids[i])) {
          sheet.deleteRow(i + 1);
        }
      }
      return jsonOut({ ok: true, action: 'bulk_delete', count: idSet.size });
    }

    if (action === 'sync_all') {
      const leads = Array.isArray(data.leads) ? data.leads : [];
      sheet.clearContents();
      const rows = [HEADERS].concat(leads.map(toRow));
      sheet.getRange(1, 1, rows.length, HEADERS.length).setValues(rows);
      return jsonOut({ ok: true, action: 'sync_all', count: leads.length });
    }

    return jsonOut({ ok: false, error: 'Unsupported action: ' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}`;

export function SheetsSettingsModal({
  open,
  settings,
  onClose,
  onSave,
  onResetDemoData,
}: SheetsSettingsModalProps) {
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
      aria-labelledby="sheets-settings-title"
    >
      <div
        ref={cardRef}
        className="flex max-h-[90svh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {open ? (
          <SheetsSettingsForm
            key={settings.updatedAt ?? 'default'}
            initialSettings={settings}
            onCancel={() => void requestClose()}
            onSave={async (next) => {
              const ok = await onSave(next);
              if (ok) {
                await requestClose();
              }
              return ok;
            }}
            onResetDemoData={async () => {
              const ok = await onResetDemoData();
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

function SheetsSettingsForm({
  initialSettings,
  onCancel,
  onSave,
  onResetDemoData,
}: {
  initialSettings: SheetsSyncSettings;
  onCancel: () => void;
  onSave: (next: Omit<SheetsSyncSettings, 'updatedAt'>) => Promise<boolean>;
  onResetDemoData: () => Promise<boolean>;
}) {
  const [webhookUrl, setWebhookUrl] = useState(
    initialSettings.sheetsWebhookUrl
  );
  const [autoSyncNewLeads, setAutoSyncNewLeads] = useState(
    initialSettings.autoSyncNewLeads
  );
  const [demoSyncMode, setDemoSyncMode] = useState(
    initialSettings.demoSyncMode
  );
  const [isTesting, setIsTesting] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  async function handleTestConnection() {
    setIsTesting(true);
    setTestFeedback(null);

    try {
      const response = await fetch('/api/settings/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: webhookUrl.trim(),
          demoSyncMode,
        }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        message: string;
      };
      setTestFeedback({ ok: Boolean(data.ok), message: data.message });
    } catch {
      setTestFeedback({
        ok: false,
        message: 'Could not reach local settings endpoint.',
      });
    } finally {
      setIsTesting(false);
    }
  }

  async function handleCopySnippet() {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError(null);
    setIsSaving(true);

    const ok = await onSave({
      sheetsWebhookUrl: webhookUrl.trim(),
      autoSyncNewLeads,
      demoSyncMode,
    });

    if (!ok) {
      setSaveError(
        'Please verify your Web App URL starts with https:// or http://'
      );
    }
    setIsSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700">
            <FileSpreadsheet className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h1
              id="sheets-settings-title"
              className="text-lg font-semibold text-slate-900"
            >
              Google Sheets Sync
            </h1>
            <p className="text-xs text-slate-600">
              Connect a Google Apps Script Web App or enable offline Demo Sync Mode.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          aria-label="Close Google Sheets Sync settings"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div className="space-y-2">
          <label
            htmlFor="sheets-webhook-url"
            className="block text-xs font-semibold text-slate-800"
          >
            Google Apps Script Web App URL
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="sheets-webhook-url"
              name="sheetsWebhookUrl"
              type="url"
              autoFocus
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={webhookUrl}
              onChange={(event) => {
                setWebhookUrl(event.target.value);
                setTestFeedback(null);
              }}
              placeholder="https://script.google.com/macros/s/AKfy.../exec"
              className="min-h-10 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-2 focus:outline-blue-600/20 sm:text-sm"
            />
            <button
              type="button"
              disabled={isTesting}
              onClick={() => void handleTestConnection()}
              className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
            >
              {isTesting ? (
                <>
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Testing...</span>
                </>
              ) : (
                <span>Test Connection</span>
              )}
            </button>
          </div>

          {testFeedback ? (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                testFeedback.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              {testFeedback.ok ? (
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
              )}
              <span>{testFeedback.message}</span>
            </div>
          ) : null}
        </div>

        {/* Toggles */}
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/75 p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <label
                htmlFor="toggle-auto-sync"
                className="block cursor-pointer text-sm font-medium text-slate-900"
              >
                Auto-Sync New Leads
              </label>
              <p className="mt-0.5 text-xs text-slate-600">
                Automatically push newly captured webhook or manual leads right on creation.
              </p>
            </div>
            <input
              id="toggle-auto-sync"
              type="checkbox"
              checked={autoSyncNewLeads}
              onChange={(event) => setAutoSyncNewLeads(event.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-blue-600"
            />
          </div>

          <div className="border-t border-slate-200/80 pt-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <label
                  htmlFor="toggle-demo-sync"
                  className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-slate-900"
                >
                  <FlaskConical
                    className="h-3.5 w-3.5 text-blue-600"
                    aria-hidden="true"
                  />
                  <span>Demo Sync Mode</span>
                </label>
                <p className="mt-0.5 text-xs text-slate-600">
                  When no Web App URL is configured, simulates a 600ms sync and flips leads to{' '}
                  <span className="font-semibold text-emerald-800">Synced</span>{' '}
                  so offline demos never fail.
                </p>
              </div>
              <input
                id="toggle-demo-sync"
                type="checkbox"
                checked={demoSyncMode}
                onChange={(event) => {
                  setDemoSyncMode(event.target.checked);
                  setTestFeedback(null);
                }}
                className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-blue-600"
              />
            </div>
          </div>
        </div>

        {/* 2-Minute Setup Snippet */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                2-Minute Google Apps Script Setup
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                In Google Sheets: <span className="font-medium">Extensions → Apps Script</span>, paste this script, then{' '}
                <span className="font-medium">Deploy → New deployment → Web app (Anyone)</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopySnippet()}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {copiedSnippet ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Script</span>
                </>
              )}
            </button>
          </div>

          <pre className="max-h-52 overflow-auto rounded-xl border border-slate-200 bg-slate-900 p-3.5 text-[11px] leading-relaxed text-slate-100">
            <code>{APPS_SCRIPT_SNIPPET}</code>
          </pre>
        </div>

        {/* Reset Demo Data */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/75 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-medium text-slate-900">
              Demo Presentation Reset
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Restore the 10 sample leads (2 overdue, 2 due today) while keeping your Google Sheets sync settings.
            </p>
          </div>
          <button
            type="button"
            disabled={isResetting || isSaving}
            onClick={async () => {
              setIsResetting(true);
              const ok = await onResetDemoData();
              if (!ok) {
                setSaveError('Failed to reset demo leads.');
              }
              setIsResetting(false);
            }}
            className="inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-wait disabled:opacity-60"
          >
            <RotateCcw
              className={`h-3.5 w-3.5 ${isResetting ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isResetting ? 'Resetting...' : 'Reset Demo Data'}</span>
          </button>
        </div>

        {saveError ? (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            {saveError}
          </p>
        ) : null}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
        <span className="text-xs text-slate-500">
          {webhookUrl.trim()
            ? 'Live Google Sheets URL active'
            : demoSyncMode
              ? 'Offline Demo Sync Mode ready'
              : 'Manual / Pending mode'}
        </span>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="min-h-10 cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
          >
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </form>
  );
}
