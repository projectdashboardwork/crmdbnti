import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SheetsSyncSettings } from '@/types/lead';

const DATA_DIR = path.join(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

let settingsQueue: Promise<unknown> = Promise.resolve();

function serializeSettingsOp<T>(task: () => Promise<T>): Promise<T> {
  const next = settingsQueue.then(task, task);
  settingsQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function getDefaultSettings(): SheetsSyncSettings {
  return {
    sheetsWebhookUrl: (process.env.GOOGLE_SHEETS_WEBHOOK_URL ?? '').trim(),
    autoSyncNewLeads: true,
    demoSyncMode: false,
    updatedAt: null,
  };
}

async function readSettingsUnsafe(): Promise<SheetsSyncSettings> {
  const defaults = getDefaultSettings();
  try {
    const raw = await readFile(SETTINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SheetsSyncSettings>;
    return {
      sheetsWebhookUrl:
        typeof parsed.sheetsWebhookUrl === 'string'
          ? parsed.sheetsWebhookUrl.trim()
          : defaults.sheetsWebhookUrl,
      autoSyncNewLeads:
        typeof parsed.autoSyncNewLeads === 'boolean'
          ? parsed.autoSyncNewLeads
          : defaults.autoSyncNewLeads,
      demoSyncMode:
        typeof parsed.demoSyncMode === 'boolean'
          ? parsed.demoSyncMode
          : defaults.demoSyncMode,
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return defaults;
  }
}

export async function getSheetsSettings(): Promise<SheetsSyncSettings> {
  return serializeSettingsOp(() => readSettingsUnsafe());
}

export async function updateSheetsSettings(
  patch: Partial<Omit<SheetsSyncSettings, 'updatedAt'>>
): Promise<SheetsSyncSettings> {
  return serializeSettingsOp(async () => {
    const current = await readSettingsUnsafe();
    const next: SheetsSyncSettings = {
      sheetsWebhookUrl:
        patch.sheetsWebhookUrl !== undefined
          ? patch.sheetsWebhookUrl.trim()
          : current.sheetsWebhookUrl,
      autoSyncNewLeads:
        patch.autoSyncNewLeads !== undefined
          ? patch.autoSyncNewLeads
          : current.autoSyncNewLeads,
      demoSyncMode:
        patch.demoSyncMode !== undefined
          ? patch.demoSyncMode
          : current.demoSyncMode,
      updatedAt: new Date().toISOString(),
    };

    await mkdir(DATA_DIR, { recursive: true });
    const tempPath = `${SETTINGS_FILE}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(tempPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
    await rename(tempPath, SETTINGS_FILE);
    return next;
  });
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
