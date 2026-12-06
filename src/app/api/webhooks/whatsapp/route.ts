import { NextResponse } from 'next/server';
import { createLead } from '@/lib/db';
import { autoSyncCreatedLead } from '@/lib/lead-sync-service';

const DEFAULT_FOLLOW_UP_MS = 24 * 60 * 60 * 1000;

interface MetaWhatsAppMessage {
  from?: string;
  id?: string;
  timestamp?: string;
  type?: string;
  text?: { body?: string };
  button?: { text?: string };
  interactive?: {
    button_reply?: { title?: string };
    list_reply?: { title?: string };
  };
  image?: { caption?: string };
  document?: { caption?: string };
}

interface MetaWhatsAppContact {
  profile?: { name?: string };
  wa_id?: string;
}

interface MetaWhatsAppValue {
  messaging_product?: string;
  metadata?: {
    display_phone_number?: string;
    phone_number_id?: string;
  };
  contacts?: MetaWhatsAppContact[];
  messages?: MetaWhatsAppMessage[];
  statuses?: unknown[];
}

interface MetaWhatsAppPayload {
  object?: string;
  entry?: Array<{
    id?: string;
    changes?: Array<{
      field?: string;
      value?: MetaWhatsAppValue;
    }>;
  }>;
}

function extractMessageText(message: MetaWhatsAppMessage): string {
  const candidates = [
    message.text?.body,
    message.button?.text,
    message.interactive?.button_reply?.title,
    message.interactive?.list_reply?.title,
    message.image?.caption,
    message.document?.caption,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }

  return `[${message.type || 'WhatsApp'} message received]`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode');
  const verifyToken = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || 'crm_demo_token';

  if (mode === 'subscribe' && verifyToken === expectedToken && challenge !== null) {
    return new Response(challenge, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }

  return new Response('Forbidden', {
    status: 403,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => null)) as
      | MetaWhatsAppPayload
      | null;

    if (!payload || typeof payload !== 'object') {
      return NextResponse.json(
        { error: 'Invalid JSON payload.' },
        { status: 400 }
      );
    }

    const changeValue = payload.entry?.[0]?.changes?.[0]?.value;
    const message = changeValue?.messages?.[0];

    // Acknowledge delivery/read status updates or empty non-message notifications with 200
    if (!message || !message.from) {
      return NextResponse.json({ ok: true, ignored: true }, { status: 200 });
    }

    const phone = message.from.trim();
    const contactName =
      changeValue?.contacts?.[0]?.profile?.name?.trim() || 'WhatsApp Lead';
    const messageText = extractMessageText(message);
    const displayLine = changeValue?.metadata?.display_phone_number?.trim();

    const followUpDate = new Date(
      Date.now() + DEFAULT_FOLLOW_UP_MS
    ).toISOString();

    const created = await createLead({
      name: contactName,
      company: displayLine ? `WhatsApp · ${displayLine}` : 'WhatsApp Inbound',
      phone,
      email: '',
      source: 'WhatsApp',
      status: 'New',
      nextFollowUp: followUpDate,
      notes: messageText,
      campaign: 'WhatsApp Cloud API Webhook',
      inboundSnippet: messageText,
    });

    const syncResult = await autoSyncCreatedLead(created);

    return NextResponse.json(
      {
        ok: true,
        lead: syncResult.lead,
        syncOutcome: syncResult.outcome,
        syncError: syncResult.error,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('WhatsApp Cloud API webhook failed:', error);
    return NextResponse.json(
      { error: 'Unable to process WhatsApp webhook payload.' },
      { status: 500 }
    );
  }
}
