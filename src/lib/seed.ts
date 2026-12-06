import type { Lead } from '@/types/lead';

function relativeLocalIso(
  base: Date,
  dayOffset: number,
  hour: number,
  minute: number
): string {
  const date = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + dayOffset,
    hour,
    minute,
    0,
    0
  );
  return date.toISOString();
}

export function createSeedLeads(now: Date = new Date()): Lead[] {
  const yesterdayMorning = relativeLocalIso(now, -1, 10, 30);
  const twoDaysAgoAfternoon = relativeLocalIso(now, -2, 14, 15);
  const todayMorning = relativeLocalIso(now, 0, 11, 0);
  const todayEvening = relativeLocalIso(now, 0, 18, 30);
  const tomorrowMorning = relativeLocalIso(now, 1, 9, 30);
  const inTwoDays = relativeLocalIso(now, 2, 15, 0);
  const inFourDays = relativeLocalIso(now, 4, 11, 45);

  return [
    {
      id: '11111111-1111-4111-8111-111111110101',
      name: 'Priya Nair',
      company: 'Vanguard Logistics',
      role: 'VP of Operations',
      phone: '+1 (415) 890-3412',
      email: 'priya.nair@vanguardlogistics.io',
      source: 'WhatsApp',
      status: 'Follow-Up Needed',
      nextFollowUp: twoDaysAgoAfternoon,
      sheetSynced: true,
      sheetsSyncStatus: 'Synced',
      lastSyncedAt: relativeLocalIso(now, -2, 16, 0),
      notes:
        'Asked for multi-warehouse pricing for 45 dispatch seats. Needs updated annual SLA PDF before Friday review.',
      sourceMetadata: {
        channelHandle: 'WhatsApp Business · +1 415-890-3412',
        campaign: 'Q4 Ops Automation Inbound',
        inboundSnippet:
          '"Hi team, saw your routing workflow demo. Can we run 45 dispatchers on one shared Google Sheet feed?"',
        capturedAt: relativeLocalIso(now, -4, 9, 12),
        sheetRowNumber: 101,
      },
      createdAt: relativeLocalIso(now, -4, 9, 12),
      updatedAt: relativeLocalIso(now, -2, 16, 0),
    },
    {
      id: '11111111-1111-4111-8111-111111110102',
      name: 'Marcus Vance',
      company: 'Northstar Dental Group',
      role: 'Managing Partner',
      phone: '+1 (312) 644-8820',
      email: 'mvance@northstardental.com',
      source: 'Phone Call',
      status: 'Contacted',
      nextFollowUp: yesterdayMorning,
      sheetSynced: false,
      sheetsSyncStatus: 'Pending',
      lastSyncedAt: relativeLocalIso(now, -3, 12, 20),
      notes:
        'Spoke for 9 minutes about consolidating 6 clinic intake lines. Requested follow-up call with IT lead.',
      sourceMetadata: {
        channelHandle: 'Inbound Sales Line #2',
        campaign: 'Google Search · Clinic CRM',
        inboundSnippet:
          'Call summary: Looking to replace spreadsheet intake across 6 Chicago clinics with automated follow-up reminders.',
        callDurationSeconds: 542,
        capturedAt: relativeLocalIso(now, -3, 11, 40),
        sheetRowNumber: 102,
      },
      createdAt: relativeLocalIso(now, -3, 11, 40),
      updatedAt: relativeLocalIso(now, -1, 17, 5),
    },
    {
      id: '11111111-1111-4111-8111-111111110103',
      name: 'Elena Rostova',
      company: 'Kestrel FinTech',
      role: 'Head of Revenue Ops',
      phone: '+1 (646) 712-9045',
      email: 'elena@kestrelfintech.com',
      source: 'LinkedIn',
      status: 'Qualified',
      nextFollowUp: todayMorning,
      sheetSynced: true,
      sheetsSyncStatus: 'Synced',
      lastSyncedAt: relativeLocalIso(now, -1, 18, 10),
      notes:
        'Security questionnaire cleared. Ready for live sandbox walkthrough today with two RevOps analysts.',
      sourceMetadata: {
        channelHandle: 'linkedin.com/in/elena-rostova-revops',
        campaign: 'LinkedIn Executive Outbound',
        inboundSnippet:
          '"Thanks for sending the architecture brief—let us schedule a 20-minute sandbox walkthrough today."',
        capturedAt: relativeLocalIso(now, -5, 13, 25),
        sheetRowNumber: 103,
      },
      createdAt: relativeLocalIso(now, -5, 13, 25),
      updatedAt: relativeLocalIso(now, -1, 18, 10),
    },
    {
      id: '11111111-1111-4111-8111-111111110104',
      name: 'Devon Brooks',
      company: 'Apex Fleet Solutions',
      role: 'Director of Sales',
      phone: '+1 (512) 409-2271',
      email: 'dbrooks@apexfleet.co',
      source: 'WhatsApp',
      status: 'New',
      nextFollowUp: todayEvening,
      sheetSynced: false,
      sheetsSyncStatus: 'Pending',
      lastSyncedAt: null,
      notes:
        'Submitted WhatsApp inquiry from pricing page. Needs 15-minute discovery call and custom onboarding quote.',
      sourceMetadata: {
        channelHandle: 'WhatsApp Business · +1 512-409-2271',
        campaign: 'Website Pricing Widget',
        inboundSnippet:
          '"Can your team migrate 2,400 legacy broker contacts into this pipeline by next Monday?"',
        capturedAt: relativeLocalIso(now, 0, 8, 45),
      },
      createdAt: relativeLocalIso(now, 0, 8, 45),
      updatedAt: relativeLocalIso(now, 0, 8, 45),
    },
    {
      id: '11111111-1111-4111-8111-111111110105',
      name: 'Hannah Miller',
      company: 'Cascade Timber Supply',
      role: 'Commercial Lead',
      phone: '+1 (206) 531-7719',
      email: 'hannah@cascadetimber.com',
      source: 'LinkedIn',
      status: 'Contacted',
      nextFollowUp: tomorrowMorning,
      sheetSynced: true,
      sheetsSyncStatus: 'Synced',
      lastSyncedAt: relativeLocalIso(now, -1, 14, 5),
      notes:
        'Sent LinkedIn case study on Pacific Northwest distributor tracking. Follow up tomorrow morning PT.',
      sourceMetadata: {
        channelHandle: 'linkedin.com/in/hannah-miller-ops',
        campaign: 'Supply Chain Content Lead Form',
        inboundSnippet:
          '"Downloaded the B2B pipeline guide. Interested in seeing Google Sheets two-way reporting."',
        capturedAt: relativeLocalIso(now, -2, 10, 15),
        sheetRowNumber: 104,
      },
      createdAt: relativeLocalIso(now, -2, 10, 15),
      updatedAt: relativeLocalIso(now, -1, 14, 5),
    },
    {
      id: '11111111-1111-4111-8111-111111110106',
      name: 'Carlos Mendez',
      company: 'Solstice Solar Partners',
      role: 'Regional GM',
      phone: '+1 (602) 918-4403',
      email: 'cmendez@solsticesolar.com',
      source: 'Phone Call',
      status: 'Qualified',
      nextFollowUp: inTwoDays,
      sheetSynced: true,
      sheetsSyncStatus: 'Synced',
      lastSyncedAt: relativeLocalIso(now, 0, 9, 20),
      notes:
        'Confirmed budget for Q1 rollout across 3 Southwest branches. Preparing proposal deck for Thursday.',
      sourceMetadata: {
        channelHandle: 'Inbound Toll-Free · Ext 104',
        campaign: 'Referral · SunGrid Ops',
        inboundSnippet:
          'Call summary: Wants strict SLA alerts for overdue commercial installer callbacks.',
        callDurationSeconds: 715,
        capturedAt: relativeLocalIso(now, -3, 15, 50),
        sheetRowNumber: 105,
      },
      createdAt: relativeLocalIso(now, -3, 15, 50),
      updatedAt: relativeLocalIso(now, 0, 9, 20),
    },
    {
      id: '11111111-1111-4111-8111-111111110107',
      name: 'Aisha Al-Mansoor',
      company: 'Meridian Freight Tech',
      role: 'Co-Founder',
      phone: '+1 (917) 334-6182',
      email: 'aisha@meridianfreight.ai',
      source: 'WhatsApp',
      status: 'New',
      nextFollowUp: inFourDays,
      sheetSynced: false,
      sheetsSyncStatus: 'Pending',
      lastSyncedAt: null,
      notes:
        'Early-stage founder requesting sandbox access after founder community recommendation.',
      sourceMetadata: {
        channelHandle: 'WhatsApp Business · +1 917-334-6182',
        campaign: 'Partner Referral · Seed Founders',
        inboundSnippet:
          '"Hey! Looking for a lightweight CRM for our 4-person outbound team without heavy setup."',
        capturedAt: relativeLocalIso(now, 0, 10, 5),
      },
      createdAt: relativeLocalIso(now, 0, 10, 5),
      updatedAt: relativeLocalIso(now, 0, 10, 5),
    },
    {
      id: '11111111-1111-4111-8111-111111110108',
      name: 'Liam O’Connor',
      company: 'Harborview Medical Supply',
      role: 'Procurement Director',
      phone: '+1 (617) 842-1934',
      email: 'loconnor@harborviewmed.com',
      source: 'LinkedIn',
      status: 'Won',
      nextFollowUp: null,
      sheetSynced: true,
      sheetsSyncStatus: 'Synced',
      lastSyncedAt: relativeLocalIso(now, -1, 16, 45),
      notes:
        'Signed annual 18-seat Pro plan. Onboarding kickoff scheduled with Customer Success.',
      sourceMetadata: {
        channelHandle: 'linkedin.com/in/liam-oconnor-med',
        campaign: 'LinkedIn Sponsored InMail',
        inboundSnippet:
          '"Approved by finance—please send the counter-signed order form and kickoff invite."',
        capturedAt: relativeLocalIso(now, -11, 11, 20),
        sheetRowNumber: 106,
      },
      createdAt: relativeLocalIso(now, -11, 11, 20),
      updatedAt: relativeLocalIso(now, -1, 16, 45),
    },
    {
      id: '11111111-1111-4111-8111-111111110109',
      name: 'Sophia Chen',
      company: 'Clearwater Biotech',
      role: 'Head of Partnerships',
      phone: '+1 (858) 773-5019',
      email: 'schen@clearwaterbio.com',
      source: 'Phone Call',
      status: 'Won',
      nextFollowUp: null,
      sheetSynced: true,
      sheetsSyncStatus: 'Synced',
      lastSyncedAt: relativeLocalIso(now, -2, 11, 30),
      notes:
        'Closed 12-seat annual contract after 14-day pilot. Synced automatically to Finance & RevOps sheet.',
      sourceMetadata: {
        channelHandle: 'Direct Inbound · +1 858-773-5019',
        campaign: 'Organic Search · B2B CRM',
        inboundSnippet:
          'Call summary: Pilot team loved the zero-friction follow-up alerts and Sheets export.',
        callDurationSeconds: 488,
        capturedAt: relativeLocalIso(now, -14, 14, 0),
        sheetRowNumber: 107,
      },
      createdAt: relativeLocalIso(now, -14, 14, 0),
      updatedAt: relativeLocalIso(now, -2, 11, 30),
    },
    {
      id: '11111111-1111-4111-8111-111111110110',
      name: 'Tariq Mahmood',
      company: 'CedarBuild Contractors',
      role: 'Operations Manager',
      phone: '+1 (469) 225-6807',
      email: 'tariq@cedarbuild.co',
      source: 'WhatsApp',
      status: 'Lost',
      nextFollowUp: null,
      sheetSynced: true,
      sheetsSyncStatus: 'Synced',
      lastSyncedAt: relativeLocalIso(now, -3, 17, 40),
      notes:
        'Chose legacy ERP add-on bundled with accounting software. Revisit in Q3 next year.',
      sourceMetadata: {
        channelHandle: 'WhatsApp Business · +1 469-225-6807',
        campaign: 'Trade Show QR Scan',
        inboundSnippet:
          '"Thanks for the follow-up—our board decided to stay on our existing ERP module this year."',
        capturedAt: relativeLocalIso(now, -9, 10, 30),
        sheetRowNumber: 108,
      },
      createdAt: relativeLocalIso(now, -9, 10, 30),
      updatedAt: relativeLocalIso(now, -3, 17, 40),
    },
  ];
}
