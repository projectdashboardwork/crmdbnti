'use client';

import { useEffect, useRef } from 'react';
import { ChevronRight, RefreshCw, SearchX, Trash2 } from 'lucide-react';
import {
  FollowUpBadge,
  SheetsSyncBadge,
  SourceBadge,
  STATUS_SELECT_CLASS,
} from '@/components/LeadBadges';
import { LEAD_STATUSES, type Lead, type LeadStatus } from '@/types/lead';

interface LeadTableProps {
  leads: Lead[];
  totalLeadsCount: number;
  todayKey: string;
  selectedLeadId: string | null;
  selectedRowIds: string[];
  updatingIds: Record<string, boolean>;
  syncingIds: Record<string, boolean>;
  onSelectLead: (lead: Lead) => void;
  onToggleRowSelection: (leadId: string) => void;
  onToggleSelectAllVisible: () => void;
  onStatusChange: (leadId: string, nextStatus: LeadStatus) => void;
  onSyncOne: (leadId: string) => void;
  onRequestDeleteOne: (lead: Lead) => void;
  onResetFilters: () => void;
}

export function LeadTable({
  leads,
  totalLeadsCount,
  todayKey,
  selectedLeadId,
  selectedRowIds,
  updatingIds,
  syncingIds,
  onSelectLead,
  onToggleRowSelection,
  onToggleSelectAllVisible,
  onStatusChange,
  onSyncOne,
  onRequestDeleteOne,
  onResetFilters,
}: LeadTableProps) {
  const selectAllRef = useRef<HTMLInputElement>(null);
  const selectedSet = new Set(selectedRowIds);

  const visibleSelectedCount = leads.filter((lead) =>
    selectedSet.has(lead.id)
  ).length;
  const allVisibleSelected =
    leads.length > 0 && visibleSelectedCount === leads.length;
  const someVisibleSelected =
    visibleSelectedCount > 0 && visibleSelectedCount < leads.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  if (leads.length === 0) {
    const isPipelineEmpty = totalLeadsCount === 0;
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-400">
          <SearchX className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-sm font-semibold text-slate-900">
          {isPipelineEmpty
            ? 'No leads in your pipeline yet'
            : 'No matching leads found'}
        </h2>
        <p className="mt-1 max-w-sm text-sm text-slate-600">
          {isPipelineEmpty
            ? 'Add a new lead, test the Demo Simulator, or restore demo data in Settings.'
            : 'Try clearing your search query or switching the source and status filters.'}
        </p>
        {!isPipelineEmpty ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Reset all filters
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="lead-table-caption"
      className="lead-table-region focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      <table className="lead-table text-left text-sm">
        <caption id="lead-table-caption" className="sr-only">
          CRM leads pipeline table with selection checkboxes, source, contact
          information, status, follow-up date, Google Sheets sync status, and
          quick actions
        </caption>
        <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 text-xs font-semibold tracking-wide text-slate-600 uppercase backdrop-blur-xs">
          <tr>
            <th
              scope="col"
              className="w-12 border-b border-slate-200 py-3.5 pr-2 pl-5"
            >
              <input
                ref={selectAllRef}
                id="select-all-leads"
                name="select-all-leads"
                type="checkbox"
                checked={allVisibleSelected}
                onChange={onToggleSelectAllVisible}
                aria-label="Select all visible leads"
                className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
              />
            </th>
            <th scope="col" className="border-b border-slate-200 px-4 py-3.5">
              Lead Name
            </th>
            <th scope="col" className="border-b border-slate-200 px-4 py-3.5">
              Source
            </th>
            <th scope="col" className="border-b border-slate-200 px-4 py-3.5">
              Contact Info
            </th>
            <th scope="col" className="border-b border-slate-200 px-4 py-3.5">
              Status
            </th>
            <th scope="col" className="border-b border-slate-200 px-4 py-3.5">
              Next Follow-Up
            </th>
            <th scope="col" className="border-b border-slate-200 px-4 py-3.5">
              Sheets Sync
            </th>
            <th
              scope="col"
              className="border-b border-slate-200 px-6 py-3.5 text-right"
            >
              Quick Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {leads.map((lead) => {
            const isSelected = lead.id === selectedLeadId;
            const isChecked = selectedSet.has(lead.id);
            const isUpdating = Boolean(updatingIds[lead.id]);
            const isSyncing = Boolean(syncingIds[lead.id]);

            return (
              <tr
                key={lead.id}
                onClick={(event) => {
                  const target = event.target as HTMLElement;
                  if (
                    target.closest(
                      'button, select, input, textarea, a, label'
                    )
                  ) {
                    return;
                  }
                  onSelectLead(lead);
                }}
                className={`group cursor-pointer transition-colors hover:bg-slate-50/80 ${
                  isChecked
                    ? 'bg-blue-50/45'
                    : isSelected
                      ? 'bg-blue-50/50'
                      : ''
                }`}
              >
                <td className="lead-cell-select py-4 pr-2 pl-5 align-middle">
                  <input
                    id={`select-lead-${lead.id}`}
                    name={`select-${lead.id}`}
                    type="checkbox"
                    checked={isChecked}
                    onClick={(event) => event.stopPropagation()}
                    onChange={() => onToggleRowSelection(lead.id)}
                    aria-label={`Select ${lead.name}`}
                    className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                  />
                </td>

                <th scope="row" className="px-4 py-4 text-left font-normal">
                  <button
                    type="button"
                    onClick={() => onSelectLead(lead)}
                    className="flex w-full cursor-pointer flex-col items-start rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <span className="font-semibold text-slate-900 group-hover:text-blue-700">
                      {lead.name}
                    </span>
                    <span className="mt-0.5 text-xs text-slate-500">
                      {lead.company}
                      {lead.role ? ` · ${lead.role}` : ''}
                    </span>
                  </button>
                </th>

                <td className="lead-cell-source px-4 py-4 align-middle">
                  <SourceBadge source={lead.source} />
                </td>

                <td className="lead-cell-contact px-4 py-4 align-middle">
                  <div className="flex flex-col items-end md:items-start">
                    <span className="text-sm font-medium text-slate-800 tabular-nums whitespace-nowrap">
                      {lead.phone}
                    </span>
                    {lead.email ? (
                      <span className="mt-0.5 max-w-[200px] truncate text-xs text-slate-500">
                        {lead.email}
                      </span>
                    ) : (
                      <span className="mt-0.5 text-xs text-slate-400">
                        No email provided
                      </span>
                    )}
                  </div>
                </td>

                <td className="lead-cell-status px-4 py-4 align-middle">
                  <select
                    id={`lead-status-${lead.id}`}
                    name={`status-${lead.id}`}
                    aria-label={`Status for ${lead.name}`}
                    value={lead.status}
                    disabled={isUpdating}
                    onClick={(event) => event.stopPropagation()}
                    onChange={(event) =>
                      onStatusChange(lead.id, event.target.value as LeadStatus)
                    }
                    className={`min-h-9 cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60 ${STATUS_SELECT_CLASS[lead.status]}`}
                  >
                    {LEAD_STATUSES.map((statusOption) => (
                      <option
                        key={statusOption}
                        value={statusOption}
                        className="bg-white text-slate-900"
                      >
                        {statusOption}
                      </option>
                    ))}
                  </select>
                </td>

                <td className="lead-cell-followup px-4 py-4 align-middle">
                  <FollowUpBadge
                    nextFollowUp={lead.nextFollowUp}
                    status={lead.status}
                    todayKey={todayKey}
                  />
                </td>

                <td className="lead-cell-sync px-4 py-4 align-middle">
                  <SheetsSyncBadge
                    status={lead.sheetsSyncStatus}
                    isSyncing={isSyncing}
                  />
                </td>

                <td className="lead-cell-actions px-6 py-4 align-middle text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    {lead.sheetsSyncStatus === 'Pending' ? (
                      <button
                        type="button"
                        disabled={isSyncing}
                        onClick={(event) => {
                          event.stopPropagation();
                          onSyncOne(lead.id);
                        }}
                        aria-label={`Sync ${lead.name} to Google Sheets`}
                        className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>Sync</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelectLead(lead);
                      }}
                      className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      <span>View</span>
                      <ChevronRight
                        className="h-3.5 w-3.5 text-slate-400"
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onRequestDeleteOne(lead);
                      }}
                      aria-label={`Delete ${lead.name}`}
                      title={`Delete ${lead.name}`}
                      className="flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
