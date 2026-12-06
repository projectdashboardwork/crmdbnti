import { getSupabaseClient } from '@/lib/supabase';
import type { SheetsSyncSettings } from '@/types/lead';

const KEY_WEBHOOK_URL = 'sheets_webhook_url';
const KEY_AUTO_SYNC = 'auto_sync_new_leads';
const KEY_DEMO_MODE = 'demo_sync_mode';

function getEnvDefaultWebhookUrl(): string {
  return (process.env.GOOGLE_SHEETS_WEBHOOK_URL ?? '').trim();
}

export async function getSheetsSettings(): Promise<SheetsSyncSettings> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('app_settings')
    .select('key, value, updated_at')
    .in('key', [KEY_WEBHOOK_URL, KEY_AUTO_SYNC, KEY_DEMO_MODE]);

  if (error) {
    throw new Error(`Failed to fetch app_settings from Supabase: ${error.message}`);
  }

  const byKey = new Map((data ?? []).map((row) => [row.key, row]));

  const urlRow = byKey.get(KEY_WEBHOOK_URL);
  const autoRow = byKey.get(KEY_AUTO_SYNC);
  const demoRow = byKey.get(KEY_DEMO_MODE);

  const timestamps = (data ?? [])
    .map((row) => row.updated_at)
    .filter((ts): ts is string => typeof ts === 'string' && ts.length > 0)
    .sort();

  return {
    sheetsWebhookUrl:
      urlRow && typeof urlRow.value === 'string' && urlRow.value.trim()
        ? urlRow.value.trim()
        : getEnvDefaultWebhookUrl(),
    autoSyncNewLeads:
      autoRow?.value !== undefined && autoRow.value !== null
        ? autoRow.value !== 'false'
        : true,
    demoSyncMode: demoRow?.value === 'true',
    updatedAt: timestamps.at(-1) ?? null,
  };
}

export async function updateSheetsSettings(
  patch: Partial<Omit<SheetsSyncSettings, 'updatedAt'>>
): Promise<SheetsSyncSettings> {
  const current = await getSheetsSettings();
  const nextWebhookUrl =
    patch.sheetsWebhookUrl !== undefined
      ? patch.sheetsWebhookUrl.trim()
      : current.sheetsWebhookUrl;
  const nextAutoSync =
    patch.autoSyncNewLeads !== undefined
      ? patch.autoSyncNewLeads
      : current.autoSyncNewLeads;
  const nextDemoMode =
    patch.demoSyncMode !== undefined
      ? patch.demoSyncMode
      : current.demoSyncMode;

  const supabase = getSupabaseClient();
  const nowIso = new Date().toISOString();

  const { error } = await supabase.from('app_settings').upsert(
    [
      { key: KEY_WEBHOOK_URL, value: nextWebhookUrl, updated_at: nowIso },
      {
        key: KEY_AUTO_SYNC,
        value: nextAutoSync ? 'true' : 'false',
        updated_at: nowIso,
      },
      {
        key: KEY_DEMO_MODE,
        value: nextDemoMode ? 'true' : 'false',
        updated_at: nowIso,
      },
    ],
    { onConflict: 'key' }
  );

  if (error) {
    throw new Error(`Failed to save app_settings to Supabase: ${error.message}`);
  }

  return {
    sheetsWebhookUrl: nextWebhookUrl,
    autoSyncNewLeads: nextAutoSync,
    demoSyncMode: nextDemoMode,
    updatedAt: nowIso,
  };
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
