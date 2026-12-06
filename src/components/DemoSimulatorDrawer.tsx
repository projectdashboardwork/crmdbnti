'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  BriefcaseBusiness,
  Check,
  Code2,
  Copy,
  MessageCircle,
  Phone,
  Radio,
  Sparkles,
  X,
} from 'lucide-react';
import { formatTimestamp } from '@/lib/lead-utils';
import type { Lead, LeadSource } from '@/types/lead';

interface DemoSimulatorDrawerProps {
  open: boolean;
  onClose: () => void;
  onLeadCaptured: (
    lead: Lead,
    toastMessage: string,
    syncOutcome?: string,
    syncError?: string
  ) => void;
  onCaptureError: (message: string) => void;
}

type SimulatorTab = 'simulator' | 'setup';

interface SimulatedPreset {
  name: string;
  phone: string;
  email: string;
  message: string;
}

const PRESETS_BY_SOURCE: Record<LeadSource, SimulatedPreset[]> = {
  WhatsApp: [
    {
      name: 'Nadia Al-Khoury',
      phone: '+1 (415) 782-9140',
      email: 'nadia@veloceops.io',
      message:
        'Hi! Saw your instant CRM demo—can we route WhatsApp Business leads directly into our sales sheet?',
    },
    {
      name: 'Rohan Kulkarni',
      phone: '+1 (650) 419-3308',
      email: 'rohan@gridlinefreight.com',
      message:
        'Looking for a 15-seat team workspace with overdue callback alerts for our dispatch reps.',
    },
    {
      name: 'Camila Morales',
      phone: '+1 (305) 904-6621',
      email: 'camila@solarisclinic.co',
      message:
        'Can we trigger automated follow-up reminders 24 hours after each patient inquiry on WhatsApp?',
    },
    {
      name: 'Ethan Gallagher',
      phone: '+1 (404) 618-2745',
      email: 'ethan@summitindustrial.io',
      message:
        'Need pricing for 30 reps and two-way Google Sheets sync starting next week.',
    },
  ],
  LinkedIn: [
    {
      name: 'Claire Dubois',
      phone: '+1 (646) 502-8814',
      email: 'claire.dubois@veritascloud.io',
      message:
        'Replied to your LinkedIn outbound note—interested in a 20-minute walkthrough for our SDR team.',
    },
    {
      name: 'Kenji Takahashi',
      phone: '+1 (206) 841-1903',
      email: 'kenji@kurologistics.com',
      message:
        'Downloaded your RevOps pipeline checklist on LinkedIn. Can we connect our inbound lead gen forms?',
    },
    {
      name: 'Hannah Okafor',
      phone: '+1 (312) 774-5290',
      email: 'hannah@bridgepointhealth.org',
      message:
        'Saw your post on B2B follow-up hygiene—would love to evaluate this for 12 account managers.',
    },
    {
      name: 'Lucas Meyer',
      phone: '+1 (617) 390-4472',
      email: 'lmeyer@nordicpay.co',
      message:
        'Interested in replacing our manual LinkedIn DM tracker with automated CRM capture.',
    },
  ],
  'Phone Call': [
    {
      name: 'Victor Alvarez',
      phone: '+1 (512) 893-4105',
      email: 'valvarez@lonestarmfg.com',
      message:
        'Inbound call (6m 18s): Wants consolidated lead tracking for 3 regional sales offices.',
    },
    {
      name: 'Rachel Simmons',
      phone: '+1 (720) 631-8492',
      email: 'rsimmons@peakbuild.co',
      message:
        'Inbound call (4m 42s): Requested annual contract quote and Google Sheets export walkthrough.',
    },
    {
      name: 'Omar Farooq',
      phone: '+1 (469) 552-7184',
      email: 'omar@crescentenergy.io',
      message:
        'Inbound call (8m 05s): Looking for fast webhook intake from RingCentral call logs.',
    },
    {
      name: 'Tessa Lindholm',
      phone: '+1 (415) 924-6038',
      email: 'tessa@harborscale.com',
      message:
        'Inbound call (5m 12s): Needs immediate demo for 18 BDRs handling outbound phone callbacks.',
    },
  ],
};

function subscribeNoop() {
  return () => {};
}

function getOriginSnapshot(): string {
  return window.location.origin;
}

function getServerOriginSnapshot(): string {
  return 'http://localhost:3000';
}

export function DemoSimulatorDrawer({
  open,
  onClose,
  onLeadCaptured,
  onCaptureError,
}: DemoSimulatorDrawerProps) {
  const popoverRef = useRef<HTMLDialogElement>(null);
  const lastIndexBySourceRef = useRef<Record<LeadSource, number>>({
    WhatsApp: -1,
    LinkedIn: -1,
    'Phone Call': -1,
  });

  const [activeTab, setActiveTab] = useState<SimulatorTab>('simulator');
  const [simulatingSource, setSimulatingSource] =
    useState<LeadSource | null>(null);
  const [lastCapturedLead, setLastCapturedLead] = useState<Lead | null>(null);
  const [copiedKey, setCopiedKey] = useState<'url' | 'json' | 'curl' | null>(
    null
  );

  const origin = useSyncExternalStore(
    subscribeNoop,
    getOriginSnapshot,
    getServerOriginSnapshot
  );

  const webhookUrl = `${origin}/api/webhooks/lead`;

  const sampleJson = JSON.stringify(
    {
      name: 'Jordan Rivera',
      phone: '+1 (415) 890-4421',
      email: 'jordan@acmeops.io',
      source: 'WhatsApp',
      message: 'Interested in the 25-seat annual CRM plan with Sheets sync.',
    },
    null,
    2
  );

  const sampleCurl = `curl -X POST "${webhookUrl}" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify({
    name: 'Jordan Rivera',
    phone: '+1 (415) 890-4421',
    email: 'jordan@acmeops.io',
    source: 'WhatsApp',
    message: 'Interested in the 25-seat annual CRM plan with Sheets sync.',
  })}'`;

  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    const supportsPopover = typeof el.showPopover === 'function';
    if (open) {
      if (supportsPopover && !el.matches(':popover-open')) {
        el.showPopover();
      } else if (!supportsPopover && !el.open) {
        el.show();
      }
    } else {
      if (supportsPopover && el.matches(':popover-open')) {
        el.hidePopover();
      } else if (!supportsPopover && el.open) {
        el.close();
      }
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  function pickPreset(source: LeadSource): SimulatedPreset {
    const pool = PRESETS_BY_SOURCE[source];
    const lastIdx = lastIndexBySourceRef.current[source];
    let nextIdx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && nextIdx === lastIdx) {
      nextIdx = (lastIdx + 1) % pool.length;
    }
    lastIndexBySourceRef.current[source] = nextIdx;
    return pool[nextIdx];
  }

  async function handleSimulate(source: LeadSource) {
    if (simulatingSource) return;
    setSimulatingSource(source);
    const preset = pickPreset(source);

    try {
      const response = await fetch('/api/webhooks/lead', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-crm-defer-demo-sync': '1',
        },
        body: JSON.stringify({
          name: preset.name,
          phone: preset.phone,
          email: preset.email,
          source,
          message: preset.message,
        }),
      });

      if (!response.ok) {
        onCaptureError(`Failed to capture simulated ${source} lead.`);
        return;
      }

      const data = (await response.json()) as {
        lead: Lead;
        syncOutcome?: string;
        syncError?: string;
        message?: string;
      };
      setLastCapturedLead(data.lead);
      onLeadCaptured(
        data.lead,
        `New ${source} lead captured!`,
        data.syncOutcome,
        data.syncError
      );
    } catch {
      onCaptureError(`Network error simulating ${source} webhook.`);
    } finally {
      setSimulatingSource(null);
    }
  }

  async function handleCopy(key: 'url' | 'json' | 'curl', value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveTab((prev) => (prev === 'simulator' ? 'setup' : 'simulator'));
    }
  }

  return (
    <dialog
      ref={popoverRef}
      id="demo-simulator-drawer"
      popover="manual"
      aria-labelledby="simulator-drawer-title"
      className="simulator-drawer text-slate-900"
    >
      <div className="flex max-h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700">
              <Radio className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="simulator-drawer-title"
                className="text-base font-semibold text-slate-900"
              >
                Live Demo Simulator
              </h2>
              <p className="text-xs text-slate-600">
                Test real webhook intake or grab client integration snippets.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close demo simulator"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Accessible Tabs */}
        <div
          role="tablist"
          aria-label="Demo simulator views"
          className="flex border-b border-slate-200 bg-slate-50/70 px-3"
        >
          <button
            type="button"
            id="tab-simulator"
            role="tab"
            aria-selected={activeTab === 'simulator'}
            tabIndex={activeTab === 'simulator' ? 0 : -1}
            onClick={() => setActiveTab('simulator')}
            onKeyDown={handleTabKeyDown}
            className={`simulator-tab inline-flex min-h-10 cursor-pointer items-center gap-1.5 px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 ${
              activeTab === 'simulator'
                ? 'text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Simulator</span>
          </button>

          <button
            type="button"
            id="tab-webhook-setup"
            role="tab"
            aria-selected={activeTab === 'setup'}
            tabIndex={activeTab === 'setup' ? 0 : -1}
            onClick={() => setActiveTab('setup')}
            onKeyDown={handleTabKeyDown}
            className={`simulator-tab inline-flex min-h-10 cursor-pointer items-center gap-1.5 px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 ${
              activeTab === 'setup'
                ? 'text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Webhook Setup</span>
          </button>
        </div>

        {/* Scrollable Panels */}
        <div className="flex-1 overflow-y-auto">
          <div
            role="tabpanel"
            aria-labelledby="tab-simulator"
            hidden={activeTab !== 'simulator'}
          >
            <div className="space-y-4 p-5">
              <p className="text-xs leading-relaxed text-slate-600">
                Each trigger posts a live JSON payload to{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-800">
                  /api/webhooks/lead
                </code>
                , assigns status <span className="font-semibold">New</span>, and
                schedules a 24-hour follow-up automatically.
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={simulatingSource !== null}
                  onClick={() => void handleSimulate('WhatsApp')}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-left text-sm font-semibold text-emerald-950 transition-colors hover:bg-emerald-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
                >
                  <span className="flex items-center gap-2.5">
                    <MessageCircle
                      className="h-4 w-4 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>Simulate WhatsApp Lead</span>
                  </span>
                  <span className="text-xs font-medium text-emerald-700">
                    {simulatingSource === 'WhatsApp' ? 'Sending...' : 'POST'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={simulatingSource !== null}
                  onClick={() => void handleSimulate('LinkedIn')}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 text-left text-sm font-semibold text-sky-950 transition-colors hover:bg-sky-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
                >
                  <span className="flex items-center gap-2.5">
                    <BriefcaseBusiness
                      className="h-4 w-4 text-sky-700"
                      aria-hidden="true"
                    />
                    <span>Simulate LinkedIn Lead</span>
                  </span>
                  <span className="text-xs font-medium text-sky-700">
                    {simulatingSource === 'LinkedIn' ? 'Sending...' : 'POST'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={simulatingSource !== null}
                  onClick={() => void handleSimulate('Phone Call')}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-left text-sm font-semibold text-indigo-950 transition-colors hover:bg-indigo-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
                >
                  <span className="flex items-center gap-2.5">
                    <Phone
                      className="h-4 w-4 text-indigo-700"
                      aria-hidden="true"
                    />
                    <span>Simulate Phone Call Lead</span>
                  </span>
                  <span className="text-xs font-medium text-indigo-700">
                    {simulatingSource === 'Phone Call' ? 'Sending...' : 'POST'}
                  </span>
                </button>
              </div>

              {lastCapturedLead ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                      Last HTTP 201 Response
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      Status: {lastCapturedLead.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900">
                    {lastCapturedLead.name}
                  </p>
                  <p className="text-xs text-slate-600">
                    {lastCapturedLead.source} · Follow-up{' '}
                    <span className="font-medium tabular-nums">
                      {formatTimestamp(lastCapturedLead.nextFollowUp)}
                    </span>
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          <div
            role="tabpanel"
            aria-labelledby="tab-webhook-setup"
            hidden={activeTab !== 'setup'}
          >
            <div className="space-y-4 p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Webhook Endpoint URL
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy('url', webhookUrl)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    {copiedKey === 'url' ? (
                      <>
                        <Check
                          className="h-3 w-3 text-emerald-600"
                          aria-hidden="true"
                        />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    POST
                  </span>
                  <code className="truncate text-xs text-slate-800">
                    {webhookUrl}
                  </code>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Sample JSON Payload
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy('json', sampleJson)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    {copiedKey === 'json' ? (
                      <>
                        <Check
                          className="h-3 w-3 text-emerald-600"
                          aria-hidden="true"
                        />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-1.5 overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 p-3 text-[11px] leading-relaxed text-slate-100">
                  <code>{sampleJson}</code>
                </pre>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Sample cURL (Zapier / Make / Cloud API)
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy('curl', sampleCurl)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    {copiedKey === 'curl' ? (
                      <>
                        <Check
                          className="h-3 w-3 text-emerald-600"
                          aria-hidden="true"
                        />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copy cURL</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-1.5 overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 p-3 text-[11px] leading-relaxed text-slate-100">
                  <code>{sampleCurl}</code>
                </pre>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                <p className="font-semibold text-slate-800">
                  Meta WhatsApp Cloud API Webhook
                </p>
                <p className="mt-1">
                  Point Meta&apos;s webhook callback URL to{' '}
                  <code className="break-all rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-800 ring-1 ring-slate-200">
                    {`${origin}/api/webhooks/whatsapp`}
                  </code>{' '}
                  with verify token{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-800 ring-1 ring-slate-200">
                    crm_demo_token
                  </code>{' '}
                  (or <code className="text-slate-800">WHATSAPP_VERIFY_TOKEN</code>).
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                <p className="font-semibold text-slate-800">
                  Zapier, Make &amp; Custom Webhook Mapping
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  <li>
                    Set <code className="text-slate-800">source</code> to{' '}
                    <code className="text-slate-800">WhatsApp</code>,{' '}
                    <code className="text-slate-800">LinkedIn</code>, or{' '}
                    <code className="text-slate-800">Phone Call</code>.
                  </li>
                  <li>
                    Omit <code className="text-slate-800">followUpDate</code> to
                    auto-schedule 24 hours from capture (or pass an ISO-8601
                    timestamp).
                  </li>
                  <li>
                    Captured leads default to <span className="font-medium">New</span>{' '}
                    and queue as <span className="font-medium">Pending</span>{' '}
                    for Google Sheets sync.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
