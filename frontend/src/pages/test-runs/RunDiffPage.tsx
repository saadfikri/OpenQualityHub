import { useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { testRunsApi } from '@/api/test-runs';
import { ArrowLeft, ChevronDown, ChevronRight, ArrowUp, ArrowDown } from 'lucide-react';
import type { TestDiff } from '@/types/api';

function formatDuration(ms: number | null): string {
  if (ms === null) return '-';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function DurationDelta({ prev, curr }: { prev: number | null; curr: number | null }) {
  if (prev === null || curr === null) return <span className="text-[var(--oqh-text-muted)]">-</span>;
  const delta = curr - prev;
  if (Math.abs(delta) < 10) return <span className="text-[var(--oqh-text-muted)]">~</span>;
  const faster = delta < 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${faster ? 'text-green-600' : 'text-red-600'}`}>
      {faster ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />}
      {formatDuration(Math.abs(delta))}
    </span>
  );
}

function StatusBadge({ status }: { status: string | null }) {
  if (!status) return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-[var(--oqh-text-muted)]">-</span>;
  const colorMap: Record<string, string> = {
    PASSED: 'bg-green-100 text-green-700',
    FAILED: 'bg-red-100 text-red-700',
    ERROR: 'bg-red-100 text-red-700',
    SKIPPED: 'bg-gray-100 text-gray-600',
  };
  const color = colorMap[status] ?? 'bg-gray-100 text-gray-600';
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>
      {status}
    </span>
  );
}

function ExpandableError({ message }: { message: string | null }) {
  const [expanded, setExpanded] = useState(false);
  if (!message) return <span className="text-[var(--oqh-text-muted)]">-</span>;
  const isLong = message.length > 80;
  if (!isLong) return <span className="font-mono text-xs text-red-600">{message}</span>;
  return (
    <button
      type="button"
      className="font-mono text-xs text-red-600 text-left"
      onClick={() => setExpanded((v) => !v)}
      title={expanded ? 'Click to collapse' : 'Click to expand'}
    >
      {expanded ? message : `${message.slice(0, 80)}…`}
    </button>
  );
}

interface SectionProps {
  title: string;
  count: number;
  colorClass: string;
  tests: TestDiff[];
  showPrevStatus?: boolean;
  showCurrentStatus?: boolean;
}

function DiffSection({ title, count, colorClass, tests, showPrevStatus = true, showCurrentStatus = true }: SectionProps) {
  const [open, setOpen] = useState(true);

  return (
    <div className="bg-white rounded-xl border border-[var(--oqh-border)] overflow-hidden shadow-[var(--oqh-shadow)]">
      <button
        type="button"
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-[#F7F9FC] transition-colors"
        onClick={() => setOpen((v) => !v)}
      >
        <div className="flex items-center gap-3">
          {open ? (
            <ChevronDown className="h-4 w-4 text-[var(--oqh-text-muted)]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[var(--oqh-text-muted)]" />
          )}
          <span className="font-semibold text-[var(--oqh-text)]">{title}</span>
          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${colorClass}`}>
            {count}
          </span>
        </div>
      </button>

      {open && (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--oqh-border)]">
            <thead className="bg-[#F7F9FC]">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                  Test Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                  Suite
                </th>
                {showPrevStatus && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                    Previous
                  </th>
                )}
                {showCurrentStatus && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                    Current
                  </th>
                )}
                <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                  Duration
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-[var(--oqh-text-muted)] uppercase tracking-wider">
                  Error
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--oqh-border)]">
              {tests.map((t) => (
                <tr key={t.fingerprint} className="hover:bg-[#F7F9FC]">
                  <td className="px-6 py-3">
                    <div className="text-sm font-medium text-[var(--oqh-text)]">{t.testName}</div>
                    {t.className && (
                      <div className="text-xs text-[var(--oqh-text-muted)] font-mono">{t.className}</div>
                    )}
                  </td>
                  <td className="px-6 py-3 text-sm text-[var(--oqh-text-muted)]">{t.suiteName || '-'}</td>
                  {showPrevStatus && (
                    <td className="px-6 py-3">
                      <StatusBadge status={t.previousStatus} />
                    </td>
                  )}
                  {showCurrentStatus && (
                    <td className="px-6 py-3">
                      <StatusBadge status={t.currentStatus} />
                    </td>
                  )}
                  <td className="px-6 py-3">
                    <div className="text-xs text-[var(--oqh-text-muted)]">
                      {formatDuration(t.previousDurationMs)} → {formatDuration(t.currentDurationMs)}
                    </div>
                    <DurationDelta prev={t.previousDurationMs} curr={t.currentDurationMs} />
                  </td>
                  <td className="px-6 py-3 max-w-xs">
                    <ExpandableError message={t.errorMessage} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function RunDiffPage() {
  const { id: runId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const baseRunId = searchParams.get('baseRunId') ?? undefined;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['run-diff', runId, baseRunId],
    queryFn: () => testRunsApi.getDiff(runId!, baseRunId),
    enabled: !!runId,
  });

  if (isLoading) {
    return (
      <div>
        <Link
          to={`/test-runs/${runId}`}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--oqh-text-muted)] hover:text-[var(--oqh-blue)] mb-6"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Test Run
        </Link>
        <div className="text-center py-12 text-[var(--oqh-text-muted)]">Loading diff...</div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div>
        <Link
          to={`/test-runs/${runId}`}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--oqh-text-muted)] hover:text-[var(--oqh-blue)] mb-6"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Test Run
        </Link>
        <div className="text-center py-12 text-red-600">
          Failed to load diff. Make sure both runs exist.
        </div>
      </div>
    );
  }

  const { summary } = data;

  const summaryCards = [
    { label: 'New Failures', count: summary.newFailures, bg: 'bg-red-100 text-red-700' },
    { label: 'Recovered', count: summary.recovered, bg: 'bg-green-100 text-green-700' },
    { label: 'Still Failing', count: summary.stillFailing, bg: 'bg-orange-100 text-orange-700' },
    { label: 'Flaky Retries', count: summary.flakyRetries, bg: 'bg-yellow-100 text-yellow-700' },
    { label: 'New Tests', count: summary.newTests, bg: 'bg-blue-100 text-blue-700' },
    { label: 'Removed Tests', count: summary.removedTests, bg: 'bg-gray-100 text-gray-700' },
  ];

  const sections: SectionProps[] = [
    {
      title: 'New Failures',
      count: data.newFailures.length,
      colorClass: 'bg-red-100 text-red-700',
      tests: data.newFailures,
    },
    {
      title: 'Still Failing',
      count: data.stillFailing.length,
      colorClass: 'bg-orange-100 text-orange-700',
      tests: data.stillFailing,
    },
    {
      title: 'Flaky Retries',
      count: data.flakyRetries.length,
      colorClass: 'bg-yellow-100 text-yellow-700',
      tests: data.flakyRetries,
    },
    {
      title: 'Recovered',
      count: data.recovered.length,
      colorClass: 'bg-green-100 text-green-700',
      tests: data.recovered,
    },
    {
      title: 'New Tests',
      count: data.newTests.length,
      colorClass: 'bg-blue-100 text-blue-700',
      tests: data.newTests,
      showPrevStatus: false,
    },
    {
      title: 'Removed Tests',
      count: data.removedTests.length,
      colorClass: 'bg-gray-100 text-gray-700',
      tests: data.removedTests,
      showCurrentStatus: false,
    },
  ];

  return (
    <div>
      <Link
        to={`/test-runs/${runId}`}
        className="inline-flex items-center gap-1.5 text-sm text-[var(--oqh-text-muted)] hover:text-[var(--oqh-blue)] mb-6"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Test Run
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--oqh-text)]">Run Diff</h1>
        <p className="mt-1 text-sm text-[var(--oqh-text-muted)]">
          <span className="font-medium text-[var(--oqh-text)]">{data.currentRunName}</span>
          <span className="mx-2 text-[var(--oqh-text-muted)]">vs</span>
          <span className="font-medium text-[var(--oqh-text)]">{data.baseRunName}</span>
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-xl border border-[var(--oqh-border)] shadow-[var(--oqh-shadow)] p-4 flex flex-col items-center text-center"
          >
            <span className={`text-2xl font-bold px-3 py-1 rounded-lg ${card.bg}`}>
              {card.count}
            </span>
            <span className="mt-2 text-xs text-[var(--oqh-text-muted)] font-medium">{card.label}</span>
          </div>
        ))}
      </div>

      <p className="text-sm text-[var(--oqh-text-muted)] mb-6">
        {summary.totalChanged} test{summary.totalChanged !== 1 ? 's' : ''} changed in total
      </p>

      <div className="space-y-4">
        {sections
          .filter((s) => s.count > 0)
          .map((s) => (
            <DiffSection key={s.title} {...s} />
          ))}
        {summary.totalChanged === 0 && (
          <div className="bg-white rounded-xl border border-[var(--oqh-border)] shadow-[var(--oqh-shadow)] p-12 text-center text-[var(--oqh-text-muted)]">
            No differences found between these two runs.
          </div>
        )}
      </div>
    </div>
  );
}
