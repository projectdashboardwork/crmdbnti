import { NextResponse } from 'next/server';
import {
  deleteLead,
  isValidLeadSource,
  isValidLeadStatus,
  isValidSheetsSyncStatus,
  updateLead,
} from '@/lib/db';
import { syncLeadDelete, syncLeadUpsert } from '@/lib/sheetsSync';
import type { LeadPatchPayload } from '@/types/lead';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;
    const patch: LeadPatchPayload = {};

    if ('name' in body) {
      if (typeof body.name !== 'string' || !body.name.trim()) {
        return NextResponse.json(
          { error: 'Lead name cannot be empty.' },
          { status: 400 }
        );
      }
      patch.name = body.name;
    }

    if ('company' in body) {
      if (typeof body.company !== 'string' || !body.company.trim()) {
        return NextResponse.json(
          { error: 'Company cannot be empty.' },
          { status: 400 }
        );
      }
      patch.company = body.company;
    }

    if ('role' in body) {
      if (typeof body.role !== 'string') {
        return NextResponse.json({ error: 'Invalid role.' }, { status: 400 });
      }
      patch.role = body.role;
    }

    if ('phone' in body) {
      if (typeof body.phone !== 'string' || !body.phone.trim()) {
        return NextResponse.json(
          { error: 'Phone cannot be empty.' },
          { status: 400 }
        );
      }
      patch.phone = body.phone;
    }

    if ('email' in body) {
      if (typeof body.email !== 'string' || !body.email.trim()) {
        return NextResponse.json(
          { error: 'Email cannot be empty.' },
          { status: 400 }
        );
      }
      patch.email = body.email;
    }

    if ('source' in body) {
      if (!isValidLeadSource(body.source)) {
        return NextResponse.json(
          { error: 'Invalid lead source.' },
          { status: 400 }
        );
      }
      patch.source = body.source;
    }

    if ('status' in body) {
      if (!isValidLeadStatus(body.status)) {
        return NextResponse.json(
          { error: 'Invalid lead status.' },
          { status: 400 }
        );
      }
      patch.status = body.status;
    }

    if ('nextFollowUp' in body) {
      if (body.nextFollowUp === null || body.nextFollowUp === '') {
        patch.nextFollowUp = null;
      } else if (typeof body.nextFollowUp === 'string') {
        const parsed = new Date(body.nextFollowUp);
        if (Number.isNaN(parsed.getTime())) {
          return NextResponse.json(
            { error: 'Invalid nextFollowUp timestamp.' },
            { status: 400 }
          );
        }
        patch.nextFollowUp = parsed.toISOString();
      } else {
        return NextResponse.json(
          { error: 'Invalid nextFollowUp value.' },
          { status: 400 }
        );
      }
    }

    if ('notes' in body) {
      if (typeof body.notes !== 'string') {
        return NextResponse.json(
          { error: 'Notes must be a string.' },
          { status: 400 }
        );
      }
      patch.notes = body.notes;
    }

    if ('sheetsSyncStatus' in body) {
      if (!isValidSheetsSyncStatus(body.sheetsSyncStatus)) {
        return NextResponse.json(
          { error: 'Invalid Google Sheets sync status.' },
          { status: 400 }
        );
      }
      patch.sheetsSyncStatus = body.sheetsSyncStatus;
    }

    const updated = await updateLead(id, patch);
    if (!updated) {
      return NextResponse.json({ error: 'Lead not found.' }, { status: 404 });
    }

    const syncResult = await syncLeadUpsert(updated, { allowDemoMode: false });

    return NextResponse.json({
      lead: syncResult.lead,
      syncOutcome: syncResult.outcome,
      syncError: syncResult.error,
    });
  } catch (error) {
    console.error('Failed to update lead:', error);
    return NextResponse.json(
      { error: 'Unable to update lead.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const removed = await deleteLead(id);
    if (!removed) {
      return NextResponse.json({ error: 'Lead not found.' }, { status: 404 });
    }

    const sheetSync = await syncLeadDelete(id);
    return NextResponse.json({
      ok: true,
      sheetSynced: sheetSync.ok,
      sheetSyncError: sheetSync.error,
    });
  } catch (error) {
    console.error('Failed to delete lead:', error);
    return NextResponse.json(
      { error: 'Unable to delete lead.' },
      { status: 500 }
    );
  }
}
