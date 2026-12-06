import type { Lead } from '@/types/lead';

export interface SheetsWebhookLeadRowPayload {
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

export function buildSheetsRowPayload(lead: Lead): SheetsWebhookLeadRowPayload {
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

export async function postToSheetsWebhook(
  webhookUrl: string,
  payload: Record<string, unknown>,
  timeoutMs = 8000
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
    if (contentType.includes('application/json')) {
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (data && data.ok === false) {
        return {
          ok: false,
          error: data.error || 'Apps Script returned ok: false',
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
        error instanceof Error ? error.message : 'Network error reaching Sheets webhook',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function pushLeadToSheetsWebhook(
  lead: Lead,
  webhookUrl: string
): Promise<{ ok: boolean; error?: string }> {
  const payload = buildSheetsRowPayload(lead);
  return postToSheetsWebhook(webhookUrl, payload as unknown as Record<string, unknown>);
}

export async function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
