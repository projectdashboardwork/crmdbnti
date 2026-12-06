import { getLeads, syncLeadsToSheets } from '@/lib/db';
import { getSheetsSettings } from '@/lib/settings';
import type { Lead } from '@/types/lead';

export interface SheetLeadPayload {
  id: string;
  createdAt: string;
  name: string;
  source: Lead['source'];
  phone: string;
  email: string;
  status: Lead['status'];
  followUpDate: string;
  notes: string;
}

export function toSheetLeadPayload(lead: Lead): SheetLeadPayload {
  return {
    id: lead.id,
    createdAt: lead.createdAt,
    name: lead.name,
    source: lead.source,
    phone: lead.phone,
    email: lead.email,
    status: lead.status,
    followUpDate: lead.nextFollowUp ?? '',
    notes: lead.notes,
  };
}

export async function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function postToSheetsWebhook(
  webhookUrl: string,
  payload: Record<string, unknown>,
  timeoutMs = 15000
): Promise<{ ok: boolean; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `Sheets webhook returned HTTP ${response.status}`,
      };
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('text/html')) {
      return {
        ok: false,
        error:
          'Apps Script returned HTML instead of JSON. Check Web App access permissions ("Anyone") and script logs.',
      };
    }

    if (contentType.includes('application/json')) {
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        status?: string;
        error?: string;
      } | null;
      if (
        data &&
        (data.ok === false ||
          data.status === 'error' ||
          typeof data.error === 'string')
      ) {
        return {
          ok: false,
          error: data.error || 'Apps Script returned an error response',
        };
      }
    }

    return { ok: true };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { ok: false, error: 'Sheets webhook request timed out' };
    }
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error reaching Sheets webhook',
    };
  } finally {
    clearTimeout(timer);
  }
}

export type UpsertSyncOutcome =
  | 'synced'
  | 'demo_synced'
  | 'deferred_demo'
  | 'failed'
  | 'unconfigured'
  | 'disabled';

export interface UpsertSyncResult {
  lead: Lead;
  outcome: UpsertSyncOutcome;
  error?: string;
}

export async function syncLeadUpsert(
  lead: Lead,
  options?: {
    deferDemoSync?: boolean;
    bypassAutoSyncFlag?: boolean;
    allowDemoMode?: boolean;
  }
): Promise<UpsertSyncResult> {
  const settings = await getSheetsSettings();

  if (!options?.bypassAutoSyncFlag && !settings.autoSyncNewLeads) {
    return { lead, outcome: 'disabled' };
  }

  if (settings.sheetsWebhookUrl) {
    const result = await postToSheetsWebhook(settings.sheetsWebhookUrl, {
      action: 'upsert',
      lead: toSheetLeadPayload(lead),
    });

    if (result.ok) {
      const { leads } = await syncLeadsToSheets([lead.id]);
      const syncedLead = leads.find((item) => item.id === lead.id) ?? lead;
      return { lead: syncedLead, outcome: 'synced' };
    }

    return {
      lead,
      outcome: 'failed',
      error: result.error,
    };
  }

  if (settings.demoSyncMode && options?.allowDemoMode !== false) {
    if (options?.deferDemoSync) {
      return { lead, outcome: 'deferred_demo' };
    }
    await delayMs(600);
    const { leads } = await syncLeadsToSheets([lead.id]);
    const syncedLead = leads.find((item) => item.id === lead.id) ?? lead;
    return { lead: syncedLead, outcome: 'demo_synced' };
  }

  return { lead, outcome: 'unconfigured' };
}

export async function syncLeadDelete(
  id: string
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const settings = await getSheetsSettings();
  if (!settings.autoSyncNewLeads || !settings.sheetsWebhookUrl) {
    return { ok: false, skipped: true };
  }

  return postToSheetsWebhook(settings.sheetsWebhookUrl, {
    action: 'delete',
    id,
  });
}

export async function syncLeadBulkDelete(
  ids: string[]
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  if (ids.length === 0) {
    return { ok: true, skipped: true };
  }

  const settings = await getSheetsSettings();
  if (!settings.autoSyncNewLeads || !settings.sheetsWebhookUrl) {
    return { ok: false, skipped: true };
  }

  return postToSheetsWebhook(settings.sheetsWebhookUrl, {
    action: 'bulk_delete',
    ids,
  });
}

export interface BatchSyncResult {
  ok: boolean;
  leads: Lead[];
  syncedCount: number;
  failedCount: number;
  mode: 'live' | 'demo' | 'none' | 'unconfigured' | 'disabled';
  error?: string;
}

export async function syncAllLeadsToSheets(options?: {
  ids?: string[];
  respectAutoSync?: boolean;
  skipDemoMode?: boolean;
  customLeads?: Lead[];
}): Promise<BatchSyncResult> {
  const [settings, currentLeads] = await Promise.all([
    getSheetsSettings(),
    options?.customLeads ? Promise.resolve(options.customLeads) : getLeads(),
  ]);

  if (options?.respectAutoSync && !settings.autoSyncNewLeads) {
    return {
      ok: true,
      leads: currentLeads,
      syncedCount: 0,
      failedCount: 0,
      mode: 'disabled',
    };
  }

  const targetSet =
    options?.ids && options.ids.length > 0 ? new Set(options.ids) : null;
  const targets = currentLeads.filter((lead) =>
    targetSet
      ? targetSet.has(lead.id)
      : !lead.sheetSynced || lead.sheetsSyncStatus === 'Pending'
  );

  if (settings.sheetsWebhookUrl) {
    // Single targeted sync uses { action: "upsert", lead }
    if (targetSet && targetSet.size === 1 && targets.length === 1) {
      const targetLead = targets[0];
      const pushResult = await postToSheetsWebhook(settings.sheetsWebhookUrl, {
        action: 'upsert',
        lead: toSheetLeadPayload(targetLead),
      });

      if (!pushResult.ok) {
        return {
          ok: false,
          leads: currentLeads,
          syncedCount: 0,
          failedCount: 1,
          mode: 'live',
          error: pushResult.error,
        };
      }

      const { leads, syncedCount } = await syncLeadsToSheets([targetLead.id]);
      return {
        ok: true,
        leads,
        syncedCount,
        failedCount: 0,
        mode: 'live',
      };
    }

    // Full sync ("Sync All" or "Reset Demo Data") sends { action: "sync_all", leads }
    if (!targetSet && currentLeads.length === 0 && targets.length === 0) {
      const pushResult = await postToSheetsWebhook(
        settings.sheetsWebhookUrl,
        {
          action: 'sync_all',
          leads: [],
        },
        20000
      );
      return {
        ok: pushResult.ok,
        leads: currentLeads,
        syncedCount: 0,
        failedCount: 0,
        mode: 'live',
        error: pushResult.error,
      };
    }

    const payloadLeads = targetSet ? targets : currentLeads;
    const pushResult = await postToSheetsWebhook(
      settings.sheetsWebhookUrl,
      {
        action: 'sync_all',
        leads: payloadLeads.map(toSheetLeadPayload),
      },
      20000
    );

    if (!pushResult.ok) {
      return {
        ok: false,
        leads: currentLeads,
        syncedCount: 0,
        failedCount: targets.length,
        mode: 'live',
        error: pushResult.error,
      };
    }

    const { leads, syncedCount } = await syncLeadsToSheets(
      targets.length > 0 ? targets.map((t) => t.id) : undefined
    );
    return {
      ok: true,
      leads,
      syncedCount,
      failedCount: 0,
      mode: 'live',
    };
  }

  if (targets.length === 0) {
    return {
      ok: true,
      leads: currentLeads,
      syncedCount: 0,
      failedCount: 0,
      mode: 'none',
    };
  }

  if (settings.demoSyncMode && !options?.skipDemoMode) {
    await delayMs(600);
    const { leads, syncedCount } = await syncLeadsToSheets(
      targets.map((lead) => lead.id)
    );
    return {
      ok: true,
      leads,
      syncedCount,
      failedCount: 0,
      mode: 'demo',
    };
  }

  if (options?.skipDemoMode) {
    return {
      ok: true,
      leads: currentLeads,
      syncedCount: 0,
      failedCount: 0,
      mode: 'none',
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
