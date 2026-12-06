import { NextResponse } from 'next/server';
import { resetLeadsToSeed } from '@/lib/db';
import { syncAllLeadsToSheets } from '@/lib/sheetsSync';

export async function POST() {
  try {
    const seeded = await resetLeadsToSeed();
    const syncResult = await syncAllLeadsToSheets({
      respectAutoSync: true,
      skipDemoMode: true,
      customLeads: seeded,
    });

    return NextResponse.json({
      leads: syncResult.leads,
      sheetSyncMode: syncResult.mode,
      sheetSyncError: syncResult.error,
      message: 'Demo data reset to 10 sample leads.',
    });
  } catch (error) {
    console.error('Failed to reset demo data:', error);
    return NextResponse.json(
      { error: 'Unable to reset demo data.' },
      { status: 500 }
    );
  }
}
