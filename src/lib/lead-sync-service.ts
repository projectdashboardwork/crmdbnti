import { getLeads, syncLeadsToSheets } from '@/lib/db';
import { getSheetsSettings } from '@/lib/settings';
import { delayMs, pushLeadToSheetsWebhook } from '@/lib/sheets-sync';
import type { Lead } from '@/types/lead';

export type AutoSyncOutcome =
  | 'synced'
  | 'demo_synced'
  | 'deferred_demo'
  | 'failed'
  | 'unconfigured'
  | 'disabled';

export interface AutoSyncResult {
  lead: Lead;
  outcome: AutoSyncOutcome;
  error?: string;
}

export async function autoSyncCreatedLead(
  createdLead: Lead,
  options?: { deferDemoSync?: boolean }
): Promise<AutoSyncResult> {
  const settings = await getSheetsSettings();

  if (!settings.autoSyncNewLeads) {
    return { lead: createdLead, outcome: 'disabled' };
  }

  if (settings.sheetsWebhookUrl) {
    const pushResult = await pushLeadToSheetsWebhook(
      createdLead,
      settings.sheetsWebhookUrl
    );
    if (pushResult.ok) {
      const { leads } = await syncLeadsToSheets([createdLead.id]);
      const syncedLead =
        leads.find((item) => item.id === createdLead.id) ?? createdLead;
      return { lead: syncedLead, outcome: 'synced' };
    }
    return {
      lead: createdLead,
      outcome: 'failed',
      error: pushResult.error,
    };
  }

  if (settings.demoSyncMode) {
    if (options?.deferDemoSync) {
      return { lead: createdLead, outcome: 'deferred_demo' };
    }
    await delayMs(600);
    const { leads } = await syncLeadsToSheets([createdLead.id]);
    const syncedLead =
      leads.find((item) => item.id === createdLead.id) ?? createdLead;
    return { lead: syncedLead, outcome: 'demo_synced' };
  }

  return { lead: createdLead, outcome: 'unconfigured' };
}

export interface BatchSyncResult {
  ok: boolean;
  leads: Lead[];
  syncedCount: number;
  failedCount: number;
  mode: 'live' | 'demo' | 'none' | 'unconfigured';
  error?: string;
}

export async function syncPendingOrSelectedLeads(
  ids?: string[]
): Promise<BatchSyncResult> {
  const [settings, currentLeads] = await Promise.all([
    getSheetsSettings(),
    getLeads(),
  ]);

  const targetSet = ids && ids.length > 0 ? new Set(ids) : null;
  const targets = currentLeads.filter((lead) =>
    targetSet
      ? targetSet.has(lead.id)
      : !lead.sheetSynced || lead.sheetsSyncStatus === 'Pending'
  );

  if (targets.length === 0) {
    return {
      ok: true,
      leads: currentLeads,
      syncedCount: 0,
      failedCount: 0,
      mode: 'none',
    };
  }

  if (settings.sheetsWebhookUrl) {
    const results = await Promise.all(
      targets.map(async (lead) => ({
        id: lead.id,
        ...(await pushLeadToSheetsWebhook(lead, settings.sheetsWebhookUrl)),
      }))
    );

    const succeededIds = results
      .filter((result) => result.ok)
      .map((result) => result.id);
    const firstFailure = results.find((result) => !result.ok);
    const failedCount = targets.length - succeededIds.length;

    const latestLeads =
      succeededIds.length > 0
        ? (await syncLeadsToSheets(succeededIds)).leads
        : currentLeads;

    return {
      ok: failedCount === 0,
      leads: latestLeads,
      syncedCount: succeededIds.length,
      failedCount,
      mode: 'live',
      error: firstFailure?.error,
    };
  }

  if (settings.demoSyncMode) {
    await delayMs(600);
    const targetIds = targets.map((lead) => lead.id);
    const { leads, syncedCount } = await syncLeadsToSheets(targetIds);
    return {
      ok: true,
      leads,
      syncedCount,
      failedCount: 0,
      mode: 'demo',
    };
  }

  return {
    ok: false,
    leads: currentLeads,
    syncedCount: 0,
    failedCount: targets.length,
    mode: 'unconfigured',
    error:
      'Configure a Google Apps Script Web App URL or enable Demo Sync Mode in Settings.',
  };
}
