import { NextResponse } from 'next/server';
import { createLead, isValidLeadSource } from '@/lib/db';
import { autoSyncCreatedLead } from '@/lib/lead-sync-service';

interface WebhookLeadPayload {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  source?: unknown;
  message?: unknown;
  followUpDate?: unknown;
  company?: unknown;
  role?: unknown;
}

const DEFAULT_FOLLOW_UP_MS = 24 * 60 * 60 * 1000;

export async function GET() {
  return NextResponse.json({
    endpoint: '/api/webhooks/lead',
    method: 'POST',
    requiredFields: ['name', 'phone', 'email', 'source', 'message'],
    allowedSources: ['WhatsApp', 'LinkedIn', 'Phone Call'],
    optionalFields: ['followUpDate', 'company', 'role'],
    defaults: {
      status: 'New',
      followUpDate: '24 hours from receipt when omitted',
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | WebhookLeadPayload
      | null;

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid JSON payload.' },
        { status: 400 }
      );
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';

    if (!name || !phone || !email) {
      return NextResponse.json(
        { error: 'Fields name, phone, and email are required.' },
        { status: 400 }
      );
    }

    if (!isValidLeadSource(body.source)) {
      return NextResponse.json(
        {
          error:
            'Field source must be one of "WhatsApp", "LinkedIn", or "Phone Call".',
        },
        { status: 400 }
      );
    }

    if (body.message !== undefined && typeof body.message !== 'string') {
      return NextResponse.json(
        { error: 'Field message must be a string.' },
        { status: 400 }
      );
    }

    const message = typeof body.message === 'string' ? body.message.trim() : '';

    let nextFollowUp: string;
    if (
      body.followUpDate === undefined ||
      body.followUpDate === null ||
      (typeof body.followUpDate === 'string' && body.followUpDate.trim() === '')
    ) {
      nextFollowUp = new Date(Date.now() + DEFAULT_FOLLOW_UP_MS).toISOString();
    } else if (typeof body.followUpDate === 'string') {
      const parsed = new Date(body.followUpDate);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: 'Invalid followUpDate timestamp.' },
          { status: 400 }
        );
      }
      nextFollowUp = parsed.toISOString();
    } else {
      return NextResponse.json(
        { error: 'Invalid followUpDate value.' },
        { status: 400 }
      );
    }

    const created = await createLead({
      name,
      company: typeof body.company === 'string' ? body.company : undefined,
      role: typeof body.role === 'string' ? body.role : undefined,
      phone,
      email,
      source: body.source,
      status: 'New',
      nextFollowUp,
      notes: message,
      campaign: `Webhook · ${body.source}`,
      inboundSnippet: message || `Captured via ${body.source} webhook.`,
    });

    const deferDemoSync =
      request.headers.get('x-crm-defer-demo-sync') === '1';
    const syncResult = await autoSyncCreatedLead(created, { deferDemoSync });

    return NextResponse.json(
      {
        lead: syncResult.lead,
        syncOutcome: syncResult.outcome,
        syncError: syncResult.error,
        message: `New ${body.source} lead captured!`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Webhook lead capture failed:', error);
    return NextResponse.json(
      { error: 'Unable to process webhook payload.' },
      { status: 500 }
    );
  }
}
