import { NextResponse } from 'next/server';
import {
  getSheetsSettings,
  isValidHttpUrl,
  updateSheetsSettings,
} from '@/lib/settings';
import { delayMs, postToSheetsWebhook } from '@/lib/sheets-sync';

export async function GET() {
  try {
    const settings = await getSheetsSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Failed to load Google Sheets settings:', error);
    return NextResponse.json(
      { error: 'Unable to load Google Sheets sync settings.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      sheetsWebhookUrl?: unknown;
      autoSyncNewLeads?: unknown;
      demoSyncMode?: unknown;
    } | null;

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid settings payload.' },
        { status: 400 }
      );
    }

    let sheetsWebhookUrl: string | undefined;
    if (body.sheetsWebhookUrl !== undefined) {
      if (typeof body.sheetsWebhookUrl !== 'string') {
        return NextResponse.json(
          { error: 'sheetsWebhookUrl must be a string.' },
          { status: 400 }
        );
      }
      const trimmed = body.sheetsWebhookUrl.trim();
      if (trimmed && !isValidHttpUrl(trimmed)) {
        return NextResponse.json(
          {
            error:
              'Please enter a valid http:// or https:// Google Apps Script Web App URL.',
          },
          { status: 400 }
        );
      }
      sheetsWebhookUrl = trimmed;
    }

    if (
      body.autoSyncNewLeads !== undefined &&
      typeof body.autoSyncNewLeads !== 'boolean'
    ) {
      return NextResponse.json(
        { error: 'autoSyncNewLeads must be a boolean.' },
        { status: 400 }
      );
    }

    if (
      body.demoSyncMode !== undefined &&
      typeof body.demoSyncMode !== 'boolean'
    ) {
      return NextResponse.json(
        { error: 'demoSyncMode must be a boolean.' },
        { status: 400 }
      );
    }

    const settings = await updateSheetsSettings({
      sheetsWebhookUrl,
      autoSyncNewLeads: body.autoSyncNewLeads,
      demoSyncMode: body.demoSyncMode,
    });

    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Failed to save Google Sheets settings:', error);
    return NextResponse.json(
      { error: 'Unable to save Google Sheets sync settings.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const saved = await getSheetsSettings();
    const body = (await request.json().catch(() => ({}))) as {
      webhookUrl?: unknown;
      demoSyncMode?: unknown;
    };

    const candidateUrl =
      typeof body.webhookUrl === 'string'
        ? body.webhookUrl.trim()
        : saved.sheetsWebhookUrl;

    const effectiveDemoMode =
      typeof body.demoSyncMode === 'boolean'
        ? body.demoSyncMode
        : saved.demoSyncMode;

    if (candidateUrl) {
      if (!isValidHttpUrl(candidateUrl)) {
        return NextResponse.json(
          {
            ok: false,
            mode: 'live',
            message:
              'Invalid URL format. Enter a valid https:// script.google.com Web App URL.',
          },
          { status: 400 }
        );
      }

      const result = await postToSheetsWebhook(candidateUrl, {
        action: 'test',
        ping: true,
        sentAt: new Date().toISOString(),
      });

      if (!result.ok) {
        return NextResponse.json({
          ok: false,
          mode: 'live',
          message:
            result.error ||
            'Connection failed. Verify the Web App deployment allows Anyone.',
        });
      }

      return NextResponse.json({
        ok: true,
        mode: 'live',
        message: 'Connected! Google Apps Script Web App responded cleanly.',
      });
    }

    if (effectiveDemoMode) {
      await delayMs(600);
      return NextResponse.json({
        ok: true,
        mode: 'demo',
        message:
          'Demo Sync Mode active — simulated 600ms Google Sheets connection succeeded.',
      });
    }

    return NextResponse.json({
      ok: false,
      mode: 'unconfigured',
      message:
        'Paste a Google Apps Script Web App URL or enable Demo Sync Mode to test.',
    });
  } catch (error) {
    console.error('Test connection failed:', error);
    return NextResponse.json(
      {
        ok: false,
        mode: 'error',
        message: 'Unexpected error while testing Sheets connection.',
      },
      { status: 500 }
    );
  }
}
