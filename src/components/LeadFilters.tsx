import { Search, X } from 'lucide-react';
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  type LeadSource,
  type LeadStatus,
} from '@/types/lead';

export type SourceFilterValue = 'All' | LeadSource;
export type StatusFilterValue = 'All' | LeadStatus;

interface LeadFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sourceFilter: SourceFilterValue;
  onSourceFilterChange: (value: SourceFilterValue) => void;
  statusFilter: StatusFilterValue;
  onStatusFilterChange: (value: StatusFilterValue) => void;
  urgentOnly: boolean;
  onUrgentOnlyChange: (value: boolean) => void;
  sourceCounts: Record<SourceFilterValue, number>;
  totalFiltered: number;
  totalLeads: number;
  onClearFilters: () => void;
}

export function LeadFilters({
  searchQuery,
  onSearchChange,
  sourceFilter,
  onSourceFilterChange,
  statusFilter,
  onStatusFilterChange,
  urgentOnly,
  onUrgentOnlyChange,
  sourceCounts,
  totalFiltered,
  totalLeads,
  onClearFilters,
}: LeadFiltersProps) {
  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    sourceFilter !== 'All' ||
    statusFilter !== 'All' ||
    urgentOnly;

  const sourcePills: SourceFilterValue[] = ['All', ...LEAD_SOURCES];

  return (
    <search className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Search & Status Dropdown */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-1">
          <div className="relative flex-1 sm:max-w-xs">
            <label htmlFor="lead-search-input" className="sr-only">
              Search leads by name or phone
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="lead-search-input"
              name="q"
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search by name or phone..."
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-2 focus:outline-offset-0 focus:outline-blue-600/20 sm:text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="status-filter-select"
              className="text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              Status
            </label>
            <select
              id="status-filter-select"
              value={statusFilter}
              onChange={(event) =>
                onStatusFilterChange(event.target.value as StatusFilterValue)
              }
              className="min-h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-medium text-slate-800 focus:border-blue-600 focus:outline-2 focus:outline-offset-0 focus:outline-blue-600/20 sm:text-sm"
            >
              <option value="All">All Statuses</option>
              {LEAD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Source Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter leads by source"
            className="flex flex-wrap items-center gap-1.5"
          >
            {sourcePills.map((pill) => {
              const active = sourceFilter === pill;
              return (
                <button
                  key={pill}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSourceFilterChange(pill)}
                  className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    active
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <span>{pill}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[11px] tabular-nums ${
                      active
                        ? 'bg-blue-500 text-white'
                        : 'bg-white text-slate-600'
                    }`}
                  >
                    {sourceCounts[pill]}
                  </span>
                </button>
              );
            })}
          </div>

          {hasActiveFilter ? (
            <button
              type="button"
              onClick={() => {
                onClearFilters();
                onUrgentOnlyChange(false);
              }}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <p className="tabular-nums">
          Showing <span className="font-semibold text-slate-700">{totalFiltered}</span> of{' '}
          <span className="font-semibold text-slate-700">{totalLeads}</span> leads
          {urgentOnly ? ' · Urgent follow-ups only (Due Today & Overdue)' : ''}
        </p>
        <p className="hidden sm:block">
          Click any row to view metadata, edit notes, or schedule follow-up
        </p>
      </div>
    </search>
  );
}
