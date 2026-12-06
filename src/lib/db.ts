import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createSeedLeads } from '@/lib/seed';
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  SHEETS_SYNC_STATUSES,
  type Lead,
  type LeadCreatePayload,
  type LeadPatchPayload,
} from '@/types/lead';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'leads.json');

let operationQueue: Promise<unknown> = Promise.resolve();

function serializeOperation<T>(task: () => Promise<T>): Promise<T> {
  const next = operationQueue.then(task, task);
  operationQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function normalizeLead(lead: Lead): Lead {
  const sheetSynced =
    typeof lead.sheetSynced === 'boolean'
      ? lead.sheetSynced
      : lead.sheetsSyncStatus === 'Synced';
  const sheetsSyncStatus = sheetSynced ? 'Synced' : 'Pending';
  return {
    ...lead,
    sheetSynced,
    sheetsSyncStatus,
  };
}

function isValidLeadArray(value: unknown): value is Lead[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Lead).id === 'string' &&
        typeof (item as Lead).name === 'string'
    )
  );
}

async function writeLeadsAtomic(leads: Lead[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(leads, null, 2)}\n`, 'utf8');
  await rename(tempPath, DATA_FILE);
}

async function readOrSeedLeads(): Promise<Lead[]> {
  try {
    const raw = await readFile(DATA_FILE, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (isValidLeadArray(parsed)) {
      return parsed.map(normalizeLead);
    }
  } catch {
    // Missing or unreadable file falls through to auto-seeding.
  }

  const seeded = createSeedLeads(new Date());
  await writeLeadsAtomic(seeded);
  return seeded;
}

export async function getLeads(): Promise<Lead[]> {
  return serializeOperation(async () => readOrSeedLeads());
}

const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
]);

function inferCompanyFromEmail(email: string): string {
  const domain = email.trim().split('@')[1]?.toLowerCase() ?? '';
  if (!domain || PERSONAL_EMAIL_DOMAINS.has(domain)) {
    return 'Inbound Prospect';
  }
  const brand = domain.split('.')[0] ?? '';
  if (!brand) return domain;
  return `${brand.charAt(0).toUpperCase()}${brand.slice(1)}`;
}

export async function createLead(payload: LeadCreatePayload): Promise<Lead> {
  return serializeOperation(async () => {
    const leads = await readOrSeedLeads();
    const nowIso = new Date().toISOString();
    const id = `lead-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;

    const handleBySource = {
      WhatsApp: `WhatsApp Business · ${payload.phone.trim()}`,
      LinkedIn: `LinkedIn Inbound · ${payload.name.trim()}`,
      'Phone Call': `Inbound Sales Line · ${payload.phone.trim()}`,
    }[payload.source];

    const company =
      payload.company?.trim() || inferCompanyFromEmail(payload.email);

    const newLead: Lead = {
      id,
      name: payload.name.trim(),
      company,
      role: payload.role?.trim() ?? '',
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      source: payload.source,
      status: payload.status ?? 'New',
      nextFollowUp: payload.nextFollowUp ?? null,
      sheetSynced: false,
      sheetsSyncStatus: 'Pending',
      lastSyncedAt: null,
      notes: payload.notes?.trim() ?? '',
      sourceMetadata: {
        channelHandle: handleBySource,
        campaign: payload.campaign?.trim() || 'Manual Dashboard Entry',
        inboundSnippet:
          payload.inboundSnippet?.trim() ||
          payload.notes?.trim() ||
          `Lead captured via ${payload.source}.`,
        capturedAt: nowIso,
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const updated = [newLead, ...leads];
    await writeLeadsAtomic(updated);
    return newLead;
  });
}

export async function updateLead(
  id: string,
  patch: LeadPatchPayload
): Promise<Lead | null> {
  return serializeOperation(async () => {
    const leads = await readOrSeedLeads();
    const index = leads.findIndex((lead) => lead.id === id);
    if (index === -1) return null;

    const current = leads[index];
    const nowIso = new Date().toISOString();

    const nextSyncStatus =
      patch.sheetsSyncStatus ??
      (patch.status !== undefined ||
      patch.notes !== undefined ||
      patch.nextFollowUp !== undefined ||
      patch.name !== undefined ||
      patch.company !== undefined ||
      patch.role !== undefined ||
      patch.phone !== undefined ||
      patch.email !== undefined ||
      patch.source !== undefined
        ? 'Pending'
        : current.sheetsSyncStatus);

    const updatedLead: Lead = {
      ...current,
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.company !== undefined ? { company: patch.company.trim() } : {}),
      ...(patch.role !== undefined ? { role: patch.role.trim() } : {}),
      ...(patch.phone !== undefined ? { phone: patch.phone.trim() } : {}),
      ...(patch.email !== undefined ? { email: patch.email.trim() } : {}),
      ...(patch.source !== undefined ? { source: patch.source } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.nextFollowUp !== undefined
        ? { nextFollowUp: patch.nextFollowUp }
        : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
      sheetSynced: nextSyncStatus === 'Synced',
      sheetsSyncStatus: nextSyncStatus,
      lastSyncedAt:
        nextSyncStatus === 'Synced' && patch.sheetsSyncStatus === 'Synced'
          ? nowIso
          : current.lastSyncedAt,
      updatedAt: nowIso,
    };

    const nextLeads = [...leads];
    nextLeads[index] = updatedLead;
    await writeLeadsAtomic(nextLeads);
    return updatedLead;
  });
}

export async function syncLeadsToSheets(
  ids?: string[]
): Promise<{ leads: Lead[]; syncedCount: number }> {
  return serializeOperation(async () => {
    const leads = await readOrSeedLeads();
    const nowIso = new Date().toISOString();
    const targetSet = ids && ids.length > 0 ? new Set(ids) : null;

    let maxRowNumber = leads.reduce(
      (max, lead) => Math.max(max, lead.sourceMetadata.sheetRowNumber ?? 100),
      100
    );

    let syncedCount = 0;
    const nextLeads = leads.map((lead) => {
      const shouldSync = targetSet
        ? targetSet.has(lead.id)
        : !lead.sheetSynced || lead.sheetsSyncStatus === 'Pending';

      if (!shouldSync) return lead;

      syncedCount += 1;
      const sheetRowNumber =
        lead.sourceMetadata.sheetRowNumber ?? ++maxRowNumber;

      return {
        ...lead,
        sheetSynced: true,
        sheetsSyncStatus: 'Synced' as const,
        lastSyncedAt: nowIso,
        updatedAt: nowIso,
        sourceMetadata: {
          ...lead.sourceMetadata,
          sheetRowNumber,
        },
      };
    });

    if (syncedCount > 0) {
      await writeLeadsAtomic(nextLeads);
    }

    return { leads: nextLeads, syncedCount };
  });
}

export async function deleteLead(id: string): Promise<boolean> {
  return serializeOperation(async () => {
    const leads = await readOrSeedLeads();
    const filtered = leads.filter((lead) => lead.id !== id);
    if (filtered.length === leads.length) return false;
    await writeLeadsAtomic(filtered);
    return true;
  });
}

export async function deleteLeadsBulk(
  ids: string[]
): Promise<{ deletedCount: number; leads: Lead[] }> {
  return serializeOperation(async () => {
    const leads = await readOrSeedLeads();
    const targetSet = new Set(ids);
    const remaining = leads.filter((lead) => !targetSet.has(lead.id));
    const deletedCount = leads.length - remaining.length;

    if (deletedCount > 0) {
      await writeLeadsAtomic(remaining);
    }

    return { deletedCount, leads: remaining };
  });
}

export async function resetLeadsToSeed(): Promise<Lead[]> {
  return serializeOperation(async () => {
    const seeded = createSeedLeads(new Date());
    await writeLeadsAtomic(seeded);
    return seeded;
  });
}

export function isValidLeadSource(value: unknown): value is Lead['source'] {
  return (
    typeof value === 'string' &&
    (LEAD_SOURCES as readonly string[]).includes(value)
  );
}

export function isValidLeadStatus(value: unknown): value is Lead['status'] {
  return (
    typeof value === 'string' &&
    (LEAD_STATUSES as readonly string[]).includes(value)
  );
}

export function isValidSheetsSyncStatus(
  value: unknown
): value is Lead['sheetsSyncStatus'] {
  return (
    typeof value === 'string' &&
    (SHEETS_SYNC_STATUSES as readonly string[]).includes(value)
  );
}
