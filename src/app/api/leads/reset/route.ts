import { NextResponse } from 'next/server';
import { resetLeadsToSeed } from '@/lib/db';

export async function POST() {
  try {
    const leads = await resetLeadsToSeed();
    return NextResponse.json({
      leads,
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
