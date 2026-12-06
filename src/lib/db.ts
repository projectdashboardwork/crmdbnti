import { createSeedLeads } from '@/lib/seed';
import { getSupabaseClient } from '@/lib/supabase';
import type { Database, Json } from '@/types/supabase';
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  SHEETS_SYNC_STATUSES,
  type Lead,
  type LeadCreatePayload,
  type LeadPatchPayload,
  type LeadSource,
  type LeadStatus,
} from '@/types/lead';

type LeadRow = Database['public']['Tables']['leads']['Row'];
type LeadInsert = Database['public']['Tables']['leads']['Insert'];

interface StoredSourceDetails {
  company?: string;
  role?: string;
  channelHandle?: string;
  campaign?: string;
  inboundSnippet?: string;
  callDurationSeconds?: number;
  capturedAt?: string;
  sheetRowNumber?: number;
  lastSyncedAt?: string | null;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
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

function defaultChannelHandle(
  source: LeadSource,
  phone: string,
  name: string
): string {
  switch (source) {
    case 'WhatsApp':
      return `WhatsApp Business · ${phone}`;
    case 'LinkedIn':
      return `LinkedIn Inbound · ${name}`;
    case 'Phone Call':
      return `Inbound Sales Line · ${phone}`;
  }
}

function parseSourceDetails(raw: Json | null): StoredSourceDetails {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  return {
    company: typeof obj.company === 'string' ? obj.company : undefined,
    role: typeof obj.role === 'string' ? obj.role : undefined,
    channelHandle:
      typeof obj.channelHandle === 'string' ? obj.channelHandle : undefined,
    campaign: typeof obj.campaign === 'string' ? obj.campaign : undefined,
    inboundSnippet:
      typeof obj.inboundSnippet === 'string' ? obj.inboundSnippet : undefined,
    callDurationSeconds:
      typeof obj.callDurationSeconds === 'number'
        ? obj.callDurationSeconds
        : undefined,
    capturedAt:
      typeof obj.capturedAt === 'string' ? obj.capturedAt : undefined,
    sheetRowNumber:
      typeof obj.sheetRowNumber === 'number' ? obj.sheetRowNumber : undefined,
    lastSyncedAt:
      typeof obj.lastSyncedAt === 'string' || obj.lastSyncedAt === null
        ? obj.lastSyncedAt
        : undefined,
  };
}

function toJsonSourceDetails(details: StoredSourceDetails): Json {
  const record: Record<string, Json> = {};
  if (details.company !== undefined) record.company = details.company;
  if (details.role !== undefined) record.role = details.role;
  if (details.channelHandle !== undefined)
    record.channelHandle = details.channelHandle;
  if (details.campaign !== undefined) record.campaign = details.campaign;
  if (details.inboundSnippet !== undefined)
    record.inboundSnippet = details.inboundSnippet;
  if (details.callDurationSeconds !== undefined)
    record.callDurationSeconds = details.callDurationSeconds;
  if (details.capturedAt !== undefined) record.capturedAt = details.capturedAt;
  if (details.sheetRowNumber !== undefined)
    record.sheetRowNumber = details.sheetRowNumber;
  if (details.lastSyncedAt !== undefined)
    record.lastSyncedAt = details.lastSyncedAt;
  return record;
}

function normalizeSource(raw: string): LeadSource {
  if (isValidLeadSource(raw)) return raw;
  return 'Phone Call';
}

function normalizeStatus(raw: string | null): LeadStatus {
  if (raw && isValidLeadStatus(raw)) return raw;
  return 'New';
}

function mapRowToLead(row: LeadRow): Lead {
  const source = normalizeSource(row.source);
  const status = normalizeStatus(row.status);
  const phone = row.phone ?? '';
  const email = row.email ?? '';
  const details = parseSourceDetails(row.source_details);
  const sheetSynced = Boolean(row.sheet_synced);
  const nowIso = new Date().toISOString();
  const createdAt = row.created_at ?? nowIso;
  const updatedAt = row.updated_at ?? createdAt;

  return {
    id: row.id,
    name: row.name,
    company: details.company || inferCompanyFromEmail(email),
    role: details.role ?? '',
    phone,
    email,
    source,
    status,
    nextFollowUp: row.follow_up_date ?? null,
    sheetSynced,
    sheetsSyncStatus: sheetSynced ? 'Synced' : 'Pending',
    lastSyncedAt:
      details.lastSyncedAt !== undefined
        ? details.lastSyncedAt
        : sheetSynced
          ? updatedAt
          : null,
    notes: row.notes ?? '',
    sourceMetadata: {
      channelHandle:
        details.channelHandle || defaultChannelHandle(source, phone, row.name),
      campaign: details.campaign || 'Supabase Pipeline',
      inboundSnippet:
        row.message || details.inboundSnippet || `Lead captured via ${source}.`,
      callDurationSeconds: details.callDurationSeconds,
      capturedAt: details.capturedAt || createdAt,
      sheetRowNumber: details.sheetRowNumber,
    },
    createdAt,
    updatedAt,
  };
}

function mapLeadToInsert(lead: Lead): LeadInsert {
  return {
    id: lead.id,
    name: lead.name,
    phone: lead.phone,
    email: lead.email,
    source: lead.source,
    source_details: toJsonSourceDetails({
      company: lead.company,
      role: lead.role,
      channelHandle: lead.sourceMetadata.channelHandle,
      campaign: lead.sourceMetadata.campaign,
      inboundSnippet: lead.sourceMetadata.inboundSnippet,
      callDurationSeconds: lead.sourceMetadata.callDurationSeconds,
      capturedAt: lead.sourceMetadata.capturedAt,
      sheetRowNumber: lead.sourceMetadata.sheetRowNumber,
      lastSyncedAt: lead.lastSyncedAt,
    }),
    message: lead.sourceMetadata.inboundSnippet,
    status: lead.status,
    follow_up_date: lead.nextFollowUp,
    notes: lead.notes,
    sheet_synced: lead.sheetSynced,
    created_at: lead.createdAt,
    updated_at: lead.updatedAt,
  };
}

export async function getLeads(): Promise<Lead[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch leads from Supabase: ${error.message}`);
  }

  return (data ?? []).map(mapRowToLead);
}

export async function createLead(payload: LeadCreatePayload): Promise<Lead> {
  const supabase = getSupabaseClient();
  const nowIso = new Date().toISOString();
  const name = payload.name.trim();
  const phone = payload.phone.trim();
  const email = payload.email.trim();
  const company = payload.company?.trim() || inferCompanyFromEmail(email);
  const role = payload.role?.trim() ?? '';
  const inboundSnippet =
    payload.inboundSnippet?.trim() ||
    payload.notes?.trim() ||
    `Lead captured via ${payload.source}.`;

  const insertPayload: LeadInsert = {
    name,
    phone,
    email,
    source: payload.source,
    source_details: toJsonSourceDetails({
      company,
      role,
      channelHandle: defaultChannelHandle(payload.source, phone, name),
      campaign: payload.campaign?.trim() || 'Manual Dashboard Entry',
      inboundSnippet,
      capturedAt: nowIso,
      lastSyncedAt: null,
    }),
    message: inboundSnippet,
    status: payload.status ?? 'New',
    follow_up_date: payload.nextFollowUp ?? null,
    notes: payload.notes?.trim() ?? '',
    sheet_synced: false,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const { data, error } = await supabase
    .from('leads')
    .insert(insertPayload)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(
      `Failed to create lead in Supabase: ${error?.message ?? 'No row returned'}`
    );
  }

  return mapRowToLead(data);
}

export async function updateLead(
  id: string,
  patch: LeadPatchPayload
): Promise<Lead | null> {
  if (!isUuid(id)) return null;

  const supabase = getSupabaseClient();
  const { data: currentRow, error: fetchError } = await supabase
    .from('leads')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Failed to load lead from Supabase: ${fetchError.message}`);
  }
  if (!currentRow) return null;

  const current = mapRowToLead(currentRow);
  const nowIso = new Date().toISOString();

  const hasContentEdit =
    patch.status !== undefined ||
    patch.notes !== undefined ||
    patch.nextFollowUp !== undefined ||
    patch.name !== undefined ||
    patch.company !== undefined ||
    patch.role !== undefined ||
    patch.phone !== undefined ||
    patch.email !== undefined ||
    patch.source !== undefined;

  const nextSyncStatus =
    patch.sheetsSyncStatus ??
    (hasContentEdit ? 'Pending' : current.sheetsSyncStatus);
  const nextSheetSynced = nextSyncStatus === 'Synced';
  const nextLastSyncedAt =
    nextSheetSynced && patch.sheetsSyncStatus === 'Synced'
      ? nowIso
      : current.lastSyncedAt;

  const nextSourceDetails = toJsonSourceDetails({
    company:
      patch.company !== undefined ? patch.company.trim() : current.company,
    role: patch.role !== undefined ? patch.role.trim() : current.role,
    channelHandle: current.sourceMetadata.channelHandle,
    campaign: current.sourceMetadata.campaign,
    inboundSnippet: current.sourceMetadata.inboundSnippet,
    callDurationSeconds: current.sourceMetadata.callDurationSeconds,
    capturedAt: current.sourceMetadata.capturedAt,
    sheetRowNumber: current.sourceMetadata.sheetRowNumber,
    lastSyncedAt: nextLastSyncedAt,
  });

  const { data: updatedRow, error: updateError } = await supabase
    .from('leads')
    .update({
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.phone !== undefined ? { phone: patch.phone.trim() } : {}),
      ...(patch.email !== undefined ? { email: patch.email.trim() } : {}),
      ...(patch.source !== undefined ? { source: patch.source } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.nextFollowUp !== undefined
        ? { follow_up_date: patch.nextFollowUp }
        : {}),
      ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
      sheet_synced: nextSheetSynced,
      source_details: nextSourceDetails,
      updated_at: nowIso,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (updateError || !updatedRow) {
    throw new Error(
      `Failed to update lead in Supabase: ${updateError?.message ?? 'Unknown error'}`
    );
  }

  return mapRowToLead(updatedRow);
}

export async function syncLeadsToSheets(
  ids?: string[]
): Promise<{ leads: Lead[]; syncedCount: number }> {
  const supabase = getSupabaseClient();
  const leads = await getLeads();
  const nowIso = new Date().toISOString();
  const targetSet =
    ids && ids.length > 0 ? new Set(ids.filter(isUuid)) : null;

  let maxRowNumber = leads.reduce(
    (max, lead) => Math.max(max, lead.sourceMetadata.sheetRowNumber ?? 100),
    100
  );

  const targets = leads.filter((lead) =>
    targetSet
      ? targetSet.has(lead.id)
      : !lead.sheetSynced || lead.sheetsSyncStatus === 'Pending'
  );

  if (targets.length === 0) {
    return { leads, syncedCount: 0 };
  }

  await Promise.all(
    targets.map(async (lead) => {
      const sheetRowNumber =
        lead.sourceMetadata.sheetRowNumber ?? ++maxRowNumber;
      const details = toJsonSourceDetails({
        company: lead.company,
        role: lead.role,
        channelHandle: lead.sourceMetadata.channelHandle,
        campaign: lead.sourceMetadata.campaign,
        inboundSnippet: lead.sourceMetadata.inboundSnippet,
        callDurationSeconds: lead.sourceMetadata.callDurationSeconds,
        capturedAt: lead.sourceMetadata.capturedAt,
        sheetRowNumber,
        lastSyncedAt: nowIso,
      });

      const { error } = await supabase
        .from('leads')
        .update({
          sheet_synced: true,
          source_details: details,
          updated_at: nowIso,
        })
        .eq('id', lead.id);

      if (error) {
        throw new Error(
          `Failed to mark lead ${lead.id} synced in Supabase: ${error.message}`
        );
      }
    })
  );

  const refreshed = await getLeads();
  return { leads: refreshed, syncedCount: targets.length };
}

export async function deleteLead(id: string): Promise<boolean> {
  if (!isUuid(id)) return false;

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('leads')
    .delete()
    .eq('id', id)
    .select('id');

  if (error) {
    throw new Error(`Failed to delete lead in Supabase: ${error.message}`);
  }

  return (data ?? []).length > 0;
}

export async function deleteLeadsBulk(
  ids: string[]
): Promise<{ deletedCount: number; leads: Lead[] }> {
  const validIds = ids.filter(isUuid);
  if (validIds.length === 0) {
    return { deletedCount: 0, leads: await getLeads() };
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('leads')
    .delete()
    .in('id', validIds)
    .select('id');

  if (error) {
    throw new Error(`Failed to bulk delete leads in Supabase: ${error.message}`);
  }

  const remaining = await getLeads();
  return {
    deletedCount: (data ?? []).length,
    leads: remaining,
  };
}

export async function resetLeadsToSeed(): Promise<Lead[]> {
  const supabase = getSupabaseClient();
  const { error: deleteError } = await supabase
    .from('leads')
    .delete()
    .not('id', 'is', null);

  if (deleteError) {
    throw new Error(
      `Failed to clear leads before reseeding: ${deleteError.message}`
    );
  }

  const seeded = createSeedLeads(new Date());
  const rows = seeded.map(mapLeadToInsert);

  const { error: insertError } = await supabase.from('leads').insert(rows);
  if (insertError) {
    throw new Error(`Failed to seed leads into Supabase: ${insertError.message}`);
  }

  return getLeads();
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
