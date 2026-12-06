import {
  Bell,
  FileSpreadsheet,
  Layers,
  Plus,
  Radio,
  RefreshCw,
  Settings,
} from 'lucide-react';
import type { SheetsSyncSettings } from '@/types/lead';

interface DashboardHeaderProps {
  pendingSyncCount: number;
  urgentFollowUpsCount: number;
  isSyncingAll: boolean;
  isSimulatorOpen: boolean;
  isNotificationsOpen: boolean;
  settings: SheetsSyncSettings;
  onToggleSimulator: () => void;
  onToggleNotifications: () => void;
  onOpenSettings: () => void;
  onSyncAll: () => void;
  onOpenNewLead: () => void;
}

export function DashboardHeader({
  pendingSyncCount,
  urgentFollowUpsCount,
  isSyncingAll,
  isSimulatorOpen,
  isNotificationsOpen,
  settings,
  onToggleSimulator,
  onToggleNotifications,
  onOpenSettings,
  onSyncAll,
  onOpenNewLead,
}: DashboardHeaderProps) {
  const hasLiveUrl = Boolean(settings.sheetsWebhookUrl.trim());
  const statusPillLabel = hasLiveUrl
    ? 'Google Sheets Live'
    : settings.demoSyncMode
      ? 'Demo Sync Mode'
      : 'Google Sheets Sync';

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-start gap-3 sm:items-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-900 text-white">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                PipelinePulse CRM
              </h1>
              <button
                type="button"
                onClick={onOpenSettings}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  hasLiveUrl
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : settings.demoSyncMode
                      ? 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{statusPillLabel}</span>
              </button>
            </div>
            <p className="mt-0.5 text-sm text-slate-600">
              Inbound lead triage, scheduled follow-ups, and spreadsheet sync across WhatsApp, LinkedIn, and Phone Calls.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={isSimulatorOpen}
            aria-controls="demo-simulator-drawer"
            onClick={onToggleSimulator}
            className={`inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              isSimulatorOpen
                ? 'border-blue-300 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Radio className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <span>Demo Simulator</span>
          </button>

          <button
            type="button"
            onClick={onSyncAll}
            disabled={isSyncingAll || pendingSyncCount === 0}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-55"
          >
            <RefreshCw
              className={`h-4 w-4 ${isSyncingAll ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Sync All Pending</span>
            {pendingSyncCount > 0 ? (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900 tabular-nums">
                {pendingSyncCount}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            aria-expanded={isNotificationsOpen}
            aria-controls="notification-center"
            onClick={onToggleNotifications}
            aria-label={`Follow-up notifications (${urgentFollowUpsCount} due or overdue)`}
            title="Follow-up queue notifications"
            className={`relative flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              isNotificationsOpen
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {urgentFollowUpsCount > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white shadow-xs tabular-nums">
                {urgentFollowUpsCount}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Google Sheets Sync settings"
            title="Google Sheets Sync settings"
            className="relative flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            {hasLiveUrl || settings.demoSyncMode ? (
              <span
                aria-hidden="true"
                className={`absolute top-2 right-2 h-2 w-2 rounded-full ${
                  hasLiveUrl ? 'bg-emerald-500' : 'bg-blue-500'
                }`}
              />
            ) : null}
          </button>

          <button
            type="button"
            onClick={onOpenNewLead}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Lead</span>
          </button>
        </div>
      </div>
    </header>
  );
}
