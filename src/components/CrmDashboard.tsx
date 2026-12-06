'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Trash2, X } from 'lucide-react';
import {
  ConfirmDeleteDialog,
  type DeleteTarget,
} from '@/components/ConfirmDeleteDialog';
import { DashboardHeader } from '@/components/DashboardHeader';
import { DemoSimulatorDrawer } from '@/components/DemoSimulatorDrawer';
import { FollowUpAlertBar } from '@/components/FollowUpAlertBar';
import { KpiCards } from '@/components/KpiCards';
import {
  LeadFilters,
  type SourceFilterValue,
  type StatusFilterValue,
} from '@/components/LeadFilters';
import { LeadSlideOver } from '@/components/LeadSlideOver';
import { LeadTable } from '@/components/LeadTable';
import { NewLeadDialog } from '@/components/NewLeadDialog';
import { NotificationCenterPopover } from '@/components/NotificationCenterPopover';
import { ReminderPreviewModal } from '@/components/ReminderPreviewModal';
import { SheetsSettingsModal } from '@/components/SheetsSettingsModal';
import {
  classifyFollowUp,
  formatTimestamp,
  getDashboardMetrics,
} from '@/lib/lead-utils';
import type {
  Lead,
  LeadCreatePayload,
  LeadPatchPayload,
  LeadStatus,
  SheetsSyncSettings,
} from '@/types/lead';

interface CrmDashboardProps {
  initialLeads: Lead[];
  initialTodayKey: string;
  initialSettings: SheetsSyncSettings;
}

interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
  detail?: string;
}

export function CrmDashboard({
  initialLeads,
  initialTodayKey,
  initialSettings,
}: CrmDashboardProps) {
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [todayKey] = useState<string>(initialTodayKey);
  const [settings, setSettings] = useState<SheetsSyncSettings>(initialSettings);
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilterValue>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('All');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [alertCollapsed, setAlertCollapsed] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isReminderPreviewOpen, setIsReminderPreviewOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [followUpPromptLeadId, setFollowUpPromptLeadId] = useState<
    string | null
  >(null);
  const [updatingIds, setUpdatingIds] = useState<Record<string, boolean>>({});
  const [syncingIds, setSyncingIds] = useState<Record<string, boolean>>({});
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const leadsRef = useRef<Lead[]>(initialLeads);
  const inFlightMutationsRef = useRef(0);
  const mutationVersionRef = useRef(0);

  useEffect(() => {
    leadsRef.current = leads;
  }, [leads]);

  useEffect(() => {
    let cancelled = false;

    async function pollLeads() {
      if (
        cancelled ||
        document.hidden ||
        inFlightMutationsRef.current > 0
      ) {
        return;
      }

      const startVersion = mutationVersionRef.current;

      try {
        const response = await fetch('/api/leads', { cache: 'no-store' });
        if (!response.ok || cancelled) return;

        const data = (await response.json()) as { leads?: Lead[] };
        if (!Array.isArray(data.leads) || cancelled) return;

        if (
          inFlightMutationsRef.current > 0 ||
          mutationVersionRef.current !== startVersion
        ) {
          return;
        }

        const current = leadsRef.current;
        const currentById = new Map(
          current.map((item) => [item.id, item.updatedAt])
        );

        const hasChanges =
          data.leads.length !== current.length ||
          data.leads.some(
            (item, index) =>
              current[index]?.id !== item.id ||
              currentById.get(item.id) !== item.updatedAt
          );

        if (!hasChanges) return;

        const newExternalLeads = data.leads.filter(
          (item) => !currentById.has(item.id)
        );

        leadsRef.current = data.leads;
        setLeads(data.leads);

        if (newExternalLeads.length === 1) {
          const arrival = newExternalLeads[0];
          setToast({
            id: Date.now() + Math.random(),
            type: 'success',
            message: `New ${arrival.source} lead received!`,
            detail: `${arrival.name} (${arrival.phone})`,
          });
        } else if (newExternalLeads.length > 1) {
          setToast({
            id: Date.now() + Math.random(),
            type: 'success',
            message: `${newExternalLeads.length} new leads received!`,
          });
        }
      } catch {
        // Silent retry on next 5s poll tick
      }
    }

    const intervalId = window.setInterval(() => {
      void pollLeads();
    }, 5000);

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void pollLeads();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const el = toastRef.current;
    if (!el) return;

    const supportsPopover = typeof el.showPopover === 'function';
    if (!toast) {
      if (supportsPopover && el.matches(':popover-open')) {
        el.hidePopover();
      }
      return;
    }

    if (supportsPopover) {
      if (el.matches(':popover-open')) {
        el.hidePopover();
      }
      el.showPopover();
    }

    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [toast]);

  const metrics = useMemo(
    () => getDashboardMetrics(leads, todayKey),
    [leads, todayKey]
  );

  const urgentQueueLeads = useMemo(() => {
    const urgent = leads.filter((lead) => {
      const urgency = classifyFollowUp(
        lead.nextFollowUp,
        lead.status,
        todayKey
      );
      return urgency === 'overdue' || urgency === 'due_today';
    });

    return urgent.sort((a, b) => {
      const aUrgency = classifyFollowUp(a.nextFollowUp, a.status, todayKey);
      const bUrgency = classifyFollowUp(b.nextFollowUp, b.status, todayKey);
      if (aUrgency !== bUrgency) {
        return aUrgency === 'overdue' ? -1 : 1;
      }
      const aTime = a.nextFollowUp ? new Date(a.nextFollowUp).getTime() : 0;
      const bTime = b.nextFollowUp ? new Date(b.nextFollowUp).getTime() : 0;
      return aTime - bTime;
    });
  }, [leads, todayKey]);

  const sourceCounts = useMemo(() => {
    const counts: Record<SourceFilterValue, number> = {
      All: leads.length,
      WhatsApp: 0,
      LinkedIn: 0,
      'Phone Call': 0,
    };
    for (const lead of leads) {
      counts[lead.source] += 1;
    }
    return counts;
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const digitsQuery = query.replace(/\D/g, '');

    return leads.filter((lead) => {
      if (sourceFilter !== 'All' && lead.source !== sourceFilter) {
        return false;
      }
      if (statusFilter !== 'All' && lead.status !== statusFilter) {
        return false;
      }
      if (urgentOnly) {
        const urgency = classifyFollowUp(
          lead.nextFollowUp,
          lead.status,
          todayKey
        );
        if (urgency !== 'overdue' && urgency !== 'due_today') {
          return false;
        }
      }
      if (query) {
        const matchesName = lead.name.toLowerCase().includes(query);
        const matchesCompany = lead.company.toLowerCase().includes(query);
        const matchesPhone = lead.phone.toLowerCase().includes(query);
        const matchesDigits =
          digitsQuery.length > 0 &&
          lead.phone.replace(/\D/g, '').includes(digitsQuery);
        if (!matchesName && !matchesCompany && !matchesPhone && !matchesDigits) {
          return false;
        }
      }
      return true;
    });
  }, [leads, searchQuery, sourceFilter, statusFilter, urgentOnly, todayKey]);

  const selectedLead = useMemo(
    () => leads.find((lead) => lead.id === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  );

  const followUpPromptLead = useMemo(
    () => leads.find((lead) => lead.id === followUpPromptLeadId) ?? null,
    [leads, followUpPromptLeadId]
  );

  const activeSelectedIds = useMemo(() => {
    const validIds = new Set(leads.map((lead) => lead.id));
    return selectedRowIds.filter((id) => validIds.has(id));
  }, [leads, selectedRowIds]);

  function showToast(next: Omit<ToastState, 'id'>) {
    setToast({
      id: Date.now() + Math.random(),
      ...next,
    });
  }

  async function handlePatchLead(
    leadId: string,
    patch: LeadPatchPayload,
    customToastMessage?: string
  ): Promise<boolean> {
    inFlightMutationsRef.current += 1;
    mutationVersionRef.current += 1;
    setUpdatingIds((prev) => ({ ...prev, [leadId]: true }));
    try {
      const response = await fetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });

      if (!response.ok) {
        showToast({
          type: 'error',
          message: 'Failed to save changes to local database.',
        });
        return false;
      }

      const data = (await response.json()) as {
        lead: Lead;
        syncOutcome?: string;
        syncError?: string;
      };
      mutationVersionRef.current += 1;
      setLeads((prev) => {
        const next = prev.map((item) => (item.id === leadId ? data.lead : item));
        leadsRef.current = next;
        return next;
      });
      showToast({
        type: 'success',
        message: customToastMessage || `Saved updates for ${data.lead.name}.`,
        detail:
          data.syncOutcome === 'synced'
            ? 'Updated row in Google Sheets'
            : data.syncOutcome === 'failed'
              ? data.syncError || 'Sheets sync failed (marked Pending)'
              : undefined,
      });
      return true;
    } catch {
      showToast({
        type: 'error',
        message: 'Network error while saving lead changes.',
      });
      return false;
    } finally {
      inFlightMutationsRef.current = Math.max(
        0,
        inFlightMutationsRef.current - 1
      );
      setUpdatingIds((prev) => {
        const next = { ...prev };
        delete next[leadId];
        return next;
      });
    }
  }

  async function handleInlineStatusChange(
    leadId: string,
    nextStatus: LeadStatus
  ) {
    await handlePatchLead(leadId, { status: nextStatus });
  }

  async function handleMarkFollowedUp(lead: Lead) {
    const stamp = formatTimestamp(new Date().toISOString());
    const entry = `[Followed up ${stamp}] Completed scheduled follow-up outreach.`;
    const nextNotes = lead.notes.trim()
      ? `${entry}\n\n${lead.notes.trim()}`
      : entry;
    const nextStatus: LeadStatus =
      lead.status === 'New' || lead.status === 'Follow-Up Needed'
        ? 'Contacted'
        : lead.status;

    const ok = await handlePatchLead(
      lead.id,
      {
        status: nextStatus,
        notes: nextNotes,
        nextFollowUp: null,
      },
      `Marked ${lead.name} as followed up.`
    );

    if (ok) {
      setFollowUpPromptLeadId(lead.id);
    }
  }

  async function handleSnoozeOneDay(lead: Lead) {
    const now = new Date();
    const original = lead.nextFollowUp ? new Date(lead.nextFollowUp) : now;
    const hour = Number.isNaN(original.getTime()) ? 10 : original.getHours();
    const minute = Number.isNaN(original.getTime())
      ? 0
      : original.getMinutes();

    const tomorrow = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      hour,
      minute,
      0,
      0
    );

    await handlePatchLead(
      lead.id,
      { nextFollowUp: tomorrow.toISOString() },
      `Snoozed ${lead.name} follow-up to tomorrow.`
    );
  }

  async function handleScheduleNextFollowUp(leadId: string, nextIso: string) {
    const ok = await handlePatchLead(
      leadId,
      { nextFollowUp: nextIso },
      'Scheduled next follow-up date.'
    );
    if (ok) {
      setFollowUpPromptLeadId(null);
    }
  }

  async function handleSyncLeads(
    ids?: string[],
    options?: { silentToast?: boolean }
  ) {
    inFlightMutationsRef.current += 1;
    mutationVersionRef.current += 1;
    if (ids && ids.length === 1) {
      const targetId = ids[0];
      setSyncingIds((prev) => ({ ...prev, [targetId]: true }));
    } else {
      setIsSyncingAll(true);
    }

    try {
      const response = await fetch('/api/leads/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ids ? { ids } : {}),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        leads?: Lead[];
        syncedCount?: number;
        failedCount?: number;
        mode?: string;
        code?: string;
        error?: string;
      };

      if (!response.ok) {
        if (data.code === 'SYNC_NOT_CONFIGURED') {
          showToast({
            type: 'error',
            message: 'Google Sheets sync is not configured yet.',
            detail:
              'Paste a Web App URL or enable Demo Sync Mode in Settings.',
          });
          setIsSimulatorOpen(false);
          setIsNotificationsOpen(false);
          setIsSettingsOpen(true);
          return;
        }
        showToast({
          type: 'error',
          message: data.error || 'Unable to sync leads to Google Sheets.',
        });
        return;
      }

      if (data.leads) {
        mutationVersionRef.current += 1;
        leadsRef.current = data.leads;
        setLeads(data.leads);
      }

      if (options?.silentToast) {
        return;
      }

      const syncedCount = data.syncedCount ?? 0;
      const failedCount = data.failedCount ?? 0;
      if (failedCount > 0) {
        showToast({
          type: 'error',
          message: `Synced ${syncedCount} lead(s); ${failedCount} failed.`,
          detail: data.error || 'Check your Google Apps Script Web App URL.',
        });
      } else {
        showToast({
          type: 'success',
          message:
            syncedCount === 1
              ? 'Synced 1 lead row to Google Sheets.'
              : `Synced ${syncedCount} pending lead rows to Google Sheets.`,
          detail:
            data.mode === 'demo' ? 'Simulated via Demo Sync Mode' : undefined,
        });
      }
    } catch {
      showToast({
        type: 'error',
        message: 'Network error while syncing with Google Sheets.',
      });
    } finally {
      inFlightMutationsRef.current = Math.max(
        0,
        inFlightMutationsRef.current - 1
      );
      if (ids && ids.length === 1) {
        const targetId = ids[0];
        setSyncingIds((prev) => {
          const next = { ...prev };
          delete next[targetId];
          return next;
        });
      } else {
        setIsSyncingAll(false);
      }
    }
  }

  async function handleCreateLead(payload: LeadCreatePayload): Promise<boolean> {
    inFlightMutationsRef.current += 1;
    mutationVersionRef.current += 1;
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-crm-defer-demo-sync': '1',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        showToast({
          type: 'error',
          message: 'Could not create lead.',
        });
        return false;
      }

      const data = (await response.json()) as {
        lead: Lead;
        syncOutcome?: string;
        syncError?: string;
      };
      mutationVersionRef.current += 1;
      setLeads((prev) => {
        const next = [
          data.lead,
          ...prev.filter((item) => item.id !== data.lead.id),
        ];
        leadsRef.current = next;
        return next;
      });

      if (data.syncOutcome === 'deferred_demo') {
        showToast({
          type: 'success',
          message: `Added ${data.lead.name} to pipeline.`,
          detail: 'Demo Sync Mode: syncing to Google Sheets...',
        });
        void handleSyncLeads([data.lead.id], { silentToast: true });
      } else if (data.syncOutcome === 'failed') {
        showToast({
          type: 'success',
          message: `Added ${data.lead.name} locally (Sheets sync failed).`,
          detail: data.syncError || 'Pending retry via Sync All Pending.',
        });
      } else {
        showToast({
          type: 'success',
          message: `Added ${data.lead.name} to pipeline.`,
          detail:
            data.syncOutcome === 'synced'
              ? 'Synced automatically to Google Sheets.'
              : undefined,
        });
      }
      return true;
    } catch {
      showToast({
        type: 'error',
        message: 'Network error while creating lead.',
      });
      return false;
    } finally {
      inFlightMutationsRef.current = Math.max(
        0,
        inFlightMutationsRef.current - 1
      );
    }
  }

  function handleWebhookLeadCaptured(
    lead: Lead,
    toastMessage: string,
    syncOutcome?: string,
    syncError?: string
  ) {
    mutationVersionRef.current += 1;
    setLeads((prev) => {
      const next = [lead, ...prev.filter((item) => item.id !== lead.id)];
      leadsRef.current = next;
      return next;
    });

    if (syncOutcome === 'deferred_demo') {
      showToast({
        type: 'success',
        message: toastMessage,
        detail: `${lead.name} (${lead.phone}) · Syncing via Demo Sync Mode...`,
      });
      void handleSyncLeads([lead.id], { silentToast: true });
      return;
    }

    if (syncOutcome === 'failed') {
      showToast({
        type: 'success',
        message: toastMessage,
        detail: `${lead.name} saved locally (${syncError || 'Sheets sync failed'})`,
      });
      return;
    }

    showToast({
      type: 'success',
      message: toastMessage,
      detail:
        syncOutcome === 'synced'
          ? `${lead.name} · Synced to Google Sheets`
          : `${lead.name} (${lead.phone})`,
    });
  }

  async function handleSaveSettings(
    next: Omit<SheetsSyncSettings, 'updatedAt'>
  ): Promise<boolean> {
    try {
      const response = await fetch('/api/settings/sheets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });

      if (!response.ok) {
        return false;
      }

      const data = (await response.json()) as { settings: SheetsSyncSettings };
      setSettings(data.settings);
      showToast({
        type: 'success',
        message: 'Google Sheets sync settings saved.',
        detail: data.settings.sheetsWebhookUrl
          ? 'Live Google Apps Script URL active'
          : data.settings.demoSyncMode
            ? 'Demo Sync Mode enabled (600ms simulated sync)'
            : 'Auto-sync offline simulation disabled',
      });
      return true;
    } catch {
      return false;
    }
  }

  async function handleResetDemoData(): Promise<boolean> {
    inFlightMutationsRef.current += 1;
    mutationVersionRef.current += 1;
    try {
      const response = await fetch('/api/leads/reset', {
        method: 'POST',
      });
      if (!response.ok) {
        return false;
      }
      const data = (await response.json()) as { leads: Lead[] };
      mutationVersionRef.current += 1;
      leadsRef.current = data.leads;
      setLeads(data.leads);
      setSelectedLeadId(null);
      setSelectedRowIds([]);
      setFollowUpPromptLeadId(null);
      setAlertCollapsed(false);
      clearFilters();
      showToast({
        type: 'success',
        message: 'Demo data reset to 10 sample leads.',
        detail: '2 overdue and 2 due today restored for presentation.',
      });
      return true;
    } catch {
      return false;
    } finally {
      inFlightMutationsRef.current = Math.max(
        0,
        inFlightMutationsRef.current - 1
      );
    }
  }

  function handleToggleRowSelection(leadId: string) {
    setSelectedRowIds((prev) =>
      prev.includes(leadId)
        ? prev.filter((id) => id !== leadId)
        : [...prev, leadId]
    );
  }

  function handleToggleSelectAllVisible() {
    const visibleIds = filteredLeads.map((lead) => lead.id);
    if (visibleIds.length === 0) return;

    const currentSet = new Set(activeSelectedIds);
    const allVisibleChecked = visibleIds.every((id) => currentSet.has(id));

    if (allVisibleChecked) {
      const visibleSet = new Set(visibleIds);
      setSelectedRowIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([...activeSelectedIds, ...visibleIds]);
      setSelectedRowIds(Array.from(merged));
    }
  }

  async function handleConfirmDelete(target: DeleteTarget): Promise<boolean> {
    inFlightMutationsRef.current += 1;
    mutationVersionRef.current += 1;
    try {
      if (target.mode === 'single') {
        const targetId = target.lead.id;
        const response = await fetch(`/api/leads/${targetId}`, {
          method: 'DELETE',
        });
        if (!response.ok) {
          return false;
        }

        mutationVersionRef.current += 1;
        setLeads((prev) => {
          const next = prev.filter((item) => item.id !== targetId);
          leadsRef.current = next;
          return next;
        });
        setSelectedRowIds((prev) => prev.filter((id) => id !== targetId));
        setSelectedLeadId((prev) => (prev === targetId ? null : prev));
        setFollowUpPromptLeadId((prev) => (prev === targetId ? null : prev));
        showToast({
          type: 'success',
          message: 'Lead deleted',
          detail: target.lead.name,
        });
        return true;
      }

      const response = await fetch('/api/leads/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: target.ids }),
      });
      if (!response.ok) {
        return false;
      }

      const data = (await response.json()) as {
        deletedCount: number;
        leads: Lead[];
      };
      const deletedSet = new Set(target.ids);
      mutationVersionRef.current += 1;
      leadsRef.current = data.leads;
      setLeads(data.leads);
      setSelectedRowIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      setSelectedLeadId((prev) => (prev && deletedSet.has(prev) ? null : prev));
      setFollowUpPromptLeadId((prev) =>
        prev && deletedSet.has(prev) ? null : prev
      );
      showToast({
        type: 'success',
        message:
          data.deletedCount === 1
            ? 'Lead deleted'
            : `${data.deletedCount} leads deleted`,
      });
      return true;
    } catch {
      return false;
    } finally {
      inFlightMutationsRef.current = Math.max(
        0,
        inFlightMutationsRef.current - 1
      );
    }
  }

  function clearFilters() {
    setSearchQuery('');
    setSourceFilter('All');
    setStatusFilter('All');
    setUrgentOnly(false);
  }

  return (
    <div className="min-h-full bg-slate-50">
      <DashboardHeader
        pendingSyncCount={metrics.pendingSyncCount}
        urgentFollowUpsCount={metrics.urgentFollowUpsCount}
        isSyncingAll={isSyncingAll}
        isSimulatorOpen={isSimulatorOpen}
        isNotificationsOpen={isNotificationsOpen}
        settings={settings}
        onToggleSimulator={() => {
          setIsNotificationsOpen(false);
          setIsSimulatorOpen((prev) => !prev);
        }}
        onToggleNotifications={() => {
          setIsSimulatorOpen(false);
          setIsNotificationsOpen((prev) => !prev);
        }}
        onOpenSettings={() => {
          setIsSimulatorOpen(false);
          setIsNotificationsOpen(false);
          setIsSettingsOpen(true);
        }}
        onSyncAll={() => void handleSyncLeads()}
        onOpenNewLead={() => {
          setIsSimulatorOpen(false);
          setIsNotificationsOpen(false);
          setIsNewLeadOpen(true);
        }}
      />

      <main
        className={`mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 ${
          activeSelectedIds.length > 0 ? 'pb-24' : ''
        }`}
      >
        <FollowUpAlertBar
          overdueCount={metrics.overdueCount}
          dueTodayCount={metrics.dueTodayCount}
          collapsed={alertCollapsed}
          onToggleCollapse={() => setAlertCollapsed((prev) => !prev)}
          onViewQueue={() => {
            setIsSimulatorOpen(false);
            setIsNotificationsOpen(true);
          }}
        />

        <KpiCards
          metrics={metrics}
          urgentOnly={urgentOnly}
          onToggleUrgentOnly={() => setUrgentOnly((prev) => !prev)}
        />

        <section
          aria-label="Lead management table"
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
        >
          <LeadFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sourceFilter={sourceFilter}
            onSourceFilterChange={setSourceFilter}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            urgentOnly={urgentOnly}
            onUrgentOnlyChange={setUrgentOnly}
            sourceCounts={sourceCounts}
            totalFiltered={filteredLeads.length}
            totalLeads={leads.length}
            onClearFilters={clearFilters}
          />

          <LeadTable
            leads={filteredLeads}
            totalLeadsCount={leads.length}
            todayKey={todayKey}
            selectedLeadId={selectedLeadId}
            selectedRowIds={activeSelectedIds}
            updatingIds={updatingIds}
            syncingIds={syncingIds}
            onSelectLead={(lead) => {
              setIsSimulatorOpen(false);
              setIsNotificationsOpen(false);
              setSelectedLeadId(lead.id);
            }}
            onToggleRowSelection={handleToggleRowSelection}
            onToggleSelectAllVisible={handleToggleSelectAllVisible}
            onStatusChange={(id, status) =>
              void handleInlineStatusChange(id, status)
            }
            onSyncOne={(id) => void handleSyncLeads([id])}
            onRequestDeleteOne={(lead) =>
              setDeleteTarget({ mode: 'single', lead })
            }
            onResetFilters={clearFilters}
          />
        </section>
      </main>

      {activeSelectedIds.length > 0 ? (
        <div
          role="region"
          aria-label="Bulk lead actions"
          className="fixed inset-x-4 bottom-5 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-900 px-4 py-2.5 text-white shadow-xl"
        >
          <span className="text-sm font-medium tabular-nums">
            {activeSelectedIds.length}{' '}
            {activeSelectedIds.length === 1 ? 'lead' : 'leads'} selected
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedRowIds([])}
              className="min-h-8 cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() =>
                setDeleteTarget({ mode: 'bulk', ids: activeSelectedIds })
              }
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Selected ({activeSelectedIds.length})</span>
            </button>
          </div>
        </div>
      ) : null}

      <LeadSlideOver
        lead={selectedLead}
        todayKey={todayKey}
        isSyncing={selectedLead ? Boolean(syncingIds[selectedLead.id]) : false}
        onClose={() => setSelectedLeadId(null)}
        onSave={handlePatchLead}
        onSyncOne={(id) => handleSyncLeads([id])}
        onRequestDelete={(lead) => setDeleteTarget({ mode: 'single', lead })}
      />

      <ConfirmDeleteDialog
        target={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <NewLeadDialog
        open={isNewLeadOpen}
        onClose={() => setIsNewLeadOpen(false)}
        onCreate={handleCreateLead}
      />

      <SheetsSettingsModal
        open={isSettingsOpen}
        settings={settings}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveSettings}
        onResetDemoData={handleResetDemoData}
      />

      <DemoSimulatorDrawer
        open={isSimulatorOpen}
        onClose={() => setIsSimulatorOpen(false)}
        onLeadCaptured={handleWebhookLeadCaptured}
        onCaptureError={(msg) => showToast({ type: 'error', message: msg })}
      />

      <NotificationCenterPopover
        open={isNotificationsOpen}
        urgentLeads={urgentQueueLeads}
        todayKey={todayKey}
        busyIds={updatingIds}
        followUpPromptLead={followUpPromptLead}
        onClose={() => setIsNotificationsOpen(false)}
        onMarkFollowedUp={handleMarkFollowedUp}
        onSnoozeOneDay={handleSnoozeOneDay}
        onScheduleNextFollowUp={handleScheduleNextFollowUp}
        onDismissFollowUpPrompt={() => setFollowUpPromptLeadId(null)}
        onOpenLead={(lead) => {
          setIsNotificationsOpen(false);
          setSelectedLeadId(lead.id);
        }}
        onOpenReminderPreview={() => {
          setIsNotificationsOpen(false);
          setIsReminderPreviewOpen(true);
        }}
      />

      <ReminderPreviewModal
        open={isReminderPreviewOpen}
        leads={leads}
        todayKey={todayKey}
        onClose={() => setIsReminderPreviewOpen(false)}
      />

      <div
        ref={toastRef}
        popover="manual"
        role="status"
        aria-live="polite"
        className="toast-popover"
      >
        {toast ? (
          <div
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-white text-slate-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{toast.message}</p>
              {toast.detail ? (
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  {toast.detail}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
