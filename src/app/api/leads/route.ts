import { NextResponse } from 'next/server';
import {
  createLead,
  getLeads,
  isValidLeadSource,
  isValidLeadStatus,
} from '@/lib/db';
import { autoSyncCreatedLead } from '@/lib/lead-sync-service';
import { getDashboardMetrics } from '@/lib/lead-utils';
import type { LeadCreatePayload } from '@/types/lead';

export async function GET() {
  try {
    const leads = await getLeads();
    const metrics = getDashboardMetrics(leads);
    return NextResponse.json({ leads, metrics });
  } catch (error) {
    console.error('Failed to read leads:', error);
    return NextResponse.json(
      { error: 'Unable to load leads from local database.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<LeadCreatePayload>;

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const company = typeof body.company === 'string' ? body.company.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';

    if (!name || !company || !phone || !email) {
      return NextResponse.json(
        { error: 'Name, company, phone, and email are required.' },
        { status: 400 }
      );
    }

    if (!isValidLeadSource(body.source)) {
      return NextResponse.json(
        { error: 'Invalid lead source.' },
        { status: 400 }
      );
    }

    if (body.status !== undefined && !isValidLeadStatus(body.status)) {
      return NextResponse.json(
        { error: 'Invalid lead status.' },
        { status: 400 }
      );
    }

    let nextFollowUp: string | null = null;
    if (body.nextFollowUp !== undefined && body.nextFollowUp !== null) {
      const parsed = new Date(body.nextFollowUp);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: 'Invalid follow-up date.' },
          { status: 400 }
        );
      }
      nextFollowUp = parsed.toISOString();
    }

    const created = await createLead({
      name,
      company,
      role: typeof body.role === 'string' ? body.role : undefined,
      phone,
      email,
      source: body.source,
      status: body.status,
      nextFollowUp,
      notes: typeof body.notes === 'string' ? body.notes : '',
    });

    const deferDemoSync =
      request.headers.get('x-crm-defer-demo-sync') === '1';
    const syncResult = await autoSyncCreatedLead(created, { deferDemoSync });

    return NextResponse.json(
      {
        lead: syncResult.lead,
        syncOutcome: syncResult.outcome,
        syncError: syncResult.error,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Failed to create lead:', error);
    return NextResponse.json(
      { error: 'Unable to create lead.' },
      { status: 500 }
    );
  }
}
