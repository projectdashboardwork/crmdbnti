export const LEAD_SOURCES = ['WhatsApp', 'LinkedIn', 'Phone Call'] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Follow-Up Needed',
  'Qualified',
  'Won',
  'Lost',
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const SHEETS_SYNC_STATUSES = ['Synced', 'Pending'] as const;
export type SheetsSyncStatus = (typeof SHEETS_SYNC_STATUSES)[number];

export interface SourceMetadata {
  channelHandle: string;
  campaign: string;
  inboundSnippet: string;
  callDurationSeconds?: number;
  capturedAt: string;
  sheetRowNumber?: number;
}

export interface Lead {
  id: string;
  name: string;
  company: string;
  role: string;
  phone: string;
  email: string;
  source: LeadSource;
  status: LeadStatus;
  nextFollowUp: string | null;
  sheetSynced: boolean;
  sheetsSyncStatus: SheetsSyncStatus;
  lastSyncedAt: string | null;
  notes: string;
  sourceMetadata: SourceMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface SheetsSyncSettings {
  sheetsWebhookUrl: string;
  autoSyncNewLeads: boolean;
  demoSyncMode: boolean;
  updatedAt: string | null;
}

export interface LeadPatchPayload {
  name?: string;
  company?: string;
  role?: string;
  phone?: string;
  email?: string;
  source?: LeadSource;
  status?: LeadStatus;
  nextFollowUp?: string | null;
  notes?: string;
  sheetsSyncStatus?: SheetsSyncStatus;
}

export interface LeadCreatePayload {
  name: string;
  company?: string;
  role?: string;
  phone: string;
  email: string;
  source: LeadSource;
  status?: LeadStatus;
  nextFollowUp?: string | null;
  notes?: string;
  campaign?: string;
  inboundSnippet?: string;
}

export type FollowUpUrgency =
  | 'overdue'
  | 'due_today'
  | 'upcoming'
  | 'closed'
  | 'unscheduled';

export interface DashboardMetrics {
  totalLeads: number;
  activePipelineCount: number;
  overdueCount: number;
  dueTodayCount: number;
  urgentFollowUpsCount: number;
  syncedCount: number;
  pendingSyncCount: number;
  wonCount: number;
  conversionRate: number;
}
