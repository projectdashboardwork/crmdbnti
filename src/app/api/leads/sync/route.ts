import { NextResponse } from 'next/server';
import { syncPendingOrSelectedLeads } from '@/lib/lead-sync-service';

export async function POST(request: Request) {
  try {
    let ids: string[] | undefined;
    const contentType = request.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const body = (await request.json().catch(() => ({}))) as {
        ids?: unknown;
      };
      if (Array.isArray(body.ids)) {
        ids = body.ids.filter((item): item is string => typeof item === 'string');
      }
    }

    const result = await syncPendingOrSelectedLeads(ids);

    if (result.mode === 'unconfigured') {
      return NextResponse.json(
        {
          ...result,
          code: 'SYNC_NOT_CONFIGURED',
        },
        { status: 400 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to sync leads to Google Sheets:', error);
    return NextResponse.json(
      { error: 'Unable to sync leads.' },
      { status: 500 }
    );
  }
}
