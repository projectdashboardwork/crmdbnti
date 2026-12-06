import { NextResponse } from 'next/server';
import { deleteLeadsBulk } from '@/lib/db';
import { syncLeadBulkDelete } from '@/lib/sheetsSync';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      ids?: unknown;
    } | null;

    if (!body || !Array.isArray(body.ids)) {
      return NextResponse.json(
        { error: 'Request body must include an array of lead ids.' },
        { status: 400 }
      );
    }

    const ids = body.ids
      .filter((item): item is string => typeof item === 'string')
      .map((id) => id.trim())
      .filter(Boolean);

    if (ids.length === 0) {
      return NextResponse.json(
        { error: 'At least one valid lead id is required.' },
        { status: 400 }
      );
    }

    const result = await deleteLeadsBulk(ids);
    const sheetSync =
      result.deletedCount > 0 ? await syncLeadBulkDelete(ids) : { ok: true };

    return NextResponse.json({
      ok: true,
      deletedCount: result.deletedCount,
      leads: result.leads,
      sheetSynced: sheetSync.ok,
      sheetSyncError: sheetSync.error,
    });
  } catch (error) {
    console.error('Failed to bulk delete leads:', error);
    return NextResponse.json(
      { error: 'Unable to delete selected leads.' },
      { status: 500 }
    );
  }
}
